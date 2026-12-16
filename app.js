'use strict';
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const {cases,results,counts}=benchmark;
const video=$('#video');
const tasks=['Local recall','Cross-scene reasoning','Follow-up dialogue'];
const pad=n=>String(n).padStart(2,'0');
const time=s=>pad(Math.floor(s/60))+':'+pad(Math.floor(s%60));
let current=0;
$$('[data-icon]').forEach(el=>el.outerHTML=icons[el.dataset.icon]);

function menu(open){
 $('header').classList.toggle('open',open);
 $('#menu').setAttribute('aria-expanded',open);
 $('#menu').innerHTML=icons[open?'x':'menu'];
}
$('#menu').onclick=()=>menu(!$('header').classList.contains('open'));
document.addEventListener('click',e=>{
 if(!e.composedPath().includes($('#menu'))&&$('header').classList.contains('open'))menu(false);
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('header').classList.contains('open')){menu(false);$('#menu').focus()}
});
function selectNav(){
 const links=$$('nav a');
 let selected=links.filter(a=>$(a.hash).getBoundingClientRect().top<=110).pop();
 if(scrollY+innerHeight>=document.documentElement.scrollHeight-2)selected=links.at(-1);
 links.forEach(a=>a===selected?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
}
window.addEventListener('scroll',selectNav,{passive:true});
window.addEventListener('resize',selectNav);

function showAnswer(view){
 $('#answer').textContent=view==='model'?cases[current].answer:cases[current].ref;
 $$('[data-view]').forEach(b=>b.setAttribute('aria-pressed',view===b.dataset.view));
}
function playAt(t=0){
 $('#play').hidden=true;
 video.removeAttribute('tabindex');
 video.currentTime=Math.max(0,t-.12);
 video.play().catch(e=>{if(e.name==='NotAllowedError')video.focus()});
}
function sync(){
 if($('#transcript').hidden)return;
 for(const line of $('#transcript').children){
  const active=video.currentTime>=+line.dataset.start&&video.currentTime<+line.dataset.end;
  if(active===line.classList.contains('current'))continue;
  line.classList.toggle('current',active);
  if(active&&!$('#transcript').matches(':focus-within')){
   const area=$('#transcript').getBoundingClientRect(),box=line.getBoundingClientRect();
   if(box.top<area.top||box.bottom>area.bottom)$('#transcript').scrollTop+=box.top-area.top-4;
  }
 }
}
function transcript(open){
 $('#captions').setAttribute('aria-expanded',open);
 $('#transcript').hidden=!open;
 if(open)sync();
}
function showCase(i){
 current=(i+cases.length)%cases.length;
 const item=cases[current];
 video.pause();
 $('#error').hidden=true;
 video.src='media/'+item.id+'-en.mp4';
 video.tabIndex=-1;
 video.setAttribute('aria-label',item.title+' with English audio description');
 $('#play').hidden=false;
 $('#play').setAttribute('aria-label','Play '+item.title);
 $('#poster').src='media/'+item.id+'-hero.webp';
 $('#runtime').textContent=time(item.duration);
 $('#position').textContent=pad(current+1)+' / '+pad(cases.length);
 $('#film').textContent=item.title;
 $('#level').textContent='L'+item.level+' · '+tasks[item.level-1];
 $('#question').textContent=item.prompt;
 $('#history').hidden=!item.history.length;
 $('#history').open=false;
 $$('#history p').forEach((p,n)=>p.textContent=item.history[n]||'');
 $('#ask span').textContent=time(item.ask);
 $('#reply span').textContent=time(item.reply);
 showAnswer('model');
 transcript(false);
 $('#transcript').replaceChildren(...item.timeline.map(({time:start,end,text,role})=>{
  const b=document.createElement('button');
  b.dataset.start=start;b.dataset.end=end;
  const stamp=document.createElement('strong');
  stamp.textContent=time(start)+' · '+role;
  b.append(stamp,document.createTextNode(text));
  b.onclick=()=>playAt(start);
  return b;
 }));
 $('#transcript').scrollTop=0;
 $$('#strip button').forEach((b,n)=>b.setAttribute('aria-pressed',n===current));
}
cases.forEach((item,n)=>{
 const b=document.createElement('button');
 b.innerHTML='<img src="media/'+item.id+'-thumb.webp" alt=""><span></span>';
 b.setAttribute('aria-label',item.title);
 b.title=item.title;
 b.querySelector('span').textContent=item.title;
 b.onclick=()=>showCase(n);
 $('#strip').append(b);
});
$('#previous').onclick=()=>showCase(current-1);
$('#next').onclick=()=>showCase(current+1);
$('#play').onclick=()=>{playAt();video.focus({preventScroll:true})};
$('#ask').onclick=()=>playAt(cases[current].ask);
$('#reply').onclick=()=>playAt(cases[current].reply);
$('#captions').onclick=()=>transcript($('#transcript').hidden);
video.addEventListener('timeupdate',sync);
video.addEventListener('error',()=>$('#error').hidden=false);
video.addEventListener('ended',()=>$('#play').hidden=false);
$$('[data-view]').forEach(b=>b.onclick=()=>showAnswer(b.dataset.view));
$$('[data-level]').forEach(a=>a.onclick=()=>showCase(cases.findIndex(c=>c.level===+a.dataset.level)));

let metric=1,sort=3,descending=true;
function renderTable(){
 const sorted=[...results].sort((a,b)=>(a.values[sort][metric]-b.values[sort][metric])*(descending?-1:1));
 const best=[0,1,2,3].map(i=>Math.max(...results.map(row=>row.values[i][metric])));
 const axis=metric===1?'Correctness':'Grounding';
 $('#scope').textContent=axis+(metric===1?' measures agreement with the reference answer.':' measures support from the evidence reported in the response.')+' Each column highlights its highest mean.';
 $('#scores').setAttribute('aria-label',axis+' by method');
 $$('[data-sort]').forEach((b,i)=>{
  const label=i===3?'Overall':'L'+(i+1);
  b.title='Sort by '+label;
  b.innerHTML=label+icons[i===sort?(descending?'arrow-down':'arrow-up'):'arrow-up-down'];
  b.parentElement.setAttribute('aria-sort',i===sort?(descending?'descending':'ascending'):'none');
 });
 $$('[data-metric]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.metric===metric));
 $('#scores tbody').replaceChildren(...sorted.map(row=>{
  const tr=document.createElement('tr');
  const rank=results.filter(r=>r.values[sort][metric]>row.values[sort][metric]).length+1;
  const th=document.createElement('th');th.scope='row';th.textContent=row.method;
  const small=document.createElement('small');small.textContent=row.input;
  th.append(small);
  tr.insertCell().textContent=rank;
  tr.append(th);
  row.values.forEach((values,i)=>{
   const td=tr.insertCell(),n=values[metric+1].toLocaleString('en-US');
   td.classList.toggle('best',values[metric]===best[i]);
   td.textContent=values[metric].toFixed(3);
   td.title=n+' valid judgments';
   if($('#valid').checked){
    const count=document.createElement('small');count.textContent='n = '+n;td.append(count);
   }
  });
  return tr;
 }));
}
$$('[data-sort]').forEach(b=>b.onclick=()=>{
 descending=sort===+b.dataset.sort?!descending:true;sort=+b.dataset.sort;renderTable();
});
$$('[data-metric]').forEach(b=>b.onclick=()=>{metric=+b.dataset.metric;renderTable()});
$('#valid').onchange=renderTable;
for(const [name,...values] of counts){
 const tr=$('#films tbody').insertRow();
 const th=document.createElement('th');th.scope='row';th.textContent=name;tr.append(th);
 for(const value of values.slice(0,4))tr.insertCell().textContent=value;
}
$('#catalog').onclick=()=>{$('#films').showModal();document.body.classList.add('locked')};
$('#close').onclick=()=>$('#films').close();
$('#films').onclose=()=>document.body.classList.remove('locked');
$('#films').onclick=e=>{
 const box=e.currentTarget.getBoundingClientRect();
 if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)e.currentTarget.close();
};
// Each local file can have a distinct opaque origin, so use the embedded records offline.
if(location.protocol==='file:'){
 const csv=rows=>rows.map(row=>row.map(v=>typeof v==='string'?'"'+v.replaceAll('"','""')+'"':v).join(',')).join('\r\n')+'\r\n';
 const files={
  'examples.json':JSON.stringify(cases,null,2),
  'duplex.json':JSON.stringify(duplexData.map(({peaks,...record})=>record),null,2)+'\n',
  'film-counts.csv':csv([['Film (English display name)','L1','L2','L3','Questions','In results subset'],...counts]),
  'results.csv':csv([['Method ID','Method','Input','Level','Questions','Correctness mean','Correctness n','Grounding mean','Grounding n','Judge errors','Flagged'],
    ...results.flatMap(row=>row.values.map((values,i)=>[row.key,row.method,row.input,['1','2','3','all'][i],...values]))])
 };
 for(const link of $$('a[download]')){
  const name=link.getAttribute('href').split('/').pop();
  const mime=name.endsWith('.json')?'application/json':'text/csv';
  link.download=name;
  link.href='data:'+mime+';charset=utf-8,'+encodeURIComponent(files[name]);
 }
}
showCase(0);renderTable();selectNav();
