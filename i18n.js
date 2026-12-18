/* Translate interface nodes only. Posts, messages, names and uploaded text stay untouched. */
(()=>{'use strict';let language=['de','en','ru','uk'].includes(document.documentElement.lang)?document.documentElement.lang:'de',scheduled=false;const original=new WeakMap(),attributes=new WeakMap();
const skip='script,style,code,pre,.sky-scene,.motion-pop,.post-body:not([data-sample]),.comment-original:not([data-sample]),.avatar,.extra-text,.extra-entry>h3,.comment-card>p,.message-body,[data-action=member],.message time,.author-button,.account-name,.chat-heading h2,.dock-track,.photo-watermark,.moderation-notice>p,.activity-notice>strong,.profile-name,[data-user-content]';
const patterns=[
 [/^Hochladen · (\d+) %$/,['Uploading · {1} %','Загрузка · {1} %','Завантаження · {1} %']],
 [/^Posten · ([\d.,]+) ✳$/,['Post · {1} ✱','Опубликовать · {1} ✱','Опублікувати · {1} ✱']],
 [/^Diese Datei darf höchstens (\d+) MB groß sein\.$/,['This file must be {1} MB or smaller.','Размер файла не должен превышать {1} МБ.','Розмір файлу не має перевищувати {1} МБ.']],
 [/^Meldung #(\d+) ist bei der Moderation eingegangen\.$/,['Moderators received report #{1}.','Модераторы получили жалобу №{1}.','Модератори отримали скаргу №{1}.']],
 [/^Meldung #(\d+)$/,['Report #{1}','Жалоба №{1}','Скарга №{1}']],
 [/^Spiele \((\d+)\)$/,['Games ({1})','Игры ({1})','Ігри ({1})']],
 [/^Spiele öffnen · (\d+) offen$/,['Open games · {1} active','Открыть игры · активно {1}','Відкрити ігри · активних {1}']],
 [/^AUSZEICHNUNGEN · (\d+) \/ 7$/,['ACHIEVEMENTS · {1} / 7','ДОСТИЖЕНИЯ · {1} / 7','ДОСЯГНЕННЯ · {1} / 7']],
 [/^Deine Rückmeldung #(\d+) ist gespeichert\. Du findest ihren Status im Feedback-Bereich\.$/,['Your feedback #{1} is saved. Find its status in Feedback.','Отзыв #{1} сохранён. Его статус доступен в разделе отзывов.','Відгук #{1} збережено. Його статус доступний у розділі відгуків.']],
 [/^AUSZEICHNUNG FREIGESCHALTET(.*)$/,['ACHIEVEMENT UNLOCKED{1}','ДОСТИЖЕНИЕ ОТКРЫТО{1}','ДОСЯГНЕННЯ ВІДКРИТО{1}']],

 [/^vor (\d+) Min\.$/,['{1} min ago','{1} мин. назад','{1} хв тому']],
 [/^vor (\d+) Std\.$/,['{1} hours ago','{1} ч. назад','{1} год тому']],
 [/^Spiele · (\d+) offen$/,['Games · {1} open','Игры · открыто {1}','Ігри · відкрито {1}']],
 [/^Foto öffnen · ([\d.,]+) ✳$/,['Open photo · {1} ✳','Открыть фото · {1} ✳','Відкрити фото · {1} ✳']],
 [/^Einmal öffnen · ([\d.,]+) ✳$/,['Open once · {1} ✳','Открыть один раз · {1} ✳','Відкрити один раз · {1} ✳']],
 [/^Foto posten · ([\d.,]+) ✳$/,['Publish photo · {1} ✳','Опубликовать фото · {1} ✳','Опублікувати фото · {1} ✳']],
 [/^([\d.,]+) ✳ bezahlen & öffnen$/,['Pay {1} ✳ and open','Заплатить {1} ✳ и открыть','Сплатити {1} ✳ і відкрити']],
 [/^Dein Guthaben: ([\d.,-]+)\.$/,['Your balance: {1}.','Ваш баланс: {1}.','Ваш баланс: {1}.']],
 [/^([\d.,]+) ✳ gehen an (.+) · einmalig pro Person$/,['{1} ✳ go to {2} · once per person','{1} ✳ получает {2} · один раз на человека','{1} ✳ отримує {2} · один раз на людину']],
 [/^Dein Foto · andere öffnen für ([\d.,]+) ✳ · dein Anteil ([\d.,]+) ✳$/,['Your photo · opening costs {1} ✳ · your share {2} ✳','Ваше фото · открытие {1} ✳ · ваша доля {2} ✳','Ваше фото · відкриття {1} ✳ · ваша частка {2} ✳']],
 [/^Speicher: ([\d.,]+) MB von ([\d.,]+) MB\.$/,['Storage: {1} MB of {2} MB.','Память: {1} МБ из {2} МБ.','Пам’ять: {1} МБ із {2} МБ.']],
 [/^(.+) ist am Zug · ohne Zeitlimit\.$/,['{1} to move · no time limit.','Ход: {1} · без ограничения времени.','Хід: {1} · без обмеження часу.']],
 [/^Du: Weiß · (.+): Schwarz · dauerhaft gespeichert · Züge kostenlos$/,['You: White · {1}: Black · saved · moves free','Вы: белые · {1}: чёрные · сохранено · ходы бесплатны','Ви: білі · {1}: чорні · збережено · ходи безкоштовні']],
 [/^(.+): Weiß · Du: Schwarz · dauerhaft gespeichert · Züge kostenlos$/,['{1}: White · You: Black · saved · moves free','{1}: белые · Вы: чёрные · сохранено · ходы бесплатны','{1}: білі · Ви: чорні · збережено · ходи безкоштовні']],
 [/^Feld (\d+)$/,['Square {1}','Клетка {1}','Клітинка {1}']],
 [/^Dieses Feld braucht (\d+) bis (\d+) Zeichen\.$/,['This field needs {1} to {2} characters.','В этом поле нужно от {1} до {2} символов.','У цьому полі потрібно від {1} до {2} символів.']],
 [/^Diese Datei darf höchstens (\d+) MB groß sein\.$/,['Maximum file size: {1} MB.','Максимальный размер: {1} МБ.','Максимальний розмір: {1} МБ.']],
];
// Parameterised interface copy. Arguments (names, counts, etc.) are never
// passed through the dictionary unless the template explicitly names a UI term.
const dynamic=[
 [/^Mürrische Blume (\d+) wecken$/,['Wake flower {1}','Разбудить цветок №{1}','Розбудити квітку №{1}']],
 [/^Einladung gesendet\.$/,['Invitation sent.','Приглашение отправлено.','Запрошення надіслано.']],
 [/^Schritt (\d+) von (\d+)$/,['Step {1} of {2}','Шаг {1} из {2}','Крок {1} з {2}']],
 [/^(\d+) VON 4 ENTDECKT$/,['{1} OF 4 FOUND','НАЙДЕНО {1} ИЗ 4','ЗНАЙДЕНО {1} ІЗ 4']],
 [/^(\d+) von 4 Seiteneffekten entdeckt$/,['Effects found: {1}/4','Найдено эффектов: {1}/4','Знайдено ефектів: {1}/4']],
 [/^(\d+) Effekt(?:e warten| wartet) noch irgendwo auf der Seite\.$/,['Effects left to find: {1}.','Осталось найти: {1}.','Залишилося знайти: {1}.']],
 [/^KNAPP! ×(\d+)$/,['CLOSE! ×{1}','НА ГРАНИ! ×{1}','НА МЕЖІ! ×{1}']],
 [/^Du hast gewonnen\.$/,['You won.','Твоя победа!','Твоя перемога!']],
 [/^Du lädt zum Spielen ein\.$/,['Invitation sent.','Приглашение отправлено.','Запрошення надіслано.']],
 [/^\. Davon erhält die hochladende Person ([\d.,]+)\.$/,['. The uploader receives {1}.','. Автор получает {1}.','. Автор отримує {1}.']],

 [/^(\d+) Antworten ansehen$/,['View replies ({1})','Показать ответы ({1})','Показати відповіді ({1})']],
 [/^Chat mit (.+) anfragen$/,['Request a chat with {1}','Предложить чат пользователю {1}','Запропонувати чат користувачу {1}']],
 [/^Foto von (.+)$/,['Photo by {1}','Фото от {1}','Фото від {1}']],
 [/^Video von (.+)$/,['Video by {1}','Видео от {1}','Відео від {1}']],
 [/^Musik von (.+) abspielen$/,['Play music by {1}','Включить музыку от {1}','Відтворити музику від {1}']],
 [/^Antwort auf (.+)s Kommentar$/,['Reply to {1}’s comment','Ответ на комментарий {1}','Відповідь на коментар {1}']],
 [/^ANTWORTEN AUF (.+)S SPRUCH$/,['REPLIES TO {1}’S POST','ОТВЕТЫ НА ПУБЛИКАЦИЮ {1}','ВІДПОВІДІ НА ДОПИС {1}']],
 [/^Moderationshinweise \((\d+)\)$/,['Moderator notices ({1})','Уведомления модерации ({1})','Сповіщення модерації ({1})']],
 [/^(.+) lädt zum Spielen ein\.$/,['{1} invites you to play.','Приглашение в игру от {1}.','Запрошення до гри від {1}.']],
 [/^(.+) ist am Zug\.$/,['{1} to move.','Ход игрока {1}.','Хід гравця {1}.']],
 [/^(.+) hat gewonnen\.$/,['{1} won.','Победитель — {1}.','Переможець — {1}.']],
 [/^(.+) gewinnt diese Runde!$/,['{1} wins this round!','Победитель раунда — {1}!','Переможець раунду — {1}!']],
 [/^Start in (\d+) …$/,['Starting in {1} …','Старт через {1}…','Старт за {1}…']],
 [/^([\d.,]+) m · (\d+) Sekunden übrig$/,['{1} m · {2} s left','{1} м · осталось {2} с','{1} м · залишилося {2} с']],
 [/^Stein in Spalte (\d+)$/,['Drop in column {1}','Бросить фишку в столбец {1}','Кинути фішку в стовпець {1}']],
 [/^Zeile (\d+), Spalte (\d+): (.+)$/,['Row {1}, column {2}: {3}','Строка {1}, столбец {2}: {3}','Рядок {1}, стовпець {2}: {3}']],
 [/^· Gesuchte Zahl: (\d+)$/,['· Secret number: {1}','· Загаданное число: {1}','· Загадане число: {1}']],
 [/^Schachbrett, Weiß unten$/,['Chessboard, White below','Шахматная доска, белые снизу','Шахівниця, білі знизу']],
 [/^Schachbrett, Schwarz unten$/,['Chessboard, Black below','Шахматная доска, чёрные снизу','Шахівниця, чорні знизу']],
 [/^(.+): Weiß · (.+): Schwarz · dauerhaft gespeichert · kostenlos$/,['{1}: White · {2}: Black · saved · free','{1}: белые · {2}: чёрные · сохранено · бесплатно','{1}: білі · {2}: чорні · збережено · безкоштовно']],
 [/^(.+): X \/ ● · (.+): O \/ ○ · kostenlos$/,['{1}: X / ● · {2}: O / ○ · free','{1}: X / ● · {2}: O / ○ · бесплатно','{1}: X / ● · {2}: O / ○ · безкоштовно']],
 [/^Foto hochladen: ([\d.,]+) Beleidigungen\. Beim Öffnen bekommst du jeweils ([\d.,]+)\.$/,['Upload: {1}. You earn {2} each time the photo is unlocked.','Загрузка: {1}. За каждое открытие ты получишь {2}.','Завантаження: {1}. За кожне відкриття ти отримаєш {2}.']],
 [/^Foto veröffentlicht\. ([\d.,]+) Beleidigungen abgezogen\.$/,['Photo published. Deducted: {1}.','Фото опубликовано. Списано: {1}.','Фото опубліковано. Списано: {1}.']],
 [/^Guthabenabzug: ([\d.,]+) % \(([\d.,]+) Beleidigungen\)\.$/,['Deduction: {1}% ({2}).','Списание: {1}% ({2}).','Списання: {1}% ({2}).']],
];
const templates=[...dynamic,...patterns];
const locales=['de','en','ru','uk'];
const formats=new Map();
function numeric(raw){
  const n=Number(String(raw).replace(/\./g,'').replace(',','.').replace('−','-'));
  if(!Number.isFinite(n))return raw;
  if(!formats.has(language))formats.set(language,new Intl.NumberFormat(language));
  return formats.get(language).format(n);
}
const units={
 points:[['point','points'],['балл','балла','баллов','балла'],['бал','бали','балів','бала']],
 likes:[['like','likes'],['лайк','лайка','лайков','лайка'],['вподобайка','вподобайки','вподобайок','вподобайки']],
 replies:[['new reply','new replies'],['новый ответ','новых ответа','новых ответов','нового ответа'],['нова відповідь','нові відповіді','нових відповідей','нової відповіді']],
 seconds:[['second','seconds'],['секунда','секунды','секунд','секунды'],['секунда','секунди','секунд','секунди']]
};
const pluralRules=new Map();
function counted(raw,term,index){
  if(!pluralRules.has(language))pluralRules.set(language,new Intl.PluralRules(language));
  const n=Number(raw.replace(/\./g,'').replace(',','.').replace('−','-')),category=pluralRules.get(language).select(n);
  const position=index===0?Number(category!=='one'):({one:0,few:1,many:2,other:3})[category];
  return numeric(raw)+' '+units[term][index][position];
}
function term(key,index){
  const table=globalThis.F_TRANSLATIONS;
  if(table&&Object.hasOwn(table,key)&&Array.isArray(table[key]))return table[key][index].replaceAll('✳','✱');
  return null;
}
function template(key,index){
  const pick=(en,ru,uk)=>[en,ru,uk][index];
  let m;
  if((m=key.match(/^Entdeckt: (.+) · (\d+)\/4$/)))return pick('Found: ','Открыто: ','Знайдено: ')+translate(m[1])+' · '+m[2]+'/4';
  if((m=key.match(/^Foto hochgeladen · (.+)$/)))return translate('Foto hochgeladen')+' · '+(term(m[1],index)??m[1]);
  if((m=key.match(/^Dein Guthaben: ([\d.,-]+)\.$/)))return translate('Dein Guthaben')+': '+numeric(m[1])+'.';
  if((m=key.match(/^· (.+) · kostenlos$/)))return '· '+m[1]+pick(' · free',' · бесплатно',' · безкоштовно');
  if((m=key.match(/^([\d.,]+) ✳ bezahlen & öffnen$/)))return pick('Pay ','Заплатить ','Сплатити ')+numeric(m[1])+pick(' ✱ and open',' ✱ и открыть',' ✱ і відкрити');
  if((m=key.match(/^vor (\d+) (Std|Min)\.$/)))return new Intl.RelativeTimeFormat(language,{numeric:'always',style:'short'}).format(-Number(m[1]),m[2]==='Std'?'hour':'minute');

  if((m=key.match(/^([−-]?[\d.,]+) (Beleidigungen|Punkte|Likes|neue Antworten)$/)))
    return counted(m[1],({'Likes':'likes','neue Antworten':'replies'})[m[2]]||'points',index);
  if((m=key.match(/^Foto hochladen \/ öffnen: ([\d.,]+) Beleidigungen$/)))
    return pick('Upload / open photo: ','Загрузить / открыть фото: ','Завантажити / відкрити фото: ')+counted(m[1],'points',index);
  if((m=key.match(/^Senden für ([\d.,]+) Beleidigungen$/)))return pick('Send for ','Отправить за ','Надіслати за ')+counted(m[1],'points',index);
  if((m=key.match(/^(.+) · Foto ([\d.,]+) ✳$/)))return (term(m[1],index)??m[1])+pick(' · Photo ',' · Фото ',' · Фото ')+numeric(m[2])+' ✱';
  if((m=key.match(/^(\d+) Sekunden verbleiben$/)))return pick('Remaining: ','Осталось: ','Залишилося: ')+counted(m[1],'seconds',index);
  if((m=key.match(/^([a-h][1-8]) (Weiß:|Schwarz:) (.+)$/)))return m[1]+' '+translate(m[2])+' '+translate(m[3]);
  if((m=key.match(/^([a-h][1-8]) frei$/)))return m[1]+' '+translate('frei');
  if((m=key.match(/^(.+) · Meldung #(\d+)$/)))return translate(m[1])+' · '+translate('Meldung #'+m[2]);
  if((m=key.match(/^(.+) · SCHACH!$/)))return translate(m[1])+pick(' · CHECK!',' · ШАХ!',' · ШАХ!');
  for(const [pattern,values] of templates){
    const match=key.match(pattern);
    if(!match)continue;
    return values[index].replaceAll('✳','✱').replace(/\{(\d+)\}/g,(_,n)=>{
      const part=match[Number(n)]??'';
      if(part==='Du'&&(key.includes(' · kostenlos')||key.includes('lädt zum Spielen ein')))return translate('Du');
      if(['Foto hochladen:','Foto veröffentlicht.','Guthabenabzug:'].some(prefix=>key.startsWith(prefix))){
        if((key.startsWith('Guthaben')&&n==='2')||(!key.startsWith('Guthaben')&&n==='1'))return counted(part,'points',index);
        return numeric(part);
      }
      if(key.startsWith('. Davon erhält')||key.startsWith('Posten ·')||key.startsWith('Foto öffnen ·')||key.startsWith('Dein Foto ·'))return numeric(part);
      return part;
    });
  }
  return null;
}
function translate(value){
  const raw=String(value),index=locales.indexOf(language)-1;
  if(index<0||!raw.trim())return raw;
  const key=raw.trim().replace(/\s+/g,' ').replaceAll('✱','✳');
  const copy=term(key,index)??template(key,index);
  return copy==null?raw:raw.replace(raw.trim(),()=>copy);
}
function when(timestamp,now=Date.now()){
  const minutes=Math.max(0,Math.floor((now-timestamp)/60000));
  if(minutes<1)return translate('gerade eben');
  if(minutes<1440){
    const hours=minutes>=60;
    const value=hours?Math.floor(minutes/60):minutes;
    if(language==='de')return 'vor '+value+(hours?' Std.':' Min.');
    return new Intl.RelativeTimeFormat(language,{numeric:'always',style:'short'}).format(-value,hours?'hour':'minute');
  }
  return new Intl.DateTimeFormat(language,{day:'numeric',month:'short'}).format(new Date(timestamp));
}
function textNode(node){
  const parent=node.parentElement;
  if(!parent||!node.nodeValue.trim()||parent.closest(skip)||parent.closest('textarea'))return;
  let record=original.get(node);
  if(!record||node.nodeValue!==record.last)record={source:node.nodeValue,last:node.nodeValue};
  if(parent.tagName==='OPTION'&&!parent.hasAttribute('value'))parent.setAttribute('value',record.source.trim());
  const value=parent.hasAttribute('data-post-time')?when(Number(parent.dataset.postTime)):translate(record.source);
  if(node.nodeValue!==value)node.nodeValue=value;
  record.last=value;original.set(node,record);
}
const attrList=['placeholder','aria-label','title','alt'];
function localiseAttributes(el){
  if(el.closest(skip))return;
  const records=attributes.get(el)||{};
  for(const key of attrList){
    const current=el.getAttribute(key);if(!current)continue;
    let record=records[key];
    if(!record||current!==record.last)record={source:current};
    const value=translate(record.source);
    if(current!==value)el.setAttribute(key,value);
    record.last=value;records[key]=record;
  }
  attributes.set(el,records);
}
function visit(root){
  if(!root?.isConnected)return;
  if(root.nodeType===3){textNode(root);return;}
  if(root.nodeType!==1||root.closest(skip))return;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  let node;while((node=walker.nextNode()))textNode(node);
  localiseAttributes(root);
  for(const element of root.querySelectorAll('[placeholder],[aria-label],[title],[alt]'))localiseAttributes(element);
}
// Translate added subtrees only. A language change alone requires a full pass.
// The observer is disconnected for our own writes, so animation frames and
// translated labels never start a second traversal.
const dirty=new Set();
let full=false;
const observer=new MutationObserver(records=>{
  for(const record of records){
    if(record.type==='childList'){for(const node of record.addedNodes)dirty.add(node);}
    else dirty.add(record.target);
  }
  if(dirty.size)schedule(false);
});
function schedule(all=true){
  full=full||all;if(scheduled)return;scheduled=true;
  requestAnimationFrame(()=>{
    scheduled=false;
    for(const entry of observer.takeRecords()){
      if(entry.type==='childList')for(const node of entry.addedNodes)dirty.add(node);
      else dirty.add(entry.target);
    }
    observer.disconnect();
    try{if(full)visit(document.body);else for(const node of dirty)visit(node);}
    finally{
      dirty.clear();full=false;
      observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attrList});
    }
  });
}
globalThis.fTranslate=translate;
globalThis.fLocale={
  set(code){
    const next=locales.includes(code)?code:'de';
    const changed=language!==next;language=next;document.documentElement.lang=language;
    if(changed){
      schedule();globalThis.fStudio?.wallet?.();
      if(document.documentElement.dataset.motion==='on')document.querySelectorAll('#feed-title,.studio-heading h2').forEach(el=>{
        el.animate?.([{opacity:.55,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:225,easing:'ease-out'});
      });
    }
  },get:()=>language,refresh:schedule,when
};
schedule();
})();
