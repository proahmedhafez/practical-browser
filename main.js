const {app,BrowserWindow,WebContentsView,ipcMain,session,dialog}=require('electron');
const E=k=>app.isPackaged?undefined:process.env[k]; // test hooks only exist in unpackaged dev runs

{const {ipcMain:IM}=require('electron'),{pathToFileURL}=require('url');const base=pathToFileURL(__dirname).href;
 const okS=e=>!e||!e.senderFrame||String(e.senderFrame.url||'').startsWith(base);
 const okA=(ch,a)=>{if(a.length>6)return false;for(const v of a){if(v==null||typeof v==='boolean')continue;if(typeof v==='number'){if(!Number.isFinite(v))return false;continue}if(typeof v==='string'){if(v.length>4096)return false;continue}if(ch==='setset'&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length<60&&Object.values(v).every(x=>x==null||['string','number','boolean'].includes(typeof x)))continue;return false}return true};
 for(const k of ['on','handle']){const o=IM[k].bind(IM);IM[k]=(ch,fn)=>o(ch,(e,...a)=>{if(!okS(e)||!okA(ch,a)){return k==='handle'?null:undefined}return fn(e,...a)})}}
const path=require('path');const fs=require('fs');
const INT={newtab:'newtab.html',settings:'settings.html',bookmarks:'bookmarks.html',history:'history.html',downloads:'downloads.html',passwords:'passwords.html'};
const DEF={theme:'system',blockPopups:false,httpsOnly:false,engine:'google',engineChosen:false,ntClock:true,ntDate:true,ntShortcuts:true,engineCustom:'',startup:'newtab',homeUrl:'',zoom:100,minFont:0,dnt:false,cookies:'off',permNotif:'messengers',permMedia:'messengers',autoplayBlock:false,dlDir:'',spell:true,langs:'',webrtcSafe:false,proxy:'',hwAccel:true,clearExit:false,clock:true,clockPos:'right',clock24:false,clockSeconds:false,showFs:true,showSplit:true,showNav:true,showGear:true,lang:'en',font:'plex',anim:true,motion:true,barOpacity:65,dockOpacity:70,dockAuto:true,adblock:true};
const BF=()=>path.join(app.getPath('userData'),'spaces.json');let SP=[],LAST='saved';
try{const j=JSON.parse(fs.readFileSync(BF(),'utf8'));SP=j.spaces||[];LAST=j.last||'saved'}catch(e){}
const COLS=['#3b82f6','#f59e0b','#10b981','#ec4899','#8b5cf6','#ef4444'];
function space(id,name){let s=SP.find(x=>x.id===id);if(!s&&name){s={id,name,color:COLS[SP.length%6],items:[]};SP.push(s)}return s}
space('saved','Saved');
const bmSave=()=>{try{fs.writeFileSync(BF(),JSON.stringify({spaces:SP,last:LAST}))}catch(e){}};
const inAny=u=>SP.some(s=>s.items.some(b=>b.url===u));
function walk(n,out,folder){if(!n)return;if(n.type==='url'&&/^https?:/.test(n.url))out.push({url:n.url,title:n.name||n.url,folder});(n.children||[]).forEach(c=>walk(c,out,n.name||folder))}
function importChromium(){const out=[];const found=[];const L=process.env.LOCALAPPDATA||'',R=process.env.APPDATA||'';
 const roots=E('BM_TEST')?[[E('BM_TEST'),'Test']]:[[path.join(L,'Google/Chrome/User Data'),'Chrome'],[path.join(L,'Microsoft/Edge/User Data'),'Edge'],[path.join(L,'BraveSoftware/Brave-Browser/User Data'),'Brave'],[path.join(L,'Chromium/User Data'),'Chromium']];
 for(const [dir,name] of roots){let profs=[];try{profs=fs.readdirSync(dir).filter(d=>d==='Default'||/^Profile \d+$/.test(d))}catch(e){}
  for(const p of profs){try{const j=JSON.parse(fs.readFileSync(path.join(dir,p,'Bookmarks'),'utf8'));const before=out.length;Object.values(j.roots||{}).forEach(r=>walk(r,out,''));found.push(name+'/'+p+': '+(out.length-before))}catch(e){}}}
 let added=0;const sp=space('imported','Imported');out.forEach(b=>{if(!inAny(b.url)){sp.items.push(b);added++}});bmSave();return {added,total:out.length,found}}
let SET=Object.assign({},DEF);const applyTheme=()=>{try{require('electron').nativeTheme.themeSource=['light','dark'].includes(SET.theme)?SET.theme:'system'}catch(e){}};const SF=()=>path.join(app.getPath('userData'),'settings.json');
try{Object.assign(SET,JSON.parse(fs.readFileSync(SF(),'utf8')))}catch(e){}applyTheme();if(SET.hwAccel===false)app.disableHardwareAcceleration();if(SET.autoplayBlock)app.commandLine.appendSwitch('autoplay-policy','document-user-activation-required');
const TOP=52,LEFT=0,DOCK=92;
const IDLE_MS=E('IDLE_MS')?+E('IDLE_MS'):10*60*1000;
let win,ui,dv,dexp=92,dshow=false,dw=700,tabs=[],active=-1,split=false;
const APPS=[['WhatsApp','https://web.whatsapp.com','#25D366','W'],['Telegram','https://web.telegram.org/k/','#2AABEE','T'],['Messenger','https://www.messenger.com','#A033FF','M'],['Facebook','https://www.facebook.com','#1877F2','f']];
let lastAct=-2,lastSplit=false,nudgeTok=0;function layout(){if(X)X.findLayout();setImmediate(()=>spLayout&&spLayout());const [w,h]=win.getContentSize();ui.setBounds({x:0,y:0,width:w,height:TOP});{const auto=SET.dockAuto!==false;if(auto&&!dshow&&dexp<=200)dv.setBounds({x:Math.round((w-600)/2),y:h-6,width:600,height:6});else{const full=dexp>=380,ww=full?w:Math.min(w,dw+80);dv.setBounds({x:Math.round((w-ww)/2),y:h-dexp,width:ww,height:dexp})}}
 tabs.forEach(t=>t.view.setVisible(false));
 const list=split&&active>=0?[tabs[active],tabs[(active+1)%tabs.length]].filter((t,i,a)=>t&&a.indexOf(t)===i):(active>=0?[tabs[active]].filter(Boolean):[]);
 list.forEach((t,i)=>{ensure(t);t.view.setVisible(true);const n=list.length,ww=Math.floor(w/n);t.view.setBounds({x:i*ww,y:0,width:ww-(n>1?4:0),height:h});});if(SET.motion!==false&&(lastAct!==active||lastSplit!==!!split)&&list.length){const L=list.map((t,i)=>[t.view,i*Math.floor(w/list.length),Math.floor(w/list.length)-(list.length>1?4:0)]),tok=++nudgeTok,t0=Date.now();const st=()=>{if(tok!==nudgeTok)return;const p=Math.min(1,(Date.now()-t0)/170),e=1-Math.pow(1-p,3),off=Math.round(28*(1-e)*(split?-1:1));try{L.forEach(([v,x,ww])=>v.setBounds({x:x+off,y:0,width:ww,height:h}))}catch(x){return}if(p<1)setTimeout(st,16)};st()}lastSplit=!!split;if(lastAct!==active&&tabs[active]&&!tabs[active].lazy){lastAct=active;const wf=tabs[active].view.webContents;setTimeout(()=>{try{win.webContents.focus();wf.focus();setTimeout(()=>log('focused? '+wf.isFocused()+' url='+wf.getURL().slice(-15)+' winfocused='+win.isFocused()),200)}catch(e){log('focuserr '+e)}},50)}}
function ensureActive(){const a=tabs[active];if(a)ensure(a)}

let sp=null,hv=null,X=null,P=null;
function spPush(){if(hv&&sp)hv.webContents.send('state',{panel:{open:sp.open,pinned:sp.pinned,icon:sp.icon,title:sp.title}})}
function spLayout(){if(!hv)return;if(!sp){hv.setVisible(false);return}const [w,h]=win.getContentSize();hv.setVisible(true);hv.setBounds({x:6,y:Math.round(h/2-80),width:56,height:164});
 if(sp.view){if(sp.open){sp.view.setVisible(true);if(!sp.tw)sp.view.setBounds({x:68,y:TOP+10,width:Math.min(430,w-100),height:h-TOP-DOCK-26})}else sp.view.setVisible(false)}}
function spMk(){const view=new WebContentsView({webPreferences:{partition:'persist:hafez'}});sp.view=view;const wc=view.webContents;
 wc.setUserAgent(`Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`);
 wc.on('page-favicon-updated',(e,f)=>{if(sp){sp.icon=f[0];spPush()}});wc.on('page-title-updated',(e,t)=>{if(sp){sp.title=t;spPush()}});
 wc.setWindowOpenHandler(({url})=>{open(url);return{action:'deny'}});
 win.contentView.addChildView(view);top();wc.loadURL(sp.url)}
function spTimer(){clearTimeout(sp.timer);if(!sp.pinned)sp.timer=setTimeout(()=>spHide(),+E('PANEL_MS')||15000)}
function spHide(){if(!sp)return;clearTimeout(sp.timer);if(sp.view&&SET.motion!==false&&!sp.closing&&!sp.view.webContents.isDestroyed()){const v=sp.view,sp0=sp,[w,h]=win.getContentSize(),W=Math.min(430,w-100),H=h-TOP-DOCK-26,t0=Date.now();sp0.closing=1;sp0.tw=1;const st=()=>{const p=Math.min(1,(Date.now()-t0)/170),e=p*p*p;try{v.setBounds({x:Math.round(68-(68+W)*e),y:TOP+10,width:W,height:H})}catch(x){}if(p<1&&!v.webContents.isDestroyed())setTimeout(st,16);else{sp0.closing=0;sp0.tw=0;spHide2()}};return st()}spHide2()}
function spHide2(){if(!sp)return;clearTimeout(sp.timer);if(sp.view){try{win.contentView.removeChildView(sp.view);sp.view.webContents.close()}catch(e){}sp.view=null}sp.open=false;spLayout();spPush()}
function spTween(){if(!sp||!sp.view||SET.motion===false||sp.tw)return;const v=sp.view,[w,h]=win.getContentSize(),W=Math.min(430,w-100),H=h-TOP-DOCK-26,t0=Date.now(),D=220;sp.tw=1;const ez=t=>{const c=1.4;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};const step=()=>{if(!sp||sp.view!==v||v.webContents.isDestroyed()){if(sp)sp.tw=0;return}const t=Math.min(1,(Date.now()-t0)/D),e=ez(t);try{v.setBounds({x:Math.round(-W+(68+W)*e),y:TOP+10,width:W,height:H})}catch(x){}if(t<1)setTimeout(step,16);else{sp.tw=0;spLayout()}};step()}
function spShow(){if(!sp)return;const fresh=!sp.view;if(!sp.view)spMk();sp.open=true;spTimer();spLayout();spPush();if(fresh)spTween()}
function spOpen(url){if(!/^https?:\/\//i.test(url))return;if(sp)spHide();if(!hv){hv=new WebContentsView({webPreferences:{preload:path.join(__dirname,'preload.js')}});hv.setBackgroundColor('#00000000');win.contentView.addChildView(hv);hv.webContents.loadFile('handle.html')}
 let host='';try{host=new URL(url).hostname}catch(e){}sp={url,pinned:false,open:false,icon:null,title:host};spShow();top()}
function top(){if(sp&&sp.view){win.contentView.removeChildView(sp.view);win.contentView.addChildView(sp.view)}if(hv){win.contentView.removeChildView(hv);win.contentView.addChildView(hv)}win.contentView.removeChildView(ui);win.contentView.addChildView(ui);win.contentView.removeChildView(dv);win.contentView.addChildView(dv);if(X)X.topFix()}
function push(){const st={tabs:tabs.map((t,i)=>({i,title:(t.discarded||t.lazy)?(t.title||t.url):(t.title=t.view.webContents.getTitle()||t.url),url:(t.discarded||t.lazy)?t.url:(t.view.webContents.getURL()||t.url),app:t.app,icon:t.icon,pinned:!!t.pinned,priv:!!t.priv})),active,split,apps:APPS,starred:!!(tabs[active]&&inAny(tabs[active].view.webContents.getURL()||tabs[active].url)),spaces:SP.map(s=>({id:s.id,name:s.name,color:s.color,items:s.items})),last:LAST};if(E('TLOG'))log('tabs '+JSON.stringify(st.tabs.map(t=>[t.i,(t.title||'').slice(0,12),t.pinned?'P':'',t.i===st.active?'*':''])));ui.webContents.send('state',st);dv.webContents.send('state',st);tabs.forEach(t=>{if(t.url==='bookmarks'&&!t.view.webContents.isDestroyed())t.view.webContents.send('state',st)});}
function keys(wc){wc.on('before-input-event',(e,i)=>{if(i.type==='keyDown')log('key '+i.key+' ctrl='+i.control+' src='+wc.getURL().slice(-20));if(i.type!=='keyDown'||!i.control)return;const k=i.key.toLowerCase();
 if(i.key==='F11'){}if(k==='p'){e.preventDefault();tabs[active]?.view.webContents.print()}else if(k==='='||k==='+'||k==='-'||k==='0'){e.preventDefault();const w=tabs[active]?.view.webContents;if(w){w.setZoomLevel(k==='0'?0:w.getZoomLevel()+(k==='-'?-0.5:0.5))}}else if(k==='r'||k==='f5'){e.preventDefault();tabs[active]?.view.webContents.reload()}else if(k==='d'){e.preventDefault();ipcMain.emit('bm-toggle')}else if(k==='b'&&i.shift){e.preventDefault();open('bookmarks')}else if(k===','){e.preventDefault();open('settings')}else if(k==='t'){e.preventDefault();open('newtab')}else if(k==='n'&&i.shift){e.preventDefault();open('newtab',null,false,true)}else if(k==='f'&&!i.shift){e.preventDefault();X&&X.findOpen()}else if(k==='h'){e.preventDefault();open('history')}else if(k==='j'){e.preventDefault();open('downloads')}else if(k==='w'&&active>=0){e.preventDefault();ipcMain.emit('close',{},active)}
 else if(k==='l'){e.preventDefault();ui.webContents.focus();ui.webContents.executeJavaScript("url.focus();url.select()")}
 else if(k==='tab'&&tabs.length){e.preventDefault();active=(active+(i.shift?-1:1)+tabs.length)%tabs.length;layout();push()}})}
function ensure(t){if(t.lazy||t.discarded){t.lazy=t.discarded=false;mkView(t);const w=t.view.webContents;if(INT[t.url])w.loadFile(INT[t.url]);else w.loadURL(t.url)}t.last=Date.now()}
const DEAD={setVisible(){},setBounds(){},webContents:new Proxy({},{get:(_,k)=>k==='isDestroyed'?()=>true:k==='isCurrentlyAudible'?()=>false:()=>''})};
function mkView(t){const url=t.url;const view=new WebContentsView({webPreferences:INT[url]?{preload:path.join(__dirname,'preload.js')}:{partition:t.priv?'incognito-hafez':'persist:hafez',minimumFontSize:Math.max(0,Math.min(40,+SET.minFont||0))}});if(P&&!INT[url]){P.webrtc(view.webContents);view.webContents.on('did-finish-load',()=>P.zoom(view.webContents))}
 t.view=view;keys(view.webContents);if(X)X.attach(t);view.webContents.on('page-favicon-updated',(e,f)=>{t.icon=f[0];push()});win.contentView.addChildView(view);
 view.webContents.setUserAgent(`Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`);
 if(INT[url])view.webContents.on('will-navigate',(e,u)=>{if(!u.startsWith('file://')){e.preventDefault();open(u,null,false,t.priv)}});
 view.webContents.setWindowOpenHandler(({url,disposition})=>{if(SET.blockPopups&&disposition==='new-window'&&t.app==null){log('POPUP blocked '+url.slice(0,60));return{action:'deny'}}open(url,null,false,t.priv);return{action:'deny'}});
 ['page-title-updated','did-navigate','did-navigate-in-page'].forEach(e=>view.webContents.on(e,push));if(ui&&dv)top();}
function killView(t){try{win.contentView.removeChildView(t.view);t.view.webContents.close()}catch(e){}t.view=DEAD}
function open(url,appIdx,lazy,priv){if(!INT[url]&&!/^https?:\/\//i.test(url))return;const t={view:DEAD,url,app:appIdx,icon:null,last:Date.now(),lazy:!!lazy,priv:!!priv};tabs.push(t);
 if(!lazy){mkView(t);if(INT[url])t.view.webContents.loadFile(INT[url]);else t.view.webContents.loadURL(url)}
 if(!lazy)active=tabs.length-1;ensureActive();top();layout();push();}
function sweep(){const vis=new Set(split&&active>=0?[tabs[active],tabs[(active+1)%tabs.length]]:[tabs[active]]);
 tabs.forEach(t=>{if(vis.has(t))t.last=Date.now();else if(!t.discarded&&!t.lazy&&!t.pinned&&!t.priv&&!INT[t.url]&&Date.now()-t.last>IDLE_MS&&!t.view.webContents.isCurrentlyAudible()){t.url=t.view.webContents.getURL()||t.url;t.title=t.view.webContents.getTitle();t.discarded=true;killView(t);log('discarded '+t.url);setTimeout(()=>metrics('after discard'),2500)}});push()}
function log(s){const f=E('METRICS')||E('TLOG');if(f)fs.appendFileSync(f,s+'\n')}
function metrics(label){if(!E('METRICS'))return;const mt=app.getAppMetrics();let ws=0,cpu=0;mt.forEach(p=>{ws+=p.memory.workingSetSize;cpu+=p.cpu.percentCPUUsage});log(label+': procs='+mt.length+' RAM='+Math.round(ws/1024)+'MB cpu%='+cpu.toFixed(1)+' discarded='+tabs.filter(t=>t.discarded).length+' lazy='+tabs.filter(t=>t.lazy).length)}
if(!app.requestSingleInstanceLock()&&!E('MULTI')){app.quit()}else{app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}})}
if(process.platform==='win32')app.setAppUserModelId('app.practical.browser');
app.on('before-quit',()=>{try{fs.writeFileSync(path.join(app.getPath('userData'),'session.json'),JSON.stringify(tabs.filter(t=>!t.priv&&/^https?:/.test(t.url)&&t.app==null).map(t=>t.url)))}catch(e){}});
app.whenReady().then(()=>{setInterval(sweep,3000);
 X=require('./extra.js')({app,session,ipcMain,getWin:()=>win,tabs:()=>tabs,active:()=>active,TOP,E,getSet:()=>SET});P=require('./prefs.js').init({session,ipcMain,app,getWin:()=>win,getSet:()=>SET,clearHistory:X.clearHistory,clearDownloads:X.clearDownloads});P.apply();
 win=new BrowserWindow({width:1600,height:900,backgroundColor:'#070b16',title:'HAFEZ Browser',autoHideMenuBar:true});
 {const {Menu}=require('electron');const go=d=>()=>{if(tabs.length){active=(active+d+tabs.length)%tabs.length;layout();push()}};Menu.setApplicationMenu(Menu.buildFromTemplate([{label:'Tabs',submenu:[{label:'Next tab',accelerator:'Ctrl+Tab',click:go(1)},{label:'Previous tab',accelerator:'Ctrl+Shift+Tab',click:go(-1)}]}]));win.setMenuBarVisibility(false)}
 ui=new WebContentsView({webPreferences:{preload:path.join(__dirname,'preload.js')}});ui.setBackgroundColor('#00000000');
 win.contentView.addChildView(ui);ui.webContents.loadFile('ui.html');
 dv=new WebContentsView({webPreferences:{preload:path.join(__dirname,'preload.js')}});dv.setBackgroundColor('#00000000');win.contentView.addChildView(dv);dv.webContents.loadFile('dock.html');keys(dv.webContents);keys(ui.webContents);keys(win.webContents);
 // ui is full-window background; pages sit above it (added later), ui re-added only for z-order of nothing
 win.on('resize',layout);
 ipcMain.on('open',(e,u,a)=>open(INT[u]?u:/^https?:/.test(u)?u:(/\./.test(u)&&!/\s/.test(u)?'https://'+u:P.searchURL(u)),a,false,e.sender===ui.webContents&&!!tabs[active]?.priv));
 ipcMain.on('open-priv',()=>open('newtab',null,false,true));
 ipcMain.on('activate',(e,i)=>{active=i;layout();push()});
 ipcMain.on('close',(e,i)=>{const t=tabs.splice(i,1)[0];killView(t);if(X)X.privSweep();active=Math.min(active,tabs.length-1);layout();push()});
 ipcMain.on('dockvis',(e,v)=>{dshow=!!v;layout()});ipcMain.on('dockw',(e,n)=>{dw=n;layout()});
 ipcMain.on('size',(e,n)=>{dexp=n;layout()});
 ipcMain.on('tabact',(e,i,k)=>{const t=tabs[i];if(!t)return;const w=t.view.webContents;
  if(k==='reload')w.reload();else if(k==='dup')open(w.getURL()||t.url,t.app);
  else if(k==='pin'){t.pinned=!t.pinned;const a=tabs[active];tabs.sort((x,y)=>(y.pinned?1:0)-(x.pinned?1:0));active=tabs.indexOf(a);layout();push()}
  else if(k==='mute'){w.setAudioMuted(!w.isAudioMuted());log('muted='+w.isAudioMuted())}
  else if(k==='others'){const keep=t;tabs.filter(x=>x!==keep&&!x.pinned).forEach(x=>{killView(x)});tabs=tabs.filter(x=>x===keep||x.pinned);active=tabs.indexOf(keep);layout();push()}
  else if(k==='side'){spOpen(w.getURL()||t.url)}
  else if(k==='split2'){if(tabs.length<2)return;const a=tabs[active];if(t===a)return;tabs.splice(i,1);const ai=tabs.indexOf(a);tabs.splice(ai+1,0,t);split=true;active=tabs.indexOf(a);layout();push()}
  else if(k==='close'&&!t.pinned)ipcMain.emit('close',{},i)});
 ipcMain.on('pn-toggle',()=>{if(!sp)return;sp.open?spHide():spShow()});
 ipcMain.on('pn-pin',()=>{if(!sp)return;sp.pinned=!sp.pinned;spTimer();spPush()});
 ipcMain.on('pn-close',()=>{if(!sp)return;spHide();sp=null;spLayout()});
 ipcMain.on('fs',()=>win.setFullScreen(!win.isFullScreen()));
 ipcMain.on('bm-toggle',()=>{const t=tabs[active];if(!t||INT[t.url])return;const u=t.view.webContents.getURL()||t.url;let hit=false;SP.forEach(s=>{const n=s.items.length;s.items=s.items.filter(b=>b.url!==u);if(s.items.length!==n)hit=true});
  if(!hit){const s=space(LAST,LAST)||space('saved');s.items.push({url:u,title:t.view.webContents.getTitle()||u,icon:t.icon})}bmSave();push()});
 ipcMain.handle('sp-get',()=>({spaces:SP,last:LAST}));
 ipcMain.on('sp-new',(e,name)=>{const id='s'+Date.now();space(id,name||'Space');LAST=id;bmSave();push()});
 ipcMain.on('sp-del',(e,id)=>{if(id==='saved')return;SP=SP.filter(s=>s.id!==id);if(LAST===id)LAST='saved';bmSave();push()});
 ipcMain.on('sp-rm',(e,id,u)=>{const s=space(id);if(s){s.items=s.items.filter(b=>b.url!==u);bmSave();push()}});
 ipcMain.on('sp-last',(e,id)=>{LAST=id;bmSave();push()});
 ipcMain.on('sp-save',(e,id)=>{const s=space(id);if(!s)return;LAST=id;tabs.forEach(t=>{if(INT[t.url])return;const u=(t.discarded||t.lazy)?t.url:(t.view.webContents.getURL()||t.url);if(!/^https?:/.test(u)||inAny(u))return;s.items.push({url:u,title:t.title||u,icon:t.icon})});bmSave();push()});
 ipcMain.on('sp-open',(e,id)=>{const s=space(id);if(!s)return;let first=true;s.items.forEach(b=>{const ex=tabs.findIndex(t=>t.url===b.url);if(ex>=0){if(first){active=ex;layout();push()}}else open(b.url,null,!first&&false)});});
 ipcMain.on('sp-move',(e,u,from,to)=>{const a=space(from),b=space(to);if(!a||!b)return;const it=a.items.find(x=>x.url===u);if(!it)return;a.items=a.items.filter(x=>x!==it);b.items.push(it);bmSave();push()});
 ipcMain.on('sp-rename',(e,id,name)=>{const s=space(id);if(s&&name){s.name=name;bmSave();push()}});
 ipcMain.handle('bm-export',async()=>{const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
  let h='<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\n<TITLE>Bookmarks</TITLE>\n<H1>Bookmarks</H1>\n<DL><p>\n';
  SP.forEach(s=>{if(s.id==='saved'){s.items.forEach(b=>h+='<DT><A HREF="'+esc(b.url)+'">'+esc(b.title)+'</A>\n')}else{h+='<DT><H3>'+esc(s.name)+'</H3>\n<DL><p>\n';s.items.forEach(b=>h+='<DT><A HREF="'+esc(b.url)+'">'+esc(b.title)+'</A>\n');h+='</DL><p>\n'}});h+='</DL><p>\n';
  let f=E('BM_EXPORT');if(!f){const r=await dialog.showSaveDialog(win,{defaultPath:'hafez-bookmarks.html',filters:[{name:'HTML',extensions:['html']}]});if(r.canceled)return {ok:false};f=r.filePath}
  fs.writeFileSync(f,h);return {ok:true,path:f,count:SP.reduce((n,s)=>n+s.items.length,0)}});
 ipcMain.handle('bm-get',()=>({spaces:SP,last:LAST}));ipcMain.handle('bm-import',()=>{const r=importChromium();try{const ff=X.firefoxBookmarks(),sp=space('imported','Imported');let a=0;ff.forEach(b=>{if(!inAny(b.url)){sp.items.push(b);a++}});r.added+=a;r.total+=ff.length;if(ff.length)r.found.push('Firefox: '+ff.length);bmSave()}catch(x){}push();return {...r,spaces:SP}});
 ipcMain.handle('getset',()=>SET);

// Appearance: accent colour + new-tab wallpaper. Nothing is injected unless the user picked something.
const ACC={ocean:['#00b3ff','#0066ff'],emerald:['#18d49a','#0a9d6b'],sunset:['#ff7a45','#ff3d77'],rose:['#ff5d9e','#c23bff'],gold:['#ffc23d','#ff8a00']};
const accCSS=()=>{const a=ACC[SET.accent];if(!a)return '';const g=`linear-gradient(135deg,${a[0]},${a[1]})`;return `html button.g,html #ic{background:${g}!important}html body .sw input:checked+span{background:${a[0]}!important}form input:focus{border-color:${a[0]}!important;box-shadow:0 0 0 4px ${a[0]}33,0 0 40px ${a[0]}44!important}.g a:hover i{box-shadow:0 14px 34px ${a[0]}55!important}.sw2.on{outline:2px solid ${a[0]}}`};
const accKey=new Map();
const isInt=wc=>{try{return wc.getURL().startsWith('file:')}catch(e){return false}};
const accBusy=new Map();
function accApply(wc){const id=wc.id,p=(accBusy.get(id)||Promise.resolve()).then(async()=>{try{if(!isInt(wc))return;const c=accCSS(),o=accKey.get(id);if(o&&o.c===c)return;if(o){await wc.removeInsertedCSS(o.k);accKey.delete(id)}if(c)accKey.set(id,{c,k:await wc.insertCSS(c)});if(E('ACC_LOG'))console.log('ACC',wc.getURL(),!!c)}catch(e){console.log('ACCERR',e.message)}});accBusy.set(id,p);return p}
const accAttach=wc=>{wc.on('did-finish-load',()=>accApply(wc));wc.on('destroyed',()=>accKey.delete(wc.id))};app.on('web-contents-created',(e,wc)=>accAttach(wc));
app.whenReady().then(()=>require('electron').webContents.getAllWebContents().forEach(wc=>{accAttach(wc);accApply(wc)}));
const accAll=()=>require('electron').webContents.getAllWebContents().forEach(accApply);
const WPD=()=>path.join(app.getPath('userData'),'wallpaper');
function wpSet(src){try{const st=fs.statSync(src);const ext=path.extname(src).toLowerCase();if(!['.png','.jpg','.jpeg','.webp'].includes(ext)||st.size>8*1024*1024)return false;for(const f of ['.png','.jpg','.jpeg','.webp'])try{fs.unlinkSync(WPD()+f)}catch(e){}fs.copyFileSync(src,WPD()+ext);SET.wallpaper=path.basename(WPD()+ext);fs.writeFileSync(SF(),JSON.stringify(SET));return true}catch(e){return false}}
ipcMain.handle('wp-get',()=>{try{if(!SET.wallpaper||path.basename(SET.wallpaper)!==SET.wallpaper||!SET.wallpaper.startsWith('wallpaper.'))return null;const f=path.join(app.getPath('userData'),SET.wallpaper);const ext=path.extname(f).slice(1).replace('jpg','jpeg');return `data:image/${ext};base64,`+fs.readFileSync(f).toString('base64')}catch(e){return null}});
ipcMain.handle('wp-pick',async()=>{let src=E('WP_TEST');if(!src){const r=await require('electron').dialog.showOpenDialog(win,{filters:[{name:'Images',extensions:['png','jpg','jpeg','webp']}],properties:['openFile']});if(r.canceled||!r.filePaths[0])return SET.wallpaper||'';src=r.filePaths[0]}return wpSet(src)?SET.wallpaper:'err'});
ipcMain.on('wp-clear',()=>{for(const f of ['.png','.jpg','.jpeg','.webp'])try{fs.unlinkSync(WPD()+f)}catch(e){}delete SET.wallpaper;try{fs.writeFileSync(SF(),JSON.stringify(SET))}catch(e){}});
 ipcMain.on('setset',(e,s)=>{SET=Object.assign({},DEF,s,{wallpaper:SET.wallpaper});if(!SET.wallpaper)delete SET.wallpaper;applyTheme();P&&P.apply();accAll();try{fs.writeFileSync(SF(),JSON.stringify(SET))}catch(x){}ui.webContents.send('settings',SET);dv.webContents.send('settings',SET)});
 ipcMain.on('split',()=>{split=!split;layout();push()});
ipcMain.on('leave-page',()=>{const t=tabs[active],w=t&&t.view.webContents;if(!w)return;if(w.canGoBack())w.goBack();else if(tabs.length>1)ipcMain.emit('close',{},active);else w.loadFile(INT.newtab)});
 ipcMain.on('nav',(e,k)=>{const w=tabs[active]?.view.webContents;if(!w)return;k==='back'?w.goBack():k==='fwd'?w.goForward():w.reload()});
 ui.webContents.on('did-finish-load',()=>{
  const q=process.argv.slice(2);
  if(E('CLR_TEST'))setTimeout(async()=>{const ss=session.fromPartition('persist:hafez');await ss.cookies.set({url:'http://127.0.0.1:8099/',name:'t',value:'1',expirationDate:Date.now()/1000+9999});const hp=path.join(app.getPath('userData'),'history.json');const n0=(await ss.cookies.get({})).length,h0=(JSON.parse(fs.readFileSync(hp,'utf8'))).length;await P.clear('all',{cookies:true,history:true,cache:true,downloads:true});await new Promise(r=>setTimeout(r,2500));const n1=(await ss.cookies.get({})).length,h1=(JSON.parse(fs.readFileSync(hp,'utf8'))).length;log('CLEARTEST cookies '+n0+'->'+n1+' history '+h0+'->'+h1)},9000);if(E('SP_TEST'))setTimeout(()=>spOpen(E('SP_TEST')),4500);if(E('MEASURE'))setTimeout(()=>ui.webContents.executeJavaScript("JSON.stringify([...document.querySelectorAll('#top .b')].map(b=>{const r=b.getBoundingClientRect(),v=b.querySelector('svg').getBoundingClientRect();return {id:b.id||b.textContent,x:r.x,y:r.y,w:r.width,h:r.height,sx:v.x,sy:v.y,sw:v.width,sh:v.height}}))").then(j=>require('fs').writeFileSync('/tmp/rects.json',j)),7000);open('newtab');if(E('TEST_URL')){for(let k=0;k<(+E('TEST_N')||1);k++)open(E('TEST_URL'));if(E('SAMPLES')){[22000,27000,32000].forEach((ms,n)=>setTimeout(()=>metrics('sample'+n),ms))}else setTimeout(()=>metrics('before discard, 2 tabs'),8000);active=1;const TO=(E('TEST_OPEN')||'').split(',').filter(Boolean);TO.forEach(x=>x.startsWith('priv:')?open(x.slice(5),null,false,true):open(x));if(TO.length)active=tabs.length-1;layout();push();return}open('https://en.wikipedia.org/wiki/Electron_(software)',null,true);open('https://search.brave.com',null,true);open('https://web.telegram.org/k/',1,true);{const f=tabs.length;if(SET.startup==='home'&&/^https?:\/\//i.test(SET.homeUrl||''))open(SET.homeUrl);else if(SET.startup==='restore'){try{JSON.parse(fs.readFileSync(path.join(app.getPath('userData'),'session.json'),'utf8')).slice(0,30).forEach(u=>open(u))}catch(e){}}if(tabs.length>f)active=f;else active=0}layout();push();
  if(E('METRICS')){const st=(a,l)=>{active=a;layout();push()};
   setTimeout(()=>metrics('A startup (1 loaded new-tab, 3 lazy)'),8000);
   setTimeout(()=>st(1),9000);setTimeout(()=>st(2),16000);setTimeout(()=>st(3),23000);
   setTimeout(()=>metrics('B all 4 tabs loaded, viewing Telegram'),32000);
   setTimeout(()=>st(0),33000);
   setTimeout(()=>metrics('C new-tab shown, others just backgrounded'),36000);
   setTimeout(()=>metrics('D 25s later, idle tabs discarded'),62000);
   setTimeout(()=>app.quit(),64000)}
 });
});
