// Notifications de la version installée : s'abonner (une fois, avec un bouton) et prévenir l'autre.
// L'envoi passe par un petit script Google (adresse dans fb-config.js) qui lit le jeton de l'autre et l'envoie via Firebase.
import { fbConfig, vapidKey, pushUrl } from './fb-config.js';
export const hosted = () => !!window.claude?.hosted;
export const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const pushSupported = () => 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
export const pushState = () => (!pushSupported() ? 'unsupported' : Notification.permission);
export async function enablePush(code, role) {
  if (!pushSupported()) throw new Error('unsupported');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error(perm);
  const reg = await navigator.serviceWorker.register('sw.js');
  await navigator.serviceWorker.ready;
  const F = window.__fb, m = F.msg.getMessaging(F.app);
  const token = await F.msg.getToken(m, { vapidKey, serviceWorkerRegistration: reg });
  const db = await window.claude.use('db');
  await db.doc(`couples/${code}/push/${role}`).set({ token, at: Date.now(), ua: navigator.userAgent.slice(0, 120) });
  localStorage.setItem('pushOn', '1');
  return token;
}
// Renouvelle le jeton en silence (il peut changer) si les notifs sont déjà autorisées
export async function refreshPush(code, role) { if (pushState() === 'granted' && localStorage.getItem('pushOn')) try { await enablePush(code, role); } catch (e) { console.warn('notifs', e); } }
let last = {};
export function pushTo(code, to, title, body, tag = '') {
  if (!hosted() || !pushUrl) return;
  const k = tag || title; if (Date.now() - (last[k] || 0) < 8000) return; last[k] = Date.now(); // pas de rafale
  fetch(pushUrl, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ code, to, title, body: String(body || '').slice(0, 180), tag, project: fbConfig.projectId }) }).catch(() => {});
}
