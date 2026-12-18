/* Feindschaft's application shell and product screens. Data comes from the same
   authenticated API as feed, chat and games; there is no second account store. */
(()=>{'use strict';
const paths={
 home:'<path d="m3 10 9-7 9 7v10H5V10m4 10v-7h6v7"/>',
 chat:'<path d="M21 11a8 8 0 0 1-8 8H8l-5 3 1.5-6A8 8 0 1 1 21 11Z"/>',
 message:'<rect x="3" y="4" width="18" height="14" rx="4"/><path d="m7 18-1 4 6-4M7 9h10M7 13h6"/>',
 game:'<path d="M8 7h8c4 0 6 9 5 12-.8 2-4-1-6-3H9c-2 2-5 5-6 3C2 16 4 7 8 7Z"/><path d="M7 10v6m-3-3h6m5-1h.1m3 3h.1"/>',
 trophy:'<path d="M7 3h10v7a5 5 0 0 1-10 0Zm0 2H3v3a4 4 0 0 0 4 4m10-7h4v3a4 4 0 0 1-4 4m-5 3v5m-4 1h8"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
 music:'<path d="M9 18V5l12-2v13M9 9l12-2"/><ellipse cx="5.5" cy="18" rx="3.5" ry="3"/><ellipse cx="17.5" cy="16" rx="3.5" ry="3"/>',
 layers:'<path d="m12 2 10 6-10 6L2 8Zm-10 11 10 6 10-6M2 18l10 5 10-5"/>',
 spark:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z"/>',
 settings:'<path d="m9 3 1-2h4l1 2 3 2 2 1 2 3-1 3v3l-2 2-2 1-2 3h-5l-1-2-3-2-3-1-1-4 1-2V7l3-2Z" transform="translate(0 1) scale(.94)"/><circle cx="12" cy="12" r="3"/>',
 award:'<circle cx="12" cy="8" r="6"/><path d="m8 13-1 9 5-3 5 3-1-9m-6-6 2-2 2 2-1 3h-2Z"/>',
 user:'<circle cx="12" cy="7" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3"/>',
 plus:'<path d="M12 4v16M4 12h16"/>',
 search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"/>',
 compass:'<circle cx="12" cy="12" r="10"/><path d="m16 8-2 6-6 2 2-6Z"/>',
 bolt:'<path d="m13 2-9 12h7l-1 8 10-12h-7Z"/>',
 heart:'<path d="M20 4c-3-3-6-1-8 1-2-2-5-4-8-1s-2 6 1 9l7 8 7-8c3-3 4-6 1-9Z"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m12 12 9-9m-4 0h4v4"/>',
 crown:'<path d="m3 6 5 5 4-8 4 8 5-5-3 14H6Z"/><path d="M7 16h10"/>',
 bloom:'<path d="M12 7c-7-9-12 1-7 5-5 7 4 13 7 6 6 8 14-1 7-6 7-6-3-14-7-5Z"/><circle cx="12" cy="12" r="3"/>',
 dino:'<path d="M8 20v-4l-4-3V8l4 3h3V3h10v9h-7v4h3v3h-4v3h-3v-4H8m10-11h.1"/>',
 share:'<path d="M12 15V2m-5 5 5-5 5 5M5 12H3v10h18V12h-2"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
};
const svg=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||paths.spark)+'</svg>';
const themeNames={night:'Nachtblüte',pride:'Pride',forest:'Waldgrün',ice:'Eisblau'};
const locale=()=>globalThis.fLocale?.get()||'de';
const tr=s=>globalThis.fTranslate?.(s)||s;
const fmt=n=>Number(n||0).toLocaleString(locale(),{maximumFractionDigits:1});
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||(document.body.classList.contains('quiet-effects')||document.documentElement.dataset.motion==='off');
let overview=null,owner=null,syncing=null,syncAgain=false,lastBalance=null,lastUnread=0,frame=0,syncTimer,shareBlob=null;
let feedbackToken=null,onboardStep=0,onboardAnswer=false,shownAwards=new Set();
let initialViewHandled=false;
let shownView='feed',pendingNewAccount=false,guestPrefs={};

function icons(root=document){for(const e of root.querySelectorAll('[data-icon]'))if(!e.firstElementChild)e.innerHTML=svg(e.dataset.icon);}
function preferenceStorage(k,v){try{localStorage.setItem(k,v);}catch{}}
function applyTheme(theme){if(!themeNames[theme])theme='night';const old=document.body.dataset.theme||document.documentElement.dataset.theme;const hero=$('.hero');if(old&&old!==theme&&hero&&!reduced()){const layer=document.createElement('div');layer.className='theme-crossfade';layer.style.backgroundImage=getComputedStyle(hero).backgroundImage;hero.append(layer);setTimeout(()=>layer.remove(),550);}document.documentElement.dataset.theme=theme;document.body.dataset.theme=theme;preferenceStorage('f-theme',theme);globalThis.fMotion?.update();
  document.querySelector('meta[name=theme-color]')?.setAttribute('content',getComputedStyle(document.body).getPropertyValue('--app-bg').trim());
  for(const n of document.querySelectorAll('[data-theme-name]'))if(n.dataset.themeKey!==theme){n.dataset.themeKey=theme;n.textContent=themeNames[theme];}
  for(const n of document.querySelectorAll('[data-theme-choice]')){n.classList.toggle('selected',n.dataset.themeChoice===theme);n.setAttribute('aria-pressed',String(n.dataset.themeChoice===theme));}
}
function setCurrent(view){shownView=view;for(const b of document.querySelectorAll('.rail-links>button,.mobile-nav>button'))b.classList.toggle('is-current',view==='chats'?b.dataset.action==='chats':view==='profile'?b.dataset.action==='profile':b.dataset.studio===view);
  const titles={feed:'Feed',chats:'Nachrichten',games:'Spiele',dashboard:'Dein Überblick',leaderboard:'Ranglisten',achievements:'Auszeichnungen',settings:'Einstellungen',feedback:'Feedback'};
  const title=$('#page-location');if(title){if(title.dataset.key!==view){title.dataset.key=view;title.textContent=titles[view]||'Feed';}}
}
function panel(html,view){showModal(html,'studio-'+view);modal.dataset.view='studio-'+view;setCurrent(view);icons($('#modal-content'));globalThis.fLocale?.refresh();}
function head(kicker,title,iconName='spark'){return '<div class="studio-heading"><div><div class="modal-eyebrow">'+kicker+'</div><h2 id="modal-title">'+title+'</h2></div><span>'+svg(iconName)+'</span></div>';}
function empty(text){return '<div class="empty">'+text+'</div>';}
function themePicker(){return '<div class="theme-picker">'+Object.entries(themeNames).map(([id,name])=>'<button class="theme-card '+(document.body.dataset.theme===id?'selected':'')+'" data-studio="theme" data-theme-choice="'+id+'" aria-pressed="'+(document.body.dataset.theme===id)+'"><i class="theme-sample" aria-hidden="true"></i><span>'+name+'</span></button>').join('')+'</div>';}
function activeRow(g){return '<div class="person-row">'+avatar({name:g.name,color:g.color})+'<div class="person-info"><strong data-user-content>'+esc(g.name)+'</strong><small>'+'<span>'+({'chess':'Schach','dino-run':'Dino-Duell','tic-tac-toe':'Tic-Tac-Toe','connect-four':'Vier gewinnt','number-duel':'Zahlenduell'}[g.type]||'Spiel')+'</span> · <span>'+(g.status==='invited'?'Einladung':g.turn===user.id?'Du bist am Zug':'Wartet auf einen Zug')+'</span>'+'</small></div><button class="button outline small" data-studio="resume-game" data-id="'+g.id+'">Weiter ↗</button></div>';}
function badgeStrip(achievements){return '<div class="badge-strip">'+achievements.filter(a=>a.unlocked).map(a=>'<span title="'+esc(tr(a.description||a.name))+'">'+svg(a.icon)+esc(tr(a.name))+'</span>').join('')+'</div>';}

async function sync(force=false){
  if(!user){owner=null;overview=null;shareBlob=null;lastBalance=null;lastUnread=0;shownAwards.clear();updateChrome();return;}
  if(syncing){syncAgain=true;return syncing;}
  const uid=user.id;
  syncing=(async()=>{try{
    const data=await api('studio/overview');if(user?.id!==uid)return;
    if(owner!==uid){lastBalance=null;shownAwards.clear();owner=uid;}
    overview=data;updateChrome();updateProgress();if(!initialViewHandled){initialViewHandled=true;const entry=new URL(location.href).searchParams.get('view');if(['games','chats','compose'].includes(entry))setTimeout(()=>{if(entry==='games')gamesHub().catch(e=>toast(e.message));else if(entry==='chats')inbox().catch(e=>toast(e.message));else doAction('compose').catch(e=>toast(e.message));},250);}
    const awards=data.achievements.filter(a=>a.unlocked&&!a.seen_at&&!shownAwards.has(a.id));
    if(awards.length){awards.forEach(a=>shownAwards.add(a.id));announceAward(awards[0],awards.length);await api('studio/ack-achievements',{ids:awards.map(a=>a.id)});}
    if(pendingNewAccount){pendingNewAccount=false;setTimeout(()=>{if(user?.id===uid&&!modal.open)onboarding();},700);}
  }catch{/* Feed and chat remain usable if an optional overview request fails. */}
  finally{syncing=null;if(syncAgain){syncAgain=false;clearTimeout(syncTimer);syncTimer=setTimeout(()=>sync(),300);}}})();
  return syncing;
}
function updateChrome(){
  icons();document.body.classList.toggle('signed-in',!!user);
  let access=$('#community-access');if(!access){access=document.createElement('nav');access.id='community-access';access.className='community-access';access.setAttribute('aria-label','Weitere Bereiche');$('.discovery-strip').after(access);}const key=String(!!user?.isAdmin);if(access.dataset.role!==key){access.dataset.role=key;access.innerHTML='<button class="button outline small" data-action="extras">Lernarchiv</button><button class="button outline small" data-action="categories">Kategorien</button><button class="button outline small" data-action="music">Musik</button><button class="button outline small" data-action="clips">Clips</button>'+(user?.isAdmin?'<button class="button dark small" data-action="admin">Moderation</button>':'');}
  const balance=user?Number(user.balance||0):null;animateBalance(balance);
  const total=(overview?.unread||0)+(overview?.pendingRequests||0),chats=(overview?.pendingRequests||0)+(overview?.unreadMessages||0);
  for(const node of document.querySelectorAll('[data-notice-count]')){node.textContent=total>99?'99+':String(total);node.hidden=!total;}
  for(const node of document.querySelectorAll('[data-chat-count]')){node.textContent=String(chats);node.hidden=!chats;}
  if(total>lastUnread&&lastUnread>=0){for(const node of document.querySelectorAll('.notification-button,.mobile-nav [data-action=chats]')){node.classList.remove('notice-pulse');void node.offsetWidth;node.classList.add('notice-pulse');}}
  lastUnread=total;applyTheme(document.body.dataset.theme||document.documentElement.dataset.theme||'night');
}
function updateProgress(){const el=$('#studio-progress');if(!el||!overview)return;const unlocked=overview.achievements.filter(a=>a.unlocked).length,next=overview.achievements.find(a=>!a.unlocked);
  el.innerHTML='<div class="card-label">'+svg('award')+'<span>AUSZEICHNUNGEN · '+unlocked+' / 7</span></div><h3>'+esc(tr(next?.name||'Legende der Feindschaft'))+'</h3><p>'+esc(tr(next?.description||'Du hast alle Auszeichnungen freigeschaltet.'))+'</p>'+(next?'<progress value="'+next.progress+'" max="'+next.goal+'" aria-label="'+esc(tr(next.name))+'"></progress>':'')+'<button class="text-link" data-studio="achievements">Alle Erfolge ansehen ↗</button>';
}
function animateBalance(value){
  const targets=[...document.querySelectorAll('[data-wallet-value],.wallet-top strong')];cancelAnimationFrame(frame);
  if(value===null){targets.forEach(n=>n.textContent='—');lastBalance=null;return;}
  const previous=lastBalance;lastBalance=value;
  if(previous===null||previous===value||reduced()){targets.forEach(n=>n.textContent=fmt(value));return;}
  const start=performance.now();function step(t){const p=Math.min(1,(t-start)/450),n=previous+(value-previous)*(1-(1-p)**3);targets.forEach(e=>e.textContent=fmt(p===1?value:Math.round(n*2)/2));if(p<1)frame=requestAnimationFrame(step);}frame=requestAnimationFrame(step);
  const target=$('.header-wallet')?.getBoundingClientRect();if(!target)return;
  const change=document.createElement('span');change.className='wallet-change'+(value<previous?' negative':'');change.textContent=(value>previous?'+':'')+fmt(value-previous);change.style.left=target.left+'px';change.style.top=(target.bottom+10)+'px';document.body.append(change);setTimeout(()=>change.remove(),900);
  if(value>previous){globalThis.fMotion?.pop(document.body,(target.left+target.width/2)+'px',target.bottom+'px');for(let i=0;i<3;i++){const coin=document.createElement('span');coin.textContent='✱';coin.className='coin-flight';coin.style.left=(target.left-40-i*13)+'px';coin.style.top=(target.bottom+60+i*15)+'px';coin.style.setProperty('--dx',(43+i*13)+'px');coin.style.setProperty('--dy',(-65-i*15)+'px');coin.style.animationDelay=(i*50)+'ms';document.body.append(coin);setTimeout(()=>coin.remove(),900);}}
}
function effect(rect,celebration=false){if(reduced()||!rect)return;const theme=document.body.dataset.theme||'night',x=rect.left+rect.width/2,y=rect.top+rect.height/2;
  if(celebration&&globalThis.fMotion){
    const target=document.querySelector('dialog[open]')||document.body;
    globalThis.fMotion.pop(target,x+'px',y+'px');
    if(theme==='forest'){
      const ray=document.createElement('span');ray.className='theme-effect theme-scan';
      ray.style.left=(x-38)+'px';ray.style.top=y+'px';target.append(ray);setTimeout(()=>ray.remove(),600);
    }
    return;
  }
  if(document.querySelector('dialog[open]'))return;
  const e=document.createElement('i');
  e.className='theme-effect '+(theme==='ice'?'theme-ripple':'theme-pulse');
  e.style.left=x+'px';e.style.top=y+'px';
  document.body.append(e);setTimeout(()=>e.remove(),750);
}
let audioContext;
function feedbackSignal(){if(overview?.preferences.haptics&&navigator.vibrate)navigator.vibrate(10);
  if(overview?.preferences.sound){try{audioContext??=new (window.AudioContext||window.webkitAudioContext)();const oscillator=audioContext.createOscillator(),gain=audioContext.createGain(),t=audioContext.currentTime;oscillator.frequency.value=650;gain.gain.setValueAtTime(.016,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.07);oscillator.connect(gain).connect(audioContext.destination);oscillator.start(t);oscillator.stop(t+.08);}catch{}}}
function announceAward(a,count){const el=document.createElement('div');el.className='achievement-toast';el.setAttribute('role','status');el.innerHTML='<span class="achievement-icon">'+svg(a.icon)+'</span><div><small>AUSZEICHNUNG FREIGESCHALTET'+(count>1?' · +'+(count-1):'')+'</small><strong>'+esc(tr(a.name))+'</strong></div><button aria-label="Schließen">×</button>';el.querySelector('button').onclick=()=>el.remove();document.body.append(el);effect(el.getBoundingClientRect(),true);feedbackSignal();setTimeout(()=>el.remove(),3500);}

async function profileBadges(id,host){if(!user||!host)return;const current=user.id;try{const data=await api('studio/profile?id='+id);if(user?.id!==current||!host.isConnected)return;host.innerHTML=data.achievements.length?'<div class="modal-section-title">AUSZEICHNUNGEN</div>'+badgeStrip(data.achievements.map(a=>({...a,unlocked:true}))):'';}catch{}}

async function dashboard(){if(!requireUser())return;await sync();if(!overview)throw Error('Dein Überblick konnte nicht geladen werden.');const m=overview.metrics;
  panel(head('ALLES AN EINEM ORT','Dein Überblick','grid')+'<div class="studio-grid">'+[['Nachrichten',overview.unread,'chat'],['Aktive Spiele',overview.games.length,'game'],['Eigene Beiträge',m.activePosts,'bloom'],['Gewonnene Duelle',m.wins,'trophy']].map(([label,value,ic])=>'<div class="studio-tile">'+svg(ic)+'<strong>'+fmt(value)+'</strong><small>'+label+'</small></div>').join('')+'</div><div class="studio-featured"><h3>'+Number(user.balance).toLocaleString('de-DE')+' Beleidigungen</h3><p>Deine nächsten Konter haben schon ein Guthaben.</p><button class="button dark small" data-action="'+(user.canClaim?'daily':'wallet-history')+'">'+(user.canClaim?'300 Tagespunkte abholen':'Buchungen ansehen')+' ↗</button></div><div class="studio-screen-actions"><button class="button outline" data-studio="notifications">Benachrichtigungen</button><button class="button outline" data-studio="achievements">Auszeichnungen</button></div>'+badgeStrip(overview.achievements)+'<div class="modal-section-title">DEINE AKTIVEN SPIELE</div>'+(overview.games.length?overview.games.map(activeRow).join(''):empty('Gerade kein Spiel offen. Lade jemanden aus einem angenommenen Chat ein.'))+'<div class="modal-section-title">DEINE STATISTIK</div><p>'+fmt(m.likes)+' '+tr('positive Reaktionen')+' · '+fmt(m.chessWins)+' '+tr('Schachsiege')+' · '+fmt(m.dinoBest)+' m '+tr('Dino-Rekord')+'</p>','dashboard');
}
async function achievements(id){if(!requireUser())return;if(id&&id!==user.id){const d=await api('studio/profile?id='+id);panel(head('AUSZEICHNUNGEN','Freigeschaltete Erfolge','award')+(d.achievements.length?badgeStrip(d.achievements.map(a=>({...a,unlocked:true}))):empty('Noch keine Auszeichnungen freigeschaltet.')),'achievements');return;}
  await sync();if(!overview)throw Error('Die Auszeichnungen konnten nicht geladen werden.');panel(head('DEIN HUMOR HAT GESCHICHTE','Deine Auszeichnungen','award')+'<p>Erfolge für Kreativität, gute Reaktionen und gewonnene Spiele.</p><div class="achievement-grid">'+overview.achievements.map(a=>'<article class="achievement-card '+(a.unlocked?'unlocked':'')+'"><span class="achievement-icon">'+svg(a.icon)+'</span><h3>'+esc(tr(a.name))+'</h3><p>'+esc(tr(a.description))+'</p>'+(a.unlocked?'<small>✓ '+tr('Freigeschaltet')+' · '+new Date(a.created).toLocaleDateString(locale())+'</small><button class="text-link" data-studio="share-award" data-award="'+esc(a.id)+'">Erfolg teilen</button>':'<progress value="'+a.progress+'" max="'+a.goal+'" aria-label="'+esc(tr(a.name))+'"></progress><small>'+fmt(a.progress)+' / '+fmt(a.goal)+'</small>')+'</article>').join('')+'</div><div class="studio-screen-actions"><button class="button outline" data-studio="share">Deinen Rekord teilen ↗</button></div>','achievements');
}
async function leaderboard(kind='wins'){if(!requireUser())return;const data=await api('studio/leaderboard?kind='+kind);
  panel(head('WORTWITZ TRIFFT WETTBEWERB','Die Ranglisten','trophy')+'<div class="studio-tabs">'+[['wins','Duellsiege'],['dino','Dino-Rekorde'],['chess','Schach'],['likes','Reaktionen']].map(([id,label])=>'<button class="'+(kind===id?'selected':'')+'" data-studio="rank-tab" data-kind="'+id+'">'+label+'</button>').join('')+'</div><label class="studio-toggle"><span>Mit meinem Namen an Ranglisten teilnehmen</span><input type="checkbox" data-studio-pref="leaderboard" '+(data.participating?'checked':'')+'></label><p class="form-hint">Nur freiwillig teilnehmende Konten erscheinen hier. Es zählen gespeicherte Ergebnisse; gleiche Punktzahlen teilen einen Platz.</p>'+(data.leaders.length?data.leaders.map(u=>'<div class="rank-row"><span>'+u.rank+'</span>'+avatar(u)+'<button class="author-button" data-action="member" data-id="'+u.id+'" data-user-content>'+esc(u.name)+'</button><strong>'+fmt(u.score)+(kind==='dino'?' m':'')+'</strong></div>').join(''):empty('Hier ist noch Platz für Legenden. Teile deine Ergebnisse, sobald du teilnehmen möchtest.'))+(data.own?'<p>'+tr('Dein Platz')+': <strong>'+data.own.rank+'</strong></p>':'')+'<div class="studio-screen-actions"><button class="button outline" data-studio="share">Deinen Rekord teilen ↗</button></div>','leaderboard');
}
function gameDrawing(id){
  const paths={
    'dino-run':'<path d="M10 27q6 10 15 7l9-8 1-13q12-5 21 0l1 10H43l3 5h-8q-2 12-10 14l-1 9H17l3-11q-8-3-10-13Zm25 9 7 8-2 5h-5m6-17h6"/><circle cx="42" cy="17" r="1.7" fill="currentColor"/><path d="M7 45h6M4 50h6m36 1h11"/>',
    chess:'<path d="m24 13 8 4 6-8 2 8q11 6 9 29H19q2-8 12-14l3-6-7 5-8 3-5-6 9-11 1-4Zm15 9q7 5 6 16M17 47l-3 6h37l-3-6"/><circle cx="27" cy="22" r="1.5" fill="currentColor"/>',
    'tic-tac-toe':'<path d="m22 9 1 46M40 8l2 46M8 24l47-2M9 42l46-2M11 12l7 7m0-7-7 7m16 9 9 9m0-9-9 9m10 9 8 8m0-8-8 8"/><circle cx="48" cy="14" r="5"/><circle cx="15" cy="33" r="5"/>',
    'connect-four':'<path d="M9 14h46v35H9zM7 53h50"/>'+Array.from({length:12},(_,n)=>`<circle cx="${15.5+n%4*11}" cy="${21+Math.floor(n/4)*10.5}" r="3" fill="${n>=8?'currentColor':'none'}"/>`).join(''),
    'number-duel':'<path d="m11 22 17-9 5 11m-4 18-6 4-12-24 1-1m5 9 4-6 4 10M35 14l20 5-8 31-21-6zM38 26q1-5 6-3t-2 8l-2 2m-1 5h.2"/>'
  };
  return `<svg viewBox="0 0 64 64" class="game-drawing" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${paths[id]||''}</svg>`;
}
async function gamesHub(){if(!requireUser())return;await sync();const catalog=[['dino-run','Dino-Duell','Zu zweit auf derselben Strecke.','dino'],['chess','Schach','Heute ziehen. Morgen weiterspielen.','chess'],['tic-tac-toe','Tic-Tac-Toe','Drei Zeichen in einer Reihe.','arcade'],['connect-four','Vier gewinnt','Vier Steine in einer Reihe.','arcade'],['number-duel','Zahlenduell','Eine geheime Zahl. Wer findet sie zuerst?','arcade']];
  panel(head('PAUSE VOM FRIEDEN','Deine Spiele','game')+'<div class="studio-game-grid">'+catalog.map(([id,name,desc,art])=>'<button class="studio-game-tile" data-studio="invite-game" data-game-type="'+id+'">'+gameDrawing(id)+'<div><h3>'+name+'</h3><p>'+desc+'</p><small>Im Chat spielen · 5 Punkte</small></div></button>').join('')+'</div><div class="modal-section-title">DEINE AKTIVEN SPIELE</div>'+(overview?.games.length?overview.games.map(activeRow).join(''):empty('Gerade kein Spiel offen. Wähle ein Spiel und einen angenommenen Chat.'))+'<div class="studio-screen-actions"><button class="button outline" data-studio="leaderboard">Ranglisten</button><button class="button outline" data-studio="share">Rekord teilen ↗</button></div>','games');
}
async function inviteGame(type){if(!requireUser())return;const d=await api('people'),accepted=d.requests.filter(r=>r.status==='accepted');
  panel(head('ZU ZWEIT IST’S BESSER','Wen forderst du heraus?','game')+'<p>Eine Spieleinladung kostet 5 Beleidigungen. Annehmen kostet für die andere Person ebenfalls 5. Alle Spielzüge sind kostenlos.</p>'+(accepted.length?'<form id="studio-invite-form" data-game-type="'+esc(type)+'"><label class="studio-field"><span>Angenommenen Chat auswählen</span><select name="request" required><option value="">Bitte auswählen …</option>'+accepted.map(r=>'<option value="'+r.id+'" data-user-content>'+esc(r.name)+'</option>').join('')+'</select></label><p class="form-error" role="alert"></p><button class="button dark full" type="submit">Für 5 Beleidigungen einladen ↗</button></form>':empty('Du brauchst zuerst einen angenommenen Chat.')+'<button class="button dark full" data-action="chats">Zu deinen Nachrichten ↗</button>'),'games');
}
async function resumeGame(id){const g=overview?.games.find(g=>g.id===id);if(!g){await sync();throw Error('Bitte öffne die aktuelle Spieleliste erneut.');}await openChat(g.request_id,{id:g.personId,name:g.name,color:g.color});gamesVisible=true;await loadChatGames();setCurrent('games');}

async function notifications(){if(!requireUser())return;await sync();const d=await api('notifications');const achievements=overview?.achievements.filter(a=>a.unlocked)||[];
  panel(head('NICHTS VERPASST','Deine Benachrichtigungen','bell')+(overview?.pendingRequests?'<div class="studio-featured"><h3>'+overview.pendingRequests+' '+tr('offene Chat-Anfragen')+'</h3><button class="button dark small" data-action="chats">Anfragen ansehen ↗</button></div>':'')+(d.notices.length?'<button class="text-link" data-studio="notices-read">Alle als gelesen markieren ✓</button>'+d.notices.map(n=>'<button class="activity-notice '+(!n.read_at?'unread':'')+'" data-studio="open-notice" data-id="'+n.id+'"><strong><span data-user-content>'+esc(n.name)+'</span> · '+tr({replies:'Neue Antwort auf deinen Kommentar',messages:'Neue private Nachricht',invitations:'Neue Spieleinladung',chess:'Neues aus deiner Schachpartie',reactions:'Neue Reaktion auf deinen Beitrag'}[n.type]||'Neue Aktivität')+'</strong><small>'+new Date(n.created).toLocaleString(locale())+'</small></button>').join(''):empty('Noch keine Benachrichtigungen. Dein nächster Konter könnte das ändern.'))+(achievements.length?'<div class="modal-section-title">DEINE AUSZEICHNUNGEN</div>'+badgeStrip(achievements):'')+'<button class="text-link" data-studio="push">Push auf diesem Gerät verwalten ↗</button>','notifications');
}
async function openNotice(id){const data=await api('notifications'),n=data.notices.find(n=>n.id===id);if(!n)throw Error('Der Inhalt ist nicht mehr verfügbar.');await api('notifications/read',{id});
  if(['replies','reactions'].includes(n.type)){await refresh();if(!posts.some(p=>p.id===n.target))throw Error('Der Beitrag ist nicht mehr verfügbar.');await comments(n.target);}
  else{const d=await api('people'),r=d.requests.find(r=>r.id===n.target);if(!r)throw Error('Dieser Chat ist nicht mehr verfügbar.');if(r.status!=='accepted'){await inbox();return;}await openChat(r.id,{id:r.sender===user.id?r.receiver:r.sender,name:r.name,color:r.color});if(['invitations','chess'].includes(n.type)){gamesVisible=true;await loadChatGames();}}
  await sync();
}
async function settings(){const prefs=user?(await api('settings')).settings:{language:locale(),theme:document.body.dataset.theme,effects:globalThis.fMotion?.enabled()??!reduced()};if(user)await sync();
  panel(head('DEIN REVIER. DEINE REGELN.','Einstellungen','settings')+'<div class="modal-section-title">DEINE FARBWELT</div>'+themePicker()+'<label class="studio-field"><span>Sprache</span><select id="studio-language">'+[['de','Deutsch'],['en','English'],['ru','Русский'],['uk','Українська']].map(([code,name])=>'<option value="'+code+'" '+(prefs.language===code?'selected':'')+'>'+name+'</option>').join('')+'</select></label><label class="studio-toggle"><span>Bewegte Effekte</span><input type="checkbox" data-setting="effects" '+(prefs.effects?'checked':'')+'></label>'+(globalThis.fMotion?.preview||'')+(user?'<label class="studio-toggle"><span>Dezente Töne bei Erfolgen</span><input type="checkbox" data-studio-pref="sound" '+(overview?.preferences.sound?'checked':'')+'></label><label class="studio-toggle"><span>Optionales Vibrationsfeedback</span><input type="checkbox" data-studio-pref="haptics" '+(overview?.preferences.haptics?'checked':'')+'></label><p class="form-hint">Töne und Vibration sind freiwillig. Vibration wird nur auf unterstützten Geräten verwendet.</p><div class="modal-section-title">BENACHRICHTIGUNGEN</div>'+[['enabled','Alle Benachrichtigungen'],['messages','Private Nachrichten'],['invitations','Spieleinladungen'],['chess','Schachzüge und Spielende'],['replies','Antworten auf Kommentare'],['reactions','Reaktionen auf Beiträge']].map(([id,label])=>'<label class="studio-toggle"><span>'+label+'</span><input type="checkbox" data-setting="'+id+'" '+(prefs[id]?'checked':'')+'></label>').join('')+'<button class="text-link" data-studio="push">Push auf diesem Gerät verwalten ↗</button><div class="modal-section-title">DEIN START</div><button class="text-link" data-studio="onboarding">Einführung erneut starten ↗</button><button class="text-link" data-studio="feedback">Feedback senden ↗</button>':'<p class="form-hint">Deine Auswahl wird auf diesem Gerät gespeichert.</p>'),'settings');
  globalThis.fMotion?.update();
}
async function feedback(){if(!requireUser())return;await sync();panel(head('WIR HÖREN ZU','Feedback','message')+'<p>Was können wir besser machen? Melde einen Fehler oder schlage Spiele, Musik und neue Funktionen vor.</p><form id="studio-feedback-form"><label class="studio-field"><span>Worum geht’s?</span><select name="kind" required><option value="bug">Ein Fehler</option><option value="idea">Eine Idee</option><option value="game">Ein Spielwunsch</option><option value="music">Ein Musikwunsch</option><option value="other">Etwas anderes</option></select></label><label class="studio-field"><span>Deine Nachricht</span><textarea name="body" minlength="10" maxlength="1200" required placeholder="Was ist passiert oder was wünschst du dir?"></textarea></label><p class="form-hint">Keine Passwörter oder privaten Nachrichten anderer Personen einfügen. Für problematische Inhalte nutze bitte „Melden“ direkt am Inhalt.</p><p class="form-error" role="alert"></p><button class="button dark full" type="submit">Feedback senden ↗</button></form>'+(user.isAdmin?'<button class="text-link" data-studio="admin-feedback">Rückmeldungen verwalten ↗</button>':'')+(overview?.feedback.length?'<div class="modal-section-title">DEINE LETZTEN RÜCKMELDUNGEN</div>'+overview.feedback.map(f=>'<div class="feedback-entry"><span>'+tr({new:'Eingegangen',planned:'Geplant',done:'Umgesetzt',closed:'Abgeschlossen'}[f.status])+'</span><p data-user-content>'+esc(f.body)+'</p><time>'+new Date(f.created).toLocaleDateString(locale())+'</time></div>').join(''):''),'feedback');}
async function adminFeedback(){if(!user?.isAdmin)return;const d=await api('studio/admin-feedback');panel(head('COMMUNITY-FEEDBACK','Rückmeldungen verwalten','message')+(d.feedback.length?d.feedback.map(f=>'<article class="feedback-entry"><strong data-user-content>'+esc(f.name)+'</strong><span>'+esc(f.kind)+' · #'+f.id+'</span><p data-user-content>'+esc(f.body)+'</p><select data-feedback-id="'+f.id+'" aria-label="Bearbeitungsstatus">'+[['new','Eingegangen'],['planned','Geplant'],['done','Umgesetzt'],['closed','Abgeschlossen']].map(([id,label])=>'<option value="'+id+'" '+(id===f.status?'selected':'')+'>'+label+'</option>').join('')+'</select></article>').join(''):empty('Noch keine Rückmeldungen eingegangen.')),'feedback');}

async function onboarding(reset=false){if(!requireUser())return;await sync();onboardStep=reset?0:Math.min(3,overview?.preferences.onboarding_step||0);onboardAnswer=false;renderOnboarding();}
function renderOnboarding(){const slides=[['DEINE FARBWELT','Welche Farben magst du?','Du kannst die Farben später jederzeit ändern. Wähle den Look, in dem du dich wohlfühlst.','bloom'],['DEINE BELEIDIGUNGEN','Große Klappe. Klares Guthaben.','300 Beleidigungen pro Tag. Preise stehen vor jeder kostenpflichtigen Aktion. Ein Like bringt der anderen Person +2, ein Dislike −5.','bolt'],['FRECH. CHARMANT. FAIR.','Wortwitz braucht Grenzen.','Drohen, Belästigen und Angriffe auf Körper oder Identität gehören nicht hierher. Was machst du, wenn ein Konter die Grenze überschreitet?','heart'],['ZU ZWEIT IST’S BESSER','Ein Ja von beiden.','Ein neuer Chat beginnt mit einer Anfrage. Erst wenn die andere Person annimmt, könnt ihr schreiben und gemeinsam spielen. Lesen bleibt kostenlos.','chat']];const [k,title,copy,ic]=slides[onboardStep];
  panel(head(k,title,ic)+'<div class="onboarding-art"><span>'+svg(ic)+'</span></div><p>'+copy+'</p>'+(onboardStep===0?themePicker():onboardStep===1?'<div class="studio-featured"><h3>'+Number(user.balance).toLocaleString('de-DE')+' Beleidigungen</h3><button class="button dark small" '+(user.canClaim?'data-action="daily"':'disabled')+'>'+(user.canClaim?'300 Tagespunkte abholen':'Heute schon abgeholt ✓')+'</button></div>':onboardStep===2?'<div class="onboarding-choices"><button data-studio="onboarding-answer" data-correct="1" class="'+(onboardAnswer?'correct':'')+'">Melden oder blockieren</button><button data-studio="onboarding-answer" data-correct="0">Einfach weiter eskalieren</button></div><p id="onboarding-answer-note" class="form-hint" aria-live="polite">'+(onboardAnswer?tr('Genau. Deine Grenzen zählen.'):'')+'</p>':'<div class="studio-featured"><p>Text senden: 5 Beleidigungen · Chat-Foto senden: 20 · Lesen und Spielzüge: kostenlos.</p></div>')+'<div class="onboarding-dots" aria-label="Schritt '+(onboardStep+1)+' von 4">'+[0,1,2,3].map(i=>'<i class="'+(i<=onboardStep?'active':'')+'"></i>').join('')+'</div><div class="onboarding-footer"><button class="text-link" data-action="close">Später</button><div>'+(onboardStep?'<button class="mini-button" data-studio="onboarding-back">Zurück</button> ':'')+'<button class="button dark" data-studio="onboarding-next" '+(onboardStep===2&&!onboardAnswer?'disabled':'')+'>'+(onboardStep===3?'Ab in den Feed ↗':'Weiter ↗')+'</button></div></div>','onboarding');}
async function advanceOnboarding(back=false){if(!user)return;if(!back&&onboardStep===2&&!onboardAnswer)return;const next=back?Math.max(0,onboardStep-1):onboardStep+1;await api('studio/preferences',{onboarding_step:Math.min(4,next),onboarding_done:next===4});if(next===4){closeModal();setCurrent('feed');toast('Du kannst jetzt loslegen.');return;}onboardStep=next;onboardAnswer=false;renderOnboarding();}

async function search(){if(!requireUser())return;const data=await api('people');panel(head('FINDE DEINEN NÄCHSTEN KONTER','Entdecken','search')+'<label class="studio-field"><span>Beiträge und Menschen</span><input id="studio-search" type="search" placeholder="Name, Thema oder ein guter Spruch …" autocomplete="off"></label><div id="studio-search-results" class="search-results"></div>','search');const input=$('#studio-search');input.addEventListener('input',()=>{const q=input.value.trim().toLocaleLowerCase(locale());const matches=q?posts.filter(p=>(p.body+' '+p.name+' '+p.category+' '+tr(p.category||'')+' '+(p.demo?tr(p.body):'')).toLocaleLowerCase(locale()).includes(q)).slice(0,15):[];const people=q?data.people.filter(p=>p.name.toLocaleLowerCase(locale()).includes(q)).slice(0,10):[];$('#studio-search-results').innerHTML=q?(people.length?'<div class="modal-section-title">MENSCHEN</div>'+people.map(p=>'<div class="rank-row">'+avatar(p)+'<button class="author-button" data-action="member" data-id="'+p.id+'" data-user-content>'+esc(p.name)+'</button></div>').join(''):'')+(matches.length?'<div class="modal-section-title">BEITRÄGE IM AKTUELLEN FEED</div>'+matches.map(p=>'<button class="activity-notice" data-action="jump-post" data-id="'+p.id+'"><strong data-user-content>'+esc(p.name)+'</strong><p class="search-snippet" data-user-content>'+esc(p.demo?tr(p.body):p.body)+'</p></button>').join(''):'')+(!matches.length&&!people.length?empty('Keine passenden Ergebnisse.'):'' ):'<p class="form-hint">Durchsuche den aktuellen Feed und die sichtbaren Konten.</p>';});input.focus();}

async function share(){if(!requireUser())return;const awardId=arguments[0]?.dataset?.award;await sync();if(!overview)throw Error('Dein Rekord konnte nicht geladen werden.');const m=overview.metrics,isDino=m.dinoBest>0,score=isDino?m.dinoBest:m.wins;
  const award=awardId&&overview.achievements.find(a=>a.id===awardId&&a.unlocked);
  if(awardId&&!award)throw Error('Diese Auszeichnung ist noch nicht freigeschaltet.');
  panel(head('LASS DEINEN REKORD SPRECHEN',award?'Erfolg teilen':'Rekord teilen','share')+'<canvas id="share-canvas" class="share-card-preview" width="1200" height="760" aria-label="Deine persönliche Rekordkarte"></canvas><p class="form-hint">Die Karte enthält deinen Namen und den Link zu Feindschaft.</p><div class="share-buttons"><button class="button dark" data-studio="share-native" disabled>Teilen ↗</button><button class="button outline" data-studio="share-copy" disabled>Bild kopieren</button><button class="button outline" data-studio="share-download" disabled>Bild speichern</button></div><button class="text-link" data-studio="share-link">Link kopieren ↗</button>','share');
  shareBlob=null;const canvas=$('#share-canvas'),c=canvas.getContext('2d'),style=getComputedStyle(document.body),accent=style.getPropertyValue('--accent').trim()||'#d697ff',bg=style.getPropertyValue('--app-bg').trim()||'#090611';c.fillStyle=bg;c.fillRect(0,0,1200,760);
  const ink=style.getPropertyValue('--fg').trim()||'#f9f6f4';
  c.fillStyle=accent;c.fillRect(68,152,1064,4);
  c.font='italic bold 64px Georgia,serif';c.fillText('Feindschaft',68,107);
  c.font='bold 44px system-ui';c.fillText(tr(award?'Auszeichnung':isDino?'DINO-REKORD':'GEWONNENE DUELLE'),68,260,1060);
  c.fillStyle=ink;
  if(award){
    c.font='bold 86px system-ui';c.fillText(tr(award.name),66,400,1060);
    c.font='42px system-ui';c.fillText(tr(award.description),70,474,1060);
  }else{
    c.font='bold 170px system-ui';c.fillText(fmt(score)+(isDino?' m':''),60,462,1060);
  }
  c.font='500 52px system-ui';c.fillText(user.name,70,564,1050);
  c.fillStyle=accent;c.font='400 43px system-ui';c.fillText(location.origin,70,681,1050);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!canvas.isConnected)return;
  if(!blob){toast('Das Bild konnte nicht erstellt werden. Du kannst den Link kopieren.');return;}
  shareBlob=blob;
  for(const b of document.querySelectorAll('.share-buttons button'))b.disabled=false;
}
function shareFile(){if(!shareBlob)throw Error('Deine Karte wird noch erstellt. Bitte kurz warten.');return new File([shareBlob],'Feindschaft-Rekord.png',{type:'image/png'});}
async function shareNative(){const file=shareFile();try{if(navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]}))){await navigator.share({files:[file],title:'Feindschaft',text:tr('Feindschaft')});return;}downloadShare();toast('Deine Rekordkarte wird als Bild gespeichert.');}catch(e){if(e.name!=='AbortError')downloadShare();}}
function downloadShare(){const file=shareFile(),url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function copyShare(){shareFile();if(navigator.clipboard?.write&&globalThis.ClipboardItem){try{await navigator.clipboard.write([new ClipboardItem({'image/png':shareBlob})]);toast('Rekordkarte kopiert.');return;}catch{}}downloadShare();toast('Dein Browser unterstützt das Kopieren nicht. Die Karte wird heruntergeladen.');}

const actions={feed:()=>{closeModal();setFilter('Alle');setCurrent('feed');},dashboard,achievements:()=>achievements(),games:gamesHub,leaderboard:()=>leaderboard(),settings,feedback,search,share,notifications,
 discover:()=>{if(requireUser())globalThis.activityUI?.discover();},push:()=>{if(requireUser())globalThis.activityUI?.settings();},
 'rank-tab':b=>leaderboard(b.dataset.kind),'invite-game':b=>inviteGame(b.dataset.gameType),'resume-game':b=>resumeGame(Number(b.dataset.id)),
 'admin-feedback':adminFeedback,'open-notice':b=>openNotice(Number(b.dataset.id)),
 'notices-read':async()=>{const d=await api('notifications');for(const n of d.notices.filter(n=>!n.read_at))await api('notifications/read',{id:n.id});await notifications();},
 onboarding:()=>onboarding(true),'onboarding-next':()=>advanceOnboarding(),'onboarding-back':()=>advanceOnboarding(true),
 'onboarding-answer':b=>{if(b.dataset.correct==='1'){onboardAnswer=true;renderOnboarding();feedbackSignal();}else{const n=$('#onboarding-answer-note');if(n)n.textContent=tr('Du musst dich nicht auf Streit einlassen. Melden und blockieren schützt deine Grenzen.');}},
 theme:async b=>{
   const theme=b.dataset.themeChoice,previous=document.body.dataset.theme;
   applyTheme(theme);
   try{await saveSetting('theme',theme);}catch(error){applyTheme(previous);throw error;}
 },
 'share-award':share,'share-native':shareNative,'share-copy':copyShare,'share-download':downloadShare,
 'share-link':async()=>{try{await navigator.clipboard.writeText(location.origin);toast('Link kopiert.');}catch{prompt('Link kopieren',location.origin);}},
};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-studio]');if(!b||b.disabled)return;const action=actions[b.dataset.studio];if(!action)return;e.preventDefault();b.disabled=true;try{await action(b);}catch(error){toast(error.message);}finally{b.disabled=false;}});
document.addEventListener('pointerup',e=>{const b=e.target.closest('button');if(!b||b.disabled||b.closest('.chess-board,.game-board,.dino-stage'))return;if(!b.classList.contains('like'))effect(b.getBoundingClientRect(),false);});
// Apply only the latest confirmed preference. A background refresh cannot
// roll the language, effects or colour back to the previous account state.
let pendingSave=Promise.resolve();
function saveSetting(key,value){
  const uid=user?.id;
  const task=pendingSave.then(async()=>{
    if(user?.id!==uid)return;
    if(user){
      const response=await api('settings',{[key]:value});
      if(user?.id!==uid)return;
      globalThis.activityUI?.applySaved(response.settings);
    }else{
      guestPrefs[key]=value;
      if(key==='effects')globalThis.fMotion?.motion(value);
      if(key==='language'){preferenceStorage('f-language',value);globalThis.fLocale?.set(value);}
    }
  });
  pendingSave=task.catch(()=>{});
  return task;
}
document.addEventListener('change',async e=>{const target=e.target;try{
  if(target.id==='studio-language'||target.dataset.setting){
    const key=target.dataset.setting||'language';
    const value=key==='language'?target.value:target.checked;
    target.disabled=true;
    try{await saveSetting(key,value);}
    catch(error){if(key==='language')target.value=locale();throw error;}
    finally{target.disabled=false;}
  }
  if(target.dataset.studioPref){const key=target.dataset.studioPref;if(!user)return;const p=await api('studio/preferences',{[key]:target.checked});if(overview)overview.preferences=p.preferences;toast('Gespeichert');}
  if(target.dataset.feedbackId){await api('studio/admin-feedback',{id:Number(target.dataset.feedbackId),status:target.value});toast('Bearbeitungsstatus gespeichert.');}
}catch(error){if(target.type==='checkbox')target.checked=!target.checked;toast(error.message);}});
document.addEventListener('submit',async e=>{
  if(e.target.id==='studio-feedback-form'){e.preventDefault();const f=e.target,b=e.submitter,uid=user?.id;if(!uid)return;b.disabled=true;const fd=new FormData(f);try{const d=await api('studio/feedback',{kind:fd.get('kind'),body:fd.get('body')});if(user?.id!==uid)return;panel(head('DANKE FÜR DEIN FEEDBACK','Ist angekommen.','check')+'<div class="feedback-success"><span>✓</span><p>Deine Rückmeldung #'+d.id+' ist gespeichert. Du findest ihren Status im Feedback-Bereich.</p><button class="button dark" data-action="close">Zurück zu Feindschaft ↗</button></div>','feedback');await sync();}catch(error){f.querySelector('.form-error').textContent=error.message;}finally{b.disabled=false;}}
  if(e.target.id==='studio-invite-form'){e.preventDefault();const f=e.target,b=e.submitter;const fd=new FormData(f);b.disabled=true;try{const request=Number(fd.get('request'));if(!request)throw Error('Bitte wähle einen Chat.');f.dataset.token??=crypto.randomUUID();await api('game-create',{request,type:f.dataset.gameType,expectedCost:5,sendToken:f.dataset.token});const d=await api('people'),r=d.requests.find(r=>r.id===request);user=(await api('me')).user;updateUser();await openChat(request,{id:r.sender===user.id?r.receiver:r.sender,name:r.name,color:r.color});gamesVisible=true;await loadChatGames();}catch(error){if(f.isConnected)f.querySelector('.form-error').textContent=error.message;else toast(error.message);}finally{b.disabled=false;}}
});
addEventListener('f:api',e=>{const {route,result,write}=e.detail;if(route==='register'){pendingNewAccount=true;}if(result.user&&typeof result.user.id==='number'&&result.user.id===user?.id){/* The caller owns the account state; sync after it resumes. */}
  if(write&&!route.startsWith('studio/')){if(['daily','message','game-create','game-action','upload-post','upload-chat'].includes(route))feedbackSignal();clearTimeout(syncTimer);syncTimer=setTimeout(()=>sync(),180);}
});
function chatViewport(){
  const v=window.visualViewport,root=document.documentElement;
  const chat=document.querySelector('#modal[open][data-view="chat"] #messages');
  const stick=chat&&chat.scrollHeight-chat.clientHeight-chat.scrollTop<65;
  root.style.setProperty('--chat-height',(v?.height||innerHeight)+'px');
  root.style.setProperty('--chat-top',(v?.offsetTop||0)+'px');
  root.classList.toggle('short-chat',(v?.height||innerHeight)<455);
  if(stick)requestAnimationFrame(()=>{chat.scrollTop=chat.scrollHeight;});
}
window.visualViewport?.addEventListener('resize',chatViewport);
window.visualViewport?.addEventListener('scroll',chatViewport);
window.addEventListener('resize',chatViewport);chatViewport();
document.addEventListener('visibilitychange',()=>{document.body.classList.toggle('document-hidden',document.hidden);if(!document.hidden)sync();});
modal.addEventListener('close',()=>{if(!modal.open&&!document.querySelector('.activity-dialog[open]'))setCurrent('feed');});
let queued=false;new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;icons();if(modal.open){modal.dataset.view=modalView;if(modalView==='chats'||modalView==='chat')setCurrent('chats');else if(modalView==='profile')setCurrent('profile');}});}).observe(document.body,{childList:true,subtree:true});
const perf={lcp:null,cls:0,interactionMax:0};try{new PerformanceObserver(list=>{for(const e of list.getEntries())perf.lcp=e.startTime;}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)perf.cls+=e.value;}).observe({type:'layout-shift',buffered:true});new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.interactionId)perf.interactionMax=Math.max(perf.interactionMax,e.duration);}).observe({type:'event',buffered:true,durationThreshold:16});}catch{}
globalThis.fPerformance=perf;
globalThis.fStudio={motion:globalThis.fMotion?.motion,gameDrawing,sync,games:gamesHub,setCurrent,profileBadges,applyTheme,effect,achievements,badgeStrip,settings,startOnboarding:()=>onboarding(true),wallet:()=>animateBalance(user?Number(user.balance||0):null),icons};
applyTheme(document.documentElement.dataset.theme||document.body.dataset.theme||'night');icons();setInterval(()=>{if(!document.hidden)sync();},15000);sync();
})();
