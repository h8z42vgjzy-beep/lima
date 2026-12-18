import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {app} from './test-support.mjs';

const asset=name=>readFileSync(new URL('public/'+name,import.meta.url),'utf8');

function locale(){
  const ctx={document:{documentElement:{lang:'de',dataset:{}}},requestAnimationFrame(){},MutationObserver:class{}};
  for(const name of ['translations.js','studio-translations.js','i18n.js']){
    vm.runInNewContext(asset(name),ctx,{filename:name});
  }
  return ctx;
}

test('V15 • interface catalog, empty composer, games, archive and settings switch in both directions',()=>{
  const ctx=locale();
  const catalog=Object.entries(ctx.F_TRANSLATIONS);
  assert.ok(catalog.length>=1000);
  for(const [key,translations] of catalog){
    assert.equal(translations.length,3,key);
    for(const text of translations){
      assert.ok(typeof text==='string'&&text.trim(),key);
      assert.doesNotMatch(text,/Beleidigungen/,key);
    }
  }
  const input=['Einstellungen','Feed','Was gibt’s Neues?','Schach','Lernarchiv','Bewegte Effekte'];
  const expected={
    ru:['Настройки','Лента','Что нового?','Шахматы','Учебный архив','Анимация'],
    uk:['Налаштування','Стрічка','Що нового?','Шахи','Навчальний архів','Анімація'],
    en:['Settings','Feed','What’s new?','Chess','Learning archive','Animated effects'],
    de:input
  };
  for(const language of ['ru','uk','en','de','ru']){
    ctx.fLocale.set(language);
    assert.equal(ctx.document.documentElement.lang,language);
    assert.deepEqual(input.map(key=>ctx.fTranslate(key)),expected[language]);
  }
});

test('V15 • prices, relative dates and dynamic names retain the right formatting',()=>{
  const ctx=locale();
  ctx.fLocale.set('ru');
  const tr=ctx.fTranslate;
  assert.equal(tr('Foto hochladen / öffnen: 50 Beleidigungen'),'Загрузить / открыть фото: 50 баллов');
  assert.equal(tr('Eiskunstlauf & Sport · Foto 80 ✱'),'Фигурное катание и спорт · Фото 80 ✱');
  assert.equal(tr('21 Punkte'),'21 балл');
  assert.equal(tr('22 Punkte'),'22 балла');
  assert.equal(tr('111 Punkte'),'111 баллов');
  assert.equal(tr('1.285 Beleidigungen'),new Intl.NumberFormat('ru').format(1285)+' баллов');
  assert.equal(tr('Chat mit $& anfragen'),'Предложить чат пользователю $&');
  for(const name of ['constructor','toString','lima','Lieblingsproblem_'])assert.equal(tr(name),name);
  const now=Date.UTC(2026,11,18,12);
  for(const lang of ['ru','uk','en']){
    ctx.fLocale.set(lang);
    assert.equal(ctx.fLocale.when(now-12*3600000,now),new Intl.RelativeTimeFormat(lang,{numeric:'always',style:'short'}).format(-12,'hour'));
    assert.equal(ctx.fLocale.when(now-2*86400000,now),new Intl.DateTimeFormat(lang,{month:'short',day:'numeric'}).format(now-2*86400000));
  }
});

test('V15 • motion preview follows the system setting without overriding the saved switch',()=>{
  const mql={matches:true,addEventListener(key,handler){assert.equal(key,'change');this.handler=handler;}};
  const root={dataset:{}},status={dataset:{}},button={},check={};
  const ctx={window:{},navigator:{},matchMedia:()=>mql,document:{
    documentElement:root,body:{dataset:{theme:'pride'},classList:{toggle(){}}},
    querySelectorAll:()=>[],querySelector:s=>s.includes('motion-feedback')?status:s.includes('motion-play')?button:check,
    addEventListener(){}
  }};
  vm.runInNewContext(asset('motion.js'),ctx);
  const fx=ctx.window.fMotion;
  assert.equal(root.dataset.motion,'reduced');
  assert.equal(button.disabled,true);
  assert.equal(check.checked,true);
  assert.match(status.textContent,/Systemeinstellungen/);
  fx.motion(false,false);
  mql.matches=false;
  mql.handler();
  assert.equal(root.dataset.motion,'off');
  assert.equal(check.checked,false);
  assert.equal(button.disabled,true);
  fx.motion(true,false);
  assert.equal(root.dataset.motion,'on');
  assert.equal(button.disabled,false);
  assert.equal(status.textContent,'Regenbogen und Konfetti');
  mql.matches=true;
  mql.handler();
  assert.equal(root.dataset.motion,'reduced');
  assert.equal(fx.enabled(),true);
});

test('V15 • language and effects persist per account and the server advertises the new release',async t=>{
  const h=await app(t);
  const status=(await h.anon.call('design-status')).data;
  assert.equal(status.version,'feindschaft-15');
  assert.equal(status.schema,15);
  const other=(await h.bob.call('settings')).data.settings;
  for(const [language,effects] of [['ru',false],['uk',true],['en',false],['de',true]]){
    const r=await h.alice.call('settings',{language,effects});
    assert.equal(r.status,200);
    const saved=(await h.alice.call('settings')).data.settings;
    assert.equal(saved.language,language);
    assert.equal(saved.effects,effects);
  }
  assert.deepEqual((await h.bob.call('settings')).data.settings,other);
});
