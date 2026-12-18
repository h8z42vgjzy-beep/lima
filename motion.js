/* The feed and the settings preview share one small, locally drawn scene.
   All movement uses the browser's animation clock. No per-frame DOM writes. */
(()=>{
  'use strict';
  const root=document.documentElement;
  const system=matchMedia('(prefers-reduced-motion: reduce)');
  const lite=!!(navigator.connection?.saveData||(navigator.deviceMemory&&navigator.deviceMemory<=2));
  const names={night:'Sternschnuppen und Blüten',pride:'Regenbogen und Konfetti',forest:'Blätter und Glühwürmchen',ice:'Schnee und Polarlicht'};
  const colours={night:['#f8bcff','#f88cb7','#d4afff','#fff0e0'],pride:['#ff6788','#ffb15e','#ffe476','#76efb0','#62dcff','#c6a5ff'],forest:['#a4f587','#ffdb71','#57e5ac','#c5fda8'],ice:['#aeedff','#b0c7ff','#f5fbff','#b7fff5']};
  const spark='<path d="M12 0Q13 10 23 12Q13 13 12 24Q11 14 1 12Q11 10 12 0Z" fill="currentColor"/>';
  const shapes={
    night:'<path fill="currentColor" d="M3 19Q-1 6 13 3L12 8L18 3Q25 16 3 19Z"/><path d="M3 19Q9 11 15 11" stroke="#fff9" stroke-width="1.5"/>',
    pride:'<path d="M4 5Q17 5 13 12Q9 19 21 18" fill="none" stroke="currentColor" stroke-width="5"/>',
    forest:'<path fill="currentColor" d="M4 19Q0 3 22 2Q21 23 4 19"/><path d="M1 22L17 7M10 14L10 8M9 15H16" stroke="#1b5b40" stroke-width="1.6" fill="none"/>',
    ice:'<path stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" d="M12 1V23M2 6L22 18M2 18L22 6M8 3L12 7L16 3M8 21L12 17L16 21M3 11L7 9L6 4M18 20L17 15L21 13M21 11L17 9L18 4M3 13L7 15L6 20"/>'
  };
  let enabled=root.dataset.motion!=='off';
  function svg(shape){return '<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">'+shape+'</svg>';}
  function element(tag,className,parent){
    const el=document.createElement(tag);el.className=className;parent.append(el);return el;
  }
  function paint(scene,theme){
    if(!scene||scene.dataset.sky===theme)return;
    const palette=colours[theme]||colours.night;
    scene.dataset.sky=theme;scene.replaceChildren();
    const layer=element('div','sky-layer',scene);
    const bow=element('div','sky-trail',layer);
    if(theme==='pride'){
      const stripes=palette.map((colour,i)=>'<path d="M-25 '+(86+4*i)+' C130 '+(-36+7*i)+' 238 '+(127+6*i)+' 421 '+(22+6*i)+'" stroke="'+colour+'" stroke-width="6"/>').join('');
      bow.innerHTML='<svg viewBox="0 0 400 112" preserveAspectRatio="none" fill="none" aria-hidden="true">'+stripes+'</svg>';
    }else if(theme==='night'){
      bow.innerHTML=svg(spark);
    }
    const count=lite?9:20;
    for(let i=0;i<count;i++){
      const fleck=i%2===0;
      const item=element('i',fleck?'sky-fleck':'sky-glint',layer);
      const n=(i*17+3)%count,phase=(i*31+17)%97;
      const seed=n/count;
      item.style.left=(1+seed*95)+'%';
      item.style.top=fleck?'0':(12+phase*.75)+'%';
      item.style.color=palette[(Math.floor(i/2)+(fleck?0:1))%palette.length];
      item.style.setProperty('--flake-size',(fleck?11+phase%9:5+phase%8)+'px');
      item.style.setProperty('--drift',(n%3===0?1:-1)*(10+phase*.26)+'px');
      item.style.setProperty('--speed',((fleck?4:2.4)+phase*.027)+'s');
      item.style.setProperty('--phase',(-phase*.141)+'s');
      item.innerHTML=svg(fleck?shapes[theme]:spark);
    }
  }
  function update(){
    const theme=document.body.dataset.theme||root.dataset.theme||'night';
    const mode=enabled?(system.matches?'reduced':'on'):'off';
    if(root.dataset.motion!==mode)root.dataset.motion=mode;
    document.body.classList.toggle('quiet-effects',!enabled);
    document.body.classList.toggle('light-effects',lite);
    document.querySelectorAll('.sky-scene').forEach(scene=>paint(scene,theme));
    const status=document.querySelector('[data-motion-feedback]');
    const button=document.querySelector('[data-motion-play]');
    const check=document.querySelector('[data-setting="effects"]');
    if(check&&!check.disabled)check.checked=enabled;
    if(button)button.disabled=mode!=='on';
    if(status){
      const label=mode==='reduced'?'Bewegung ist in den Systemeinstellungen reduziert.':mode==='off'?'Effekte sind ausgeschaltet.':names[theme];
      if(status.dataset.label!==label){status.dataset.label=label;status.textContent=label;}
    }
    if(mode!=='on')document.querySelectorAll('.motion-pop,.theme-effect,.coin-flight,.wallet-change,.tap-ripple').forEach(item=>item.remove());
  }
  function motion(value,save=true){
    enabled=!!value;
    if(save)try{const preference=enabled?'on':'off';if(localStorage.getItem('f-effects')!==preference)localStorage.setItem('f-effects',preference);}catch{}
    update();
  }
  function pop(parent,x,y){
    if(!parent||root.dataset.motion!=='on'||document.hidden)return;
    const theme=document.body.dataset.theme||'night';
    const palette=colours[theme]||colours.night;
    const layer=element('div','motion-pop',parent);layer.setAttribute('aria-hidden','true');
    layer.style.left=x;layer.style.top=y;
    const count=lite?7:15;
    for(let i=0;i<count;i++){
      const particle=element('i','',layer),a=(Math.PI*2*i)/count,d=35+(i%4)*15;
      particle.innerHTML=svg(i%2?shapes[theme]:spark);
      particle.style.color=palette[i%palette.length];
      particle.style.setProperty('--dx',Math.round(Math.cos(a)*d)+'px');
      particle.style.setProperty('--dy',Math.round(Math.sin(a)*d*.67-7)+'px');
      particle.style.animationDelay=(i%3)*38+'ms';
    }
    setTimeout(()=>layer.remove(),1250);
  }
  const preview='<div class="motion-preview"><div class="sky-scene" aria-hidden="true"></div><div class="motion-row"><span data-motion-feedback role="status"></span><button type="button" class="mini-button" data-motion-play>Effekte ausprobieren</button></div></div>';
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-motion-play]');
    if(button&&!button.disabled)pop(button.closest('.motion-preview').querySelector('.sky-scene'),'50%','50%');
  });
  system.addEventListener?.('change',update);
  document.addEventListener('visibilitychange',()=>root.classList.toggle('sky-paused',document.hidden));
  window.fMotion={update,motion,pop,preview,enabled:()=>enabled};
  update();
})();
