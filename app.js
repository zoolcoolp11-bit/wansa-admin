// Wansa admin panel. Static, no build step. Uses Firebase Auth + Realtime Database from the CDN.
const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
const $ = (s, e = document) => e.querySelector(s);
const P = new URLSearchParams(location.search);
const DEMO = P.has('demo'), EMU = P.has('emu');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fmt = (t) => { if (!t) return '-'; try { return new Date(t).toLocaleString('ar-SD-u-nu-latn', {dateStyle: 'medium', timeStyle: 'short'}); } catch (e) { return new Date(t).toISOString().slice(0, 16); } };
const BADGE = '<svg class="vb" viewBox="0 0 18 18"><circle cx="9" cy="9" r="9" fill="#1d9bf0"/><path d="M5 9.5l3 3 5.5-6.5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// ---------- backend (real Firebase or demo) ----------
let B = null, ME = null;
const CFG_KEY = 'wansa_admin_cfg';
const loadCfg = () => { try { return JSON.parse(localStorage.getItem(CFG_KEY) || 'null'); } catch (e) { return null; } };

async function sha20hex(s) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  return Array.from(d.slice(0, 20)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function authMail(un) {
  un = un.trim();
  if (un.includes('@')) return un;
  if (/^[a-z0-9_]+$/.test(un.toLowerCase())) return un.toLowerCase() + '@wansa.app';
  return 'x' + (await sha20hex(un)) + '@wansa.app';
}

async function makeFirebase(cfg) {
  const [app, auth, dbm] = await Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-database.js')]);
  const a = app.initializeApp({apiKey: cfg.apiKey, authDomain: cfg.projectId + '.firebaseapp.com', projectId: cfg.projectId, databaseURL: cfg.databaseURL});
  const au = auth.getAuth(a), db = dbm.getDatabase(a);
  if (EMU) { auth.connectAuthEmulator(au, 'http://127.0.0.1:9099', {disableWarnings: true}); dbm.connectDatabaseEmulator(db, '127.0.0.1', 9000); }
  const R = (p) => dbm.ref(db, p);
  return {
    async signIn(user, pass) { const c = await auth.signInWithEmailAndPassword(au, await authMail(user), pass); return c.user.uid; },
    async signOut() { await auth.signOut(au); },
    async get(p) { const s = await dbm.get(R(p)); return s.val(); },
    async set(p, v) { await dbm.set(R(p), v); },
    async remove(p) { await dbm.remove(R(p)); },
    listen(p, cb) { return dbm.onValue(R(p), (s) => cb(s.val()), (e) => cb(undefined, e)); },
    async since(p, child, from) { const s = await dbm.get(dbm.query(R(p), dbm.orderByChild(child), dbm.startAt(from))); return s.val(); }
  };
}

function makeDemo() {
  const now = Date.now(), H = 3600e3, D = 24 * H;
  const U = {
    u1: {name: 'بيلو عمر', username: 'belo', createdAt: now - 90 * D, lastSeen: now - 2 * 60e3},
    u2: {name: 'ريم أحمد', username: 'reem_a', createdAt: now - 40 * D, lastSeen: now - 3 * H},
    u3: {name: 'محمد خالد', username: 'mohd_k', createdAt: now - 12 * D, lastSeen: now - 30 * H},
    u4: {name: 'سارة الطيب', username: 'sara', createdAt: now - 2 * H, lastSeen: now - 60e3},
    u5: {name: 'عثمان', username: 'osman77', createdAt: now - 20 * D, lastSeen: now - 5 * D, banned: true},
    u6: {name: 'نور الهدى', username: 'nour', createdAt: now - 6 * D, lastSeen: now - 12 * H},
    u7: {name: 'أمجد', username: 'amjad_x', createdAt: now - 1 * H, lastSeen: now - 10 * 60e3}
  };
  const T = {
    admins: {u1: true}, users: U, badges: {u1: true, u2: true}, usernames: {belo: 'u1', reem_a: 'u2'},
    channels: {
      c1: {name: 'أخبار ونسة', owner: 'u1', official: true, verified: true, postAt: now - H, createdAt: now - 80 * D, desc: 'القناة الرسمية'},
      c2: {name: 'كورة وناس', owner: 'u3', postAt: now - 2 * H, createdAt: now - 10 * D},
      c3: {name: 'وصفات سودانية', owner: 'u2', verified: true, postAt: now - 5 * H, createdAt: now - 25 * D},
      c4: {name: 'إعلانات', owner: 'u5', postAt: now - 4 * D, createdAt: now - 18 * D}
    },
    chanPosts: {
      c1: {p1: {by: 'u1', at: now - H, text: 'أهلاً بكم في ونسة. هذه القناة الرسمية للتحديثات.'}, p2: {by: 'u1', at: now - 3 * D, text: 'تحديث جديد قريباً'}},
      c2: {p3: {by: 'u3', at: now - 2 * H, text: 'مباراة الليلة الساعة 9'}},
      c3: {p4: {by: 'u2', at: now - 5 * H, text: 'طريقة عمل الكسرة'}},
      c4: {p5: {by: 'u5', at: now - 4 * D, text: 'رسالة إعلانية مزعجة'}}
    },
    chanSubs: {c1: {u1: true, u2: true, u3: true}, c2: {u3: true}, c3: {u2: true, u1: true}, c4: {u5: true}},
    groups: {
      g1: {name: 'شلة الجامعة', owner: 'u2', createdAt: now - 30 * D, at: now - H, last: 'يلا نتلاقى بكرة'},
      g2: {name: 'عائلة عمر', owner: 'u1', createdAt: now - 60 * D, at: now - 6 * H, last: 'صباح الخير'},
      g3: {name: 'فريق العمل', owner: 'u3', createdAt: now - 9 * D, at: now - 2 * D, last: 'تم'}
    },
    groupMembers: {g1: {u2: 'owner', u1: 'member', u3: 'member', u6: 'member'}, g2: {u1: 'owner', u2: 'member'}, g3: {u3: 'owner', u4: 'admin', u6: 'member'}},
    supportInbox: {u2: {last: 'مرحباً، حسابي لا يفتح', at: now - 2 * H}, u6: {last: 'شكراً لكم', at: now - 30 * H}},
    supportMsgs: {u2: {s1: {from: 'u2', text: 'مرحباً، حسابي لا يفتح', at: now - 2 * H}}, u6: {s2: {from: 'u6', text: 'كيف أغيّر اسمي؟', at: now - 31 * H}, s3: {from: 'u1', text: 'من الإعدادات > تعديل الملف', at: now - 30.5 * H}, s4: {from: 'u6', text: 'شكراً لكم', at: now - 30 * H}}},
    reports: {
      r1: {type: 'user', ref: 'users/u5', text: '', by: 'u2', at: now - 5 * H, status: 'open'},
      r2: {type: 'channel', ref: 'channels/c4', text: '', by: 'u3', at: now - 26 * H, status: 'open'},
      r3: {type: 'group', ref: 'groups/g3', text: '', by: 'u6', at: now - 2 * D, status: 'open'}
    }
  };
  const walk = (p, mk) => { const k = p.split('/').filter(Boolean); let o = T; for (let i = 0; i < k.length; i++) { if (o == null || typeof o !== 'object') return [null, null]; if (i === k.length - 1) return [o, k[i]]; if (!(k[i] in o)) { if (!mk) return [null, null]; o[k[i]] = {}; } o = o[k[i]]; } return [T, null]; };
  const cp = (v) => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
  return {
    async signIn(u, p) { await new Promise((r) => setTimeout(r, 300)); if (!u) throw {code: 'auth/invalid-credential'}; return 'u1'; },
    async signOut() {},
    async get(p) { const [o, k] = walk(p); return o == null ? null : k == null ? cp(o) : cp(o[k]); },
    async set(p, v) { const [o, k] = walk(p, true); o[k] = cp(v); },
    async remove(p) { const [o, k] = walk(p); if (o && k) delete o[k]; },
    listen(p, cb) { this.get(p).then((v) => cb(v)); return () => {}; },
    async since(p, child, from) { const v = await this.get(p); if (!v) return null; const r = {}; Object.keys(v).forEach((x) => { if ((v[x][child] || 0) >= from) r[x] = v[x]; }); return r; }
  };
}

// ---------- state & helpers ----------
const S = {maint: {}, inbox: {}, admins: {}, th: null, sub: null, tab: 'stats', users: {}, badges: {}, channels: {}, groups: {}, members: {}, reports: {}, stats: null, q: '', hl: null, posts: null, loaded: false};
const nameOf = (uid) => (S.users[uid] ? S.users[uid].name || S.users[uid].username || uid : (uid ? uid.slice(0, 8) + '...' : '-'));
const toast = (m, bad) => { const d = document.createElement('div'); d.className = 'toast' + (bad ? ' bad' : ''); d.textContent = m; $('#toasts').appendChild(d); setTimeout(() => d.remove(), bad ? 6000 : 3000); };
const errTxt = (e) => { const c = e && (e.code || e.message) || String(e); if (/PERMISSION_DENIED|permission/i.test(c)) return 'مرفوض من القواعد (Permission denied). تأكد من نشر القواعد الجديدة.'; if (/network/i.test(c)) return 'مشكلة في الشبكة'; return c; };
const ask = (title, body, okText, bad, extra) => new Promise((res) => {
  const m = $('#modal'); m.classList.remove('hidden');
  m.innerHTML = `<div class="box"><h3>${esc(title)}</h3><p>${body}</p>${extra || ''}<div class="bt"><button class="btn ${bad ? 'bad' : ''}" id="mok">${esc(okText)}</button><button class="btn ghost" id="mno">إلغاء</button></div></div>`;
  const done = (v) => { const ex = $('#mx') ? $('#mx').checked : false; m.classList.add('hidden'); m.innerHTML = ''; res(v ? {ok: true, ex} : null); };
  $('#mok').onclick = () => done(true); $('#mno').onclick = () => done(false); m.onclick = (e) => { if (e.target === m) done(false); };
});
async function runAll(tasks) { const r = await Promise.allSettled(tasks.map((f) => f())); const bad = r.filter((x) => x.status === 'rejected'); if (bad.length) throw bad[0].reason; }

// ---------- setup + login ----------
function viewSetup(msg) {
  const c = loadCfg() || {};
  $('#app').innerHTML = `<div class="center"><div class="box"><div class="logo">ونسة</div><h1>إعداد لوحة الإدارة</h1><p class="sub">مرة واحدة فقط. تُحفظ في متصفحك فقط ولا تُرفع لأي مكان.</p>
  <label>الصق محتوى ملف google-services.json</label><textarea id="gs" placeholder='{ "project_info": ... }'></textarea>
  <label>أو أدخل القيم يدوياً</label>
  <input class="ltr" id="pid" placeholder="Project ID" value="${esc(c.projectId || '')}"><div style="height:8px"></div>
  <input class="ltr" id="key" placeholder="API key (AIza...)" value="${esc(c.apiKey || '')}"><div style="height:8px"></div>
  <input class="ltr" id="url" placeholder="Database URL (https://...firebaseio.com)" value="${esc(c.databaseURL || '')}">
  <button class="btn full" id="sv">حفظ ومتابعة</button><div class="err" id="er">${esc(msg || '')}</div>
  <p class="note">لا تحتاج أي كلمة سر هنا. هذه معرّفات المشروع العامة الموجودة في ملف google-services.json الذي أضفته للتطبيق.</p></div></div>`;
  $('#sv').onclick = () => {
    let pid = $('#pid').value.trim(), key = $('#key').value.trim(), url = $('#url').value.trim();
    const g = $('#gs').value.trim();
    if (g) { try { const j = JSON.parse(g); pid = j.project_info.project_id; url = j.project_info.firebase_url || url; key = (j.client[0].api_key[0].current_key) || key; } catch (e) { $('#er').textContent = 'تعذّرت قراءة الملف. تأكد أنك لصقته كاملاً.'; return; } }
    if (!url && pid) url = 'https://' + pid + '-default-rtdb.firebaseio.com';
    if (!pid || !key || !url) { $('#er').textContent = 'القيم ناقصة.'; return; }
    localStorage.setItem(CFG_KEY, JSON.stringify({projectId: pid, apiKey: key, databaseURL: url}));
    boot();
  };
}
function viewLogin(msg) {
  $('#app').innerHTML = `<div class="center"><div class="box"><div class="logo">ونسة</div><h1>لوحة إدارة ونسة</h1><p class="sub">دخول المشرفين فقط</p>
  <label>اسم المستخدم</label><input class="ltr" id="un" autocomplete="username" autocapitalize="none">
  <label>كلمة السر</label><input class="ltr" id="pw" type="password" autocomplete="current-password">
  <button class="btn full" id="go">دخول</button><div class="err" id="er">${esc(msg || '')}</div>
  <p class="note"><a href="#" id="rs" style="color:var(--acc)">تغيير إعدادات المشروع</a></p></div></div>`;
  const go = async () => {
    const un = $('#un').value, pw = $('#pw').value; if (!un || !pw) { $('#er').textContent = 'أدخل الاسم وكلمة السر.'; return; }
    $('#go').disabled = true; $('#go').innerHTML = '<span class="spin"></span>'; $('#er').textContent = '';
    try {
      ME = await B.signIn(un, pw);
      let ok = false; try { ok = (await B.get('admins/' + ME)) === true; } catch (e) { ok = false; }
      if (!ok) { await B.signOut(); viewLogin('هذا الحساب ليس مشرفاً. (المعرّف: ' + ME + ')'); return; }
      await loadAll(); viewShell();
    } catch (e) { const c = (e && e.code) || ''; viewLogin(/invalid|wrong|user-not-found|credential/.test(c) ? 'اسم المستخدم أو كلمة السر غير صحيحة.' : /network/.test(c) ? 'مشكلة في الشبكة.' : /api-key/.test(c) ? 'مفتاح API غير صالح أو مقيّد.' : 'تعذّر الدخول: ' + c); }
  };
  $('#go').onclick = go; $('#pw').onkeydown = (e) => { if (e.key === 'Enter') go(); };
  $('#rs').onclick = (e) => { e.preventDefault(); viewSetup(); };
}

// ---------- data ----------
const LIVE = {users: 'users', badges: 'badges', channels: 'channels', groups: 'groups', members: 'groupMembers', reports: 'reports', inbox: 'supportInbox', admins: 'admins', maint: 'config/maintenance'};
let unsubs = [], liveTimer = null;
function stopLive() { unsubs.forEach((f) => { try { f(); } catch (e) {} }); unsubs = []; clearTimeout(liveTimer); }
function loadAll() {
  stopLive();
  return new Promise((res) => {
    const keys = Object.keys(LIVE); let left = keys.length, done = false; const fin = () => { if (!done) { done = true; res(); } };
    keys.forEach((k) => {
      let first = true;
      unsubs.push(B.listen(LIVE[k], (v, err) => {
        if (err && first) toast('تعذّر تحميل ' + LIVE[k] + ': ' + errTxt(err), true);
        S[k] = v || {}; S.loaded = true;
        if (first) { first = false; if (--left === 0) fin(); } else liveRender();
      }));
    });
    setTimeout(fin, 8000);
  });
}
function liveRender() {
  clearTimeout(liveTimer);
  liveTimer = setTimeout(async () => {
    const mn = $('#mn'); if (!mn) return;
    if (!$('#modal').classList.contains('hidden')) { liveRender(); return; }
    const ae = document.activeElement, typing = ae && (ae.tagName === 'TEXTAREA' || ae.tagName === 'INPUT') && mn.contains(ae);
    if (S.tab === 'stats') { await calcStats(true); if (S.tab === 'stats' && $('#mn')) $('#mn').innerHTML = statsHtml(); }
    else if (S.tab === 'support' && S.th) { const d = await B.get('supportMsgs/' + S.th.uid).catch(() => null); if (d && S.th) { const n = Object.keys(d).length !== Object.keys(S.th.data || {}).length; S.th.data = d; if (n && !($('#rep') || {}).value) render(); } }
    else if (S.tab === 'announce' || S.tab === 'maint') { if (!typing) render(); }
    else if (S.tab === 'growth') { render(); }
    else if (S.posts) { /* viewing a channel's posts: leave as is */ }
    else if (typing && ae.id === 'q' && $('#lst')) { $('#lst').innerHTML = listOnly(); }
    else if (!typing) { render(); }
    else { const rc = Object.keys(S.reports).length; const c = $('#c-reports'); if (c) { c.textContent = rc; c.classList.toggle('hidden', !rc); } }
    const lv = $('#live'); if (lv) { lv.style.opacity = 1; setTimeout(() => { if ($('#live')) $('#live').style.opacity = .35; }, 900); }
  }, 700);
}
async function calcStats(keepPosts) {
  const mid = new Date(); mid.setHours(0, 0, 0, 0); const t0 = mid.getTime(), now = Date.now();
  const ids = Object.keys(S.channels); let posts = 0, fail = false;
  if (keepPosts && S.stats) { posts = S.stats.posts; fail = S.stats.fail; }
  else for (let i = 0; i < ids.length; i += 6) {
    await Promise.all(ids.slice(i, i + 6).map(async (c) => { try { const r = await B.since('chanPosts/' + c, 'at', t0); posts += r ? Object.keys(r).length : 0; } catch (e) { fail = true; } }));
  }
  const us = Object.values(S.users);
  S.stats = {
    users: us.length, today: us.filter((u) => (u.createdAt || 0) >= t0).length, active: us.filter((u) => (u.lastSeen || 0) >= now - 864e5).length,
    banned: us.filter((u) => u.banned === true).length, badges: Object.keys(S.badges).length,
    channels: ids.length, verified: Object.values(S.channels).filter((c) => c.verified === true).length, groups: Object.keys(S.groups).length,
    reports: Object.keys(S.reports).length, posts, fail
  };
}

// ---------- actions ----------
async function setBadge(uid, on) { if (on) await B.set('badges/' + uid, true); else await B.remove('badges/' + uid); if (on) S.badges[uid] = true; else delete S.badges[uid]; }
async function setBan(uid, on) { if (on) await B.set('users/' + uid + '/banned', true); else await B.remove('users/' + uid + '/banned'); if (!S.users[uid]) S.users[uid] = {}; if (on) S.users[uid].banned = true; else delete S.users[uid].banned; }
async function setChanFlag(cid, f, on) { if (on) await B.set('channels/' + cid + '/' + f, true); else await B.remove('channels/' + cid + '/' + f); if (on) S.channels[cid][f] = true; else delete S.channels[cid][f]; }
async function delUser(uid, keepBan) {
  const un = S.users[uid] && S.users[uid].username;
  const t = [];
  if (un) { const owner = await B.get('usernames/' + un).catch(() => null); if (owner === uid) t.push(() => B.remove('usernames/' + un)); }
  ['badges', 'photos', 'userChats', 'userGroups', 'userChannels', 'blocked'].forEach((n) => t.push(() => B.remove(n + '/' + uid)));
  await runAll(t); await B.remove('users/' + uid);
  if (keepBan) { await B.set('users/' + uid + '/banned', true); S.users[uid] = {banned: true, deleted: true}; } else delete S.users[uid];
  delete S.badges[uid];
}
async function delChannel(cid) {
  const subs = (await B.get('chanSubs/' + cid).catch(() => null)) || {}; const owner = S.channels[cid] && S.channels[cid].owner;
  const set = new Set(Object.keys(subs)); if (owner) set.add(owner);
  await runAll([...set].map((u) => () => B.remove('userChannels/' + u + '/' + cid)));
  await runAll([() => B.remove('chanPosts/' + cid), () => B.remove('media/chan/' + cid), () => B.remove('reactions/chan/' + cid), () => B.remove('chanSubs/' + cid), () => B.remove('photos/' + cid)]);
  await B.remove('channels/' + cid); delete S.channels[cid];
}
async function delGroup(gid) {
  const mem = Object.keys(S.members[gid] || (await B.get('groupMembers/' + gid).catch(() => null)) || {});
  await runAll(mem.map((u) => () => B.remove('userGroups/' + u + '/' + gid)));
  await runAll([() => B.remove('groupMsgs/' + gid), () => B.remove('media/group/' + gid), () => B.remove('reactions/group/' + gid), () => B.remove('photos/' + gid)]);
  await B.remove('groupMembers/' + gid); await B.remove('groups/' + gid); delete S.groups[gid]; delete S.members[gid];
}

// ---------- views ----------
const TABS = [['stats', 'الإحصاءات', '\u25A6'], ['growth', 'النمو', '\u2197'], ['search', 'بحث شامل', '\u2315'], ['users', 'المستخدمون', '\u263A'], ['banned', 'المحظورون', '\u26D4'], ['channels', 'القنوات', '\u2756'], ['groups', 'المجموعات', '\u2630'], ['reports', 'البلاغات', '\u2691'], ['support', 'الدعم', '\u2709'], ['announce', 'إعلان للجميع', '\u2605'], ['admins', 'المشرفون', '\u265B'], ['maint', 'وضع الصيانة', '\u26A0'], ['export', 'تصدير البيانات', '\u21E9']];
function viewShell() {
  $('#app').innerHTML = `<div class="shell"><aside class="side"><div class="brand"><div class="logo">ونسة</div><div><b>ونسة</b><small>لوحة الإدارة</small></div></div>
  ${TABS.map((t) => `<button class="nav" data-tab="${t[0]}"><span>${t[2]}</span>${t[1]}<span class="cnt hidden" id="c-${t[0]}"></span></button>`).join('')}
  <div class="grow"></div><div class="mini" style="padding:2px 10px"><span id="live" style="color:var(--ok);opacity:.35;transition:.3s">\u25CF</span> مباشر: يتحدّث تلقائياً</div><div class="mini who" style="padding:6px 10px">${DEMO ? 'وضع تجريبي (بيانات وهمية)' : 'مشرف: ' + esc(nameOf(ME))}</div>
  <button class="nav" id="rf"><span>\u21BB</span>إعادة حساب</button><button class="nav" id="lo"><span>\u21E5</span>خروج</button></aside>
  <main class="main" id="mn"></main></div>`;
  document.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { S.tab = b.dataset.tab; S.q = ''; S.hl = null; S.posts = null; S.th = null; render(); });
  $('#rf').onclick = async () => { S.stats = null; render(); toast('تم التحديث'); };
  $('#lo').onclick = async () => { stopLive(); await B.signOut(); ME = null; viewLogin(); };
  render();
}
async function render() {
  document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === S.tab));
  const rc = Object.keys(S.reports).length; const c = $('#c-reports'); if (c) { c.textContent = rc; c.classList.toggle('hidden', !rc); }
  const sc = Object.keys(S.inbox || {}).length; const c2 = $('#c-support'); if (c2) { c2.textContent = sc; c2.classList.toggle('hidden', !sc); }
  const mn = $('#mn'); if (!mn) return;
  if (S.tab === 'stats') { mn.innerHTML = '<div class="top"><h2>الإحصاءات</h2></div><div class="empty"><span class="spin"></span></div>'; if (!S.stats) await calcStats(); if (S.tab === 'stats') mn.innerHTML = statsHtml(); return; }
  if (S.tab === 'growth') { mn.innerHTML = await growthHtml(); mn.onclick = onClick; return; }
  if (S.tab === 'announce') { mn.innerHTML = await announceHtml(); mn.onclick = onClick; return; }
  mn.innerHTML = ({users: usersHtml, banned: bannedHtml, channels: channelsHtml, groups: groupsHtml, reports: reportsHtml, search: searchHtml, support: supportHtml, admins: adminsHtml, maint: maintHtml, export: exportHtml})[S.tab]();
  const s = $('#q'); if (s) { s.oninput = () => { S.q = s.value; const pos = s.selectionStart; const l = $('#lst'); l.innerHTML = listOnly(); }; }
  mn.onclick = onClick;
}
const listOnly = () => ({users: usersList, banned: bannedList, channels: channelsList, groups: groupsList, reports: reportsList, search: searchList})[S.tab]();
const sw = (act, id, on, label) => `<span class="sw ${act.includes("danger") ? "danger " : ""}${on ? 'on' : ''}" data-act="${act.split(' ')[0]}" data-id="${esc(id)}" data-on="${on ? 1 : 0}"><i></i>${label}</span>`;
const matches = (...f) => { const q = S.q.trim().toLowerCase(); return !q || f.some((x) => String(x || '').toLowerCase().includes(q)); };

function statsHtml() {
  const s = S.stats; const c = (i, v, l, x) => `<div class="stat ${x || ''}"><div class="i">${i}</div><div class="v">${v}</div><div class="l">${l}</div></div>`;
  return `<div class="top"><h2>الإحصاءات</h2></div><div class="grid">
  ${c('\u263A', s.users, 'إجمالي المستخدمين')}${c('+', s.today, 'مستخدمون جدد اليوم')}${c('\u25CF', s.active, 'نشطون خلال 24 ساعة')}${c('\u26D4', s.banned, 'محظورون')}
  ${c(BADGE, s.badges, 'حسابات موثّقة')}${c('\u2756', s.channels, 'القنوات')}${c(BADGE, s.verified, 'قنوات موثّقة')}${c('\u2630', s.groups, 'المجموعات')}
  ${c('\u2691', s.reports, 'بلاغات مفتوحة')}${c('\u270E', s.posts + (s.fail ? '+' : ''), 'منشورات القنوات اليوم')}
  ${c('\u2709', '\u2014', 'رسائل المحادثات والمجموعات اليوم (غير متاحة: لا تُقرأ محتويات الرسائل الخاصة)', 'na')}</div>
  <p class="note">"اليوم" يُحسب من منتصف الليل حسب توقيت جهازك. الأرقام تُحسب وقت فتح الصفحة، استخدم "تحديث البيانات" لإعادة الحساب.</p>`;
}
function usersList(onlyBanned) {
  const arr = Object.keys(S.users).map((id) => [id, S.users[id]]).filter(([id, u]) => (!onlyBanned || u.banned === true) && matches(u.name, u.username, id)).sort((a, b) => (b[1].createdAt || 0) - (a[1].createdAt || 0));
  if (!arr.length) return '<div class="empty">لا يوجد مستخدمون مطابقون</div>';
  return arr.map(([id, u]) => `<div class="row ${S.hl === id ? 'hl' : ''}" id="r-${esc(id)}"><div class="av">${esc((u.name || u.username || '?').trim().slice(0, 1))}</div>
  <div class="info"><div class="nm">${esc(u.deleted ? '(بيانات محذوفة)' : u.name || '(بلا اسم)')}${S.badges[id] ? BADGE : ''}${u.banned ? '<span class="tag bad">محظور</span>' : ''}</div>
  <div class="meta">@${esc(u.username || '-')} \u00B7 انضم ${fmt(u.createdAt)} \u00B7 آخر ظهور ${fmt(u.lastSeen)}</div><div class="meta" dir="ltr" style="text-align:right">${esc(id)}</div></div>
  <div class="acts">${sw('badge', id, !!S.badges[id], 'شارة التوثيق')}${sw('ban danger', id, u.banned === true, 'حظر')}<button class="btn bad sm" data-act="deluser" data-id="${esc(id)}">حذف البيانات</button></div></div>`).join('');
}
function usersHtml() { return `<div class="top"><h2>المستخدمون <span class="mini">(${Object.keys(S.users).length})</span></h2><input class="search" id="q" placeholder="ابحث بالاسم أو اسم المستخدم أو المعرّف" value="${esc(S.q)}"></div><div class="list" id="lst">${usersList()}</div>`; }
function channelsList() {
  if (S.posts) return postsHtml();
  const arr = Object.keys(S.channels).map((id) => [id, S.channels[id]]).filter(([id, c]) => matches(c.name, nameOf(c.owner), id)).sort((a, b) => (b[1].postAt || 0) - (a[1].postAt || 0));
  if (!arr.length) return '<div class="empty">لا توجد قنوات</div>';
  return arr.map(([id, c]) => `<div class="row ${S.hl === id ? 'hl' : ''}"><div class="av sq">${esc((c.name || '?').trim().slice(0, 1))}</div>
  <div class="info"><div class="nm">${esc(c.name)}${c.verified ? BADGE : ''}${c.official ? '<span class="tag acc">رسمية</span>' : ''}</div>
  <div class="meta">المالك: ${esc(nameOf(c.owner))} \u00B7 أُنشئت ${fmt(c.createdAt)} \u00B7 آخر منشور ${fmt(c.postAt)}</div></div>
  <div class="acts">${sw('chver', id, c.verified === true, 'توثيق القناة')}${sw('chof', id, c.official === true, 'رسمية')}<button class="btn ghost sm" data-act="posts" data-id="${esc(id)}">المنشورات</button><button class="btn bad sm" data-act="delch" data-id="${esc(id)}">حذف</button></div></div>`).join('');
}
function postsHtml() {
  const p = S.posts; const ids = Object.keys(p.data || {}).sort((a, b) => (p.data[b].at || 0) - (p.data[a].at || 0));
  return `<div class="row"><div class="info"><div class="nm">منشورات: ${esc((S.channels[p.cid] || {}).name)}</div><div class="meta">آخر 100 منشور</div></div><button class="btn ghost sm" data-act="back">رجوع</button></div>` +
    (ids.length ? ids.map((k) => { const m = p.data[k]; return `<div class="post"><div class="tx">${esc(m.text || (m.img ? '[صورة]' : m.aud ? '[رسالة صوتية]' : m.file ? '[ملف]' : '[محتوى]'))}<div class="mini">${fmt(m.at)}</div></div><button class="btn bad sm" data-act="delpost" data-id="${esc(k)}">حذف</button></div>`; }).join('') : '<div class="empty">لا توجد منشورات</div>');
}
function channelsHtml() { return `<div class="top"><h2>القنوات <span class="mini">(${Object.keys(S.channels).length})</span></h2><input class="search" id="q" placeholder="ابحث باسم القناة أو المالك" value="${esc(S.q)}"></div><div class="list" id="lst">${channelsList()}</div>`; }
function groupsList() {
  const arr = Object.keys(S.groups).map((id) => [id, S.groups[id]]).filter(([id, g]) => matches(g.name, nameOf(g.owner), id)).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
  if (!arr.length) return '<div class="empty">لا توجد مجموعات</div>';
  return arr.map(([id, g]) => `<div class="row ${S.hl === id ? 'hl' : ''}"><div class="av sq">${esc((g.name || '?').trim().slice(0, 1))}</div>
  <div class="info"><div class="nm">${esc(g.name)}<span class="tag acc">${Object.keys(S.members[id] || {}).length} عضو</span></div>
  <div class="meta">المالك: ${esc(nameOf(g.owner))} \u00B7 أُنشئت ${fmt(g.createdAt)} \u00B7 آخر نشاط ${fmt(g.at)}</div></div>
  <div class="acts"><button class="btn bad sm" data-act="delgr" data-id="${esc(id)}">حذف المجموعة</button></div></div>`).join('');
}
function groupsHtml() { return `<div class="top"><h2>المجموعات <span class="mini">(${Object.keys(S.groups).length})</span></h2><input class="search" id="q" placeholder="ابحث باسم المجموعة أو المالك" value="${esc(S.q)}"></div><div class="list" id="lst">${groupsList()}</div><p class="note">محتوى رسائل المجموعات لا يظهر هنا عمداً (خصوصية). يمكنك حذف المجموعة كاملة فقط.</p>`; }
const TYPE = {user: 'مستخدم', channel: 'قناة', group: 'مجموعة'};
function reportsList() {
  const arr = Object.keys(S.reports).map((id) => [id, S.reports[id]]).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
  if (!arr.length) return '<div class="empty">لا توجد بلاغات. كل شيء هادئ.</div>';
  return arr.map(([id, r]) => {
    const [col, eid] = String(r.ref || '').split('/'); const ent = ({users: S.users, channels: S.channels, groups: S.groups})[col] || {}; const e = ent[eid];
    const nm = e ? (e.name || e.username || eid) : '(غير موجود، ربما حُذف)';
    const acts = col === 'users' ? `<button class="btn ghost sm" data-act="goto" data-id="${esc(r.ref)}">عرض</button>${e && !e.banned ? `<button class="btn bad sm" data-act="rban" data-id="${esc(eid)}">حظر</button>` : ''}`
      : col === 'channels' ? `<button class="btn ghost sm" data-act="goto" data-id="${esc(r.ref)}">عرض</button>${e ? `<button class="btn bad sm" data-act="delch" data-id="${esc(eid)}">حذف القناة</button>` : ''}`
      : col === 'groups' ? `${e ? `<button class="btn bad sm" data-act="delgr" data-id="${esc(eid)}">حذف المجموعة</button>` : ''}` : '';
    return `<div class="row"><div class="av">\u2691</div><div class="info"><div class="nm"><span class="tag warn">${esc(TYPE[r.type] || r.type)}</span>${esc(nm)}</div>
    <div class="meta">المُبلِّغ: ${esc(nameOf(r.by))} \u00B7 ${fmt(r.at)}${r.text ? ' \u00B7 ' + esc(r.text) : ''}</div></div><div class="acts">${acts}<button class="btn ok sm" data-act="dismiss" data-id="${esc(id)}">تمت المعالجة</button></div></div>`;
  }).join('');
}
function reportsHtml() { return `<div class="top"><h2>البلاغات <span class="mini">(${Object.keys(S.reports).length})</span></h2></div><div class="list" id="lst">${reportsList()}</div><p class="note">"تمت المعالجة" تحذف البلاغ من القائمة. البلاغات لا تحمل رابط رسالة بعينها، لذلك الحذف يتم على مستوى المستخدم أو القناة أو المجموعة.</p>`; }


function bannedList() { const h = usersList(true); return h.includes('class="row') ? h : '<div class="empty">لا يوجد محظورون</div>'; }
function bannedHtml() { const n = Object.values(S.users).filter((u) => u.banned === true).length; return `<div class="top"><h2>المحظورون <span class="mini">(${n})</span></h2><input class="search" id="q" placeholder="ابحث في المحظورين" value="${esc(S.q)}"></div><div class="list" id="lst">${bannedList()}</div>`; }
function searchList() {
  if (!S.q.trim()) return '<div class="empty">اكتب للبحث في المستخدمين والقنوات والمجموعات</div>';
  const out = [];
  Object.keys(S.users).forEach((id) => { const u = S.users[id]; if (matches(u.name, u.username, id)) out.push(`<div class="row"><div class="av">${esc((u.name || u.username || '?').slice(0, 1))}</div><div class="info"><div class="nm">${esc(u.name || '(بلا اسم)')}${S.badges[id] ? BADGE : ''}${u.banned ? '<span class="tag bad">محظور</span>' : ''}<span class="tag acc">مستخدم</span></div><div class="meta">@${esc(u.username || '-')} \u00B7 ${esc(id)}</div></div><button class="btn ghost sm" data-act="goto" data-id="users/${esc(id)}">فتح</button></div>`); });
  Object.keys(S.channels).forEach((id) => { const c = S.channels[id]; if (matches(c.name, id)) out.push(`<div class="row"><div class="av sq">${esc((c.name || '?').slice(0, 1))}</div><div class="info"><div class="nm">${esc(c.name)}${c.verified ? BADGE : ''}<span class="tag acc">قناة</span></div><div class="meta">المالك: ${esc(nameOf(c.owner))}</div></div><button class="btn ghost sm" data-act="goto" data-id="channels/${esc(id)}">فتح</button></div>`); });
  Object.keys(S.groups).forEach((id) => { const g = S.groups[id]; if (matches(g.name, id)) out.push(`<div class="row"><div class="av sq">${esc((g.name || '?').slice(0, 1))}</div><div class="info"><div class="nm">${esc(g.name)}<span class="tag acc">مجموعة</span></div><div class="meta">المالك: ${esc(nameOf(g.owner))}</div></div><button class="btn ghost sm" data-act="gotog" data-id="${esc(id)}">فتح</button></div>`); });
  return out.length ? out.join('') : '<div class="empty">لا نتائج</div>';
}
function searchHtml() { return `<div class="top"><h2>بحث شامل</h2><input class="search" id="q" style="max-width:420px" placeholder="اسم أو اسم مستخدم أو معرّف أو اسم قناة/مجموعة" value="${esc(S.q)}"></div><div class="list" id="lst">${searchList()}</div>`; }
const ago = (t) => { const m = Math.max(0, (Date.now() - t) / 6e4); return m < 60 ? Math.round(m) + ' دقيقة' : m < 1440 ? Math.round(m / 60) + ' ساعة' : Math.round(m / 1440) + ' يوم'; };
function supportHtml() {
  if (S.th) {
    const t = S.th, ids = Object.keys(t.data || {}).sort((a, b) => (t.data[a].at || 0) - (t.data[b].at || 0));
    return `<div class="top"><h2>محادثة دعم: ${esc(nameOf(t.uid))}</h2><button class="btn ghost sm" data-act="supback">رجوع</button></div>
    <div class="list">${ids.map((k) => { const m = t.data[k], mine = m.from !== t.uid; return `<div class="post" style="${mine ? 'border-color:var(--acc)' : ''}"><div class="tx"><b>${mine ? 'الإدارة' : esc(nameOf(t.uid))}</b>: ${esc(m.text || (m.img ? '[صورة]' : m.aud ? '[رسالة صوتية]' : m.file ? '[ملف]' : ''))}<div class="mini">${fmt(m.at)}</div></div></div>`; }).join('') || '<div class="empty">لا رسائل</div>'}</div>
    <label>ردّ</label><textarea id="rep" style="direction:rtl;text-align:right;font-size:15px" placeholder="اكتب الرد..."></textarea>
    <div class="acts" style="margin-top:10px"><button class="btn" data-act="supsend">إرسال الرد</button><button class="btn ghost" data-act="supclose">إغلاق التذكرة (حذف المحادثة)</button></div>`;
  }
  const arr = Object.keys(S.inbox || {}).map((id) => [id, S.inbox[id]]).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
  return `<div class="top"><h2>الدعم <span class="mini">(${arr.length})</span></h2></div><div class="list">` + (arr.length ? arr.map(([id, m]) => `<div class="row"><div class="av">${esc(nameOf(id).slice(0, 1))}</div><div class="info"><div class="nm">${esc(nameOf(id))}</div><div class="meta">${esc((m.last || '').slice(0, 120))} \u00B7 قبل ${ago(m.at)}</div></div><button class="btn sm" data-act="supopen" data-id="${esc(id)}">فتح</button></div>`).join('') : '<div class="empty">لا توجد رسائل دعم</div>') + '</div>';
}
function maintHtml() {
  const m = S.maint || {}, on = m.on === true;
  return `<div class="top"><h2>وضع الصيانة</h2></div><div class="box" style="max-width:640px;margin:0">
  <div class="nm" style="font-size:18px">الحالة الآن: ${on ? '<span class="tag bad">مفعّل: التطبيق متوقف للمستخدمين</span>' : '<span class="tag ok">متوقف: التطبيق يعمل</span>'}</div>
  ${on ? `<div class="meta" style="margin-top:6px">آخر تفعيل: ${fmt(m.at)}</div>` : ''}
  <label>رسالة تظهر للمستخدمين (سبب الصيانة)</label><textarea id="mmsg" style="direction:rtl;text-align:right;font-size:15px;min-height:110px" maxlength="500" placeholder="مثال: نقوم بتحديث الخوادم، نعود خلال ساعة.">${esc(m.msg || '')}</textarea>
  <div class="acts" style="margin-top:14px">${on ? '<button class="btn ok" data-act="maintoff">إيقاف الصيانة وفتح التطبيق</button><button class="btn ghost" data-act="maintsave">حفظ الرسالة فقط</button>' : '<button class="btn bad" data-act="mainton">تفعيل وضع الصيانة</button>'}</div>
  <p class="note">عند التفعيل تظهر شاشة الصيانة فوراً لكل من يستخدم التطبيق ولا يستطيعون تجاوزها. حسابات المشرفين مستثناة لتتمكن من الاختبار. يتحدّث تلقائياً دون إعادة تشغيل التطبيق (يتطلب الإصدار 1.0.25 أو أحدث).</p></div>`;
}
function adminsHtml() {
  const ids = Object.keys(S.admins || {}).filter((k) => S.admins[k] === true);
  return `<div class="top"><h2>المشرفون <span class="mini">(${ids.length})</span></h2></div><div class="list">` + ids.map((id) => `<div class="row"><div class="av">${esc(nameOf(id).slice(0, 1))}</div><div class="info"><div class="nm">${esc(nameOf(id))}${id === ME ? '<span class="tag ok">أنت</span>' : ''}${S.badges[id] ? BADGE : ''}</div><div class="meta">@${esc((S.users[id] || {}).username || '-')}</div><div class="meta" dir="ltr" style="text-align:right">${esc(id)}</div></div><button class="btn ghost sm" data-act="copy" data-id="${esc(id)}">نسخ المعرّف</button></div>`).join('') + `</div>
  <p class="note">قائمة المشرفين للعرض فقط. لإضافة أو إزالة مشرف: Firebase Console > Realtime Database > عقدة admins > أضف المعرّف (uid) بقيمة true أو احذفه. التعديل من هنا غير مسموح عمداً لحماية الحساب.</p>`;
}
async function growthHtml() {
  const days = 14, t0 = new Date(); t0.setHours(0, 0, 0, 0); const base = t0.getTime(), D = 864e5;
  const cnt = new Array(days).fill(0), act = new Array(days).fill(0);
  Object.values(S.users).forEach((u) => { const i = days - 1 - Math.floor((base + D - (u.createdAt || 0)) / D); if (i >= 0 && i < days && u.createdAt) cnt[i]++; const j = days - 1 - Math.floor((base + D - (u.lastSeen || 0)) / D); if (j >= 0 && j < days && u.lastSeen) act[j]++; });
  const mx = Math.max(1, ...cnt), mx2 = Math.max(1, ...act);
  const bars = (arr, m) => `<div style="display:flex;gap:6px;align-items:flex-end;height:140px;direction:ltr">${arr.map((v, i) => `<div style="flex:1;text-align:center"><div class="mini">${v}</div><div style="height:${Math.max(3, v / m * 100)}px;background:linear-gradient(180deg,var(--acc),var(--acc2));border-radius:6px 6px 2px 2px"></div><div class="mini" style="margin-top:4px">${new Date(base - (days - 1 - i) * D).getDate()}</div></div>`).join('')}</div>`;
  const top = [];
  for (const id of Object.keys(S.channels)) { const v = await B.get('chanSubs/' + id).catch(() => null); top.push([S.channels[id].name, v ? Object.keys(v).length : 0]); }
  top.sort((a, b) => b[1] - a[1]);
  const tg = Object.keys(S.groups).map((g) => [S.groups[g].name, Object.keys(S.members[g] || {}).length]).sort((a, b) => b[1] - a[1]);
  const lst = (a, u) => a.slice(0, 5).map(([n, v]) => `<div class="row" style="padding:8px 12px"><div class="info nm">${esc(n)}</div><span class="tag acc">${v} ${u}</span></div>`).join('') || '<div class="empty">لا شيء</div>';
  return `<div class="top"><h2>النمو والنشاط</h2></div><div class="stat" style="margin-bottom:14px"><h3>تسجيلات جديدة (آخر 14 يوماً)</h3>${bars(cnt, mx)}</div><div class="stat" style="margin-bottom:14px"><h3>مستخدمون ظهروا (حسب آخر ظهور)</h3>${bars(act, mx2)}<p class="mini">يُحسب من آخر ظهور فقط، لذلك من ظهر مرة أخرى ينتقل إلى يومه الأحدث.</p></div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))"><div><h3>أكبر القنوات</h3><div class="list">${lst(top, 'مشترك')}</div></div><div><h3>أكبر المجموعات</h3><div class="list">${lst(tg, 'عضو')}</div></div></div>`;
}
async function announceHtml() {
  const mine = Object.keys(S.channels).filter((id) => S.channels[id].owner === ME);
  if (!mine.length) return `<div class="top"><h2>إعلان للجميع</h2></div><div class="empty">حسابك لا يملك أي قناة. الإعلان يُنشر كمنشور في قناة تملكها (مثل القناة الرسمية التي يشترك فيها الجميع). أنشئ القناة الرسمية من التطبيق بحساب المشرف أولاً.</div>`;
  const sel = S.ann || (mine.includes('official') ? 'official' : mine[0]);
  const posts = (await B.get('chanPosts/' + sel).catch(() => null)) || {}; const ids = Object.keys(posts).sort((a, b) => (posts[b].at || 0) - (posts[a].at || 0)).slice(0, 8);
  return `<div class="top"><h2>إعلان للجميع</h2></div><div class="box" style="max-width:640px;margin:0">
  <label>القناة</label><select id="annc">${mine.map((id) => `<option value="${esc(id)}" ${id === sel ? 'selected' : ''}>${esc(S.channels[id].name)}${S.channels[id].official ? ' (رسمية)' : ''}</option>`).join('')}</select>
  <label>نص الإعلان</label><textarea id="annt" style="direction:rtl;text-align:right;font-size:15px;min-height:120px" placeholder="اكتب الإعلان..."></textarea>
  <button class="btn full" data-act="annsend">نشر الإعلان</button><p class="note">يظهر كمنشور في القناة لكل مشتركيها، والمشتركون يصلهم كأي منشور. القناة الرسمية يشترك فيها كل مستخدم جديد تلقائياً.</p></div>
  <h3 style="margin-top:22px">آخر الإعلانات في هذه القناة</h3><div class="list">${ids.map((k) => `<div class="post"><div class="tx">${esc(posts[k].text || '[محتوى]')}<div class="mini">${fmt(posts[k].at)}</div></div><button class="btn bad sm" data-act="annpdel" data-id="${esc(k)}">حذف</button></div>`).join('') || '<div class="empty">لا توجد منشورات</div>'}</div>`;
}
function exportHtml() {
  const b = (id, t, d) => `<div class="row"><div class="info"><div class="nm">${t}</div><div class="meta">${d}</div></div><button class="btn sm" data-act="export" data-id="${id}">تنزيل</button></div>`;
  return `<div class="top"><h2>تصدير البيانات</h2></div><div class="list">
  ${b('users', 'المستخدمون (CSV)', 'الاسم، اسم المستخدم، المعرّف، تاريخ الانضمام، آخر ظهور، موثّق، محظور')}
  ${b('channels', 'القنوات (CSV)', 'الاسم، المالك، موثّقة، رسمية، تاريخ الإنشاء')}
  ${b('groups', 'المجموعات (CSV)', 'الاسم، المالك، عدد الأعضاء، تاريخ الإنشاء')}
  ${b('reports', 'البلاغات (JSON)', 'كل البلاغات المفتوحة')}
  ${b('all', 'نسخة كاملة (JSON)', 'المستخدمون والقنوات والمجموعات والبلاغات والشارات بدون أي رسائل')}</div>
  <p class="note">التصدير يتم داخل متصفحك فقط، لا شيء يُرفع لأي مكان. لا تتضمن الملفات محتوى أي رسائل.</p>`;
}
function download(name, text, mime) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + text], {type: mime + ';charset=utf-8'})); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
const csv = (rows) => rows.map((r) => r.map((v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"').join(',')).join('\r\n');
const iso = (t) => (t ? new Date(t).toISOString() : '');
function doExport(k) {
  const d = new Date().toISOString().slice(0, 10);
  if (k === 'users') download('wansa-users-' + d + '.csv', csv([['name', 'username', 'uid', 'createdAt', 'lastSeen', 'verified', 'banned']].concat(Object.keys(S.users).map((id) => { const u = S.users[id]; return [u.name, u.username, id, iso(u.createdAt), iso(u.lastSeen), S.badges[id] ? 'yes' : '', u.banned ? 'yes' : '']; }))), 'text/csv');
  else if (k === 'channels') download('wansa-channels-' + d + '.csv', csv([['name', 'id', 'owner', 'verified', 'official', 'createdAt']].concat(Object.keys(S.channels).map((id) => { const c = S.channels[id]; return [c.name, id, nameOf(c.owner), c.verified ? 'yes' : '', c.official ? 'yes' : '', iso(c.createdAt)]; }))), 'text/csv');
  else if (k === 'groups') download('wansa-groups-' + d + '.csv', csv([['name', 'id', 'owner', 'members', 'createdAt']].concat(Object.keys(S.groups).map((id) => { const g = S.groups[id]; return [g.name, id, nameOf(g.owner), Object.keys(S.members[id] || {}).length, iso(g.createdAt)]; }))), 'text/csv');
  else if (k === 'reports') download('wansa-reports-' + d + '.json', JSON.stringify(S.reports, null, 1), 'application/json');
  else download('wansa-backup-' + d + '.json', JSON.stringify({exportedAt: new Date().toISOString(), users: S.users, badges: S.badges, channels: S.channels, groups: S.groups, groupMembers: S.members, reports: S.reports}, null, 1), 'application/json');
}

// ---------- events ----------
async function onClick(ev) {
  const t = ev.target.closest('[data-act]'); if (!t || t.classList.contains('busy')) return;
  const act = t.dataset.act, id = t.dataset.id; t.classList.add('busy'); if (t.tagName === 'BUTTON') t.disabled = true;
  try {
    if (act === 'badge') { const on = t.dataset.on !== '1'; await setBadge(id, on); toast(on ? 'تم منح الشارة الزرقاء' : 'تمت إزالة الشارة'); }
    else if (act === 'ban') { const on = t.dataset.on !== '1'; if (on) { const a = await ask('حظر المستخدم', 'لن يستطيع ' + esc(nameOf(id)) + ' الدخول للتطبيق عند تسجيل الدخول التالي. يمكنك رفع الحظر لاحقاً.', 'حظر', true); if (!a) { return refresh(); } } await setBan(id, on); toast(on ? 'تم الحظر' : 'تم رفع الحظر'); }
    else if (act === 'rban') { const a = await ask('حظر المستخدم', 'حظر ' + esc(nameOf(id)) + '؟', 'حظر', true); if (a) { await setBan(id, true); toast('تم الحظر'); } }
    else if (act === 'deluser') {
      const a = await ask('حذف بيانات المستخدم', 'سيتم حذف ملفه واسم المستخدم والشارة والصورة وقوائم محادثاته ومجموعاته وقنواته. رسائله القديمة داخل محادثات الآخرين تبقى. حساب الدخول نفسه (Auth) لا يُحذف من هنا، ويُحذف من Firebase Console إن أردت.', 'حذف', true, '<label class="chk"><input type="checkbox" id="mx" checked> إبقاء علامة الحظر حتى لا يستطيع الدخول مجدداً (موصى به)</label>');
      if (a) { await delUser(id, a.ex); toast('تم حذف بيانات المستخدم'); }
    }
    else if (act === 'chver') { const on = t.dataset.on !== '1'; await setChanFlag(id, 'verified', on); toast(on ? 'تم توثيق القناة' : 'تمت إزالة التوثيق'); }
    else if (act === 'chof') { const on = t.dataset.on !== '1'; await setChanFlag(id, 'official', on); toast(on ? 'القناة الآن رسمية' : 'لم تعد القناة رسمية'); }
    else if (act === 'delch') { const a = await ask('حذف القناة', 'حذف القناة "' + esc((S.channels[id] || {}).name) + '" مع كل منشوراتها ووسائطها ومشتركيها. لا يمكن التراجع.', 'حذف نهائي', true); if (a) { await delChannel(id); toast('تم حذف القناة'); } }
    else if (act === 'delgr') { const a = await ask('حذف المجموعة', 'حذف المجموعة "' + esc((S.groups[id] || {}).name) + '" مع كل رسائلها ووسائطها وأعضائها. لا يمكن التراجع.', 'حذف نهائي', true); if (a) { await delGroup(id); toast('تم حذف المجموعة'); } }
    else if (act === 'posts') { const d = await B.get('chanPosts/' + id); S.posts = {cid: id, data: d || {}}; }
    else if (act === 'back') { S.posts = null; }
    else if (act === 'delpost') { const a = await ask('حذف المنشور', 'حذف هذا المنشور؟', 'حذف', true); if (a) { await B.remove('chanPosts/' + S.posts.cid + '/' + id); await B.remove('media/chan/' + S.posts.cid + '/' + id).catch(() => {}); delete S.posts.data[id]; toast('تم حذف المنشور'); } }
    else if (act === 'gotog') { S.tab = 'groups'; S.q = (S.groups[id] || {}).name || ''; await render(); return; }
    else if (act === 'copy') { try { await navigator.clipboard.writeText(id); toast('تم النسخ'); } catch (e) { toast(id); } }
    else if (act === 'export') { doExport(id); toast('تم التنزيل'); }
    else if (act === 'supopen') { S.th = {uid: id, data: (await B.get('supportMsgs/' + id)) || {}}; }
    else if (act === 'supback') { S.th = null; }
    else if (act === 'supsend') { const tx = ($('#rep') || {}).value || ''; if (!tx.trim()) { toast('اكتب الرد أولاً', true); } else { const now = Date.now(); const key = 'a' + now.toString(36) + Math.random().toString(36).slice(2, 6); await B.set('supportMsgs/' + S.th.uid + '/' + key, {from: ME, text: tx.trim(), at: now}); S.th.data[key] = {from: ME, text: tx.trim(), at: now}; toast('تم إرسال الرد'); } }
    else if (act === 'supclose') { const a = await ask('إغلاق التذكرة', 'حذف محادثة الدعم مع ' + esc(nameOf(S.th.uid)) + '؟', 'حذف', true); if (a) { await B.remove('supportInbox/' + S.th.uid); delete S.inbox[S.th.uid]; await B.remove('supportMsgs/' + S.th.uid).catch(() => {}); S.th = null; toast('تم إغلاق التذكرة'); } }
    else if (act === 'annsend') { const tx = ($('#annt') || {}).value || '', ch = ($('#annc') || {}).value; S.ann = ch; if (!tx.trim()) { toast('اكتب نص الإعلان', true); } else { const a = await ask('نشر الإعلان', 'سيُنشر في قناة "' + esc((S.channels[ch] || {}).name) + '" ويراه كل مشتركيها. متابعة؟', 'نشر'); if (a) { const now = Date.now(); const key = 'p' + now.toString(36) + Math.random().toString(36).slice(2, 6); await B.set('chanPosts/' + ch + '/' + key, {by: ME, text: tx.trim(), at: now}); await B.set('channels/' + ch + '/last', tx.trim().slice(0, 100)); await B.set('channels/' + ch + '/postAt', now); S.channels[ch].postAt = now; toast('تم نشر الإعلان'); } } }
    else if (act === 'annpdel') { const ch = ($('#annc') || {}).value; const a = await ask('حذف الإعلان', 'حذف هذا المنشور؟', 'حذف', true); if (a) { await B.remove('chanPosts/' + ch + '/' + id); toast('تم الحذف'); } }
    else if (act === 'mainton' || act === 'maintoff' || act === 'maintsave') {
      const msg = (($('#mmsg') || {}).value || '').trim().slice(0, 500);
      if (act === 'mainton') { const a = await ask('تفعيل وضع الصيانة', 'سيتوقف التطبيق لكل المستخدمين (عدا المشرفين) وتظهر لهم رسالتك. متابعة؟', 'تفعيل', true); if (!a) { return refresh(); } }
      const on = act !== 'maintoff'; const v = {on, msg, at: Date.now(), by: ME}; await B.set('config/maintenance', v); S.maint = v;
      toast(act === 'maintsave' ? 'تم حفظ الرسالة' : on ? 'تم تفعيل وضع الصيانة' : 'تم إيقاف وضع الصيانة');
    }
    else if (act === 'dismiss') { await B.remove('reports/' + id); delete S.reports[id]; toast('تمت معالجة البلاغ'); }
    else if (act === 'goto') { const [col, eid] = id.split('/'); S.tab = col === 'users' ? 'users' : 'channels'; S.hl = eid; S.q = ''; await render(); const el = document.getElementById('r-' + eid); if (el) el.scrollIntoView({block: 'center'}); return; }
  } catch (e) { toast('فشل التنفيذ: ' + errTxt(e), true); }
  S.stats = null; refresh();
}
function refresh() { render(); }

// ---------- boot ----------
async function boot() {
  $('#app').innerHTML = '<div class="center"><span class="spin"></span></div>';
  try {
    if (DEMO) { B = makeDemo(); ME = 'u1'; await loadAll(); if (P.get('tab')) S.tab = P.get('tab'); viewShell(); return; }
    let cfg = loadCfg(); if (EMU) cfg = {projectId: 'demo-wansa', apiKey: 'demo-key', databaseURL: 'https://demo-wansa-default-rtdb.firebaseio.com'};
    if (!cfg) { viewSetup(); return; }
    B = await makeFirebase(cfg); viewLogin();
  } catch (e) { viewSetup('تعذّر تحميل Firebase: ' + (e && e.message || e)); }
}
document.addEventListener('change', (e) => { if (e.target && e.target.id === 'annc') { S.ann = e.target.value; render(); } });
window.__wansa = {S, get B() { return B; }, render};
boot();
