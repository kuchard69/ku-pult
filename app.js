import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, collection, onSnapshot, getDocs, getDocsFromCache, getDocFromCache, writeBatch, runTransaction, query, where } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const app = initializeApp({
  apiKey: 'AIzaSyAOjBkkfFgweMCtVklI-MkLP64S7dxPY6g',
  authDomain: 'ku-pult.firebaseapp.com',
  projectId: 'ku-pult',
  storageBucket: 'ku-pult.firebasestorage.app',
  messagingSenderId: '466483824376',
  appId: '1:466483824376:web:afee43e9170c1723d49d0d'
});
const auth = getAuth(app);
let db;
try { db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
catch (_) { db = initializeFirestore(app, {}); }

const OWNERS = ['dubaikumedia@gmail.com', 'robert.khannanov99@gmail.com', 'robhomerider@gmail.com'];
const gate = document.getElementById('gate'), gmsg = document.getElementById('gmsg');
const strip = o => { const r = { ...o }; if (r._doc) delete r._doc; else delete r.id; return r; };

window.FB = {
  isOwner: false, email: '', access: [], allowed: null,
  // allowed — список клиентов, которые видит человек; у Роберта null = все клиенты
  can: id => FB.isOwner || (FB.allowed || []).includes(id),
  set: (p, d) => setDoc(doc(db, p), strip(d)),
  update: (p, d) => updateDoc(doc(db, p), d),
  del: p => deleteDoc(doc(db, p)),
  add: (c, d) => addDoc(collection(db, c), d),
  claim: (p, field) => runTransaction(db, async t => { const r = doc(db, p); const s = await t.get(r); if (!s.exists() || s.data()[field]) return false; t.update(r, { [field]: true }); return true; }),
  get: async p => { const s = await getDoc(doc(db, p)); return s.exists() ? s.data() : null; },
  signOut: () => signOut(auth).then(() => location.reload()),
  async exportAll() {
    if (!FB.isOwner) return;
    const out = {};
    for (const c of ['clients', 'tasks', 'notes', 'scripts', 'reels', 'config']) {
      const s = await getDocs(collection(db, c)); out[c] = s.docs.map(d => ({ id: d.id, ...d.data(), _doc: d.id }));
    }
    const blob = new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'ku-pult-' + new Date().toISOString().slice(0, 10) + '.json'; a.click();
  },
  async importAll(data, log) {
    const ops = [];
    for (const [k, v] of Object.entries(data.blobs || {})) {
      const C = 250000, n = Math.ceil(v.length / C);
      for (let i = 0; i < n; i++) ops.push(['blobs/' + k + '_' + i, { name: k, i, n, s: v.slice(i * C, (i + 1) * C) }]);
    }
    for (const [id, url] of Object.entries(data.covers || {})) ops.push(['covers/' + id, { data: url }]);
    for (const c of ['clients', 'tasks', 'notes', 'scripts', 'reels'])
      for (const d of (data[c] || [])) ops.push([c + '/' + (d._doc || d.id || doc(collection(db, c)).id), d]);
    let done = 0, batch = writeBatch(db), size = 0, cnt = 0;
    for (const [p, d] of ops) {
      const sz = new TextEncoder().encode(JSON.stringify(d)).length;
      if (cnt >= 400 || size + sz > 4e6) { await batch.commit(); batch = writeBatch(db); size = 0; cnt = 0; log && log('Записано ' + done + ' из ' + ops.length); }
      batch.set(doc(db, p), strip(d)); size += sz; cnt++; done++;
    }
    await batch.commit();
    return done;
  }
};

// сводки статистики старых выгрузок: KO — Костя (клиент ko), RAW и BLOG — блог Роберта (клиент ku).
// Участник команды грузит только сводки своих клиентов
const BLOB_CLIENT = { KO: 'ko', RAW: 'ku', BLOG: 'ku' };
async function loadBlobs() {
  const parts = {};
  const docs = [];
  if (FB.isOwner) (await getDocs(collection(db, 'blobs'))).docs.forEach(d => docs.push(d));
  else for (const [name, cid] of Object.entries(BLOB_CLIENT)) if (FB.can(cid)) {
    try { (await getDocs(query(collection(db, 'blobs'), where('name', '==', name)))).docs.forEach(d => docs.push(d)); } catch (_) {}
  }
  docs.forEach(d => { const x = d.data(); (parts[x.name] = parts[x.name] || [])[x.i] = x.s; });
  const get = k => parts[k] ? JSON.parse(parts[k].join('')) : null;
  return { RAW: get('RAW'), BLOG: get('BLOG'), KO: get('KO') };
}

// живая подписка на коллекцию. Если база отказала (дневной лимит, обрыв сети), подписка не умирает молча:
// пульт показывает плашку и сам переподключается — сначала через 20 секунд, потом реже, до 10 минут
const WERR = {}; window.__dbDown = () => Object.values(WERR).some(c => c === 'resource-exhausted' || c === 'unavailable');
function dbBanner() {
  let b = document.getElementById('dbwarn'); const bad = Object.keys(WERR);
  if (!bad.length) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'dbwarn'; document.body.append(b); }
  const quota = bad.some(k => WERR[k] === 'resource-exhausted');
  b.textContent = quota ? 'База Firebase исчерпала дневной бесплатный лимит. Показаны последние сохранённые данные; если какого-то раздела нет — его ещё не открывали на этом устройстве. Твои правки сохраняются и уйдут в базу сами, когда лимит обновится (в 12:00 по Дубаю)'
                        : 'Нет связи с базой. Правки сохраняются в браузере и уйдут сами, пульт переподключится';
}
function watch(c, cb, since, filters) {
  // filters — список условий [[поле, '==', значение], …]: пульт берёт из базы только нужное (клиента, план), а не всю коллекцию.
  // Каждый взятый документ — чтение из дневного лимита базы, поэтому чем уже запрос, тем дольше хватает лимита
  let delay = 20000, un = null, dead = false, got = false;
  const key = c + (filters ? JSON.stringify(filters) : '');
  const sub = () => {
    if (dead) return;
    const conds = [];
    if (since) conds.push(where(since[0], '>=', new Date(Date.now() - since[1]).toISOString()));
    (filters || []).forEach(f => conds.push(where(f[0], f[1], f[2])));
    const ref = conds.length ? query(collection(db, c), ...conds) : collection(db, c);
    un = onSnapshot(ref, { includeMetadataChanges: false }, s => { got = true; delay = 20000; if (WERR[key]) { delete WERR[key]; dbBanner(); } cb(s.docs.map(d => ({ id: d.id, ...d.data(), _doc: d.id }))); },
      e => { console.warn(c, e.code); WERR[key] = e.code; dbBanner(); try { un(); } catch (_) {}
        // база не отвечает (лимит до 12:00 или нет сети): показываем то, что пульт уже видел — из памяти браузера, а не «пусто»
        if (!got) getDocsFromCache(ref).then(cs => { if (cs.size && !got) { got = true; cb(cs.docs.map(d => ({ id: d.id, ...d.data(), _doc: d.id, _cached: true }))); } }).catch(() => {});
        setTimeout(sub, delay); delay = Math.min(delay * 2, 600000); });
  };
  sub();
  return () => { dead = true; try { un && un(); } catch (_) {} if (WERR[key]) { delete WERR[key]; dbBanner(); } };
}
// подписка на один документ (сводки вроде pstats/ko: вся статистика публикаций клиента одним чтением)
function watchDoc(p, cb) {
  let delay = 20000, un = null, dead = false, got = false;
  const sub = () => { if (dead) return;
    un = onSnapshot(doc(db, p), s => { got = true; delay = 20000; if (WERR[p]) { delete WERR[p]; dbBanner(); } cb(s.exists() ? s.data() : null); },
      e => { console.warn(p, e.code); WERR[p] = e.code; dbBanner(); try { un(); } catch (_) {}
        if (!got) getDocFromCache(doc(db, p)).then(cs => { if (cs.exists() && !got) { got = true; cb(cs.data()); } }).catch(() => {});
        setTimeout(sub, delay); delay = Math.min(delay * 2, 600000); }); };
  sub();
  return () => { dead = true; try { un && un(); } catch (_) {} };
}

// подписка только на данные клиентов, открытых человеку. У Роберта — вся коллекция,
// у участника команды — по отдельному запросу на каждого его клиента (так правила базы могут проверить запрос)
function scoped(c, cb, since) {
  if (FB.isOwner) return watch(c, cb, since);
  // условие по дате здесь не ставим: запрос «клиент + дата» требует отдельного индекса базы; отбираем по дате уже в пульте
  const fresh = l => since ? l.filter(x => (x[since[0]] || '') >= new Date(Date.now() - since[1]).toISOString()) : l;
  const parts = {}, uns = (FB.allowed || []).map(cid => watch(c, l => { parts[cid] = fresh(l); cb([].concat(...Object.values(parts))); }, null, [['client', '==', cid]]));
  if (!uns.length) cb([]);
  return () => uns.forEach(u => u());
}

function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.body.append(s); }); }

async function start(user) {
  const email = (user.email || '').toLowerCase();
  FB.email = email; FB.isOwner = OWNERS.includes(email);
  // доступ: Роберт видит всё; участник команды — только клиентов из members/{почта}.clients, которых ему открыл Роберт
  if (FB.isOwner) { let acc = null; try { acc = await FB.get('config/access'); } catch (_) {} FB.access = (acc && acc.emails) || []; }
  else { let m = null; try { m = await FB.get('members/' + email); } catch (_) {} FB.allowed = (m && m.clients) || []; }
  if (!FB.isOwner && !FB.allowed.length) {
    gmsg.textContent = 'У ' + email + ' нет доступа ни к одному клиенту. Попроси Роберта открыть доступ в настройках пульта.';
    document.getElementById('gbtn').textContent = 'Войти другим аккаунтом'; return;
  }
  document.getElementById('gbtn').hidden = true; gmsg.textContent = 'Загружаю данные…';
  const b = await loadBlobs();
  if (FB.isOwner && (!b.RAW || !b.KO)) {
    if (FB.isOwner) { document.getElementById('gbtn').hidden = true; gmsg.innerHTML = 'Ты вошёл как ' + email + '<br>База пока пустая: загрузи файл импорта<br><br><label class="btn" style="cursor:pointer">Выбрать файл импорта<input id="gimp" type="file" accept=".json" hidden></label>';
      document.getElementById('gimp').onchange = async e => { const f = e.target.files[0]; gmsg.textContent = 'Импортирую…';
        try { await FB.importAll(JSON.parse(await f.text()), m => gmsg.textContent = m); location.reload(); } catch (err) { gmsg.textContent = 'Ошибка: ' + err.message; } };
    }
    return;
  }
  window.RAW = b.RAW; window.BLOG = b.BLOG; window.KO = b.KO;
  try { const ap = await FB.get('config/app'); window.__people = ap && ap.people; } catch (_) {}
  FB.watch = watch; FB.watchDoc = watchDoc; FB.scoped = scoped; await loadScript('pult.js?v=21'); await loadScript('ui.js?v=21'); await loadScript('passport.js?v=15'); await loadScript('brain.js?v=8'); await loadScript('library.js?v=3'); await loadScript('tasks.js?v=5'); await loadScript('pipeline.js?v=13'); await loadScript('scripts.js?v=3'); await loadScript('formats.js?v=6'); await loadScript('stats_live.js?v=8'); await loadScript('history.js?v=4'); await loadScript('calendar.js?v=5'); await loadScript('ux.js?v=7'); await loadScript('nav.js?v=4'); await loadScript('covers.js?v=6'); await loadScript('coveredit.js?v=1'); await loadScript('fixes.js?v=3'); await loadScript('mobile.js?v=1'); await loadScript('today.js?v=6'); await loadScript('producer.js?v=2'); await loadScript('focus.js?v=1'); await loadScript('push.js?v=1'); await loadScript('carousels.js?v=1'); await loadScript('refs.js?v=6'); await loadScript('leads.js?v=6'); await loadScript('youtube.js?v=1'); await loadScript('method.js?v=3'); await loadScript('unpack.js?v=1');
  gate.hidden = true;
  if (window.__people) window.__crm.people(window.__people);
  if (FB.isOwner) watch('clients', window.__crm.clients);
  else { const cl = {}; FB.allowed.forEach(id => watchDoc('clients/' + id, d => { if (d) cl[id] = { id, ...d, _doc: id }; else delete cl[id]; window.__crm.clients(Object.values(cl)); })); }
  scoped('tasks', window.__crm.tasks); scoped('notes', window.__crm.notes); scoped('scripts', window.__crm.scripts);
  window.__reelsSub();
}

document.getElementById('gbtn').onclick = async () => {
  try { if (auth.currentUser) await signOut(auth); await signInWithPopup(auth, new GoogleAuthProvider()); }
  catch (e) { gmsg.textContent = 'Не получилось войти: ' + (e.code || e.message); }
};
onAuthStateChanged(auth, u => { if (u) start(u).catch(e => { gmsg.textContent = 'Ошибка: ' + (e.code || e.message); }); else gmsg.textContent = 'Войди через Google-аккаунт, которому открыт доступ'; });
