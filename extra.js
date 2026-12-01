// Extra features: history, downloads, ad block, private session, find in page,
// load/cert error pages, Firefox/Chrome imports, CSV password vault.
const fs = require('fs'), path = require('path');
const { WebContentsView, shell, clipboard, safeStorage, dialog, nativeImage } = require('electron');

module.exports = function (c) {
  const { app, session, ipcMain, getWin, tabs, active, TOP, E } = c;
  const U = () => app.getPath('userData');
  const rd = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(U(), f), 'utf8')) } catch (e) { return d } };
  const wr = (f, v) => { try { fs.writeFileSync(path.join(U(), f), JSON.stringify(v)) } catch (e) { } };
  const PRIV = 'incognito-hafez', PERSIST = 'persist:hafez';

  // ---------- ad block (small built-in host list, not EasyList) ----------
  const AD = ['doubleclick.net', 'googlesyndication.com', 'googleadservices.com', 'google-analytics.com', 'adservice.google.com', 'adnxs.com', 'taboola.com', 'outbrain.com', 'criteo.com', 'criteo.net', 'pubmatic.com', 'rubiconproject.com', 'openx.net', 'adsrvr.org', 'scorecardresearch.com', 'quantserve.com', 'moatads.com', 'amazon-adsystem.com', 'hotjar.com', 'advertising.com', '2mdn.net', 'adform.net', 'smartadserver.com', 'casalemedia.com', 'media.net', 'zedo.com', 'teads.tv', 'sharethrough.com', 'adcolony.com', 'mgid.com', 'revcontent.com', 'popads.net', 'propellerads.com', 'exoclick.com', 'trafficjunky.net', 'adsterra.com', 'yieldmo.com', 'bidswitch.net', 'serving-sys.com', 'zemanta.com', 'contextweb.com', 'lijit.com', 'sovrn.com', 'tapad.com', 'bluekai.com', 'demdex.net', 'krxd.net', 'mathtag.com', 'turn.com', 'ads.yahoo.com'];
  let blocked = 0;
  const isAd = h => AD.some(d => h === d || h.endsWith('.' + d));
  const NOBLOCK = ['web.whatsapp.com', 'web.telegram.org', 'www.messenger.com'];

  // ---------- downloads ----------
  let DL = [], dlId = 0;
  const DANGER = /\.(exe|msi|bat|cmd|com|scr|ps1|vbs|vbe|js|jse|wsf|jar|lnk|reg|hta|dll|appimage|sh|run|rpm|deb|url|pif|cpl|msc|wsh|wsf|application|appref-ms|gadget|chm|msp|hta|ps1xml|psm1|scf|inf|docm|xlsm|pptm)$/i;
  function uniq(dir, name) {
    name = name.replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').slice(0, 150) || 'download';
    name = name.replace(/[. ]+$/, '').replace(/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i, '_$1$2') || 'download'; // Windows: no trailing dots/spaces, no reserved device names
    const ext = path.extname(name), base = name.slice(0, name.length - ext.length);
    let p = path.join(dir, name), n = 1;
    while (fs.existsSync(p)) p = path.join(dir, `${base} (${n++})${ext}`);
    return p;
  }
  function onDownload(isPriv) {
    return (e, item) => {
      const sd = c.getSet().dlDir; const dir = E('DL_DIR') || (sd && typeof sd === 'string' && fs.existsSync(sd) ? sd : app.getPath('downloads'));
      try { fs.mkdirSync(dir, { recursive: true }) } catch (x) { }
      const p = uniq(dir, item.getFilename());
      item.setSavePath(p);
      const rec = { id: ++dlId, name: path.basename(p), path: p, url: item.getURL(), total: item.getTotalBytes(), got: 0, state: 'progressing', priv: isPriv, ts: Date.now(), danger: DANGER.test(p) };
      DL.unshift(rec); DL = DL.slice(0, 200);
      rec._item = item;
      item.on('updated', () => { rec.got = item.getReceivedBytes(); rec.total = item.getTotalBytes(); rec.state = item.isPaused() ? 'paused' : 'progressing' });
      item.once('done', (ev, st) => { rec.state = st; rec.got = item.getReceivedBytes(); delete rec._item; saveDL() });
    };
  }
  const saveDL = () => wr('downloads.json', DL.filter(d => !d.priv && d.state !== 'progressing').map(({ _item, ...r }) => r));
  DL = rd('downloads.json', []).map(d => ({ ...d, state: d.state === 'completed' && !fs.existsSync(d.path) ? 'missing' : d.state }));
  dlId = DL.reduce((m, d) => Math.max(m, d.id || 0), 0);
  const safeDL = d => ({ id: d.id, name: d.name, url: d.url, total: d.total, got: d.got, state: d.state, danger: d.danger, ts: d.ts, priv: d.priv });
  ipcMain.handle('dl-get', () => DL.map(safeDL));
  const dlBy = id => DL.find(d => d.id === id);
  ipcMain.on('dl-open', (e, id) => { const d = dlBy(id); if (!d || d.state !== 'completed') return; if (d.danger) shell.showItemInFolder(d.path); else shell.openPath(d.path) });
  ipcMain.on('dl-show', (e, id) => { const d = dlBy(id); if (d && fs.existsSync(d.path)) shell.showItemInFolder(d.path) });
  ipcMain.on('dl-cancel', (e, id) => { const d = dlBy(id); if (d && d._item) d._item.cancel() });
  ipcMain.on('dl-clear', () => { DL = DL.filter(d => d.state === 'progressing'); saveDL() });

  // ---------- history ----------
  let H = rd('history.json', []), hT = null;
  const saveH = () => { clearTimeout(hT); hT = setTimeout(() => wr('history.json', H), 1500) };
  function addHist(u, t, ts) {
    if (!/^https?:/.test(u)) return;
    const last = H[0];
    if (last && last.u === u && (ts || Date.now()) - last.ts < 3000) return;
    H.unshift({ u, t: t || u, ts: ts || Date.now() });
    if (H.length > 5000) H.length = 5000;
    saveH();
  }
  ipcMain.handle('hist-get', (e, q) => {
    q = String(q || '').toLowerCase().slice(0, 100);
    const r = q ? H.filter(h => h.u.toLowerCase().includes(q) || (h.t || '').toLowerCase().includes(q)) : H;
    return { total: H.length, items: r.slice(0, 400) };
  });
  ipcMain.on('hist-del', (e, ts) => { H = H.filter(h => h.ts !== ts); saveH() });
  ipcMain.on('hist-clear', () => { H = []; saveH() });

  // ---------- session setup (both normal and private sessions) ----------
  const OK = ['web.whatsapp.com', 'web.telegram.org', 'www.messenger.com', 'messenger.com'];
  const allow = (perm, origin) => {
    if (perm === 'fullscreen' || perm === 'clipboard-sanitized-write') return true;
    if (perm === 'notifications' || perm === 'media') { const s = c.getSet(), m = perm === 'media' ? s.permMedia : s.permNotif; if (m === 'allow') return true; if (m === 'block') return false; try { return OK.includes(new URL(origin).hostname) } catch (e) { return false } }
    return false;
  };
  // per-site permission rules: { host: { notifications|media|geolocation: 'allow'|'block' } }
  let SITES = rd('sites.json', {}), sT = null;
  const saveSites = () => { clearTimeout(sT); sT = setTimeout(() => wr('sites.json', SITES), 300) };
  const KEY = { notifications: 'notifications', media: 'media', geolocation: 'geolocation' };
  const hostOf = o => { try { return new URL(o).hostname.slice(0, 253) } catch (x) { return '' } };
  function decide(perm, origin, isPriv, record) {
    const k = KEY[perm], h = hostOf(origin);
    if (k && h) { const r = SITES[h] && SITES[h][k]; if (r === 'allow') return true; if (r === 'block') return false }
    const d = allow(perm, origin);
    if (record && k && h && !isPriv) { (SITES[h] = SITES[h] || {})[k] = d ? 'allow' : 'block'; saveSites() }
    return d;
  }
  ipcMain.handle('sites-get', () => SITES);
  ipcMain.on('site-set', (e, h, k, v) => { if (typeof h !== 'string' || !KEY[k] || !['allow', 'block', ''].includes(v) || !h || h.length > 253) return; SITES[h] = SITES[h] || {}; if (v) SITES[h][k] = v; else delete SITES[h][k]; if (!Object.keys(SITES[h]).length) delete SITES[h]; saveSites() });
  ipcMain.on('site-del', (e, h) => { if (typeof h === 'string') { delete SITES[h]; saveSites() } });
  function setup(ses, isPriv) {
    ses.setPermissionRequestHandler((wc, perm, cb, det) => cb(decide(perm, (det && det.requestingUrl) || wc.getURL(), isPriv, true)));
    ses.setPermissionCheckHandler((wc, perm, origin) => decide(perm, origin || '', isPriv, false));
    ses.on('will-download', onDownload(isPriv));
    ses.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (d, cb) => {
      if (d.resourceType === 'mainFrame' && c.getSet().httpsOnly && d.url.startsWith('http://')) {
        let u; try { u = new URL(d.url) } catch (x) { return cb({}) }
        if (!/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/.test(u.hostname) && !u.hostname.endsWith('.local')) { u.protocol = 'https:'; if (E('TLOG')) fs.appendFileSync(E('TLOG'), 'HTTPS-UPGRADE ' + d.url + '\n'); return cb({ redirectURL: u.toString() }) }
      }
      if (c.getSet().adblock === false || d.resourceType === 'mainFrame') return cb({});
      let h = ''; try { h = new URL(d.url).hostname } catch (e) { return cb({}) }
      if (isAd(h) && !NOBLOCK.includes(h)) { blocked++; if (E('TLOG')) fs.appendFileSync(E('TLOG'), 'ADBLOCK ' + h + ' n=' + blocked + '\n'); return cb({ cancel: true }) }
      cb({});
    });
  }
  setup(session.fromPartition(PERSIST), false);
  setup(session.fromPartition(PRIV), true);
  ipcMain.handle('ab-count', () => blocked);
  function privSweep() {
    if (tabs().some(t => t.priv)) return;
    const s = session.fromPartition(PRIV);
    s.clearStorageData().catch(() => { }); s.clearCache().catch(() => { });
    DL = DL.filter(d => !d.priv);
  }

  // ---------- per-tab hooks: history + error pages ----------
  function attach(t) {
    const wc = t.view.webContents;
    wc.on('did-navigate', (e, u) => { if (!t.priv) addHist(u, wc.getTitle()) });
    wc.on('page-title-updated', (e, title) => { if (!t.priv && H[0] && H[0].u === wc.getURL()) { H[0].t = title; saveH() } });
    wc.on('did-fail-load', (e, code, desc, url, isMain) => {
      if (!isMain || code === -3) return;
      if (!/^https?:/.test(url)) return;
      const cert = code <= -200 && code >= -219 ? '1' : '';
      wc.loadFile(path.join(__dirname, 'error.html'), { query: { c: String(code), d: String(desc).slice(0, 80), u: url.slice(0, 500), cert } });
    });
  }

  // ---------- find in page ----------
  let fv = null;
  function findTarget() { const t = tabs()[active()]; return t && !t.view.webContents.isDestroyed() ? t.view.webContents : null }
  function findOpen() {
    const win = getWin(); if (!win) return;
    if (!fv) {
      fv = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'preload.js') } });
      fv.setBackgroundColor('#00000000');
      win.contentView.addChildView(fv);
      fv.webContents.loadFile(path.join(__dirname, 'find.html'));
    } else { win.contentView.removeChildView(fv); win.contentView.addChildView(fv) }
    findLayout(); fv.webContents.focus(); try { fv.webContents.send('find-focus') } catch (e) { }
  }
  function findLayout() { const win = getWin(); if (!fv || !win) return; const [w] = win.getContentSize(); fv.setBounds({ x: Math.max(0, w - 400), y: TOP + 8, width: 384, height: 54 }) }

  // ---- Screenshot: area / full page / visible part, then copy or save ----
  let sv = null, shotImg = null, shotCss = null;
  const svClose = () => { if (sv) { try { getWin().contentView.removeChildView(sv); sv.webContents.close() } catch (e) { } sv = null } shotImg = null };
  async function fullPage(wc) {
    const d = wc.debugger; let attached = false;
    try { d.attach('1.3'); attached = true } catch (e) { return null }
    try {
      const m = await d.sendCommand('Page.getLayoutMetrics'); const cs = m.cssContentSize || m.contentSize;
      const w = Math.ceil(cs.width), h = Math.min(Math.ceil(cs.height), 16000);
      const r = await d.sendCommand('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
      return nativeImage.createFromBuffer(Buffer.from(r.data, 'base64'));
    } catch (e) { return null } finally { if (attached) try { d.detach() } catch (e) { } }
  }
  ipcMain.on('shot-open', async () => {
    if (E('SHOT_LOG')) console.log('SHOT open');
    const win = getWin(), t = tabs()[active()]; const wc = findTarget(); if (!win || !wc || !t) return;
    if (sv) svClose();
    let img; try { img = await wc.capturePage() } catch (e) { return }
    if (E('SHOT_LOG')) console.log('SHOT captured', img.getSize());
    const b = t.view.getBounds(); shotImg = img; shotCss = { w: b.width, h: b.height };
    sv = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'preload.js') } });
    sv.setBackgroundColor('#00000000'); win.contentView.addChildView(sv); sv.setBounds(b);
    if (E('SHOT_LOG')) sv.webContents.on('console-message', (ev, l, m) => console.log('SHOTPAGE', m));
    await sv.webContents.loadFile(path.join(__dirname, 'shot.html'));
    sv.webContents.send('shot-init', { img: img.toDataURL(), w: b.width, h: b.height, lang: c.getSet().lang });
    sv.webContents.focus();
  });
  ipcMain.on('shot-mode', async (e, mode) => {
    if (!sv || mode !== 'full') return;
    const wc = findTarget(); const img = wc && await fullPage(wc);
    if (!sv || !img) { sv && sv.webContents.send('shot-init', { err: 1 }); return }
    shotImg = img; const s = img.getSize();
    sv.webContents.send('shot-init', { img: img.toDataURL(), w: s.width, h: s.height, full: true, lang: c.getSet().lang });
  });
  ipcMain.on('shot-do', async (e, action, rx, ry, rw, rh, base) => {
    const a = { action, base, rect: rw > 0 ? { x: rx, y: ry, w: rw, h: rh } : null };
    if (!sv || !shotImg || !a) return;
    let img = shotImg;
    if (a.rect) {
      const sz = img.getSize(), f = sz.width / (a.base || shotCss.w);
      const x = Math.max(0, Math.round(a.rect.x * f)), y = Math.max(0, Math.round(a.rect.y * f));
      const w = Math.min(sz.width - x, Math.round(a.rect.w * f)), h = Math.min(sz.height - y, Math.round(a.rect.h * f));
      if (w < 4 || h < 4) return; img = img.crop({ x, y, width: w, height: h });
    }
    const done = k => { try { sv && sv.webContents.send('shot-init', { done: k }) } catch (e) { } setTimeout(svClose, 900) };
    if (a.action === 'copy') { clipboard.writeImage(img); return done('sh_copied') }
    if (a.action === 'save') {
      const n = 'screenshot-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14) + '.png';
      let dest = E('SHOT_DIR') ? path.join(E('SHOT_DIR'), n) : null;
      if (!dest) { const r = await dialog.showSaveDialog(getWin(), { defaultPath: path.join(app.getPath('pictures'), n), filters: [{ name: 'PNG', extensions: ['png'] }] }); if (r.canceled || !r.filePath) return; dest = r.filePath }
      try { fs.writeFileSync(dest, img.toPNG()); done('sh_saved') } catch (err) { console.log('SHOT save err', err.message) }
    }
  });
  ipcMain.on('shot-close', svClose);
  function findClose() {
    const wc = findTarget(); if (wc) { try { wc.stopFindInPage('clearSelection') } catch (e) { } }
    if (fv) { try { getWin().contentView.removeChildView(fv); fv.webContents.close() } catch (e) { } fv = null }
  }
  ipcMain.on('find-q', (e, text, fwd, next) => {
    const wc = findTarget(); text = String(text || '').slice(0, 200);
    if (!wc) return; if (!text) { wc.stopFindInPage('clearSelection'); return }
    wc.removeAllListeners('found-in-page');
    wc.on('found-in-page', (ev, r) => { if (fv && !fv.webContents.isDestroyed()) fv.webContents.send('find-res', { a: r.activeMatchOrdinal, n: r.matches }) });
    wc.findInPage(text, { forward: fwd !== false, findNext: !!next });
  });
  ipcMain.on('find-close', findClose);

  // ---------- imports (Firefox / Chromium history, Firefox bookmarks) ----------
  function sqliteRows(file, sql) {
    const { DatabaseSync } = require('node:sqlite');
    const tmp = path.join(app.getPath('temp'), 'hb-' + Date.now() + path.basename(file));
    fs.copyFileSync(file, tmp);
    try { const db = new DatabaseSync(tmp, { readOnly: true }); const r = db.prepare(sql).all(); db.close(); return r } finally { try { fs.unlinkSync(tmp) } catch (e) { } }
  }
  function ffProfiles() {
    const roots = E('FF_TEST') ? [E('FF_TEST')] : [path.join(process.env.APPDATA || '', 'Mozilla/Firefox/Profiles'), path.join(require('os').homedir(), '.mozilla/firefox')];
    const out = [];
    for (const r of roots) { try { fs.readdirSync(r).forEach(d => { const f = path.join(r, d, 'places.sqlite'); if (fs.existsSync(f)) out.push(f) }) } catch (e) { } }
    return out;
  }
  function firefoxBookmarks() {
    const out = [];
    for (const f of ffProfiles()) {
      try {
        sqliteRows(f, "SELECT p.url AS url, b.title AS title, (SELECT f.title FROM moz_bookmarks f WHERE f.id=b.parent) AS folder FROM moz_bookmarks b JOIN moz_places p ON p.id=b.fk WHERE b.type=1 AND p.url LIKE 'http%'")
          .forEach(r => out.push({ url: r.url, title: r.title || r.url, folder: r.folder || '' }));
      } catch (e) { }
    }
    return out;
  }
  function importHistory() {
    let n = 0; const found = [];
    for (const f of ffProfiles()) {
      try { const rows = sqliteRows(f, "SELECT url, title, last_visit_date/1000 AS d FROM moz_places WHERE last_visit_date IS NOT NULL AND url LIKE 'http%' ORDER BY last_visit_date DESC LIMIT 3000"); rows.forEach(r => { H.push({ u: r.url, t: r.title || r.url, ts: Number(r.d) }); n++ }); found.push('Firefox: ' + rows.length) } catch (e) { found.push('Firefox: error ' + e.message.slice(0, 60)) }
    }
    const L = process.env.LOCALAPPDATA || '';
    const roots = E('BM_TEST') ? [[E('BM_TEST'), 'Test']] : [[path.join(L, 'Google/Chrome/User Data'), 'Chrome'], [path.join(L, 'Microsoft/Edge/User Data'), 'Edge'], [path.join(L, 'BraveSoftware/Brave-Browser/User Data'), 'Brave']];
    for (const [dir, name] of roots) {
      let profs = []; try { profs = fs.readdirSync(dir).filter(d => d === 'Default' || /^Profile \d+$/.test(d)) } catch (e) { }
      for (const p of profs) {
        const f = path.join(dir, p, 'History'); if (!fs.existsSync(f)) continue;
        try { const rows = sqliteRows(f, "SELECT url, title, last_visit_time/1000 - 11644473600000 AS d FROM urls WHERE url LIKE 'http%' ORDER BY last_visit_time DESC LIMIT 3000"); rows.forEach(r => { H.push({ u: r.url, t: r.title || r.url, ts: Number(r.d) }); n++ }); found.push(name + '/' + p + ': ' + rows.length) } catch (e) { found.push(name + '/' + p + ': error ' + e.message.slice(0, 60)) }
      }
    }
    const seen = new Set(); H = H.sort((a, b) => b.ts - a.ts).filter(h => { const k = h.u + '|' + Math.floor(h.ts / 60000); if (seen.has(k)) return false; seen.add(k); return true }).slice(0, 5000);
    saveH(); return { added: n, found };
  }
  ipcMain.handle('hist-import', () => importHistory());

  // ---------- passwords: CSV import into an OS-encrypted file. No autofill. ----------
  function parseCSV(s) {
    const rows = []; let r = [], f = '', q = false;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (q) { if (ch === '"') { if (s[i + 1] === '"') { f += '"'; i++ } else q = false } else f += ch }
      else if (ch === '"') q = true; else if (ch === ',') { r.push(f); f = '' }
      else if (ch === '\n') { r.push(f); rows.push(r); r = []; f = '' } else if (ch !== '\r') f += ch;
    }
    if (f || r.length) { r.push(f); rows.push(r) }
    return rows.filter(x => x.some(v => v));
  }
  let PW = null, lastCsv = null;
  const pwFile = () => path.join(U(), 'passwords.bin');
  const FAKE = () => !!E('PW_FAKE'); // dev-only: lets the code path run where no OS keyring exists
  const pwOk = () => { if (FAKE()) return true; try { return safeStorage.isEncryptionAvailable() } catch (e) { return false } };
  const enc = s => FAKE() ? Buffer.from(s) : safeStorage.encryptString(s), dec = b => FAKE() ? b.toString() : safeStorage.decryptString(b);
  function pwLoad() {
    if (PW) return PW;
    try { PW = JSON.parse(dec(fs.readFileSync(pwFile()))) } catch (e) { PW = [] }
    return PW;
  }
  function pwSave() { fs.writeFileSync(pwFile(), enc(JSON.stringify(PW))) }
  ipcMain.handle('pw-status', () => ({ ok: pwOk(), count: fs.existsSync(pwFile()) && pwOk() ? pwLoad().length : 0 }));
  ipcMain.handle('pw-get', () => pwOk() ? pwLoad().map(p => ({ id: p.id, site: p.site, user: p.user })) : []);
  ipcMain.handle('pw-import', async () => {
    if (!pwOk()) return { error: 'noenc' };
    let file = E('PW_TEST');
    if (!file) { const r = await dialog.showOpenDialog(getWin(), { title: 'Passwords CSV', filters: [{ name: 'CSV', extensions: ['csv'] }], properties: ['openFile'] }); if (r.canceled || !r.filePaths[0]) return { canceled: true }; file = r.filePaths[0] }
    let txt; try { const st = fs.statSync(file); if (st.size > 5e6) return { error: 'big' }; txt = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '') } catch (e) { return { error: 'read' } }
    const rows = parseCSV(txt); if (rows.length < 2) return { error: 'empty' };
    const hd = rows[0].map(x => x.trim().toLowerCase());
    const iu = hd.findIndex(x => x === 'url' || x === 'origin' || x === 'login_uri' || x === 'hostname'), in_ = hd.findIndex(x => x === 'username' || x === 'login_username' || x === 'user'), ip = hd.findIndex(x => x === 'password' || x === 'login_password'), inm = hd.indexOf('name');
    if (iu < 0 || in_ < 0 || ip < 0) return { error: 'format' };
    const list = pwLoad(); let added = 0;
    for (const r of rows.slice(1)) {
      const url = (r[iu] || '').trim(), user = r[in_] || '', pw = r[ip] || ''; if (!url || !pw) continue;
      let site = ''; try { site = new URL(/^https?:/.test(url) ? url : 'https://' + url).hostname } catch (e) { site = inm >= 0 ? r[inm] : url }
      if (list.some(p => p.site === site && p.user === user && p.pw === pw)) continue;
      list.push({ id: Date.now() * 1000 + added, site: site.slice(0, 200), user: user.slice(0, 200), pw: pw.slice(0, 500) }); added++;
    }
    pwSave(); lastCsv = file; return { added, rows: rows.length - 1, csv: path.basename(file) };
  });
  ipcMain.handle('pw-delcsv', () => { if (!lastCsv) return false; try { fs.unlinkSync(lastCsv); lastCsv = null; return true } catch (e) { return false } });
  let clipT = null;
  ipcMain.handle('pw-copy', (e, id) => { const p = pwOk() && pwLoad().find(x => x.id === id); if (!p) return false; clipboard.writeText(p.pw); clearTimeout(clipT); const v = p.pw; clipT = setTimeout(() => { if (clipboard.readText() === v) clipboard.clear() }, 30000); return true });
  ipcMain.on('pw-del', (e, id) => { if (!pwOk()) return; PW = pwLoad().filter(p => p.id !== id); pwSave() });
  ipcMain.on('pw-clear', () => { PW = []; try { fs.unlinkSync(pwFile()) } catch (e) { } });

  const clearHistory = since => { H = since ? H.filter(h => h.ts < since) : []; saveH() };
  const clearDownloads = () => { DL = DL.filter(d => d.state === 'progressing'); saveDL() };
  return { clearHistory, clearDownloads, attach, privSweep, findOpen, findLayout, findClose, firefoxBookmarks, PRIV, PERSIST, topFix() { const win = getWin(); if (fv && win) { win.contentView.removeChildView(fv); win.contentView.addChildView(fv) } } };
};
