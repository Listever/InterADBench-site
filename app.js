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

const board = $('#scores');
const compact = matchMedia('(max-width: 1200px)');
const stacked = matchMedia('(max-width: 870px)');
let subset = 3;
const order = {qa:{index:0,desc:true},ad:{index:0,desc:true}};
const fmt = n=>n.toLocaleString('en-US');
const metrics = ['Correctness','Grounding'];
const dimension = i=>'D'+(i+1)+' · '+narrationDimensions[i][1];
narrationDimensions.forEach(([,name,description],i)=>{
 const dt=document.createElement('dt'),dd=document.createElement('dd');
 dt.textContent='D'+(i+1)+' · '+name;
 dd.textContent=description;
 $('#dimension-key').append(dt,dd);
});

function scoreHeader(track,i){
 const state=order[track],active=i===state.index;
 const dir=active?(state.desc?'descending':'ascending'):'none';
 const icon=active?icons[state.desc?'arrow-down':'arrow-up']:'';
 const narration=track==='ad';
 const name=narration?dimension(i):metrics[i];
 const label=narration?'<span>D'+(i+1)+icon+'</span>'+narrationDimensions[i][0]:name+icon;
 return '<th scope="col" id="'+track+i+'" aria-sort="'+dir+'"><button data-sort="'+track+i+
  '" title="'+name+'" aria-label="Sort by '+name+'">'+label+'</button></th>';
}
function scoreCell(track,i,row,best){
 const [value,n]=row.pairs[i];
 const count=fmt(n);
 return '<td headers="'+track+' '+row.key+' '+track+i+'" title="'+count+' valid judgments"'+
  (value===best[i]?' class="best"':'')+'>'+value.toFixed(3)+
  ($('#valid').checked?'<small>n='+count+'</small>':'')+'</td>';
}
function group(track,rows,indices,title,summary){
 const state=order[track],narration=track==='ad';
 const score=r=>r.pairs[state.index][0];
 const sorted=[...rows].sort((a,b)=>(score(a)-score(b))*(state.desc?-1:1));
 const best=rows[0].pairs.map((_,i)=>Math.max(...rows.map(r=>r.pairs[i][0])));
 const coverage=narration&&compact.matches;
 const width=1+indices.length+Number(coverage);
 const picker=coverage?'<select id="ad-dimension" aria-label="Narration dimension">'+
  narrationDimensions.map((_,i)=>'<option value="'+i+'"'+(i===state.index?' selected':'')+'>'+dimension(i)+'</option>').join('')+'</select>':'';
 const heading='<th class="track '+track+'" colspan="'+width+'" id="'+track+'"><div>'+
  icons[narration?'headphones':'messages-square']+title+'<small>'+summary+'</small>'+picker+'</div></th>';
 const header='<th scope="col" class="method '+track+'">Method</th>'+indices.map(i=>scoreHeader(track,i)).join('')+
  (coverage?'<th scope="col" title="All successfully scored clips before intersection">Scored</th>':'');
 const body=sorted.map(row=>{
  const rank=1+rows.filter(r=>score(r)>score(row)).length;
  const detail=narration?(coverage?'':fmt(row.scored)+' of 3,311 scored'):row.input;
  return '<th class="method '+track+'" id="'+row.key+'" headers="'+track+'"><div><b>'+rank+'</b><span>'+
   row.method+(detail?'<small>'+detail+'</small>':'')+'</span></div></th>'+
   indices.map(i=>scoreCell(track,i,row,best)).join('')+
   (coverage?'<td>'+fmt(row.scored)+'</td>':'');
 });
 return {heading,header,body,width};
}
function renderTable(){
 const focus=board.contains(document.activeElement)?document.activeElement:null;
 const questions=results.map(r=>{
  const [,c,cn,g,gn]=r.values[subset];
  return {...r,pairs:[[c,cn],[g,gn]]};
 });
 const qa=group('qa',questions,[0,1],'Interaction',fmt(results[0].values[subset][0])+' questions');
 const ad=group('ad',narrationResults.map(r=>({...r,pairs:r.scores})),
  compact.matches?[order.ad.index]:narrationDimensions.map((_,i)=>i),'Narration','2,530 shared clips');
 const tr=cells=>'<tr>'+cells+'</tr>';
 if(stacked.matches){
  board.innerHTML=[qa,ad].map(g=>'<tbody>'+[g.heading,g.header,...g.body].map(tr).join('')+'</tbody>').join('');
 }else{
  const blank='<td class="empty" colspan="'+ad.width+'"></td>';
  board.innerHTML='<thead>'+tr(qa.heading+ad.heading)+tr(qa.header+ad.header)+'</thead><tbody>'+
   qa.body.map((cells,i)=>tr(cells+(ad.body[i]||blank))).join('')+'</tbody>';
 }
 if(focus){
  const target=focus.id?document.getElementById(focus.id):board.querySelector('[data-sort="'+focus.dataset.sort+'"]');
  target?.focus({preventScroll:true});
 }
 $$('[data-subset]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.subset===subset));
 $('#scope').textContent='Interaction · '+(tasks[subset]||'All levels')+' · '+metrics[order.qa.index]+
  '     |     Narration · '+dimension(order.ad.index)+' · '+fmt(narrationResults[0].scores[order.ad.index][1])+' applicable clips';
}
board.onclick=e=>{
 const key=e.target.closest('[data-sort]')?.dataset.sort;
 if(!key)return;
 const state=order[key.slice(0,2)], index=+key.slice(2);
 state.desc=state.index===index?!state.desc:true;
 state.index=index;
 renderTable();
};
board.onchange=e=>{
 if(e.target.id==='ad-dimension'){
  order.ad={index:+e.target.value,desc:true};
  renderTable();
 }
};
$$('[data-subset]').forEach(b=>b.onclick=()=>{subset=+b.dataset.subset;renderTable()});
$('#valid').onchange=renderTable;
for(const breakpoint of [compact,stacked])breakpoint.addEventListener('change',renderTable);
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
  'leaderboard.csv':leaderboardCSV(results)
 };
 for(const link of $$('a[download]')){
  const name=link.getAttribute('href').split('/').pop();
  const mime=name.endsWith('.json')?'application/json':'text/csv';
  link.download=name;
  link.href='data:'+mime+';charset=utf-8,'+encodeURIComponent(files[name]);
 }
}
showCase(0);renderTable();selectNav();
