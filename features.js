// Media, free chat games and the community archive. Uses the existing session/API.
let postUploadToken = null;
let photoTimer = null;
let photoGeneration = 0;
let currentPhotoURL = null;
let gamesVisible = false;

function reactionBurst(rect, symbol = '✱') {
  if(globalThis.fStudio){globalThis.fStudio.effect(rect,true);return;}
  if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 4; i++) {
    const particle = document.createElement('span'); particle.className = 'effect-particle';
    particle.textContent = symbol; particle.setAttribute('aria-hidden', 'true');
    particle.style.left = (rect.left + rect.width / 2 + (i - 1.5) * 15) + 'px';
    particle.style.top = (rect.top - i % 2 * 9) + 'px';
    document.body.append(particle); setTimeout(() => particle.remove(), 850);
  }
}

function points(value) { return Number(value || 0).toLocaleString('de-DE', { maximumFractionDigits: 1 }); }
function postLabel(p){
  return p.body||({image:'Foto',video:'Video',audio:'Musik'})[p.media?.kind]||'Beitrag';
}
function renderPostMedia(p) {
  const m = p.media;
  if (!m) return '';
  if (m.kind === 'image') {
    if(m.view_mode==='once'&&!m.owned)return `<div class="post-media photo-locked"><span>◷</span><strong>20-Sekunden-Foto</strong>${m.viewed?'<p>Bereits geöffnet · nicht erneut verfügbar</p>':`<button class="button dark" data-action="unlock" data-id="${m.id}">Einmal öffnen · ${points(m.open_price)} ✱</button><small>Jede Person kann dieses Foto einmal 20 Sekunden ansehen.</small>`}</div>`;

    return `<div class="post-media photo-card">${m.unlocked
      ? `<button class="photo-preview" data-action="view-photo" data-id="${m.id}" aria-label="Foto vergrößern"><img src="/media/${m.id}" alt="Foto von ${esc(p.name)}" loading="lazy" decoding="async" width="1200" height="900" data-photo="${m.id}"></button><small>${m.owned ? `Dein Foto · andere öffnen für ${points(m.open_price)} ✱ · dein Anteil ${points(m.open_price / 2)} ✱` : 'Freigeschaltet · ohne erneute Kosten'}</small>`
      : `<div class="photo-locked"><span aria-hidden="true">▧</span><strong>Ein Foto. Dein nächster Einblick.</strong><button class="button dark small" data-action="unlock" data-id="${m.id}">${m.open_price ? `Foto öffnen · ${points(m.open_price)} ✱` : 'Foto öffnen · kostenlos'}</button><small>${points(m.open_price / 2)} ✱ gehen an ${esc(p.name)} · einmalig pro Person</small><small>${m.view_mode==='permanent'?'Dauerhaft ansehen · bis zur manuellen Löschung':'Bis zum Ablauf erneut ansehen'}</small></div>`}</div>`;
  }
  return m.kind === 'video'
    ? `<video class="post-media feed-video" controls playsinline preload="none" data-src="/media/${m.id}" aria-label="Video von ${esc(p.name)}"></video>`
    : `<div class="audio-card" data-audio-card="${m.id}"><div class="record-art" aria-hidden="true"><span>f✱</span></div><div class="audio-info"><small>Musik</small><strong>${p.body?`<span data-user-content>${esc(p.body.slice(0,80))}</span>`:`<span>Musik von</span> <span data-user-content>${esc(p.name)}</span>`}</strong><span><span>Von</span> <span data-user-content>${esc(p.name)}</span> · <span>kostenlos anhören</span></span></div><button class="audio-play" data-action="play-music" data-id="${m.id}" aria-label="Musik von ${esc(p.name)} abspielen">▶</button><div class="audio-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div>`;
}

/* File controls share one transfer path. Never send a second paid request
   just because a progress event is late or an HTTP response is lost. */
const uploadKind=file=>!file?'':/\.(jpe?g|jfif|png|webp|heic|heif|avif)$/i.test(file.name)?'image':
  /\.(mp4|webm|mov|m4v)$/i.test(file.name)?'video':/\.(mp3|m4a|ogg|wav)$/i.test(file.name)?'audio':
  /\.(pdf|docx|pptx|xlsx|txt|md|java|js|css|html|json)$/i.test(file.name)?'document':'';
function needsCategory(file){return ['image','video'].includes(uploadKind(file));}
function uploadToken(){
  if(globalThis.crypto?.randomUUID)return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('');
}
function fileDescription(file){
  const unit=file.size<1048576?'KB':'MB';
  return file.name+' · '+(file.size/(unit==='KB'?1024:1048576)).toLocaleString('de-DE',{maximumFractionDigits:1})+' '+unit;
}
function fileHint(file,area){
  if(!file)return '';
  const kind=uploadKind(file);
  if(area==='archive'&&kind!=='document')return 'Bitte wähle ein Dokument. Fotos, Videos und Musik kannst du im Feed posten.';
  if(area==='chat'&&kind!=='image')return 'Im Chat kannst du ein Foto anhängen. Dokumente gehören ins Lernarchiv.';
  if(area==='feed'&&kind==='document')return 'Dokumente kannst du im Lernarchiv hochladen.';
  if(!kind)return 'Bitte wähle ein Foto, einen kurzen Film oder eine Musikdatei aus.';
  const max=kind==='video'?100:kind==='audio'?25:10;
  if(!file.size)return 'Diese Datei ist leer. Wähle bitte eine andere.';
  if(file.size>max*1024**2)return `Diese Datei darf höchstens ${max} MB groß sein.`;
  return '';
}
function transferNotice(el,text='',error=false){
  if(!el)return;
  el.hidden=!text;el.textContent=text;
  el.classList.toggle('transfer-error',!!error);
}
function sendFile(route,fd,notice) {
  return new Promise((resolve,reject)=>{
    const req=new XMLHttpRequest();
    req.open('POST','/api/'+route);
    req.setRequestHeader('X-F-Request','1');
    req.timeout=240000;
    transferNotice(notice,'Datei wird hochgeladen …');
    req.upload.onprogress=e=>{
      if(!e.lengthComputable)return;
      const percent=Math.floor(e.loaded*100/e.total);
      transferNotice(notice,percent<100?`Hochladen · ${percent} %`:'Übertragen. Datei wird geprüft …');
    };
    req.onload=()=>{
      let result;try{result=JSON.parse(req.responseText);}catch{}
      if(!result||req.status<200||req.status>=300){
        return reject(Error(result?.error||(req.status===413?'Diese Datei ist zu groß.':'Der Server konnte den Upload nicht bestätigen. Prüfe kurz, ob die Datei angekommen ist.')));
      }
      window.dispatchEvent(new CustomEvent('f:api',{detail:{route,result,write:true}}));resolve(result);
    };
    req.onabort=req.ontimeout=req.onerror=()=>reject(Error('Verbindung unterbrochen. Prüfe kurz, ob die Datei angekommen ist.'));
    req.send(fd);
  });
}
function lockUpload(form,busy){
  if(!form)return;
  form.setAttribute('aria-busy',String(busy));
  for(const control of form.querySelectorAll('button,textarea,input,select')){
    if(busy){if(!control.disabled){control.dataset.transferLock='1';control.disabled=true;}}
    else if(control.dataset.transferLock){delete control.dataset.transferLock;control.disabled=false;}
  }
}
function queuePreview(input,panel,area) {
  const file=input.files[0];
  const image=panel.querySelector('img'),name=panel.querySelector('[data-file-name]');
  if(image){
    if(image.dataset.previewUrl)URL.revokeObjectURL(image.dataset.previewUrl);
    delete image.dataset.previewUrl;image.removeAttribute('src');image.hidden=true;
    if(uploadKind(file)==='image'&&!fileHint(file,area)){
      const url=URL.createObjectURL(file);
      image.dataset.previewUrl=url;
      image.onload=()=>{if(image.dataset.previewUrl===url)image.hidden=false;};
      image.onerror=()=>{image.hidden=true;};
      image.src=url;
    }
  }
  if(name)name.textContent=file?fileDescription(file):'';
  panel.hidden=!file;
}
function chooseFeedFile(){
  const input=$('#post-file'),file=input.files[0];
  postUploadToken=null;
  $('#upload-rights input').checked=false;
  $('#post-body').placeholder=file?'Beschreibung hinzufügen (freiwillig)':'Was gibt’s Neues?';
  const form=$('#post-form'),bottom=form.querySelector('.composer-bottom'),submit=form.querySelector('button[type=submit]');
  form.classList.toggle('has-file',!!file);
  // With a file, put categories and consent before the single submit button.
  if(file)form.insertBefore(submit,$('#post-transfer'));else bottom.append(submit);
  bottom.hidden=uploadKind(file)==='document';
  queuePreview(input,$('#post-attachment'),'feed');
  $('#upload-rights').hidden=!file||uploadKind(file)==='document';
  const error=fileHint(file,'feed');
  transferNotice($('#post-transfer'),error,!!error&&uploadKind(file)!=='document');
  $('#archive-instead').hidden=uploadKind(file)!=='document';
  updateUploadPrice();
}
function updateUploadPrice() {
  const hint=$('#upload-price'),file=$('#post-file')?.files[0],select=$('#post-category');
  if(!hint||!select)return;
  const kind=uploadKind(file),photo=kind==='image',category=categories.find(c=>String(c.id)===select.value);
  const field=$('#photo-mode-field');
  if(field)field.hidden=!photo;
  select.required=needsCategory(file);
  if(select.options?.[0])select.options[0].textContent=select.required?'Kategorie wählen':'Ohne Kategorie';
  const button=$('#post-form button[type="submit"]');
  if(button)button.hidden=kind==='document';
  select.hidden=kind==='document';
  if(button)button.textContent=photo&&category?`Posten · ${points(category.photo_price)} ✱`:'Posten';
  hint.hidden=!file;
  if(!file)return;
  if(!category&&select.required){hint.textContent='Wähle eine Kategorie für dein Bild oder Video.';return;}
  hint.textContent=photo
    ? `Foto hochladen: ${points(category.photo_price)} Beleidigungen. Beim Öffnen bekommst du jeweils ${points(category.photo_price/2)}.`
    : kind==='audio'?'Musik hochladen ist kostenlos. Die Kategorie ist freiwillig.':kind==='video'?'Video hochladen ist kostenlos. Höchstens 3 Minuten.':'';
  hint.hidden=!hint.textContent;
}
function validateLocalFile(file) {
  const error=fileHint(file,'feed');if(error)throw Error(error);
  // Metadata decoding varies by browser. The server checks magic bytes,
  // duration, image dimensions and codecs even when local preview is unavailable.
}
async function submitFeedPost(e){
  e.preventDefault();
  if(!requireUser('compose'))return;
  const form=e.target,notice=$('#post-transfer'),input=$('#post-file'),file=input.files[0];
  if(form.getAttribute('aria-busy')==='true')return;
  const body=$('#post-body').value.trim(),category=categories.find(c=>String(c.id)===$('#post-category').value);
  const fail=(text,control)=>{transferNotice(notice,text,true);control?.focus();};
  if(file){
    try{validateLocalFile(file);}catch(err){return fail(err.message);}
    if(!category&&needsCategory(file))return fail('Wähle eine Kategorie für dein Bild oder Video.',$('#post-category'));
    if(!form.querySelector('[name=rights]').checked)return fail('Bitte bestätige die Rechte an dieser Datei.',$('#upload-rights input'));
  }else if(body.length<3)return fail('Bitte schreibe mindestens drei Zeichen.',$('#post-body'));
  const price=uploadKind(file)==='image'?category.photo_price:0;
  if(price&&user.balance<price)return fail('Dein Guthaben reicht für dieses Foto noch nicht aus. Öffne oben dein Guthaben.');
  lockUpload(form,true);
  try{
    let charged=0;
    if(file){
      transferNotice(notice,'Datei wird vorbereitet …');
      const viewMode=$('#photo-mode').value;
      postUploadToken??=uploadToken();
      const fd=new FormData();
      fd.set('body',body);fd.set('category',category?.id||'');fd.set('rights','true');
      fd.set('viewMode',viewMode);fd.set('expectedPrice',price);fd.set('uploadToken',postUploadToken);
      fd.set('file',await globalThis.fMedia?.prepare(file)||file);
      const result=await sendFile('upload-post',fd,notice);
      if(result.reset){
        postUploadToken=null;await refresh();
        transferNotice(notice,'Speicher geleert. Bitte poste den Beitrag nach dem Film erneut.',true);return;
      }
      charged=result.charged||0;
    }else await api('post',{body,category:category?.id||null});
    form.reset();chooseFeedFile();$('#char-count').textContent='0 / 280';
    filter='Alle';sort='new';$('#sort').value='new';
    try{await refresh();}catch{transferNotice(notice,'Gespeichert. Lade die Seite für den aktuellen Feed neu.');return;}
    toast(charged?`Foto veröffentlicht. ${points(charged)} Beleidigungen abgezogen.`:'Dein Beitrag ist veröffentlicht.');
  }catch(err){fail(err.message);}finally{lockUpload(form,false);}
}
function clearAttachment(input){
  if(!input||input.disabled)return;
  input.value='';input.dispatchEvent(new Event('change',{bubbles:true}));
}
function assignAttachment(input,files,area) {
  if(!input||input.disabled)return;
  const status=area==='feed'?$('#post-transfer'):area==='chat'?$('#chat-transfer'):$('#extra-transfer');
  if(files.length!==1){transferNotice(status,'Bitte wähle eine einzelne Datei aus.',true);return;}
  try{
    const transfer=new DataTransfer();transfer.items.add(files[0]);input.files=transfer.files;
    if(!input.files.length)throw Error();
    input.dispatchEvent(new Event('change',{bubbles:true}));
  }catch{transferNotice(status,'Bitte nutze die Dateiauswahl.',true);}
}
for(const eventName of ['dragover','dragleave','drop','paste'])document.addEventListener(eventName,e=>{
  const form=e.target.closest?.('#post-form,#message-form,#extra-form');
  if(!form)return;
  if(eventName==='dragleave'){if(!form.contains(e.relatedTarget))form.classList.remove('drop-target');return;}
  const data=e.clipboardData||e.dataTransfer;
  if(!data||!(data.files?.length||Array.from(data.types||[]).includes('Files')))return;
  e.preventDefault();
  if(eventName==='dragover'){form.classList.add('drop-target');return;}
  form.classList.remove('drop-target');
  const area=form.id==='post-form'?'feed':form.id==='message-form'?'chat':'archive';
  assignAttachment(form.querySelector('input[type=file]'),data.files,area);
});



async function submitMessage(e) {
  e.preventDefault();
  const form=e.target,rid=chatId;
  if(form.getAttribute('aria-busy')==='true')return;
  const inp=form.querySelector('#message-input'),input=form.querySelector('#chat-file'),notice=$('#chat-transfer');
  const text=inp.value.trim(),file=input.files[0];
  if(!file&&!text)return;
  const visible=()=>form.isConnected&&chatId===rid;
  let photoSent=false;
  lockUpload(form,true);
  try{
    const error=fileHint(file,'chat');
    if(error)throw Error(error);
    if(user.balance<(text?5:0)+(file?20:0))throw Error('Dafür hast du nicht genug Beleidigungen.');
    transferNotice(notice);
    if(file){
      transferNotice(notice,'Foto wird vorbereitet …');
      form.dataset.photoToken??=uploadToken();
      const fd=new FormData();
      fd.set('request',rid);fd.set('rights','true');fd.set('expectedCost','20');
      fd.set('sendToken',form.dataset.photoToken);
      fd.set('file',await globalThis.fMedia?.prepare(file)||file);
      const upload=await sendFile('upload-chat',fd,notice);
      delete form.dataset.photoToken;
      if(upload.reset){await refresh();throw Error('Speicher geleert. Bitte sende das Foto nach dem Film erneut.');}
      input.value='';photoSent=true;
      if(visible())$('#chat-attachment').hidden=true;
    }
    if(text){
      if(form.dataset.textSignature!==text){
        form.dataset.textSignature=text;form.dataset.textToken=uploadToken();
      }
      await api('message',{request:rid,body:text,expectedCost:5,sendToken:form.dataset.textToken});
      delete form.dataset.textSignature;delete form.dataset.textToken;
      if(inp.value.trim()===text)inp.value='';
    }
    transferNotice(notice);
    try{
      user=(await api('me')).user;updateWallet();
      if(visible())await loadMessages();
      if(visible())$('#messages').scrollTop=$('#messages').scrollHeight;
    }catch{transferNotice(notice,'Gesendet. Der Chat konnte noch nicht aktualisiert werden.');}
    if(visible()&&!file){lockUpload(form,false);inp.focus();}
  }catch(err){
    const detail=(photoSent?'Das Foto wurde gesendet. Der Text steht noch im Eingabefeld. ':'')+err.message;
    if(visible())transferNotice(notice,detail,true);else toast(detail);
    if(photoSent&&visible()){try{user=(await api('me')).user;updateWallet();if(visible())await loadMessages();}catch{}}
  }finally{lockUpload(form,false);if(visible())updateChatSendPrice();}
}
function chooseDocument(){
  const input=$('#extra-file'),file=input.files[0],title=$('#extra-title'),body=$('#extra-body');
  const error=fileHint(file,'archive');
  queuePreview(input,$('#extra-attachment'),'archive');
  $('#extra-form [name=rights]').checked=false;
  title.required=body.required=!file;
  title.minLength=body.minLength=file?0:3;
  if(!title.value||title.value===title.dataset.suggested){
    title.value=file?file.name.replace(/\.[^.]+$/,'').slice(0,100):'';
    title.dataset.suggested=title.value;
  }
  transferNotice($('#extra-transfer'),error,!!error);
}


function photoDialog() {
  let dialog = $('#photo-viewer');
  if (!dialog) {
    dialog = document.createElement('dialog'); dialog.id = 'photo-viewer'; dialog.setAttribute('aria-labelledby', 'photo-title');
    document.body.append(dialog);
    dialog.addEventListener('close', () => { clearInterval(photoTimer); photoGeneration++; if (currentPhotoURL) URL.revokeObjectURL(currentPhotoURL); currentPhotoURL = null; dialog.replaceChildren(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && dialog.dataset.once === 'true' && dialog.open) closePhotoViewer(); });
  }
  return dialog;
}
function closePhotoViewer() { const dialog = $('#photo-viewer'); if (dialog?.open) dialog.close(); }

async function displayPhoto(url, expiresIn = null) {
  const dialog = photoDialog(), generation = ++photoGeneration;
  const deadline = expiresIn === null ? null : Date.now() + expiresIn;
  dialog.dataset.mediaId=/\/media\/(\d+)/.exec(url)?.[1]||'';dialog.dataset.chat=String(modalView==='chat');
  dialog.dataset.once = String(deadline !== null);
  dialog.innerHTML = `<button class="modal-close" data-action="close-photo" aria-label="Foto schließen">×</button><h2 id="photo-title">${deadline ? 'Einmal-Foto' : 'Foto ansehen'}</h2><p id="photo-time" role="status">Foto wird geladen …</p><div id="photo-content"></div><button class="text-link report-photo" data-action="report" data-type="media" data-id="${dialog.dataset.mediaId}">Foto melden</button><p class="form-hint">${deadline ? 'Nach dem Schließen oder Ablauf nicht erneut zu öffnen. Screenshots und externe Kopien können technisch nicht verhindert werden.' : 'Bereits freigeschaltet. Erneutes Ansehen ist kostenlos. Screenshots können weder zuverlässig verhindert noch erkannt werden.'}</p>`;
  if (!dialog.open) dialog.showModal();
  clearInterval(photoTimer);
  if (deadline) photoTimer = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    const status = $('#photo-time'); if (status) status.textContent = `${remaining} Sekunden verbleiben`;
    if (!remaining) { closePhotoViewer(); if (modalView === 'chat') loadMessages().catch(() => {}); }
  }, 200);
  try {
    const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store' });
    if (!response.ok) { const data = await response.json().catch(() => ({})); throw Error(data.error || 'Foto konnte nicht geladen werden.'); }
    const blob = await response.blob();
    if (generation !== photoGeneration || !dialog.open) return;
    const objectURL = URL.createObjectURL(blob), image = new Image(); currentPhotoURL = objectURL;
    image.draggable=false;image.addEventListener('contextmenu',event=>event.preventDefault());image.alt = 'Geöffnetes Foto'; image.className = 'full-photo'; image.src = objectURL;
    await image.decode();
    if (generation !== photoGeneration || !dialog.open) return;
    const mark=document.createElement('small');mark.className='photo-watermark';mark.textContent=(user?.name||'')+' · '+new Date().toLocaleString(globalThis.fLocale?.get()||'de');$('#photo-content').replaceChildren(image,mark);
    if (!deadline) $('#photo-time').textContent = 'Ohne erneute Kosten geöffnet.';
  } catch (error) { if (generation === photoGeneration && dialog.open) $('#photo-content').textContent = error.message + (deadline ? '' : ' Deine Freischaltung bleibt erhalten; du kannst es erneut versuchen.'); }
}

async function confirmPhotoUnlock(id) {
  const m = posts.find(p => p.media?.id === id)?.media;
  if (!m) { await refresh(); throw Error('Bitte öffne den aktuellen Foto-Beitrag erneut.'); }
  if (m.unlocked && m.view_mode!=='once') return displayPhoto('/media/' + id);
  if(m.view_mode==='once'&&m.viewed)throw Error('Dieses Foto wurde bereits geöffnet.');
  showModal(`<div class="modal-eyebrow">FOTO FREISCHALTEN</div><h2 id="modal-title">${m.view_mode==='once'?'Einmal zahlen. 20 Sekunden ansehen.':'Einmal zahlen. Wieder ansehen.'}</h2><p>Dieses Foto kostet <strong>${points(m.open_price)} Beleidigungen</strong>. Davon erhält die hochladende Person ${points(m.open_price / 2)}.</p><p><span>Dein Guthaben: ${points(user.balance)}.</span> ${m.view_mode==='once'?'Nach dem ersten Öffnen bleiben 20 Sekunden. Danach kannst du das Foto nicht erneut öffnen.':m.view_mode==='permanent'?'Dieses Foto bleibt bis zur manuellen Löschung verfügbar.':'Die Freischaltung gilt bis zur Löschung des Beitrags.'}</p><button class="button dark full" data-action="confirm-unlock" data-id="${id}" data-price="${m.open_price}">${points(m.open_price)} ✱ bezahlen &amp; öffnen</button><button class="text-link" data-action="close">Abbrechen</button>`, 'photo-confirm');
}
async function purchasePhoto(id, price) {
  const result = await api('unlock', { media: id, expectedPrice: price });
  user = result.user; updateUser(); closeModal();
  // Show the actual file immediately, not another purchase button.
  await displayPhoto(result.url,result.expires?Math.max(0,result.expires-result.serverNow):null); await refresh();
}
async function openChatPhoto(id) {
  const result = await api('chat-photo-open', { media: id });
  await displayPhoto(result.url, result.expires ? Math.max(0, result.expires - result.serverNow) : null);
  await loadMessages();
}
async function showWalletHistory() {
  if(!requireUser())return;
  user=(await api('me')).user;if(!user)return;updateUser();
  const data=await api('wallet');
  showModal(`<div class="modal-eyebrow">DEINE BELEIDIGUNGEN</div><h2 id="modal-title">${points(data.balance)} Beleidigungen</h2><button class="button dark full" data-action="daily" ${user.canClaim?'':'disabled'}>${user.canClaim?'Belohnungen abholen · 300 ✱':'Heute bereits 300 abgeholt ✓'}</button><p class="form-hint">Einmal täglich · Zeitzone Berlin.</p><h3>Verlauf</h3>${data.entries.length?data.entries.map(e=>`<div class="transaction-row"><span class="transaction-icon">${e.amount>0?'↙':'↗'}</span><div class="transaction-copy"><strong>${esc(e.description)}</strong><small>${new Date(e.created).toLocaleString(globalThis.fLocale?.get()||'de')}</small></div><strong class="transaction-amount ${e.amount>0?'positive':''}">${e.amount>0?'+':''}${points(e.amount)} ✱</strong></div>`).join(''):'<div class="empty">Noch keine Buchungen.</div>'}`, 'wallet-history');
}

function updateChatSendPrice(){
  const input=$('#message-input'),file=$('#chat-file')?.files[0],form=$('#message-form');if(!input||!form)return;
  const cost=(input.value.trim()?5:0)+(file?20:0),button=form.querySelector('button[type="submit"]');
  if(button){button.textContent=(cost||5)+' ↗';button.setAttribute('aria-label','Senden für '+(cost||5)+' Beleidigungen');button.disabled=!cost;}
  const attachment=$('#chat-attachment');if(attachment){attachment.hidden=!file;if(file){attachment.querySelector('span').textContent=fileDescription(file);}}
}

async function renderChatScreen(id, person) {
  gamesVisible = false; chatId = id; chatPerson = person;
  showModal(`<div class="chat-heading"><button class="chat-back" data-action="chats" aria-label="Zurück zu Chats">←</button>${avatar(person)}<div><h2 id="modal-title">${esc(person.name)}</h2></div></div><div class="chat-tools"><button class="mini-button" id="games-toggle" data-action="chat-games" aria-expanded="false" aria-controls="chat-games">Spiele öffnen</button><button class="mini-button" data-action="report" data-type="user" data-id="${person.id}">Melden</button><button class="block-chat" data-action="block" data-id="${person.id}">Blockieren</button></div><section id="chat-games" class="chat-games" hidden aria-label="Spiele für diesen Einzelchat"></section><div class="messages" id="messages" aria-live="polite"></div><div id="chat-attachment" class="chat-attachment" hidden><span data-user-content></span><button type="button" data-action="remove-chat-photo" aria-label="Foto entfernen">×</button></div><p id="chat-transfer" class="transfer-note" role="status" hidden></p><form id="message-form" class="chat-form"><label class="sr-only" for="message-input">Deine Nachricht</label><input id="message-input" name="body" maxlength="1000" autocomplete="off" placeholder="Nachricht"><label class="upload-label" title="Foto senden"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="m4 17 5-5 4 4 3-3 5 5"/><circle cx="15.8" cy="9" r="1.5"/></svg><input id="chat-file"  type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,.jpg,.jfif,.jpeg,.png,.avif,.webp,.heic,.heif" aria-label="Chat-Foto auswählen · Senden kostet 20 Beleidigungen"></label><button class="button dark" type="submit" aria-label="Nachricht senden">5 ↗</button></form><details class="chat-prices"><summary aria-label="Preise und Sichtbarkeit">Text 5 · Foto 20 · Lesen kostenlos</summary><p>Ein Foto ist für die andere Person einmal 20 Sekunden sichtbar. Nachrichten und Fotos werden bei vollem Speicher zurückgesetzt. Offene Meldungen bleiben bis zur Entscheidung bei der Moderation.</p></details>`, 'chat');
  chatId = id;$('#message-input').addEventListener('input',updateChatSendPrice);$('#chat-file').addEventListener('change',()=>{
    delete $('#message-form').dataset.photoToken;
    const error=fileHint($('#chat-file').files[0],'chat');transferNotice($('#chat-transfer'),error,!!error);
    updateChatSendPrice();
  });updateChatSendPrice();
  const load = () => Promise.all([loadMessages(), loadChatGames()]);
  await load(); if(chatId!==id||modalView!=='chat')return; chatTimer = setInterval(() => load().catch(() => {}), 2500);
}
async function loadChatMessages() {
  if (!chatId || modalView !== 'chat' || document.hidden) return;
  const id = chatId, data = await api('messages?request=' + id);
  if (id !== chatId || modalView !== 'chat') return;
  const viewer=$('#photo-viewer');if(viewer?.open&&viewer.dataset.chat==='true'&&viewer.dataset.mediaId&&!data.messages.some(m=>String(m.mediaId)===viewer.dataset.mediaId))closePhotoViewer();
  const box = $('#messages'), old = box.dataset.signature, signature = JSON.stringify([data.reset,data.messages]);
  if (old === signature) return;
  const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
  box.dataset.signature = signature;
  box.innerHTML = data.messages.length ? data.messages.map(m => `<div class="message ${m.sender === user.id ? 'mine' : ''}">${m.mediaId ? ['ready', 'own'].includes(m.photoState) ? `<button class="chat-photo-button" data-action="view-chat-photo" data-id="${m.mediaId}">${m.photoState === 'own' ? 'Dein Foto ansehen · kostenlos' : 'Foto öffnen · einmal 20 Sek. · kostenlos'}</button>` : `<span class="expired-photo">${m.photoState === 'opened' ? 'Foto bereits geöffnet · nicht erneut verfügbar' : 'Foto nicht mehr verfügbar'}</span>` : `<span class="message-body" data-user-content>${esc(m.body)}</span>`}<div class="message-meta"><time>${new Date(m.created).toLocaleTimeString(globalThis.fLocale?.get()||'de', { hour: '2-digit', minute: '2-digit' })}</time><details class="message-options"><summary aria-label="Nachrichtenoptionen">···</summary><div class="message-options-list">${!m.mediaId ? '<button type="button" class="message-delete-button" data-action="delete-chat-text" data-id="'+m.id+'" data-own="'+(m.sender===user.id?'1':'0')+'">'+(globalThis.fMessageDelete?.label()||'Löschen')+'</button>' : ''}<button data-action="report" data-type="message" data-id="${m.id}" aria-label="${m.mediaId?'Dieses Foto melden':'Diese Nachricht melden'}" data-photo="${m.mediaId?'1':'0'}">${m.mediaId?'Foto melden':'Melden'}</button></div></details></div></div>`).join('') : '<div class="empty">Euer Chat ist freigegeben.<br>Schreib etwas oder lade zu einem Spiel ein.</div>';
  if (!data.messages.length && data.reset) box.innerHTML='<p class="reset-note" role="status">Der Chat wurde zurückgesetzt.</p>';
  if (atBottom || !old) box.scrollTop = box.scrollHeight;
}

const chessPieces = {K:'♔',Q:'♕',R:'♖',B:'♗',N:'♘',P:'♙',k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
// Original vector silhouettes: fixed fills, independent of installed chess fonts.
function chessPieceSVG(piece) {
  const shapes = {
    p:'<circle cx="32" cy="19" r="8"/><path d="M26 28h12l-2 12 8 10H20l8-10z"/>',
    r:'<path d="M18 12h7v7h5v-7h5v7h5v-7h7v16l-6 5 2 17H21l2-17-5-5z"/><path d="M23 29h18" fill="none"/>',
    n:'<path d="M20 50l3-11 14-12-11 3-10-5 13-14 2-6 8 6c13 6 13 23 9 39z"/><circle cx="34" cy="18" r="2" fill="currentColor" stroke="none"/><path d="M29 11l-2 8" fill="none"/>',
    b:'<path d="M32 8c-18 15-16 23-5 28l-7 14h24l-7-14c11-5 13-13-5-28z"/><path d="M35 17l-8 10M25 37h14" fill="none"/>',
    q:'<path d="M17 18l9 9 6-15 6 15 9-9-6 25H23z"/><circle cx="16" cy="15" r="3"/><circle cx="32" cy="9" r="3"/><circle cx="48" cy="15" r="3"/><path d="M23 43h18l4 7H19z"/>',
    k:'<path d="M29 6h6v6h6v6h-6v7h-6v-7h-6v-6h6z"/><path d="M22 25h20l-5 17 7 8H20l7-8z"/><path d="M25 41h14" fill="none"/>'
  };
  const white=piece===piece.toUpperCase();
  return `<svg class="chess-piece" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><g fill="${white?'#fffaf0':'#18202d'}" stroke="${white?'#18202d':'#fffaf0'}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${shapes[piece.toLowerCase()]}<path d="M19 51h26l3 7H16z"/></g></svg>`;
}
const chessNames={k:'König',q:'Dame',r:'Turm',b:'Läufer',n:'Springer',p:'Bauer'};
function gamesForDisplay(games) {
  const active=games.filter(g=>['active','invited'].includes(g.status));
  const latest=games.find(g=>g.type==='chess');
  if(latest && !active.some(g=>g.id===latest.id)) active.push(latest);
  if(!active.length && games.length) active.push(games[0]);
  return active;
}
function chessBoard(g, ownTurn) {
  const white = g.creator === user.id;
  const order = Array.from({length:64},(_,i)=>white?i:63-i);
  const ownSide = white ? piece => piece && piece === piece.toUpperCase() : piece => piece && piece === piece.toLowerCase();
  const file = square => 'abcdefgh'[square%8], rank = square => 8-Math.floor(square/8);
  const legal = new Map((g.legalMoves||[]).map(move=>[move.from,move.targets]));
  return `<div class="chess-wrap"><div class="chess-board" data-chess-board="${g.id}" role="grid" aria-label="Schachbrett, ${white?'Weiß':'Schwarz'} unten">${order.map(square=>{
    const piece=g.state.board[square],x=square%8,y=Math.floor(square/8),last=g.state.lastMove&&(g.state.lastMove.from===square||g.state.lastMove.to===square),targets=legal.get(square)||[];
    const pieceClass=piece?(piece===piece.toUpperCase()?' piece-white':' piece-black'):'';
    return `<button type="button" class="chess-square ${(x+y)%2?'dark':'light'}${last?' last-move':''}${pieceClass}" data-action="chess-square" data-id="${g.id}" data-version="${g.version}" data-square="${square}" data-piece="${piece||''}" data-own="${ownSide(piece)?'1':'0'}" data-targets="${targets.join(',')}" role="gridcell" aria-label="${file(square)}${rank(square)}${piece?' '+(piece===piece.toUpperCase()?'Weiß: ':'Schwarz: ')+chessNames[piece.toLowerCase()]:' frei'}" ${!ownTurn?'disabled':''}><span aria-hidden="true">${piece?chessPieceSVG(piece):''}</span>${((white&&x===0)||(!white&&x===7))?`<small>${rank(square)}</small>`:''}${((white&&y===7)||(!white&&y===0))?`<i>${file(square)}</i>`:''}</button>`;
  }).join('')}</div><p class="chess-help">${g.status==='finished'?'Partie beendet. Das Endbrett bleibt hier sichtbar.':ownTurn?'Tippe zuerst deine Figur und danach das Zielfeld.':'Die Stellung bleibt gespeichert. Du kannst später zurückkommen.'}${g.state.check?' · SCHACH!':''}</p></div>`;
}

function renderGameCard(g, catalog, nameOf) {
  const ownTurn = g.status === 'active' && g.turn === user.id;
  const name = catalog.find(c => c.type === g.type)?.name || g.type;
  const status = g.status === 'invited' ? (g.creator===user.id?'Einladung gesendet.':`${nameOf(g.creator)} lädt zum Spielen ein.`) : g.status === 'active' ? g.type === 'dino-run' ? 'Euer Live-Duell. Beide spielen gleichzeitig.' : `${nameOf(g.turn)} ${ownTurn ? 'bist' : 'ist'} am Zug${g.type==='chess'?' · ohne Zeitlimit':''}.` : g.status === 'finished' ? g.winner ? `${nameOf(g.winner)} ${g.winner === user.id ? 'hast' : 'hat'} gewonnen.` : 'Unentschieden.' : g.status === 'declined' ? 'Einladung abgelehnt.' : 'Spiel beendet.';
  const button = (action,label) => `<button class="mini-button" data-action="game-action" data-id="${g.id}" data-version="${g.version}" data-game-action="${action}">${label}</button>`;
  let board='';
  if(g.status!=='invited'){
    if(g.type==='dino-run')board=`<div id="dino-stage" class="dino-stage"><div class="dino-live-badge"><i></i> LIVE</div><div class="dino-flash" data-dino-flash aria-hidden="true"></div><canvas width="720" height="348" tabindex="0" role="img" aria-label="Dino-Duell mit zwei Spuren. Leertaste oder Pfeil hoch zum Springen."></canvas><p data-dino-status role="status">Runde wird geladen …</p><button type="button" class="button dark full dino-jump" data-dino-jump disabled>↑ SPRINGEN</button><small>Tippen · Leertaste · Pfeil hoch. Knapp über Kakteen springen baut eine Effektserie auf. Wer länger durchhält, gewinnt.</small></div>`;
    else if(g.type==='chess')board=chessBoard(g,ownTurn);
    else if(g.type==='tic-tac-toe')board=`<div class="game-board ttt-board">${g.state.board.map((mark,cell)=>`<button class="game-cell mark-${mark}" data-action="game-action" data-game-action="move" data-id="${g.id}" data-version="${g.version}" data-cell="${cell}" aria-label="Feld ${cell+1}${mark?': '+(mark===1?'X':'O'):', frei'}" ${!ownTurn||mark?'disabled':''}>${mark===1?'X':mark===2?'O':'·'}</button>`).join('')}</div>`;
    else if(g.type==='connect-four')board=`<div class="connect-controls">${Array.from({length:7},(_,column)=>`<button class="mini-button" data-action="game-action" data-game-action="move" data-id="${g.id}" data-version="${g.version}" data-column="${column}" aria-label="Stein in Spalte ${column+1}" ${!ownTurn||g.state.board[column]?'disabled':''}>${column+1} ↓</button>`).join('')}</div><div class="game-board connect-board" role="img" aria-label="Vier-gewinnt-Spielstand">${g.state.board.map((mark,i)=>`<span class="game-dot mark-${mark}" title="Zeile ${Math.floor(i/7)+1}, Spalte ${i%7+1}: ${mark||'frei'}">${mark===1?'●':mark===2?'○':'·'}</span>`).join('')}</div>`;
    else board=`<p>Bereich: <strong>${g.state.low}–${g.state.high}</strong>${g.state.answer?` · Gesuchte Zahl: ${g.state.answer}`:''}</p><ol class="guess-history">${g.state.guesses.map(x=>`<li>${esc(nameOf(x.mark===1?g.creator:g.opponent))}: ${x.guess} → ${esc(x.hint)}</li>`).join('')}</ol>${ownTurn?`<form id="guess-form" data-id="${g.id}" data-version="${g.version}"><label class="field" for="game-guess">Deine Zahl</label><input id="game-guess" name="guess" type="number" min="${g.state.low}" max="${g.state.high}" step="1" required><button class="button dark small">Raten</button></form>`:''}`;
  }
  const controls=g.status==='invited'&&g.opponent===user.id?button('accept','Annehmen')+button('decline','Ablehnen'):g.status==='active'?g.type==='chess'?button('resign','Aufgeben'):button('cancel','Spiel beenden'):g.status==='invited'?button('cancel','Einladung zurückziehen'):'';
  const roles=g.type==='chess'?`${esc(nameOf(g.creator))}: Weiß · ${esc(nameOf(g.opponent))}: Schwarz · dauerhaft gespeichert`:g.type==='dino-run'?'Die beiden Spuren sind mit euren Namen beschriftet.':`${esc(nameOf(g.creator))}: X / ● · ${esc(nameOf(g.opponent))}: O / ○`;
  return `<div class="game-card ${g.type==='chess'?'chess-card':''}"><h3>${esc(name)}</h3><p class="${g.status==='finished'?'game-result':''}" role="status">${esc(status)}</p>${controls}${board}<p class="form-hint">${roles} · kostenlos</p></div>`;
}

async function loadChatGames(expand = false) {
  if (!chatId || modalView !== 'chat' || document.hidden) return;
  if(expand && gamesVisible){
    gamesVisible=false;
    const container=$('#chat-games'),button=$('#games-toggle');
    container.hidden=true;delete container.dataset.version;
    button.textContent='Spiele öffnen';button.setAttribute('aria-expanded','false');
    globalThis.dinoLive?.stop();
    const messages=$('#messages');messages.scrollTop=messages.scrollHeight;
    return;
  }
  const request = chatId, data = await api('games?request=' + request);
  if (request !== chatId || modalView !== 'chat') return;
  const container = $('#chat-games'); if (!container) return;
  if (expand) {gamesVisible = true;container.scrollTop=0;}
  const active = data.games.filter(g => ['invited', 'active'].includes(g.status));
  const button = $('#games-toggle'); if (button) { button.textContent = gamesVisible ? 'Spiele schließen' : active.length ? `Spiele (${active.length})` : 'Spiele öffnen'; button.setAttribute('aria-expanded', String(gamesVisible)); }
  container.hidden = !gamesVisible;
  const shown = gamesForDisplay(data.games);
  // Collapsing only hides the board; server game state is unchanged.
  const signature = JSON.stringify([data.games.map(g => g.type === 'dino-run' && g.status === 'active' ? {id:g.id,version:g.version,status:g.status} : g), gamesVisible]);
  if (container.dataset.version === signature) return; container.dataset.version = signature;
  const nameOf = id => id === user.id ? 'Du' : chatPerson.name;
  const gameHTML = shown.map(g=>renderGameCard(g,data.catalog,nameOf)).join('');
  const hasChess=active.some(g=>g.type==='chess'),hasQuick=active.some(g=>g.type!=='chess');
  const available=data.catalog.filter(g=>g.type==='chess'?!hasChess:!hasQuick);
  globalThis.dinoLive?.stop();
  container.innerHTML = `<p class="form-hint">Einladen und Annehmen kosten je 5 Beleidigungen. Spielzüge sind kostenlos.</p>${gameHTML}${available.length?`<div class="game-picker">${available.map(g=>`<button class="game-choice" data-action="game-create" data-type="${g.type}">${globalThis.fStudio?.gameDrawing?.(g.type)||''}<strong>${esc(g.name)}</strong><span>${esc(g.description)}</span><small>Einladen · 5 Punkte</small></button>`).join('')}</div>`:''}`;
  const dino=shown.find(g=>g.type==='dino-run'&&g.status!=='invited');if(dino&&gamesVisible)globalThis.dinoLive?.mount($('#dino-stage'),dino,user.id,chatPerson.name,api);
}
async function createChatGame(type) { if(!confirm(globalThis.fTranslate?.('Spiel für 5 Beleidigungen erstellen?')||'Spiel für 5 Beleidigungen erstellen?'))return;await api('game-create', { request: chatId, type,expectedCost:5,sendToken:crypto.randomUUID() });user=(await api('me')).user;updateWallet(); gamesVisible = true; await loadChatGames(); }
async function sendGameAction(dataset) {
  const input = { game: Number(dataset.id), version: Number(dataset.version), action: dataset.gameAction };
  if (dataset.cell !== undefined) input.cell = Number(dataset.cell);
  if (dataset.column !== undefined) input.column = Number(dataset.column);
  if(input.action==='accept'){if(!confirm(globalThis.fTranslate?.('Spieleinladung für 5 Beleidigungen annehmen?')||'Spieleinladung für 5 Beleidigungen annehmen?'))return;input.expectedCost=5;}try { await api('game-action', input);user=(await api('me')).user;updateWallet(); } finally { await loadChatGames(); }
}
function choosePromotion(white) {
  return new Promise(resolve=>{
    const dialog=document.createElement('dialog');
    dialog.className='promotion-dialog';dialog.setAttribute('aria-labelledby','promotion-title');
    dialog.innerHTML=`<h2 id="promotion-title">Bauer umwandeln</h2><p>Welche Figur möchtest du?</p><div class="promotion-choices">${['q','r','b','n'].map(piece=>`<button type="button" data-promotion="${piece}">${chessPieceSVG(white?piece.toUpperCase():piece)}<span>${chessNames[piece]}</span></button>`).join('')}</div><button type="button" class="mini-button" data-promotion="cancel">Zug abbrechen</button>`;
    let choice=null;
    dialog.addEventListener('click',event=>{const button=event.target.closest('[data-promotion]');if(!button)return;choice=button.dataset.promotion==='cancel'?null:button.dataset.promotion;dialog.close();});
    dialog.addEventListener('close',()=>{dialog.remove();resolve(choice);},{once:true});
    document.body.append(dialog);dialog.showModal();
  });
}

async function chooseChessSquare(dataset) {
  const board=document.querySelector(`[data-chess-board="${Number(dataset.id)}"]`);if(!board)return;
  const current=board.dataset.from;
  const clear=()=>{delete board.dataset.from;delete board.dataset.targets;board.querySelectorAll('.chess-square').forEach(x=>x.classList.remove('selected','legal-target'));};
  const select=()=>{const targets=(dataset.targets||'').split(',').filter(Boolean);if(dataset.own!=='1'||!targets.length){toast('Diese Figur kann gerade nicht ziehen.');return;}clear();board.dataset.from=dataset.square;board.dataset.targets=targets.join(',');board.querySelectorAll('.chess-square').forEach(x=>{x.classList.toggle('selected',x.dataset.square===dataset.square);x.classList.toggle('legal-target',targets.includes(x.dataset.square));});};
  if(current===undefined){
    if(dataset.own!=='1'){toast('Wähle zuerst eine deiner eigenen Figuren.');return;}select();return;
  }
  if(current===dataset.square){clear();return;}
  const targets=(board.dataset.targets||'').split(',').filter(Boolean);
  if(!targets.includes(dataset.square)){if(dataset.own==='1')select();else toast('Dieses Feld ist für die ausgewählte Figur nicht erreichbar.');return;}
  if(board.dataset.submitting==='true')return;
  board.dataset.submitting='true';
  const request=chatId,fromPiece=board.querySelector(`[data-square="${Number(current)}"]`)?.dataset.piece;
  try{
    let promotion;
    if(fromPiece?.toLowerCase()==='p'&&(Number(dataset.square)<8||Number(dataset.square)>=56)){
      promotion=await choosePromotion(fromPiece==='P');
      if(!promotion||chatId!==request||modalView!=='chat')return;
    }
    await api('game-action',{game:Number(dataset.id),version:Number(dataset.version),action:'move',from:Number(current),to:Number(dataset.square),...(promotion?{promotion}:{})});
  }finally{delete board.dataset.submitting;await loadChatGames();}
}

function archiveEntries(data,space) {
  const cards=data.entries.map(p => `<article class="extra-entry"><span class="post-category">${esc(data.spaces.find(s => s.id === p.space)?.name || p.space)}${p.category?' · <span>'+esc(p.category)+'</span>':''}</span><h3>${esc(p.title)}</h3><small>Von <span data-user-content>${esc(p.name)}</span> · ${time(p.created)}</small><p class="extra-text">${esc(p.body)}</p>${p.document ? `<a class="button outline small" href="/api/document?id=${p.document.id}" download><span data-user-content>${esc(p.document.original_name)}</span> herunterladen ↗</a>` : ''}<div class="extra-actions"><button class="text-link" data-action="report" data-type="post" data-id="${p.id}">Melden</button>${p.user_id === user.id ? `<button class="text-link" data-action="delete-extra" data-id="${p.id}">Eigenen Beitrag löschen</button>` : ''}</div></article>`).join('');
  return cards+(data.next?`<button class="button outline full" data-action="extras-more" data-space="${esc(space)}" data-id="${data.next}">Ältere Einträge laden</button>`:'');
}
async function moreExtras(button) {
  const space=button.dataset.space;
  button.disabled=true;
  try {
    const data=await api('extras?space='+encodeURIComponent(space)+'&before='+button.dataset.id);
    if(!button.isConnected)return;
    button.insertAdjacentHTML('beforebegin',archiveEntries(data,space));
    button.remove();
  } finally { button.disabled=false; }
}

async function showExtras(space = '') {
  if (!requireUser()) return;
  const data = await api('extras' + (space ? '?space=' + encodeURIComponent(space) : ''));
  showModal(`<div class="modal-eyebrow">MEHR ALS EIN KONTER</div><h2 id="modal-title">Lernarchiv & Extras</h2><p>Ein kostenloser Platz für Lernmaterialien, Erklärungen und Projekte. Texte und Dokumente bleiben auch bei einem Speicherreset erhalten.</p><div class="extras-tabs"><button class="mini-button" data-action="extras-tab" data-space="">Alle</button>${data.spaces.map(s => `<button class="mini-button ${space === s.id ? 'selected' : ''}" data-action="extras-tab" data-space="${s.id}">${esc(s.name)}</button>`).join('')}</div><details class="extra-composer"><summary>＋ Eigenen Beitrag hinzufügen · kostenlos</summary><form id="extra-form"><label class="field" for="extra-space">Bereich</label><select id="extra-space" name="space" required><option value="">Bereich auswählen …</option>${data.spaces.map(s => `<option value="${s.id}" ${(space||"lernarchiv") === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><label class="field" for="extra-category">Kategorie</label><select id="extra-category" name="category"><option value="">Ohne Kategorie</option>${categories.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select><label class="field" for="extra-title">Titel</label><input id="extra-title" name="title" minlength="3" maxlength="100" required><label class="field" for="extra-body">Beschreibung, Erklärung oder Quellcode</label><textarea id="extra-body" name="body" minlength="3" maxlength="8000" rows="3" required></textarea><label class="field" for="extra-file">Dokument oder Code-Datei · bis 10 MB</label><input id="extra-file" name="file" type="file" accept=".pdf,.docx,.pptx,.xlsx,.txt,.md,.java,.js,.css,.html,.json"><div class="file-preview" id="extra-attachment" hidden><span data-file-name data-user-content></span><button type="button" data-action="remove-extra-file" aria-label="Datei entfernen">×</button></div><p class="form-hint">PDF, Word, PowerPoint, Excel, Text oder Code. Bei einer Datei ist die Beschreibung freiwillig.</p><label class="consent"><input name="rights" type="checkbox"><span>Bei einer Datei: Ich habe die Rechte, sie hier zu teilen.</span></label><p class="form-hint">Quellcode wird als Text bereitgestellt.</p><p id="extra-transfer" class="transfer-note" role="status" hidden></p><button class="button dark full">Kostenlos veröffentlichen ↗</button></form></details><div class="extra-entries">${archiveEntries(data,space) || '<div class="empty"><strong>Noch ganz unbeschrieben.</strong>Teile den ersten Lernzettel oder ein eigenes Projekt.</div>'}</div>`, 'extras');
  $('#extra-file').addEventListener('change',chooseDocument);
}

function caseAttachment(file) {
  if(!file||file.available===false||!file.url) {
    return '<div class="case-missing" role="status"><strong>Datei nicht mehr verfügbar</strong><p>Der ursprüngliche Anhang fehlt auf dem Server. Du kannst die Meldung trotzdem bearbeiten.</p></div>';
  }
  const src=esc(file.url);
  const player=file.kind==='image'
    ? `<button class="case-picture" data-action="case-zoom" type="button" aria-label="Gemeldetes Foto vergrößern"><img src="${src}" alt="Gemeldetes Foto"><span>Vergrößern</span></button>`
    : file.kind==='video'?`<video controls playsinline preload="metadata" src="${src}"></video>`:`<audio controls preload="metadata" src="${src}"></audio>`;
  return `<figure class="case-attachment">${player}<figcaption hidden role="alert">Dieser Anhang konnte nicht geladen werden. <button type="button" class="text-link" data-action="case-retry">Erneut laden</button></figcaption></figure>`;
}
function caseContent(data) {
  const files=new Map(data.media.map(m=>[m.id,m]));
  const conversation=data.conversation.map(m=>{
    const id=m.media_id, isPhoto=m.photo||id;
    const file=files.get(id);
    let item='';
    if(isPhoto){
      item=caseAttachment(file);
      files.delete(id);
    }else{
      item=`<p class="extra-text" data-user-content>${esc(m.body)}</p>`;
    }
    return `<article class="case-message"><header><strong data-user-content>${esc(m.name)}</strong><time>${esc(new Date(m.created).toLocaleString(document.documentElement.lang||'de-DE',{dateStyle:'short',timeStyle:'short'}))}</time></header>${item}</article>`;
  }).join('');
  const extra=[...files.values()].map(caseAttachment).join('');
  const missing=data.report.target_type==='media'&&!files.size&&!conversation?caseAttachment(null):'';
  return conversation+extra+missing;
}
function enlargeCasePhoto(button) {
  const source=button.querySelector('img');
  if(!source?.naturalWidth||modalView!=='admin-report')return;
  const d=document.createElement('dialog');
  d.className='case-zoom';d.setAttribute('aria-label','Gemeldetes Foto');
  d.innerHTML='<button class="modal-close" type="button" aria-label="Schließen">×</button>';
  d.append(source.cloneNode());document.body.append(d);
  d.addEventListener('click',()=>d.close());
  d.addEventListener('close',()=>d.remove(),{once:true});
  d.showModal();
}
function casePlayerState(e) {
  const node=e.target;
  if(!node?.matches?.('.case-attachment img,.case-attachment video,.case-attachment audio'))return;
  const box=node.closest('.case-attachment');
  const failed=e.type==='error';
  box.querySelector('figcaption').hidden=!failed;
  (node.closest('.case-picture')||node).hidden=failed;
}
for(const event of ['error','load','loadedmetadata'])document.addEventListener(event,casePlayerState,true);
async function showAdminReport(id) {
  const data=await api('admin/report?id='+id);
  if(!user?.isAdmin)return;
  const type=data.report.target_type;
  const title=({post:'Beitrag',comment:'Kommentar',media:'Anhang',message:'Nachricht',user:'Profil'})[type];
  const note=type==='user'?' Bei Profilmeldungen siehst du das gemeinsame Gespräch bis zum Zeitpunkt der Meldung.':'';
  const summary=type==='message'&&data.conversation.length?'':`<h3 ${data.author?"data-user-content":""}>${esc(data.author||'Unbekannt')}</h3>`;
  showModal(`<div class="case-kind">${title}</div><h2 id="modal-title">Meldung #${id}</h2>
    ${summary}<p class="case-reason" ${data.report.reason?"data-user-content":""}>${esc(data.report.reason||'Ohne zusätzliche Begründung.')}</p>
    ${data.content?`<h3 ${data.content.title?"data-user-content":""}>${esc(data.content.title||data.content.category||'Beitrag')}</h3><p class="extra-text">${esc(data.content.body)}</p>`:''}
    ${data.document?`<a class="text-link" data-user-content download href="/api/admin/document?id=${id}">${esc(data.document.original_name)}</a>`:''}
    ${(data.posts||[]).map(p=>p.body?`<p class="extra-text" data-user-content>${esc(p.body)}</p>`:'').join('')}
    ${caseContent(data)}
    <p class="form-hint">Die Meldung bleibt bis zur Entscheidung offen.${note}</p>${decisionForm(data.report)}
    <p id="decision-error" role="alert" hidden></p><button class="button outline full" data-action="admin">Zurück zur Übersicht</button>`,'admin-report');
}

function showPrivacyDetails() {
  showModal(`<div class="modal-eyebrow">TRANSPARENT IM TESTBETRIEB</div><h2 id="modal-title">Deine Daten und Inhalte.</h2>${globalThis.fNearby?.privacyHTML()||''}<ul class="rule-list"><li><strong>Was gespeichert wird</strong>Spitzname, gesalzener Passwort-Hash, freiwillige Profilangaben, Beiträge, Fotos, Nachrichten, Bewertungen, virtuelle Buchungen, Spielstände, Meldungen und Blockierungen.</li><li><strong>Profil und Feed</strong>Identitätsangaben sind nur bei deiner aktiven Freigabe für andere angemeldete Personen sichtbar. Feed-Texte können auch ohne Anmeldung sichtbar sein. Private Nachrichten und Chatspiele sind in der App auf die beiden Chatpersonen begrenzt.</li><li><strong>Speicherbereinigung</strong>Bei vollem Speicher werden der gesamte Feed, Kommentare und alle privaten Nachrichten mit ihren Medien gelöscht. Chatfotos lassen sich von der empfangenden Person einmal für 20 Sekunden öffnen. Die Datei bleibt bis zur Bereinigung gespeichert. Kontakte, Spielstände, Konten, Guthaben und die Inhalte im Lernarchiv und den Extras bleiben erhalten. Sicherungskopien beim Hoster können länger bestehen.</li><li><strong>Meldungen</strong>Die Moderation kann gemeldete Inhalte bis zur Entscheidung einsehen. Das gilt auch nach Löschung oder Reset. Bei Profilmeldungen gehören die öffentlichen Beiträge und das gemeinsame Gespräch bis zur Meldung dazu. Private Nachrichten sind nicht Ende-zu-Ende verschlüsselt.</li><li><strong>Deine Kontrolle</strong>Du kannst Inhalte melden, eigene Beiträge löschen, Nachrichten ausblenden und Personen blockieren.</li><li><strong>Virtuelle Punkte</strong>Öffentliche Fotos kosten beim Hochladen und beim ersten Freischalten den Kategorienpreis. Die Hälfte jeder Freischaltung erhält die hochladende Person. Im Chat kosten Texte 5, Fotos 20, Spieleinladungen und deren Annahme je 5 Beleidigungen. Es gibt keine Echtgeldzahlung.</li></ul><p>Verschwindende Fotos verhindern keine Screenshots oder externen Kopien. Verwende im Test keine vertraulichen Inhalte. Betreiberinformationen und das vollständige Sicherungs-/Löschkonzept müssen vor einem breiten öffentlichen Einsatz noch vervollständigt werden.</p>`, 'privacy');
}

document.addEventListener('submit', async e => {
  if (e.target.id !== 'extra-form' && e.target.id !== 'guess-form') return;
  e.preventDefault();
  const form=e.target,notice=$('#extra-transfer');
  if(form.getAttribute('aria-busy')==='true')return;
  const fd=new FormData(form);
  lockUpload(form,true);
  try {
    if (form.id === 'guess-form') {
      await api('game-action', { game: Number(form.dataset.id), version: Number(form.dataset.version), action: 'move', guess: Number(fd.get('guess')) });
      await loadChatGames(); return;
    }
    const file=form.querySelector('#extra-file').files[0];
    if(file){
      const error=fileHint(file,'archive');
      if(error)throw Error(error);
      if(fd.get('rights')!=='on')throw Error('Bitte bestätige die Rechte an dieser Datei.');
      fd.set('rights','true');await sendFile('upload-extra',fd,notice);
    }else await api('extra', Object.fromEntries(['space','category','title','body'].map(k=>[k,fd.get(k)])));
    if(form.isConnected){
      form.reset();chooseDocument();transferNotice(notice,'Im Archiv gespeichert.');
      try{await showExtras(fd.get('space'));}catch{return;}
    }
    toast('Dein Extra ist veröffentlicht. Keine Beleidigungen abgezogen.');
  }catch(error){
    if(notice?.isConnected)transferNotice(notice,error.message,true);else toast(error.message);
  }finally{lockUpload(form,false);}
});

document.addEventListener('error', e => {
  const image = e.target;
  if (!(image instanceof HTMLImageElement) || !image.dataset.photo) return;
  const wrapper = image.closest('.photo-preview');
  if (wrapper) wrapper.textContent = 'Foto gerade nicht geladen. Erneut öffnen – ohne weitere Zahlung.';
}, true);
