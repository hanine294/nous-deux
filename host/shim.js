// Version installée (hors page Claude) : on fournit à l'app la même « boîte à outils » que la page Claude
// (window.claude.use('db' | 'user')), mais branchée sur Firebase (Firestore + connexion anonyme).
// Comme ça, tout le reste de l'app reste identique.
// Stockage : les objets deviennent des « maps » Firestore ; chaque valeur finale (texte, nombre, tableau…) est rangée en JSON.
// Une mise à jour partielle ne touche donc que les champs modifiés, sans relire le document.
if (!window.claude && (location.hostname.endsWith('github.io') || new URLSearchParams(location.search).has('hosted') || localStorage.getItem('hosted'))) {
  try { localStorage.setItem('hosted', '1'); } catch {}
  let ready = null;
  const boot = () => (ready ||= (async () => {
    const { fbConfig } = await import('./fb-config.js');
    const { initializeApp, fs, au, msg } = await import('./fb.js');
    const app = initializeApp(fbConfig);
    const auth = au.getAuth(app);
    await au.setPersistence(auth, au.browserLocalPersistence).catch(() => {});
    const user = auth.currentUser || (await new Promise((res) => { const u = au.onAuthStateChanged(auth, (x) => { if (x) { u(); res(x); } }); setTimeout(() => au.signInAnonymously(auth).catch((e) => console.warn('connexion', e)), auth.currentUser ? 0 : 1200); }));
    const db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache?.({ tabManager: fs.persistentMultipleTabManager?.() }) ?? undefined, ignoreUndefinedProperties: true });
    window.__fb = { app, fs, db, auth, user, msg };
    return window.__fb;
  })());
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  const enc = (o) => { const r = {}; for (const [k, v] of Object.entries(o)) r[k] = isObj(v) ? enc(v) : JSON.stringify(v === undefined ? null : v); return r; };
  const dec = (o) => { const r = {}; for (const [k, v] of Object.entries(o || {})) r[k] = typeof v === 'string' ? (() => { try { return JSON.parse(v); } catch { return v; } })() : isObj(v) ? dec(v) : v; return r; };
  const leaves = (o, pre = [], out = []) => { for (const [k, v] of Object.entries(o)) { if (isObj(v)) leaves(v, [...pre, k], out); else out.push([[...pre, k], JSON.stringify(v === undefined ? null : v)]); } return out; }; // un objet vide ne change rien (comme dans la page Claude)
  const snap = (s) => ({ exists: s.exists(), id: s.id, data: () => (s.exists() ? dec(s.data()) : null) });
  const mkDb = (F) => {
    const { fs, db } = F;
    return {
      doc: (p) => {
        const ref = fs.doc(db, p);
        return {
          get: async () => snap(await fs.getDoc(ref)),
          set: (d) => fs.setDoc(ref, enc(d || {})),
          delete: () => fs.deleteDoc(ref),
          update: (d) => { const l = leaves(d || {}); if (!l.length) return Promise.resolve(); const args = l.flatMap(([path, v]) => [new fs.FieldPath(...path), v]); return fs.updateDoc(ref, ...args); },
          onSnapshot: (cb, err) => fs.onSnapshot(ref, (s) => cb(snap(s)), err || ((e) => console.warn(e))),
        };
      },
      collection: (p) => {
        const ref = fs.collection(db, p), wrap = (qs) => ({ docs: qs.docs.map((d) => ({ exists: true, id: d.id, data: () => dec(d.data()) })) });
        return { get: async () => wrap(await fs.getDocs(ref)), onSnapshot: (cb, err) => fs.onSnapshot(ref, (qs) => cb(wrap(qs)), err || ((e) => console.warn(e))) };
      },
    };
  };
  window.claude = {
    hosted: true,
    use: async (name) => {
      const F = await boot();
      if (name === 'db') return mkDb(F);
      if (name === 'user') return { id: async () => F.user.uid };
      return null; // pas de « salon » : le direct passe par la base (déjà prévu dans l'app)
    },
  };
}
