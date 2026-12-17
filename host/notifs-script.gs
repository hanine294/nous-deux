// ====== Nous deux : envoi des notifications ======
// 1) L'app appelle ce script (doPost) quand il faut prévenir l'autre (dessin, bisou, message, invitation…).
// 2) Toutes les 15 minutes, il regarde si Orange a faim / est sale et rappelle l'humeur du soir.
const PROJECT = 'nous-deux-8f605';
const CODES = ['YELLOW']; // les espaces à surveiller
const TZ = 'Europe/Paris';

function setup() { // à lancer UNE fois (bouton ▶ Exécuter) : crée le réveil toutes les 15 minutes
  ScriptApp.getProjectTriggers().forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('checkAll').timeBased().everyMinutes(15).create();
  Logger.log('OK : réveil créé. Test de lecture : ' + JSON.stringify(Object.keys(readDoc('couples/' + CODES[0]) || {})));
}

function doPost(e) {
  try {
    const q = JSON.parse(e.postData.contents);
    if (!q.code || !/^[ab]$/.test(q.to) || CODES.indexOf(q.code) < 0) return out('bad');
    sendTo(q.code, q.to, String(q.title || 'Nous deux 💕').slice(0, 80), String(q.body || '').slice(0, 180), String(q.tag || ''));
    return out('ok');
  } catch (err) { return out('err ' + err); }
}
function doGet() { return out('Nous deux : prêt'); }
const out = (t) => ContentService.createTextOutput(t);

// ---- lecture Firestore (format de l'app : objets = maps, valeurs = JSON) ----
function api(url, method, payload, host) {
  const r = UrlFetchApp.fetch(url, { method: method || 'get', contentType: 'application/json', payload: payload ? JSON.stringify(payload) : undefined, muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'x-goog-user-project': PROJECT } });
  const code = r.getResponseCode(); if (code === 404) return null;
  if (code >= 300) throw new Error(code + ' ' + r.getContentText().slice(0, 300));
  return JSON.parse(r.getContentText() || '{}');
}
function val(v) {
  if (!v) return null;
  if ('mapValue' in v) { const o = {}; const f = v.mapValue.fields || {}; for (const k in f) o[k] = val(f[k]); return o; }
  if ('stringValue' in v) { try { return JSON.parse(v.stringValue); } catch (e) { return v.stringValue; } }
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  return null;
}
function readDoc(path) {
  const d = api('https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents/' + path);
  return d && d.fields ? val({ mapValue: { fields: d.fields } }) : null;
}

// ---- envoi ----
function sendTo(code, role, title, body, tag) {
  const p = readDoc('couples/' + code + '/push/' + role); if (!p || !p.token) return 'pas de jeton';
  const msg = { message: { token: p.token, data: { title: title, body: body, tag: tag || '' }, webpush: { headers: { Urgency: 'high', TTL: '86400' } } } };
  try { api('https://fcm.googleapis.com/v1/projects/' + PROJECT + '/messages:send', 'post', msg); return 'envoyé'; }
  catch (err) { Logger.log('envoi impossible : ' + err); return 'erreur'; }
}

// ---- rappels automatiques ----
function once(key, hours) {
  const P = PropertiesService.getScriptProperties(), last = Number(P.getProperty(key) || 0);
  if (Date.now() - last < hours * 3600e3) return false; P.setProperty(key, String(Date.now())); return true;
}
function checkAll() { CODES.forEach((c) => { try { check(c); } catch (err) { Logger.log(c + ' : ' + err); } }); }
function check(code) {
  const c = readDoc('couples/' + code); if (!c) return;
  const now = new Date(), h = Number(Utilities.formatDate(now, TZ, 'H')), day = Utilities.formatDate(now, TZ, 'yyyy-MM-dd');
  const yest = Utilities.formatDate(new Date(now.getTime() - 864e5), TZ, 'yyyy-MM-dd');
  const pet = c.pet || {}, name = pet.name || 'Orange';
  ['a', 'b'].forEach((r) => {
    if (!c.members || !c.members[r]) return;
    if (h >= 8 && h < 23 && pet.bornAt) {
      const lvl = (k, rate) => Math.max(0, Math.min(100, (pet[k] == null ? 80 : pet[k]) - rate * (Date.now() - (pet[k + 'At'] || pet.updatedAt || Date.now())) / 3600e3));
      if (lvl('food', 4) < 35 && once('hungry-' + code + r, 4)) sendTo(code, r, name + ' a faim ! 🍖', 'Son ventre gargouille… viens lui donner à manger.', 'hungry');
      else if (lvl('clean', 2) < 45 && once('dirty-' + code + r, 5)) sendTo(code, r, name + ' est tout sale 🛁', 'Un petit bain ?', 'dirty');
    }
    const moods = c.moods || {};
    if (h >= 20 && h < 23 && !(moods[day] && moods[day][r]) && once('mood-' + code + r + day, 20)) sendTo(code, r, 'Comment tu te sens aujourd’hui ? 💛', 'Dis-le dans Émotions, ça prend 5 secondes.', 'mood');
    if (h >= 12 && h < 22 && !(moods[yest] && moods[yest][r]) && once('moodY-' + code + r + day, 20)) sendTo(code, r, 'Tu as oublié ton humeur d’hier 💭', 'Tu as jusqu’à ce soir minuit pour la dire.', 'moodY');
  });
  // Parent préféré du jour, annoncé le soir à tous les deux
  const f = c.fav || {};
  if (h >= 21 && h < 23 && f.date === day && (f.a || f.b) && c.members && c.members.a && c.members.b && once('fav-' + code + day, 20)) {
    const win = f.a === f.b ? 'both' : f.a > f.b ? 'a' : 'b';
    ['a', 'b'].forEach((r) => {
      const o = r === 'a' ? 'b' : 'a', on = (c.members[o].name || 'l’autre');
      if (win === 'both') sendTo(code, r, '🏆 Parents préférés du jour : vous deux !', name + ' vous a aimés autant l’un que l’autre aujourd’hui 💕', 'fav');
      else if (win === r) sendTo(code, r, '🏆 Tu es le parent préféré de ' + name + ' aujourd’hui !', 'Bravo ! Tu peux prendre des photos avec lui dans l’album 📸', 'fav');
      else sendTo(code, r, '🏆 ' + on + ' est le parent préféré de ' + name + ' aujourd’hui', 'Demain c’est ton tour ? Câlins et petits plats 😼', 'fav');
    });
  }
}
