'use strict';
(() => {
 const player = $('#ad-video'), cover = $('#ad-play'), error = $('#ad-error');
 const clips = [
  {id:5,offset:38.24,duration:21},
  {id:3,offset:2,duration:18.8},
  {id:1,offset:2,duration:25.32},
  {id:2,offset:15,duration:14},
  {id:4,offset:101.52,duration:16.96}
 ].map(clip => ({...clip,film:cases.find(x=>x.id===clip.id)}));
 let scene, index=0, mix='ad';
 const base=()=> 'media/narration/'+scene.id;
 const cueButtons=()=>$$('#ad-cues button');
 function syncLine(){
  for(const b of cueButtons()){
   const active=mix==='ad' && player.currentTime>=Number(b.dataset.start) && player.currentTime<Number(b.dataset.end);
   if(active)b.setAttribute('aria-current','true');
   else b.removeAttribute('aria-current');
  }
 }
 function start(t){
  error.hidden=true;
  cover.hidden=true;
  player.removeAttribute('tabindex');
  if(t!=null)player.currentTime=t;
  player.play().catch(e=>{if(e.name!=='AbortError'&&e.name!=='NotAllowedError')error.hidden=false});
 }
 function changeMix(next,at=player.currentTime,playing=!player.paused){
  mix=next;
  error.hidden=true;
  player.src=base()+'-'+mix+'.mp4';
  player.setAttribute('aria-label',scene.film.title+(mix==='ad'?' with English narration':' with English film audio only'));
  if(at>0&&!cover.hidden)player.currentTime=at;
  if(playing)start(at);
  $$('[data-mix]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mix===mix));
  syncLine();
 }
 function selectScene(i){
  index=(i+clips.length)%clips.length;
  scene=clips[index];
  player.pause();player.tabIndex=-1;
  cover.hidden=false;
  cover.setAttribute('aria-label','Play scene from '+scene.film.title);
  $('#ad-cover').src=base()+'.webp';
  $('#ad-play b').textContent=time(scene.duration);
  $('#ad-title').textContent=scene.film.title;
  $('#ad-count').textContent=pad(index+1)+' / '+pad(clips.length);
  const lines=scene.film.timeline.filter(m=>m.role==='Narration' && m.time>=scene.offset-.01 && m.end<=scene.offset+scene.duration+.01);
  $('#ad-cues').replaceChildren(...lines.map(m=>{
   const b=document.createElement('button'),stamp=document.createElement('span');
   const t=Math.max(0,m.time-scene.offset);
   b.dataset.start=t;b.dataset.end=m.end-scene.offset;
   stamp.innerHTML=icons.play+time(t);
   b.append(stamp,document.createTextNode(m.text));
   b.setAttribute('aria-label','Play narration at '+time(t)+'. '+m.text);
   b.onclick=()=>mix==='film'?changeMix('ad',t,true):start(t);
   return b;
  }));
  $$('#ad-scenes button').forEach((b,n)=>b.setAttribute('aria-pressed',n===index));
  changeMix(mix,0,false);
 }
 clips.forEach((clip,i)=>{
  const b=document.createElement('button');
  b.innerHTML='<img alt="" src="media/narration/'+clip.id+'.webp"><span></span>';
  b.setAttribute('aria-label',clip.film.title);
  b.title=clip.film.title;b.lastChild.textContent=clip.film.title;
  b.onclick=()=>selectScene(i);
  $('#ad-scenes').append(b);
 });
 $$('[data-mix]').forEach(b=>b.onclick=()=>{if(b.dataset.mix!==mix)changeMix(b.dataset.mix)});
 cover.onclick=()=>{start(0);player.focus({preventScroll:true})};
 $('#ad-prev').onclick=()=>selectScene(index-1);
 $('#ad-next').onclick=()=>selectScene(index+1);
 $('#ad-qa').onclick=()=>{
  player.pause();
  showCase(cases.indexOf(scene.film));
  playAt(scene.film.ask);
 };
 $('#qa-ad').onclick=()=>{
  video.pause();mix='ad';
  selectScene(clips.findIndex(c=>c.id===cases[current].id));
  start(0);
 };
 player.addEventListener('play',()=>{
  video.pause();$('#duplex-video').pause();$('#duplex-solo').pause();
 });
 for(const el of [video,$('#duplex-video'),$('#duplex-solo')])el.addEventListener('play',()=>player.pause());
 player.ontimeupdate=syncLine;
 player.onended=()=>{cover.hidden=false;player.tabIndex=-1};
 player.onerror=()=>{error.hidden=false};
 selectScene(0);
})();
