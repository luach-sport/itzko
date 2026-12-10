{
const DEF=[
  {n:'כאן 11',     c:'#7c3aed', s:'UCKqFqiCe1dCUxRe0_YNZ6gg'},
  {n:'חדשות 12',   c:'#e11d48', s:'UCr2-QsbpVwSd_ksP3gh3ciQ'},
  {n:'חדשות 13',   c:'#2563eb', s:'UCvQmPpU20hw1Trss_CVwaew'},
  {n:'ערוץ 14',    c:'#ea580c', s:'UCKEImtWikw9usC1pl_9m1nQ'},
  {n:'ערוץ הכנסת', c:'#0891b2', s:'UCpjNXONNE-JUz7QACB1Cgcw'}
];
const KEY='itzko-multiview-v2';
const fresh=()=>DEF.map(d=>({n:d.n,s:d.s,on:true,vol:70,mute:false}));
let st={ch:fresh(),mode:'mix',duck:25,focus:-1,allMute:true,layout:'grid'};
try{
  const x=JSON.parse(localStorage.getItem(KEY)||'null');
  if(x&&Array.isArray(x.ch)&&x.ch.length===DEF.length){
    st.ch=x.ch.map((c,i)=>({n:String(c.n||DEF[i].n),s:String(c.s||DEF[i].s),on:c.on!==false,
      vol:Math.max(0,Math.min(100,+c.vol||0)),mute:!!c.mute}));
    if(x.mode==='solo')st.mode='solo';
    if(typeof x.duck==='number')st.duck=x.duck;
    if(x.layout==='focus')st.layout='focus';
  }
}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({ch:st.ch,mode:st.mode,duck:st.duck,layout:st.layout}))}catch(e){}};

const $=id=>document.getElementById(id);
const grid=$('grid'),mixer=$('mixer');
const players={};
let apiReady=false;

function parse(v){
  v=(v||'').trim();let m;
  if((m=v.match(/(UC[\w-]{22})/)))return{t:'c',id:m[1]};
  if((m=v.match(/(?:[?&]v=|youtu\.be\/|\/live\/|\/embed\/|\/shorts\/)([\w-]{11})/)))return{t:'v',id:m[1]};
  if(/^[\w-]{11}$/.test(v))return{t:'v',id:v};
  return null;
}
function embed(p){
  const q='autoplay=1&mute=1&enablejsapi=1&playsinline=1&rel=0'+(location.protocol.startsWith('http')?'&origin='+encodeURIComponent(location.origin):'');
  return 'https://www.youtube.com/embed/'+(p.t==='c'?'live_stream?channel='+p.id+'&':p.id+'?')+q;
}
const watch=p=>p.t==='c'?'https://www.youtube.com/channel/'+p.id+'/live':'https://www.youtube.com/watch?v='+p.id;

/* the volume each channel actually plays at */
function eff(i){
  const c=st.ch[i];
  if(st.allMute||c.mute||!c.on)return 0;
  if(st.mode==='solo')return i===st.focus?c.vol:0;
  if(st.focus<0||i===st.focus)return c.vol;
  return Math.round(c.vol*st.duck/100);
}

const tiles=DEF.map((d,i)=>{
  const t=document.createElement('div');
  t.className='tile';t.dataset.i=i;t.style.setProperty('--c',d.c);
  grid.appendChild(t);return t;
});

function hook(f){
  const i=+f.dataset.i;
  if(players[i]||!window.YT||!YT.Player)return;
  const o={ready:false,p:null};players[i]=o;
  o.p=new YT.Player(f,{events:{
    onReady:()=>{o.ready=true;applyAudio()},
    onError:e=>bad(i,e.data)
  }});
}
function bad(i,code){
  const t=tiles[i],w=t.querySelector('.why');
  let msg='כנראה אין כרגע שידור חי בערוץ הזה ביוטיוב, או שהקישור לא תקין. אפשר להדביק קישור אחר בהגדרות.';
  if(code===153||location.protocol==='file:')msg='יוטיוב חוסם הפעלה כשהדף נפתח כקובץ מהמחשב. צריך לפתוח את הדף מכתובת האינטרנט שלו.';
  else if(code===101||code===150)msg='הערוץ לא מאפשר להציג את השידור הזה בתוך דף אחר. אפשר לפתוח אותו ישירות ביוטיוב.';
  if(w)w.textContent=msg;
  t.classList.add('bad');
}
function build(i){
  const t=tiles[i],c=st.ch[i];
  if(players[i]){try{players[i].p.destroy()}catch(e){}delete players[i]}
  t.innerHTML='';t.classList.remove('bad');
  t.hidden=!c.on;
  if(!c.on)return;
  const p=parse(c.s);
  t.innerHTML='<div class="tag"><span class="tn"></span><span class="lv"></span></div>'+
    '<div class="tools"><button data-a="focus" class="fb"></button><input type="range" min="0" max="100" step="5" class="tv" aria-label="עוצמה">'+
    '<button data-a="mute" class="tm"></button><a class="yt" target="_blank" rel="noopener">יוטיוב</a><button data-a="reload">רענן</button></div>'+
    '<div class="err"><strong>השידור לא נפתח כאן</strong><span class="why"></span><div class="acts">'+
    '<a class="btn yt" target="_blank" rel="noopener">פתח ביוטיוב</a><button class="btn" data-a="edit">החלף קישור</button><button class="btn" data-a="reload">נסה שוב</button></div></div>';
  t.querySelector('.tn').textContent=c.n;
  t.querySelectorAll('.yt').forEach(a=>a.href=p?watch(p):'https://www.youtube.com/');
  if(!p){bad(i,0);return}
  const f=document.createElement('iframe');
  f.dataset.i=i;f.title=c.n;
  f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';
  f.src=embed(p);
  t.prepend(f);
  if(apiReady)hook(f);
}

function applyAudio(){
  for(const k in players){
    const o=players[k];if(!o.ready)continue;
    const v=eff(+k);
    try{ if(v>0){o.p.setVolume(v);o.p.unMute()} else o.p.mute(); }catch(e){}
  }
  refresh();
}

/* mixer strips (built on structural change, values updated in refresh) */
function buildMixer(){
  mixer.innerHTML='';
  st.ch.forEach((c,i)=>{
    if(!c.on)return;
    const s=document.createElement('div');
    s.className='strip';s.dataset.i=i;s.style.setProperty('--c',DEF[i].c);
    s.innerHTML='<button class="nm" data-a="focus"><span class="k"></span><span class="x"></span></button>'+
      '<input type="range" min="0" max="100" step="5" class="sv"><span class="pct"></span><button class="mu" data-a="mute"></button>';
    s.querySelector('.k').textContent=String(i+1);
    s.querySelector('.x').textContent=c.n;
    s.querySelector('.nm').title='הפוך את '+c.n+' לערוץ הראשי';
    s.querySelector('.sv').setAttribute('aria-label','עוצמה של '+c.n);
    mixer.appendChild(s);
  });
}
function refresh(){
  st.ch.forEach((c,i)=>{
    const v=eff(i),lbl=v>0?v+'%':'מושתק';
    const s=mixer.querySelector('.strip[data-i="'+i+'"]');
    if(s){
      s.classList.toggle('main',st.focus===i);
      s.classList.toggle('off',v===0);
      const r=s.querySelector('.sv');if(document.activeElement!==r)r.value=c.vol;
      s.querySelector('.pct').textContent=c.vol+'%';
      const m=s.querySelector('.mu');m.textContent=c.mute?'מושתק':'השתק';m.classList.toggle('on',c.mute);
    }
    const t=tiles[i];
    t.classList.toggle('main',st.focus===i);
    const lv=t.querySelector('.lv');if(lv)lv.textContent=(st.focus===i?'ראשי · ':'')+lbl;
    const tv=t.querySelector('.tv');if(tv&&document.activeElement!==tv)tv.value=c.vol;
    const fb=t.querySelector('.fb');if(fb)fb.textContent=st.focus===i?'בטל ראשי':'הפוך לראשי';
    const tm=t.querySelector('.tm');if(tm)tm.textContent=c.mute?'בטל השתקה':'השתק';
  });
  $('mSolo').classList.toggle('on',st.mode==='solo');
  $('mMix').classList.toggle('on',st.mode==='mix');
  $('duckBox').hidden=st.mode!=='mix';
  $('duck').value=st.duck;$('duckV').textContent=st.duck+'%';
  $('muteAll').innerHTML=(st.allMute?'הפעל קול':'השתק הכול')+' <span class="k">0</span>';
  $('muteAll').classList.toggle('on',st.allMute);
  $('lay').innerHTML=(st.layout==='focus'?'תצוגה: ראשי גדול':'תצוגה: רשת')+' <span class="k">L</span>';
}

/* actions */
function setFocus(i){
  if(i>=0&&!st.ch[i].on)return;
  st.focus=(st.focus===i)?-1:i;
  if(st.focus>=0){st.allMute=false;st.ch[st.focus].mute=false}
  if(st.layout==='focus')layout();
  applyAudio();
}
function setVol(i,v){
  const c=st.ch[i];c.vol=Math.max(0,Math.min(100,v));
  if(c.vol>0){c.mute=false;st.allMute=false}
  applyAudio();save();
}
function toggleMute(i){
  const c=st.ch[i];c.mute=!c.mute;
  if(!c.mute)st.allMute=false;
  applyAudio();save();
}
function setMode(m){st.mode=m;if(m==='solo'&&st.focus<0){const v=st.ch.findIndex(c=>c.on);st.focus=v}st.allMute=false;applyAudio();save()}

function layout(){
  const vis=st.ch.map((c,i)=>i).filter(i=>st.ch[i].on),n=vis.length;
  tiles.forEach(t=>{t.style.gridRow='';t.style.gridColumn=''});
  if(st.layout==='focus'&&n>1){
    const m=vis.includes(st.focus)?st.focus:vis[0];
    grid.style.gridTemplateColumns='minmax(0,3fr) minmax(0,1fr)';
    grid.style.gridTemplateRows='repeat('+(n-1)+',minmax(0,1fr))';
    tiles[m].style.gridColumn='1';tiles[m].style.gridRow='1 / span '+(n-1);
    let r=1;
    vis.filter(i=>i!==m).forEach(i=>{tiles[i].style.gridColumn='2';tiles[i].style.gridRow=String(r++)});
  }else{
    const cols=n<=1?1:n<=4?2:3,rows=Math.max(1,Math.ceil(n/cols));
    grid.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))';
    grid.style.gridTemplateRows='repeat('+rows+',minmax(0,1fr))';
  }
  refresh();
}

/* events */
const idxOf=el=>+(el.closest('[data-i]').dataset.i);
function onClick(e){
  const b=e.target.closest('[data-a]');if(!b)return;
  const i=idxOf(b),a=b.dataset.a;
  if(a==='focus')setFocus(i);
  else if(a==='mute')toggleMute(i);
  else if(a==='reload'){build(i);applyAudio()}
  else if(a==='edit')openSet();
}
function onRange(e){
  if(!e.target.matches('.sv,.tv'))return;
  setVol(idxOf(e.target),+e.target.value);
}
mixer.addEventListener('click',onClick);grid.addEventListener('click',onClick);
mixer.addEventListener('input',onRange);grid.addEventListener('input',onRange);
$('mSolo').addEventListener('click',()=>setMode('solo'));
$('mMix').addEventListener('click',()=>setMode('mix'));
$('duck').addEventListener('input',e=>{st.duck=+e.target.value;applyAudio();save()});
$('muteAll').addEventListener('click',()=>{st.allMute=!st.allMute;applyAudio()});
$('lay').addEventListener('click',()=>{st.layout=st.layout==='focus'?'grid':'focus';save();layout()});
const toggleClean=()=>document.body.classList.toggle('clean');
$('clean').addEventListener('click',toggleClean);
$('peek').addEventListener('click',toggleClean);
const toggleFs=()=>{try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}catch(e){}};
$('fs').addEventListener('click',toggleFs);
document.addEventListener('keydown',e=>{
  if(e.target.closest('input[type=text],textarea')||e.ctrlKey||e.metaKey||e.altKey)return;
  if(!$('ov').hidden){if(e.key==='Escape')closeSet();return}
  const k=e.key.toLowerCase();
  if(/^[1-5]$/.test(k))setFocus(+k-1);
  else if(k==='0'){st.allMute=!st.allMute;applyAudio()}
  else if((k==='arrowup'||k==='arrowdown')&&st.focus>=0){e.preventDefault();setVol(st.focus,st.ch[st.focus].vol+(k==='arrowup'?10:-10))}
  else if(k==='m'||k==='צ')setMode(st.mode==='solo'?'mix':'solo');
  else if(k==='h'||k==='י')toggleClean();
  else if(k==='l'||k==='ך')$('lay').click();
  else if(k==='f'||k==='כ')toggleFs();
});

/* settings */
function rowsFrom(list){
  const box=$('rows');box.innerHTML='';
  list.forEach((c,i)=>{
    const r=document.createElement('div');r.className='row';
    r.innerHTML='<label class="chk"><input type="checkbox" class="on"> הצג</label>'+
      '<span style="display:flex;align-items:center"><span class="dot"></span><input type="text" class="nm" aria-label="שם הערוץ"></span>'+
      '<input type="text" class="src" dir="ltr" aria-label="קישור יוטיוב או מזהה ערוץ"><span class="st"></span>';
    r.querySelector('.dot').style.background=DEF[i].c;
    r.querySelector('.on').checked=c.on;
    r.querySelector('.nm').value=c.n;
    const src=r.querySelector('.src'),s=r.querySelector('.st');
    src.value=c.s;
    const chk=()=>{const ok=!!parse(src.value);s.textContent=ok?'תקין':'לא מזוהה';s.classList.toggle('no',!ok)};
    src.addEventListener('input',chk);chk();
    box.appendChild(r);
  });
}
function openSet(){rowsFrom(st.ch);$('ov').hidden=false;$('rows').querySelector('.src').focus()}
function closeSet(){$('ov').hidden=true}
$('set').addEventListener('click',openSet);
$('cx').addEventListener('click',closeSet);
$('ov').addEventListener('click',e=>{if(e.target.id==='ov')closeSet()});
$('rs').addEventListener('click',()=>rowsFrom(fresh()));
$('sv').addEventListener('click',()=>{
  [...$('rows').children].forEach((r,i)=>{
    const c=st.ch[i];
    const n={n:r.querySelector('.nm').value.trim()||DEF[i].n,s:r.querySelector('.src').value.trim(),on:r.querySelector('.on').checked};
    const changed=n.s!==c.s||n.on!==c.on;
    Object.assign(c,n);
    if(changed)build(i);
    else{const tn=tiles[i].querySelector('.tn');if(tn)tn.textContent=n.n}
  });
  if(st.focus>=0&&!st.ch[st.focus].on)st.focus=-1;
  save();closeSet();buildMixer();layout();applyAudio();
});

/* start: everything begins muted (browsers block sound until you click) */
window.onYouTubeIframeAPIReady=()=>{apiReady=true;grid.querySelectorAll('iframe').forEach(hook)};
st.ch.forEach((c,i)=>build(i));
buildMixer();layout();
}
