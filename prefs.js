// Settings batch 1: search engine, cookies, DNT/GPC, languages, spellcheck, WebRTC, proxy, clear data, download folder.
const { dialog, shell } = require('electron');
const ENGINES = { brave: ['Brave', 'https://search.brave.com/search?q=%s'], ddg: ['DuckDuckGo', 'https://duckduckgo.com/?q=%s'], google: ['Google', 'https://www.google.com/search?q=%s'], bing: ['Bing', 'https://www.bing.com/search?q=%s'] };
function engine(S) {
  if (S.engine === 'custom' && typeof S.engineCustom === 'string' && /^https:\/\/[^\s]+%s[^\s]*$/.test(S.engineCustom)) return ['Custom', S.engineCustom];
  return (S.engineChosen && ENGINES[S.engine]) || ENGINES.google;
}
const searchURL = (S, q) => engine(S)[1].replace('%s', encodeURIComponent(q));
const site = h => { const p = String(h).split('.'); return p.length <= 2 ? h : (/^(co|com|org|net|gov|edu)$/.test(p[p.length - 2]) && p[p.length - 1].length === 2 ? p.slice(-3) : p.slice(-2)).join('.') };
function init(c) {
  const { session, ipcMain, app, getWin } = c;
  const S = () => c.getSet();
  const sessions = () => [session.fromPartition('persist:hafez'), session.fromPartition('incognito-hafez')];
  const langHdr = () => { const l = String(S().langs || '').split(',').map(x => x.trim()).filter(x => /^[a-zA-Z-]{2,10}$/.test(x)).slice(0, 5); return l.length ? l.map((x, i) => i ? `${x};q=${(1 - i * 0.1).toFixed(1)}` : x).join(',') : '' };
  for (const ses of sessions()) {
    ses.webRequest.onBeforeSendHeaders({ urls: ['http://*/*', 'https://*/*'] }, (d, cb) => {
      const h = d.requestHeaders, s = S();
      if (s.dnt) { h['DNT'] = '1'; h['Sec-GPC'] = '1' }
      const L = langHdr(); if (L) h['Accept-Language'] = L;
      if (s.cookies && s.cookies !== 'off' && d.resourceType !== 'mainFrame') {
        let top = ''; try { top = new URL(d.webContents ? d.webContents.getURL() : d.referrer).hostname } catch (e) { }
        let me = ''; try { me = new URL(d.url).hostname } catch (e) { }
        if ((top && site(top) !== site(me))) delete h['Cookie'];
      }
      cb({ requestHeaders: h });
    });
    ses.webRequest.onHeadersReceived({ urls: ['http://*/*', 'https://*/*'] }, (d, cb) => {
      const s = S(), h = d.responseHeaders || {};
      if (s.cookies && s.cookies !== 'off' && d.resourceType !== 'mainFrame') {
        let top = ''; try { top = new URL(d.webContents ? d.webContents.getURL() : d.referrer).hostname } catch (e) { }
        let me = ''; try { me = new URL(d.url).hostname } catch (e) { }
        if ((top && site(top) !== site(me))) for (const k of Object.keys(h)) if (k.toLowerCase() === 'set-cookie') delete h[k];
      }
      cb({ responseHeaders: h });
    });
  }
  function apply() {
    const s = S();
    for (const ses of sessions()) {
      try { ses.setSpellCheckerEnabled(s.spell !== false) } catch (e) { }
      try { const l = String(s.langs || 'en-US').split(',').map(x => x.trim()).filter(Boolean); ses.setSpellCheckerLanguages(l.filter(x => ses.availableSpellCheckerLanguages.includes(x))) } catch (e) { }
      try {
        const r = typeof s.proxy === 'string' && /^[\w.:,;=\/\-\[\]]{1,200}$/.test(s.proxy) ? s.proxy.trim() : '';
        ses.setProxy(r ? { mode: 'fixed_servers', proxyRules: r } : { mode: 'system' });
      } catch (e) { }
    }
  }
  const webrtc = wc => { try { wc.setWebRTCIPHandlingPolicy(S().webrtcSafe ? 'default_public_interface_only' : 'default') } catch (e) { } };
  const zoom = wc => { try { const z = +S().zoom || 100; if (z !== 100) wc.setZoomFactor(z / 100) } catch (e) { } };
  async function clear(range, what) {
    const ms = { h1: 3600e3, d1: 864e5, d7: 7 * 864e5, d28: 28 * 864e5, all: 0 }[range]; const since = ms ? Date.now() - ms : 0;
    what = what || {};
    for (const ses of sessions()) {
      const st = []; if (what.cookies) st.push('cookies', 'localstorage', 'indexdb', 'serviceworkers', 'cachestorage');
      if (st.length) { try { await ses.clearStorageData({ storages: st }) } catch (e) { } }
      if (what.cache) { try { await ses.clearCache() } catch (e) { } }
    }
    if (what.history && c.clearHistory) c.clearHistory(since);
    if (what.downloads && c.clearDownloads) c.clearDownloads();
    return true;
  }
  ipcMain.handle('clear-data', (e, range, what) => clear(String(range), typeof what === 'object' && what ? what : {}));
  ipcMain.handle('pick-dir', async () => { const r = await dialog.showOpenDialog(getWin(), { properties: ['openDirectory', 'createDirectory'] }); return r.canceled ? '' : r.filePaths[0] });
  ipcMain.handle('engine-name', () => engine(S())[0]);
  app.on('before-quit', () => { if (S().clearExit) { clear('all', { cookies: true, cache: true, history: true, downloads: true }) } });
  return { apply, webrtc, zoom, searchURL: q => searchURL(S(), q), clear };
}
module.exports = { init, searchURL, engine };
