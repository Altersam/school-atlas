"use strict";
const {subjects:S,topics:T,skills:K,projects:P,links:L,meta}=ATLAS;
const books=Object.values(S),topics=Object.values(T),skills=Object.values(K);
const $=id=>document.getElementById(id);
const groups=['','Математика и информатика','Природа и её законы','Языки и литература','Человек и общество','Искусство, труд и спорт','Дополнительные курсы'];
const stroke={
 graph:'M6 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0M22 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M13 20a2 2 0 1 1-4 0 2 2 0 1 1 4 0M6 4l12 3M5 6l5 12m2 0 7-9',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 arrow:'M4 12h16m-7-7 7 7-7 7',more:'m9 6 6 6-6 6',back:'M20 12H4m7-7-7 7 7 7',close:'M6 6l12 12M6 18 18 6',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7.5h.01',
 books:'M4 3v18m5-18v18m5-17 6 16M3 16h7',
 links:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 1 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
 projects:'M8 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 5h9a3.5 3.5 0 1 1 0 7H7a3.5 3.5 0 1 0 0 7h9m6 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 spark:'M10 4q0 8 8 8-8 0-8 9 0-9-8-9 8 0 8-8M19 2v6m-3-3h6',
 down:'m6 9 6 6 6-6'
};
const ico=(k,n=18)=>`<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${stroke[k]}"/></svg>`;
function num(n,str='тема темы тем'){
 const i=n%10;
 return n+' '+str.split(' ')[n%100>=11&&n%100<=14?2:i===1?0:i>=2&&i<=4?1:2];
}
const grades=Array.from({length:11},(_,i)=>i+1);
const grade=n=>grades.includes(+n)?+n:0;
const has=(b,g)=>!g||b.start<=g&&b.end>=g;
const range=b=>b.start===b.end?b.start+' класс':b.start+'–'+b.end+' кл.';
const tag=(s,g)=>s==='soc'&&g===8?'Прежняя программа':s==='culture'&&g>5?'С 2027/28':S[s].tag;
const tint=s=>`style="--t:${S[s].color}"`;
function art(s){
 const i=S[s].i;
 return `<span aria-hidden="true" class="art ${i<16?'a':'b'}" style="background-position:${i%4*100/3}% ${Math.floor(i%16/4)*100/3}%"></span>`;
}
const byBook=Object.fromEntries(books.map(b=>[b.id,topics.filter(t=>t.s===b.id)]));
const byKey=Object.fromEntries(skills.map(k=>[k.id,topics.filter(t=>t.k===k.id)]));
const bridges=Object.fromEntries(topics.map(t=>[t.id,[]]));
for(const {a,b,q} of L){
 bridges[a].push({t:T[b],q});
 bridges[b].push({t:T[a],q});
}
const filterG=(arr,g)=>g?arr.filter(t=>t.g===g):arr;
const uniq=a=>[...new Set(a)];
const subjectsOf=arr=>uniq(arr.map(t=>t.s));
const stack=ids=>`<div class="stack">${ids.slice(0,4).map(art).join('')}</div>`;
const back=(href,text)=>`<a class="back" href="#${href}">${ico('back',16)} ${text}</a>`;
const head=(title,desc)=>`<div class="headline"><h1>${title}</h1><p>${desc}</p></div>`;
const h2=(label,info='')=>`<div class="h2"><h2>${label}</h2>${info?`<span>${info}</span>`:''}</div>`;
const sub=(t,group=true)=>`<span class="by">${group?S[t.s].name+' · ':''}${t.g} класс${tag(t.s,t.g)?' · '+tag(t.s,t.g):''}</span>`;
function picker(g,base,list=grades){
 return `<div class="grades"><span>Класс</span>${[0,...list].map(n=>`<a href="#${base}/${n}" ${n===g?'aria-current="true"':''} aria-label="${n?n+' класс':'Все классы'}">${n||'Все'}</a>`).join('')}</div>`;
}
function row(t,question=true,show=true){
 return `<a href="#topic/${t.id}" class="row" ${tint(t.s)}>${show?art(t.s):''}<div>${show?sub(t):''}<strong>${t.title}</strong>${question?`<p>${t.q}</p>`:''}</div>${ico('more')}</a>`;
}
const grid=(arr,q,show)=>`<div class="rows">${arr.map(t=>row(t,q,show)).join('')}</div>`;
const features=[
 ['math','music','Как услышать дроби?'],['music','rus','Где прячется ритм слова?'],
 ['world','math','Как записать погоду?'],['math','music','Как услышать дроби?'],
 ['math','pe','Сколько длится эстафета?'],['earth','tech','Как уместить класс на листе?'],
 ['bio','math','Есть ли у цветка ось симметрии?'],['bio','ai','Как ИИ узнаёт листья?'],
 ['phys','econ','Сколько стоит свет?'],['info','earth','Как найти быстрый путь?'],
 ['ai','rus','Как ИИ понимает слова?'],['astro','info','О чём говорят галактики?']
];
function feature(g){
 const [a,b,title]=features[g];
 return `<a class="feat" href="#links/${g||3}/${a}/${b}"><div class="duo">${art(a)}<span>✦</span>${art(b)}</div><div><span class="eyebrow">Связь предметов</span><strong>${title}</strong></div>${ico('arrow',21)}</a>`;
}
function home(g){
 const bs=books.filter(b=>has(b,g));
 return `<section class="intro">${head('Школьный атлас',num(bs.length,'предмет предмета предметов')+' · '+num(filterG(topics,g).length)+' · '+(g?g+' класс':'1–11 классы'))}${feature(g)}</section>
 <div class="homefilters">${picker(g,'books')}<a class="openmap" href="#matrix/${g}">${ico('links')} Карта связей ${ico('arrow',16)}</a></div>
 ${groups.map((label,j)=>{
  let set=bs.filter(b=>b.group===j);
  return !set.length?'':h2(label)+`<div class="covers">${set.map(({id:s})=>`<a class="cover" href="#book/${s}/${g}" ${tint(s)}>
   ${art(s)}<strong>${S[s].name}</strong><span>${tag(s,g)?tag(s,g)+' · ':''}${!g?range(S[s])+' · ':''}${num(filterG(byBook[s],g).length)}${ico('more',16)}</span></a>`).join('')}</div>`
 }).join('')}`;
}
function book(b,g){
 const s=b.id,arr=filterG(byBook[s],g);
 return back('books/'+g,'Предметы')+`<section class="booktop" ${tint(s)}>${art(s)}<div>${head(b.name,[tag(s,g),range(b),num(arr.length),num(arr.reduce((c,t)=>c+dots[t.id].kids.length,0),'подтема подтемы подтем'),b.note].filter(Boolean).join(' · '))}<a class="by gbook" href="#graph/${g}/_/${s}">Показать на графе ${ico('arrow',15)}</a></div></section>`+
 (b.start===b.end?'':picker(g,'book/'+s,grades.filter(n=>has(b,n))))+
 uniq(arr.map(t=>t.g)).map(n=>h2(n+' класс',tag(s,n))+`<div class="rows">${filterG(arr,n).map(t=>`<a href="#topic/${t.id}" class="row" ${tint(s)}><div><span class="by">${K[t.k].title}</span><strong>${t.title}</strong><p>${t.q}</p></div>${ico('more')}</a>`).join('')}</div>`).join('')
}
function skillCard(k,g){
 let arr=filterG(byKey[k.id],g);
 if(!arr.length)return '';
 let ss=subjectsOf(arr);
 return `<a class="tile" href="#skill/${k.id}/${g}"><div class="across">${stack(ss)}${ico('arrow')}</div><strong>${k.title}</strong><span class="by">${num(ss.length,'предмет предмета предметов')} · ${num(arr.length)}</span></a>`;
}
function skill(k,g){
 let arr=filterG(byKey[k.id],g);
 return back('links/'+g,'Связи')+head(k.title,k.tip)+picker(g,'skill/'+k.id,uniq(byKey[k.id].map(t=>t.g)).sort((a,b)=>a-b))+
 h2(num(arr.length),num(subjectsOf(arr).length,'предмет предмета предметов'))+grid(arr.slice().sort((a,b)=>a.g-b.g));
}
function pair(a,b,q,caption){
 return `<section class="pair"><div class="eyebrow">${ico('links',16)} ${caption}</div><strong>${q}</strong><div class="twins">${row(a,false)}${row(b,false)}</div></section>`;
}
function choose(s,g,n){
 return `<label class="choose" ${tint(s)}>${art(s)}<span>${S[s].name}</span>${ico('down')}<span class="select-hit"><select id="side${n}" aria-label="${n===1?'Первый':'Второй'} предмет">${books.filter(b=>has(b,g)).map(b=>`<option value="${b.id}" ${s===b.id?'selected':''}>${b.name}</option>`).join('')}</select></span></label>`;
}
function exerciseRow(v){
 return `<a class="row" href="${v.kind==='topic'?'#topic/'+v.id:dotLink(v)}" ${tint(v.s)}>${art(v.s)}<div><span class="by">${desc(v)}</span><strong>${v.title}</strong></div>${ico('more',16)}</a>`
}
function compare(g,x,y){
 const aa=filterG(byBook[x],g),bb=filterG(byBook[y],g);
 const shared=skills.filter(k=>aa.some(t=>t.k===k.id)&&bb.some(t=>t.k===k.id));
 const links=L.filter(({a,b})=>(!g||T[a].g===g)&&[x,y].includes(T[a].s)&&[x,y].includes(T[b].s));
 const projs=filterG(P,g).filter(p=>[x,y].every(s=>p.steps.some(z=>T[z.id].s===s)));
 const direct=links.map(({a,b,q})=>pair(...(T[a].s===x?[T[a],T[b]]:[T[b],T[a]]),q,'Совместное задание · '+T[a].g+' класс')).join('');
 const examples=assignments.filter(({a,b})=>(a.s===x&&b.s===y||a.s===y&&b.s===x)&&(!g||a.g===g&&b.g===g))
  .map(({a,b,q})=>`<section class="pair"><div class="eyebrow">${ico('links',16)} Совместное задание</div><strong>${q}</strong><div class="twins">${(a.s===x?[a,b]:[b,a]).map(exerciseRow).join('')}</div></section>`).join('');
 const common=shared.map(k=>{
  const sides=[aa,bb].map(arr=>arr.filter(t=>t.k===k.id));
  const dist=t=>Math.min(...sides[1].map(u=>Math.abs(u.g-t.g)));
  const a=sides[0].sort((a,b)=>dist(a)-dist(b))[0];
  const b=sides[1].sort((b,c)=>Math.abs(a.g-b.g)-Math.abs(a.g-c.g))[0];
  return `<section class="pair common"><a class="eyebrow" href="#skill/${k.id}/${g}">${k.title} ${ico('arrow',15)}</a><p>${k.tip}</p><div class="twins">${row(a)}${row(b)}</div></section>`
 }).join('');
 const more=projs.length?h2('Проекты вместе')+projectsGrid(projs):'';
 if(!direct&&!examples&&!common&&!more){
  const paths=books.filter(b=>b.id!==x&&b.id!==y&&has(b,g)).map(b=>{
   const pool=filterG(byBook[b.id],g);
   const p=pool.find(t=>aa.some(a=>a.k===t.k)),q=pool.find(t=>bb.some(a=>a.k===t.k));
   return p&&q?`<section class="pair"><h3>Через предмет «${b.name}»</h3><div class="twins"><a href="#links/${g}/${x}/${b.id}" class="row">${art(x)}<div><span class="by">${S[x].name} и ${b.name}</span><strong>${K[p.k].title}</strong></div>${ico('more')}</a><a href="#links/${g}/${b.id}/${y}" class="row">${art(y)}<div><span class="by">${b.name} и ${S[y].name}</span><strong>${K[q.k].title}</strong></div>${ico('more')}</a></div></section>`:'';
  }).filter(Boolean);
  return `<p class="muted">Прямой связи в этой подборке пока нет. ${paths.length?'Попробуй перейти через третий предмет.':'Выбери другую пару или все классы.'}</p>`+paths.slice(0,2).join('');
 }
 return direct+examples+more+(common?h2('Общие приёмы',shared.length)+common:'');
}
function matrix(g,chosen){
 const bs=books.filter(b=>has(b,g)),s=bs.some(b=>b.id===chosen)?chosen:features[g][0];
 const methods=Object.fromEntries(bs.map(b=>[b.id,uniq(filterG(byBook[b.id],g).map(t=>t.k))]));
 const extras=[...assignments.filter(({a,b})=>!g||a.g===g&&b.g===g).map(({a,b})=>[a.s,b.s]),...L.filter(link=>!g||T[link.a].g===g).map(({a,b})=>[T[a].s,T[b].s]),...filterG(P,g).map(p=>p.steps.map(z=>T[z.id].s))];
 function connection(a,b){
  const n=methods[a].filter(k=>methods[b].includes(k)).length;
  const gold=extras.some(ss=>ss.includes(a)&&ss.includes(b));
  const title=S[a].name+' и '+S[b].name+' · '+num(n,'приём приёма приёмов')+(gold?' · Есть задание или проект':'');
  return {a,b,n,gold,title,level:n===0?0:n<=2?1:n<=6?2:3}
 }
 const color=({level,gold})=>`tone${level}${gold?' gold':''}`;
 const rank=b=>connection(s,b.id);
 const nearby=bs.filter(b=>b.id!==s).map(rank).sort((a,b)=>b.gold-a.gold||b.n-a.n);
 const trail=`<div class="legend"><span><i class="tone0"></i>0</span><span><i class="tone1"></i>1–2</span><span><i class="tone2"></i>3–6</span><span><i class="tone3"></i>7 и более приёмов</span><span><i class="tone1 gold"></i>Задание или проект</span></div>`;
 const table=`<div class="matrixWide"><div class="mxHead"><p id="mxTip">Наведи на ячейку, чтобы увидеть пару. Нажми, чтобы открыть задания.</p>${trail}</div>
 <div class="mx" style="--n:${bs.length}"><span></span>${bs.map(b=>`<div class="col" data-c="${b.id}" title="${b.name}">${art(b.id)}</div>`).join('')}
 ${bs.map(a=>`<div class="axis" data-r="${a.id}" title="${a.name}">${art(a.id)}<span>${a.name}</span></div>`+bs.map(b=>{
  if(a===b)return '<div class="self"></div>';
  const c=connection(a.id,b.id);
  return `<a href="#links/${g}/${a.id}/${b.id}" class="cell ${color(c)}" aria-label="${c.title}" data-x="${a.id}" data-y="${b.id}"></a>`
 }).join('')).join('')}</div></div>`;
 const mobile=`<div class="matrixList"><p class="muted">Выбери предмет. В начале списка — пары с совместными заданиями и проектами.</p>${choose(s,g,1)}<div class="legend"><span><i class="tone1 gold"></i>Задание или проект</span></div>${nearby.map(c=>`<a class="row" href="#links/${g}/${s}/${c.b}" ${tint(c.b)}>${art(c.b)}<div><strong>${S[c.b].name}</strong><span class="by">${c.n?num(c.n,'общий_приём общих_приёма общих_приёмов').replace('_',' '):c.gold?'Совместная работа':'Искать через другой предмет'}</span></div><i class="${color(c)}"></i>${ico('more')}</a>`).join('')}</div>`;
 return head('Карта связей','Цвет показывает, сколько приёмов объединяют два предмета. Нажми на пару для подробностей.')+linkTabs(g,0)+picker(g,'matrix')+table+mobile
}
function highlight(e){
 const el=e.target.closest('.cell');if(!el)return;
 document.querySelectorAll('.mx .lit').forEach(node=>node.classList.remove('lit'));
 document.querySelector('[data-r="'+el.dataset.x+'"]').classList.add('lit');
 document.querySelector('[data-c="'+el.dataset.y+'"]').classList.add('lit');
 $('mxTip').textContent=el.getAttribute('aria-label')
}
$('content').addEventListener('mouseover',highlight);
$('content').addEventListener('focusin',highlight);
function linkTabs(g,active){
 return `<div class="tabs">${['matrix','links','methods'].map((k,i)=>`<a href="#${k}/${g}" class="${active===i?'on':''}">${['Карта','Два предмета','По приёму'][i]}</a>`).join('')}</div>`
}
function linksPage(g,x,y,all=false){
 const select=all?'methods':'links';
 const tabs=linkTabs(g,all?2:1);
 let toolbar=picker(g,select);
 if(!all){
  if(!Object.hasOwn(S,x)||!has(S[x],g))x=features[g][0];
  if(!Object.hasOwn(S,y)||!has(S[y],g)||x===y)y=features[g].slice(0,2).find(s=>s!==x);
  toolbar=toolbar.replace(/href="#links\/(\d+)"/g,(_,n)=>`href="#links/${n}/${x}/${y}"`);
 }
 return head('Связи предметов',all?'Выбери приём и посмотри, как он работает в разных темах.':'Выбери два предмета, чтобы найти общие приёмы и задания.')+tabs+toolbar+
 (all?`<div class="tiles">${skills.map(k=>skillCard(k,g)).join('')}</div>`:
 `<div class="dualselect">${choose(x,g,1)}${ico('links',24)}${choose(y,g,2)}</div>${compare(g,x,y)}`);
}
function projectsGrid(arr){
 return `<div class="tiles">${arr.map(p=>{
 const ss=subjectsOf(p.steps.map(t=>T[t.id]));
 return `<a href="#project/${p.id}" class="tile"><div class="across">${stack(ss)}<span class="by">${p.g} класс</span></div><strong>${p.title}</strong><p>${p.goal}</p><span class="across by">${num(p.steps.length,'шаг шага шагов')} · ${num(ss.length,'предмет предмета предметов')} ${ico('arrow')}</span></a>`
 }).join('')}</div>`;
}
function projects(g){
 return head('Проекты','Пройди путь от вопроса до результата. Каждый шаг открывает тему на карте.')+picker(g,'projects')+projectsGrid(filterG(P,g));
}
function project(p){
 return back('projects/'+p.g,'Все проекты '+p.g+' класса')+`<span class="eyebrow">${p.g} класс · ${num(p.steps.length,'шаг шага шагов')}</span>`+head(p.title,p.goal)+
 `<div class="steps">${p.steps.map(({id,task},i)=>{
 const t=T[id];
 return `<a class="step" href="#topic/${id}/${p.id}" ${tint(t.s)}><span class="dot">${i+1}</span>${art(t.s)}<div>${sub(t)}<strong>${task}</strong><span class="by">${t.title} ${ico('arrow',16)}</span></div></a>`
 }).join('')}</div>`;
}
function neighbours(t){
 const candidates=distinct(ordered(dots[t.id]).filter(e=>e.t.s!==t.s&&e.type!=='contains'));
 const cards=[],seen=new Set();
 for(const preferNew of [true,false]){
  for(const e of candidates){
   if(cards.length===4)return cards;
   const u=e.t;
   if(preferNew&&seen.has(u.s)||cards.some(c=>c.u===u))continue;
   seen.add(u.s);cards.push({u,e})
  }
 }
 return cards
}
function mapCard({u,e},i){
 const href=u.kind==='topic'?'#topic/'+u.id:dotLink(u);
 return `<a class="sat pos${i}" ${tint(u.s)} href="${href}">
 <div class="sathead">${art(u.s)}<div><span class="by">${desc(u)}</span><strong>${u.title}</strong></div>${ico('more',16)}</div>
 <span class="kind">${ico('links',15)} ${humanEdge(e)}</span><p>${reason(e)||summaryOf(u)}</p></a>`
}
function topic(t,p){
 const k=K[t.k], cards=neighbours(t);
 const extra=bridges[t.id].filter(({t:u})=>!cards.some(c=>u.id===c.u.id));
 const ps=P.filter(r=>r.steps.some(z=>z.id===t.id));
 const same=byKey[t.k].filter(u=>u.s!==t.s&&u.g===t.g&&!cards.some(c=>u.id===c.u.id));
 let track='';
 if(p&&ps.includes(p)){
  const i=p.steps.findIndex(z=>z.id===t.id),n=p.steps[i+1];
  track=`<div class="track"><div><a href="#project/${p.id}" class="by">${p.title} · Шаг ${i+1} из ${p.steps.length}</a><p>${p.steps[i].task}</p></div><a class="btn" href="#${n?'topic/'+n.id+'/'+p.id:'project/'+p.id}">${n?'Дальше':'К проекту'}${ico('arrow')}</a></div>`;
 }
 return `<div class="crumb">${back('book/'+t.s+'/'+t.g,S[t.s].name+' · '+t.g+' класс')}<a href="#books/${t.g}">Предметы класса</a></div>${track}
 <div class="map neighbours${cards.length}" id="map"><svg id="threads" aria-hidden="true"></svg>
 <section class="focus" ${tint(t.s)}>${art(t.s)}${sub(t)}<h1>${t.title}</h1><p>${t.q}</p>
 <a href="#skill/${k.id}/0" class="method"><span class="by">${ico('spark',16)} ${k.title} ${ico('arrow',16)}</span><p>${k.tip}</p></a></section>
 <div class="mobcap">Связи с другими предметами</div>
 ${cards.map(mapCard).join('')}</div>
 <div class="mapbottom"><span>Выбери соседнюю тему, чтобы переместить её в центр.</span><a class="btn" href="#skill/${k.id}/0">Все темы с этим приёмом · ${byKey[k.id].length} ${ico('arrow')}</a></div>
 ${extra.map(({t:u,q})=>pair(t,u,q,'Совместное задание')).join('')}
 ${networkShortcut(t)}
 ${ps.length?h2('В проектах')+projectsGrid(ps):''}
 ${same.length?h2('Тот же приём в '+t.g+' классе')+grid(same):''}
 ${h2('Ещё по предмету «'+S[t.s].name+'»',t.g+' класс')+grid(byBook[t.s].filter(u=>u.g===t.g&&u!==t),false,false)}`;
}
function connect(){
 const map=$('map');
 if(!map)return;
 const m=map.getBoundingClientRect(),c=map.querySelector('.focus').getBoundingClientRect();
 $('threads').innerHTML=Array.from(map.querySelectorAll('.sat')).map(el=>{
  const b=el.getBoundingClientRect(),left=b.left<c.left;
  const x=(left?c.left:c.right)-m.left, y=c.top+c.height*.5-m.top;
  const xx=(left?b.right:b.left)-m.left, yy=b.top+b.height*.5-m.top,mid=(x+xx)/2;
  const color=el.style.getPropertyValue('--t');
  return `<path d="M${x} ${y} C${mid} ${y} ${mid} ${yy} ${xx} ${yy}" stroke="${color}" fill="none" stroke-width="2" stroke-linecap="round" stroke-dasharray="2 6"/><circle cx="${xx}" cy="${yy}" r="4" fill="${color}"/>`
 }).join('');
}
let activeG=0;
const normalize=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/g,' ').trim();
/* NETWORK */
const assignments=net.edges.filter(([a,b,k])=>k==='bridge'||k==='challenge'&&!L.some(e=>e.a===dotList[a].id&&e.b===dotList[b].id))
 .map(([a,b,k,q])=>({a:dotList[a],b:dotList[b],q}));
const index=[
 ...dotList.filter(v=>['detail','chapter','page'].includes(v.kind)).map(v=>({v,text:[v.title,desc(v),upOf(v).title,...v.sections]})),
 ...themes.map(th=>({th,text:[th.title,th.q]})),
 ...books.map(b=>({type:'Предметы',b,text:[b.name,b.note,b.id==='ai'?'ИИ':b.id==='art'?'ИЗО':b.id==='second'?'второй иностранный':'']})),
 ...P.map(p=>({type:'Проекты',p,text:[p.title,p.goal,p.g+' класс',...p.steps.map(z=>z.task)]})),
 ...skills.map(k=>({type:'Приёмы',k,text:[k.title,k.tip]})),
 ...topics.map(t=>({type:'Темы',t,text:[t.title,S[t.s].name,t.g+' класс',K[t.k].title,t.q,t.s==='ai'?'ИИ':'']}))
].map(item=>({...item,n:normalize(item.text.join(' ')),title:normalize(item.text[0])}));
function find(){
 const val=normalize($('query').value),words=val.split(' ');
 if(routeFrom){routeResults(val,words);return}
 if(!val){
  $('results').innerHTML=`<div class="suggest"><p>Поиск по всем классам</p>${['Симметрия','График','Масштаб','Ритм','Нейрон','ИИ','Сказка'].map(s=>`<button data-q="${s}">${s}</button>`).join('')}</div>`;
  return
 }
 const list=index.filter(r=>words.every(w=>r.n.includes(w)));
 const rank=r=>Number(r.title===val)*100+Number(r.title.startsWith(val))*30+Number(r.title.includes(val))*16+Number(r.b!==undefined)*8+Number(activeG&&r.t?.g===activeG)*6+Number(r.n.includes(val))*2;
 list.sort((a,b)=>rank(b)-rank(a));
 const label=list.length?`Найдено ${list.length}${list.length>80?' · показаны первые 80':''}`:'Совпадений нет. Попробуй часть слова или другой запрос.';
 $('results').innerHTML=`<p class="muted" role="status">${label}</p>`+list.slice(0,80).map(({b,p,k,t,v,th})=>{
  if(v)return `<a href="${dotLink(v)}" class="row" ${tint(v.s)}>${art(v.s)}<div><span class="by">${desc(v)}</span><strong>${v.title}</strong><p>${upOf(v).title}</p></div>${ico('more')}</a>`;
  if(th)return `<a class="row" href="#graph/0/_/${th.id}">${ico('graph')}<div><span class="by">Система связей</span><strong>${th.title}</strong></div>${ico('more')}</a>`;
  if(t)return row(t,false);
  const a=b||p||k,href=b?'book/'+a.id+'/'+(has(b,activeG)?activeG:0):p?'project/'+a.id:'skill/'+a.id+'/0';
  return `<a href="#${href}" class="row">${b?art(b.id):ico(p?'projects':'spark',30)}<div><span class="by">${b?'Предмет · '+range(b):p?'Проект · '+p.g+' класс':'Приём'}</span><strong>${a.name||a.title}</strong></div>${ico('more')}</a>`
 }).join('');
}
function openSearch(){
 $('query').value=''; find(); $('finder').showModal();$('query').focus()
}
const resize=new ResizeObserver(()=>connect());
function render(){
 releaseNet();
 const [page,x,y,z]=location.hash.slice(1).split('/');
 let g=grade(x),html,tab='books';
 const p=P.find(p=>p.id===x);
 const own=(obj,key)=>Object.hasOwn(obj,key)?obj[key]:null;
 if(page==='path'&&own(dots,x)&&own(dots,y)){
  tab='graph';g=0;html=graphIntro(0,x,'',dots[y])
 }else if(!page||page==='graph'){
  tab='graph';html=graphIntro(g,y,z)
 }else if(page==='book'&&own(S,x)){
  g=has(S[x],grade(y))?grade(y):0;
  html=book(S[x],g)
 }else if(page==='topic'&&own(T,x)){
  g=T[x].g;html=topic(T[x],P.find(r=>r.id===y))
 }else if(page==='matrix'){
  tab='links';html=matrix(g,y)
 }else if(page==='links'||page==='methods'){
  tab='links';html=linksPage(g,y,z,page==='methods')
 }else if(page==='skill'&&own(K,x)){
  tab='links';g=byKey[x].some(t=>t.g===grade(y))?grade(y):0;html=skill(K[x],g)
 }else if(page==='projects'||page==='project'&&p){
  tab='projects';g=p?p.g:g;html=p?project(p):projects(g)
 }else html=home(g);
 activeG=g;
 $('nav').innerHTML=[['graph','Граф'],['books','Предметы'],['links','Связи'],['projects','Проекты']].map(([key,title])=>`<a href="#${key==='links'?'matrix':key}/${g}" ${tab===key?'aria-current="page"':''}>${ico(key)}${title}</a>`).join('');
 $('content').innerHTML=html;
 document.title=($('content').querySelector('h1')?.textContent||'Атлас')+' · Alterna';
 resize.disconnect();
 if($('constellation'))runGraph(document.querySelector('.atlasGraph'));
 if($('map')){resize.observe($('map'));connect()}
 if(page==='matrix'){
  $('side1').onchange=()=>{location.hash='matrix/'+g+'/'+$('side1').value}
 }else if($('side1')){
  for(const n of [1,2]){
   const sel=$('side'+n),prev=sel.value;
   sel.onchange=()=>{
    const other=$('side'+(3-n));
    if(other.value===sel.value)other.value=prev;
    location.hash='links/'+g+'/'+$('side1').value+'/'+$('side2').value
   }
  }
 }
 $('content').focus({preventScroll:true});
 window.scrollTo(0,0);
}
$('search').innerHTML=ico('search',20)+'<span>Найти тему</span><kbd>/</kbd>';
$('glass').innerHTML=ico('search',22);
$('help').innerHTML=ico('help',21);
for(const el of document.querySelectorAll('.close'))el.innerHTML=ico('close');
$('help').onclick=$('info').onclick=()=>$('about').showModal();
$('search').onclick=openSearch;
$('query').oninput=find;
$('query').onkeydown=ev=>{
 if(ev.key==='Escape'){ev.preventDefault();$('finder').close();return}
 if(['Enter','ArrowDown'].includes(ev.key)){
  ev.preventDefault();const a=$('results').querySelector('a');
  if(ev.key==='Enter')a?.click();else a?.focus()
 }
};
$('results').onclick=e=>{
 const b=e.target.closest('[data-q]');
 if(b){$('query').value=b.dataset.q;find();$('query').focus()}
 if(e.target.closest('a'))$('finder').close()
};
for(const d of document.querySelectorAll('dialog'))d.onclick=e=>{
 if(e.target===d){
  const r=d.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()
 }
};
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!document.querySelector('dialog[open]')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
  e.preventDefault();openSearch()
 }
});
window.addEventListener('hashchange',render);
document.fonts.ready.then(connect);
render();
