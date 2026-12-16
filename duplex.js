'use strict';
(() => {
 const replay=$('#duplex-video'),solo=$('#duplex-solo'),scrub=$('#dp-scrub');
 const plot=$('#dp-tracks'),canvas=plot.querySelector('canvas');
 const colors=['#9aafc5','#ffce58','#73dfcc','#baaaff'];
 const names=['Movie audio','Narration','Viewer','Response'];
 const zoom=$('#dp-zoom'),mix=$('#dp-mix'),ref=$('#dp-reference');
 let item,start=0,end=0,track=-1,frame,zoomed=false;
 const point=t=>100*(t-start)/(end-start)+'%';
 const stamp=t=>t.toFixed(2)+' s';
 const base=()=> 'media/duplex/'+item.level;
 function draw(){
  const width=canvas.clientWidth,height=canvas.clientHeight;
  if(!width||!item)return;
  const ratio=Math.min(3,devicePixelRatio||1);
  canvas.width=width*ratio;canvas.height=height*ratio;
  const ctx=canvas.getContext('2d');
  ctx.scale(ratio,ratio);
  const row=height/4;
  const ticks=width>480?6:3;
  const ruler=$('#dp-ticks');ruler.replaceChildren();
  for(let i=0;i<=ticks;i++){
   const tag=document.createElement('span');
   tag.textContent=(start+i*(end-start)/ticks).toFixed(zoomed?2:1)+'s';
   ruler.append(tag);
   ctx.fillStyle='#ffffff12';ctx.fillRect(i*width/ticks,0,1,height);
  }
  item.peaks.forEach((peaks,i)=>{
   const y=row*(.5+i);
   ctx.fillStyle=colors[i];ctx.globalAlpha=.2;
   ctx.fillRect(0,y,width,1);
   ctx.globalAlpha=track<0||track===i?1:.24;
   const step=zoomed?1.6:2.4;
   for(let x=0;x<width;x+=step){
    const sample=Math.floor(250*(start+x*(end-start)/width));
    const stop=Math.ceil(250*(start+(x+step)*(end-start)/width));
    let amp=0;
    for(let j=sample;j<stop&&j<peaks.length;j++)amp=Math.max(amp,peaks[j]);
    if(!amp)continue;
    const h=amp/255*(row-5);
    ctx.fillRect(x,y-h/2,step-.6,h);
   }
  });
  const overlap=$('#dp-overlap');
  overlap.style.left=point(item.user);
  overlap.style.width=(item.stop-item.user)*100/(end-start)+'%';
  plot.classList.toggle('zoomed',zoomed);
  scrub.min=start;scrub.max=end;
  zoom.setAttribute('aria-pressed',zoomed);
  zoom.title=zoomed?'Return to the complete recording':'Replay the interruption at half speed';
  zoom.lastElementChild.textContent=zoomed?' · Exit':'0.5×';
 }
 function position(){
  const t=replay.currentTime;
  const bounded=Math.min(end,Math.max(start,t));
  $('#dp-head').style.left=point(bounded);
  scrub.value=bounded;
  const status=t<item.narration?'Film':t<item.user?'Narration':t<item.stop?'Overlap':t<item.end?'Viewer':t<item.reply?'Response gap':'Response';
  const shown=zoomed?'Overlap · '+Math.round((item.stop-item.user)*1000)+' ms':status;
  if($('#dp-status').textContent!==shown)$('#dp-status').textContent=shown;
  $('.dp-time').textContent=stamp(t)+' / '+stamp(item.duration);
  scrub.setAttribute('aria-valuetext',stamp(t)+', '+status);
 }
 function tick(){
  if(zoomed&&replay.currentTime>=end){replay.pause();replay.currentTime=end}
  if(track>=0&&solo.readyState>=2&&!solo.seeking&&!replay.seeking&&Math.abs(solo.currentTime-replay.currentTime)>.09)solo.currentTime=replay.currentTime;
  position();
  if(!replay.paused)frame=requestAnimationFrame(tick);
 }
 function playMedia(el){
  el.play().catch(e=>{if(e.name!=='AbortError')$('#dp-error').hidden=false});
 }
 function setTrack(n){
  solo.pause();track=n;
  if(n>=0){
   solo.src=base()+'-'+n+'.m4a';
   solo.volume=replay.volume;
  }
  replay.muted=n>=0;
  mix.setAttribute('aria-pressed',n<0);
  $$('.dp-labels button').forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
  draw();
 }
 function windowAt(focus){
  zoomed=focus;
  start=focus?item.user-.8:0;
  end=focus?item.stop+.8:item.duration;
  replay.playbackRate=solo.playbackRate=focus?.5:1;
  draw();position();
 }
 function listen(t,n=-1,focus=false){
  video.pause();replay.pause();
  setTrack(n);windowAt(focus);
  replay.currentTime=Math.max(0,t);
  if(n>=0){solo.currentTime=replay.currentTime;playMedia(solo)}
  playMedia(replay);
 }
 function comparison(reference){
  ref.setAttribute('aria-pressed',reference);
  $('#dp-reply').classList.toggle('selected',!reference);
  $('#dp-answer').textContent=reference?item.reference:item.response;
 }
 function select(record){
  item=record;solo.pause();replay.pause();
  $('#dp-error').hidden=true;
  replay.poster=base()+'.webp';
  replay.src=base()+'.mp4';replay.load();
  replay.setAttribute('aria-label',item.title+', recorded interaction in Mandarin');
  $('.dp-title #dp-film').textContent='L'+item.level+' · '+item.title;
  $('#dp-question').textContent=item.prompt;
  $('#dp-barge strong').textContent=Math.round(1000*(item.stop-item.user))+' ms';
  $('#dp-gap strong').textContent=(item.reply-item.end).toFixed(3)+' s';
  $('#dp-receipt').textContent='Case '+item.id+' · Maximum capture lag '+item.lag+' ms. Clip time starts '+stamp(item.offset)+' into the recording. English text translates the recorded question and saved answer. These examples use a different run from the leaderboard.';
  $$('.dp-films button').forEach((b,i)=>b.setAttribute('aria-pressed',i===item.level-1));
  comparison(false);windowAt(false);setTrack(-1);position();
 }
 duplexData.forEach(s=>{
  const b=document.createElement('button');
  b.textContent='L'+s.level+' · '+s.title;
  b.onclick=()=>select(s);$('.dp-films').append(b);
 });
 names.forEach((name,i)=>{
  const b=document.createElement('button');
  b.innerHTML=icons.headphones+name;
  b.style.setProperty('--lane',colors[i]);b.title='Listen to '+name.toLowerCase()+' only';
  b.setAttribute('aria-label',b.title);
  b.onclick=()=>{
   if(track===i){setTrack(-1);return}
   const t=[0,item.narration,item.user,item.reply][i];
   listen(t-.2,i);
  };
  $('.dp-labels').append(b);
 });
 mix.onclick=()=>{if(track>=0)setTrack(-1);else listen(0)};
 $('#dp-barge').onclick=()=>listen(item.user-1.7);
 $('#dp-gap').onclick=()=>listen(item.end-.6);
 $('#dp-reply').onclick=()=>{comparison(false);listen(item.reply-.35)};
 ref.onclick=()=>comparison(ref.getAttribute('aria-pressed')!=='true');
 zoom.onclick=()=>{if(zoomed)windowAt(false);else listen(item.user-.8,-1,true)};
 scrub.oninput=()=>{replay.currentTime=+scrub.value;position()};
 scrub.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();const step=zoomed?.01:.25;
  replay.currentTime=Math.max(start,Math.min(end,replay.currentTime+(e.key==='ArrowLeft'?-step:step)));
 };
 replay.onplay=()=>{
  video.pause();
  if(zoomed&&(replay.currentTime>=end-.01||replay.currentTime<start-.01))replay.currentTime=start;
  if(track>=0){solo.currentTime=replay.currentTime;playMedia(solo)}
 };
 replay.onplaying=()=>{
  if(track>=0&&solo.paused)playMedia(solo);
  cancelAnimationFrame(frame);tick();
 };
 replay.onpause=()=>{if(replay.paused){cancelAnimationFrame(frame);solo.pause();position()}};
 replay.onwaiting=()=>solo.pause();
 replay.onseeked=()=>{
  if(zoomed&&(replay.currentTime<start-.02||replay.currentTime>end+.02))windowAt(false);
  if(track>=0){solo.currentTime=replay.currentTime;if(!replay.paused&&solo.paused)playMedia(solo)}
  position();
 };
 replay.onvolumechange=()=>{
  if(track>=0&&!replay.muted)setTrack(-1);
  solo.volume=replay.volume;
 };
 replay.onratechange=()=>{solo.playbackRate=replay.playbackRate};
 replay.onerror=solo.onerror=()=>$('#dp-error').hidden=false;
 video.addEventListener('play',()=>{replay.pause();solo.pause()});
 select(duplexData[0]);
 new ResizeObserver(draw).observe(plot);
})();
