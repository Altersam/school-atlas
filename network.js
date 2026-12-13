/* Course tree, lesson links and semantic connections. */
const net=ATLAS.network, facts=net.summary;
const dotList=net.nodes.map(([id,title,s,g,kind,parent,url,sections],i)=>({id,title,s,g,kind,parent,url,sections,i,edges:[],kids:[],systems:[]}));
const dots=Object.fromEntries(dotList.map(t=>[t.id,t]));
const themes=net.systems.map(([title,q,ids],i)=>({id:'k'+(i+1),title,q,ids}));
const labels={subject:'Предмет',topic:'Тема',detail:'Подтема',chapter:'Глава Alterna',page:'Материал Alterna'};
const terms={bridge:'Связь предметов',course:'Рядом в курсе',peer:'В одной теме',example:'Связь через подтемы',system:'Общее понятие',challenge:'Совместное задание',project:'Шаг проекта',later:'Развитие темы',reading:'Дополнительное чтение',same:'То же понятие',requires:'Знания для следующего шага',apply:'Применение',practice:'Практика',explore:'Раздел главы',prepare:'Подготовка',explain:'Объяснение',contains:'В составе темы'};
const shortNames={stat:'Статистика',native:'Родной язык',nlit:'Родная лит.',eng:'Английский',second:'Второй язык',read:'Чтение',world:'Окр. мир',art:'ИЗО',soc:'Общество',project:'Проект',culture:'ДНКР',ai:'ИИ',tech:'Труд',pe:'Физкультура',rus:'Русский'};
const nice=n=>n.toLocaleString('ru-RU').replace(/^(\d)(\d{3})$/,'$1 $2');
for(const [a,b,type,note] of net.edges){
 const x=dotList[a],y=dotList[b];
 x.edges.push({t:y,type,note,out:true});y.edges.push({t:x,type,note,out:false});
 if(type==='contains')x.kids.push(y)
}
for(const theme of themes)for(const i of theme.ids)dotList[i].systems.push(theme);
const iconsheets=['a','b'].map(cls=>{
 const el=document.createElement('span');el.className='art '+cls;document.body.appendChild(el);
 const im=new Image();im.src=getComputedStyle(el).backgroundImage.slice(5,-2);el.remove();return im
});
const desc=t=>[S[t.s].name,t.g?t.g+' класс':'',labels[t.kind]].filter(Boolean).join(' · ');
const upOf=t=>dotList[t.parent];
const rootOf=t=>t.kind==='detail'?upOf(t):t;
const anchorOf=t=>t.kind==='subject'?'#book/'+t.id+'/0':'#graph/0/'+t.id;
function dotLink(t,g=0,mode=''){
 return '#graph/'+(t.g===g||!t.g?g:0)+'/'+t.id+(mode?'/'+mode:'')
}
/* Prefer explained connections. A shared subject alone is a last-resort navigation step. */
function findPath(start,end){
 const costs=new Float64Array(dotList.length).fill(Infinity);
 const from=[],queue=[];
 function push(key,d){
  let i=queue.length;
  while(i>0){
   const p=(i-1)>>1;if(queue[p][1]<=d)break;
   queue[i]=queue[p];i=p
  }
  queue[i]=[key,d]
 }
 function pop(){
  const item=queue[0],last=queue.pop();
  if(queue.length){
   let i=0;
   while(i*2+1<queue.length){
    let j=i*2+1;
    if(j+1<queue.length&&queue[j+1][1]<queue[j][1])j++;
    if(queue[j][1]>=last[1])break;
    queue[i]=queue[j];i=j
   }
   queue[i]=last
  }
  return item
 }
 costs[start.i]=0;push(start,0);
 while(queue.length){
  const [v,d]=pop();
  if(d!==costs[v.i])continue;
  if(v===end)break;
  for(const e of v.edges){
   const b=e.t;
   const cost=e.type==='contains'?(v.kind==='subject'||b.kind==='subject'?18:1.55)
    :e.type==='course'?8:e.type==='peer'?3.5:e.type==='example'?2.9:e.type==='method'?6:e.type==='system'?2.8:e.type==='later'?2.5:e.type==='same'?1.5:1.12;
   const sum=d+cost+(b.g&&v.g?Math.abs(v.g-b.g)*.08:0);
   if(sum>=costs[b.i])continue;
   costs[b.i]=sum;from[b.i]={v,e};push(b,sum)
  }
 }
 if(!Number.isFinite(costs[end.i]))return [];
 const path=[{v:end}];
 for(let cur=end;cur!==start;cur=from[cur.i].v)path.unshift(from[cur.i]);
 return path
}
function pathCard(steps){
 const start=steps[0].v;
 return `<div class="pane pathPane"><div class="pTop"><span class="by">${ico('projects')} ${num(steps.length-1,'переход перехода переходов')}</span><a class="unpin" href="${dotLink(start)}" aria-label="Закрыть путь">${ico('close',17)}</a></div>
 <h2>Как связаны темы</h2><p>Один из возможных путей. Алгоритм отдаёт приоритет заданиям и объяснениям.</p>
 ${steps.map(({v,e},j)=>{
  const title=e?.type==='contains'?(e.out?'Внутри раздела':'К общему разделу'):e?humanEdge(e):'';
  const note=e?reason(e):'';
  return `<a href="${dotLink(v)}" class="pathNode" ${tint(v.s)}><span>${j+1}</span><div><small>${desc(v)}</small><strong>${v.title}</strong></div></a>
  ${e?`<div class="pathWhy"><b>${title}</b>${note?`<p>${note}</p>`:''}</div>`:''}`
 }).join('')}
 <button class="read routeChoose" data-from="${start.id}">Другой пункт назначения ${ico('search',16)}</button></div>`
}
function tracePath(ctx,route,screen,pts){
 ctx.fillStyle='#040b19a8';ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
 const points=route.map(({v})=>screen(pts.get(v.i)));
 for(let j=1;j<points.length;j++){
  const [x,y]=points[j-1],[u,v]=points[j];
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineWidth=2.6;ctx.strokeStyle='#79f1e3';ctx.stroke()
 }
 const marks=[];
 points.forEach(([x,y],j)=>{
  const color=S[route[j].v.s].color;
  let xx=x,yy=y;
  for(let n=0;n<28&&marks.some(([u,v])=>Math.hypot(u-xx,v-yy)<28);n++){
   xx=x+Math.sin(n*2.4)*(30+n*1.6);yy=y+Math.cos(n*2.4)*(30+n*1.6)
  }
  marks.push([xx,yy]);
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.strokeStyle=color;ctx.lineWidth=1.6;ctx.stroke();
  ctx.beginPath();ctx.arc(xx,yy,13,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#0a1525';ctx.lineWidth=2;ctx.stroke();
  ctx.font='800 13px Manrope,Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#081021';ctx.fillText(String(j+1),xx,yy+.5)
 });
 return marks
}
let routeFrom=null;
function chooseDestination(start){
 openSearch();routeFrom=start;
 $('query').placeholder='Куда ведёт эта тема?';
 find()
}
function routeResults(val,words){
 const results=index.filter(it=>it.t||it.v||it.b).map(it=>({item:it,d:it.v||dots[it.t?.id||it.b?.id]}))
   .filter(({d,item})=>d!==routeFrom&&(val?words.every(w=>item.n.includes(w)):['music1.3','phys9.4','ai10.2','math3.5','world3.4','hist5.1','lit7.4','info9.3'].includes(d.id)));
 if(val)results.sort((a,b)=>Number(b.item.title===val)-Number(a.item.title===val)||Number(b.item.title.startsWith(val))-Number(a.item.title.startsWith(val)));
 $('results').innerHTML=`<span class="by">Начало · ${routeFrom.title}</span><p class="muted">${!val?'Найди вторую тему или выбери пример':results.length?'Выбери конечную тему':'Совпадений нет'}</p>`+
 results.slice(0,60).map(({d})=>`<a class="row" href="#path/${routeFrom.id}/${d.id}" ${tint(d.s)}>${art(d.s)}<div><span class="by">${desc(d)}</span><strong>${d.title}</strong></div>${ico('more')}</a>`).join('')
}
$('finder').addEventListener('close',()=>{routeFrom=null;$('query').placeholder='Предмет, тема или вопрос'});

function graphIntro(g,key,mode,end=null){
 const th=themes.find(k=>k.id===mode),b=books.find(s=>s.id===mode&&has(s,g));
 const focus=Object.hasOwn(dots,key)?dots[key]:null;
 const opts=(arr,v)=>arr.map(([k,name])=>`<option value="${k}" ${v===k?'selected':''}>${name}</option>`).join('');
 const subjects=books.filter(s=>has(s,g));
 const ts=themes.filter(k=>!g||k.ids.some(i=>dotList[i].g===g));
 return `<section class="atlasGraph" data-g="${g}" data-key="${focus?.id||''}" data-end="${end?.id||''}" data-filter="${th?.id||b?.id||''}">
 <div class="ghead"><div><h1>Граф знаний</h1><p id="gcount"></p></div>
 <div class="gpicks">
 <label><span>Класс</span><select id="gg">${opts([[0,innerWidth<580?'Все':'Все классы'],...grades.map(n=>[n,innerWidth<580?n:n+' класс'])],g)}</select></label>
 <label><span>Предмет</span><select id="gs">${opts([['',innerWidth<580?'Все':'Все предметы'],...subjects.map(v=>[v.id,v.name])],b?.id||'')}</select></label>
 <label><span>Система связей</span><select id="gk">${opts([['',innerWidth<580?'Все':'Все системы'],...ts.slice().sort((a,b)=>a.title.localeCompare(b.title,'ru')).map(k=>[k.id,k.title])],th?.id||'')}</select></label>
 </div></div>
 <div class="gbody"><div id="field"><canvas id="constellation" tabindex="0" aria-label="Граф. Стрелки перемещают выбор, Enter закрепляет, плюс и минус меняют масштаб. Все узлы также доступны через поиск."></canvas>
 <div class="gtools"><button id="zin" aria-label="Приблизить" title="Приблизить">+</button><button id="zout" aria-label="Отдалить" title="Отдалить">−</button><button id="fit" aria-label="Вписать граф" title="Вписать граф">⌖</button></div>
 <div id="levels" role="group" aria-label="Глубина графа"><button data-level="0">Предметы</button><button data-level="1">Темы</button><button data-level="2">Подтемы</button></div>
 <div id="orbit" hidden role="group" aria-label="Соседние узлы"></div>
 <button id="magnify" aria-pressed="false" title="Включить или выключить лупу">${ico('search',15)} Лупа</button>
 <div id="bubble" hidden></div>
 <span id="scaleInfo"></span><div class="glegend"><span>Тема</span><span>Подтема</span><span>Alterna</span></div></div>
 <aside id="inspector" aria-label="Тема и связи"></aside></div>
 <div class="gfoot"><span class="deskGuide">Колесо меняет масштаб · Перетаскивай карту · Нажми на узел для перехода</span><span class="touchGuide">Коснись узла для выбора · Разведи пальцы для увеличения</span><button id="glist">Список тем ${ico('more',16)}</button></div>
 <div id="outline" hidden></div>
 </section>`
}
function networkShortcut(t){
 const v=dots[t.id],url=net.refs[t.s+t.g];
 return `<section class="subtopics"><div class="across"><h2>Подтемы</h2><a class="by" href="${dotLink(v)}">На графе ${ico('arrow',16)}</a></div>
 <div class="leaflist">${v.kids.map(n=>`<a href="${dotLink(n)}">${n.title} ${ico('more',15)}</a>`).join('')}</div>
 ${url?`<a href="${url[0]}#page=${url[1]}" class="source" target="_blank" rel="noopener">Программа для ориентира · стр. ${url[1]} ↗</a>`:''}</section>`
}

function proof(t){
 const record=net.review[t.id],r=net.refs[t.s+t.g];
 if(!record)return t.kind==='topic'&&r?`<a class="source" href="${r[0]}#page=${r[1]}" target="_blank" rel="noopener">Программа класса · стр. ${r[1]} ↗</a>`:'';
 const [status,id,page,note]=record;
 const name={text:'Ключевой термин в программе',related:'По материалам раздела',extra:'Дополнительный материал',legacy:'Прежняя программа',future:'Вводится позднее'}[status];
 return `<div class="proof ${status}"><b>${name}</b><p>${note}</p>${page?`<a target="_blank" rel="noopener" href="${net.docs[id]}#page=${page}">Программа · стр. ${page} ↗</a>`:''}</div>`
}
function evidenceEdge(e){
 const [a,b,type,note]=net.edges[e.note];
 return {t:dotList[b],from:dotList[a],type,note,out:true}
}
function distinct(list){
 const seen=new Set();
 return list.filter(e=>!seen.has(e.t.i)&&seen.add(e.t.i))
}
function around(t){
 if(t.kind==='subject')return [];
 const all=distinct(ordered(t).filter(e=>e.type!=='contains'));
 const direct=all.filter(e=>e.t.s!==t.s);
 const inherited=t.kind==='detail'?distinct(ordered(upOf(t)).sort((a,b)=>Number(b.type==='requires')-Number(a.type==='requires')).filter(e=>e.type!=='contains'&&e.t.s!==t.s&&!all.some(b=>b.t===e.t))).slice(0,Math.max(0,3-direct.length)).map(e=>({...e,via:upOf(t)})):[];
 return [...direct,...inherited,...all.filter(e=>e.t.s===t.s)].slice(0,10)
}

function humanEdge(e){
 const {type,note,out}=e;
 if(type==='example')return 'Через подтемы · '+humanEdge(evidenceEdge(e));
 if(type==='method')return 'Общий приём · '+K[note].title;
 if(type==='contains')return out?labels[e.t.kind]:'Часть раздела';
 if(type==='system'||type==='later')return (type==='later'?(out?'Позже · ':'Ранее · '):'')+themes[note].title;
 if(type==='project')return P.find(p=>p.id===note)?.title;
 if(type==='requires'||type==='prepare')return out?'К чему ведёт':'На что опирается';
 return terms[type]
}
function reason(e){
 if(e.type==='example'){
  const sub=evidenceEdge(e);
  return `${sub.from.title} ↔ ${sub.t.title}. ${reason(sub)||''}`
 }
 if(e.type==='peer')return 'Раздел «'+upOf(e.t).title+'». '+(T[upOf(e.t).id]?.q||'');
 if(e.type==='course')return 'Тема того же курса. '+(T[e.t.id]?.q||'');
 if(e.type==='method')return K[e.note].tip;
 if(e.type==='system'||e.type==='later')return themes[e.note].q;
 if(e.type==='project')return P.find(p=>p.id===e.note)?.goal;
 return e.note
}
function ordered(t){
 const priority=['bridge','challenge','requires','project','prepare','apply','explain','reading','system','later','same','practice','explore','example','method','peer','course','contains'];
 const rank=e=>priority.indexOf(e.type)*4+Number(e.t.s===t.s)*2+Number(e.t.kind==='chapter');
 return t.edges.slice().sort((a,b)=>rank(a)-rank(b)||Math.abs(a.t.g-t.g)-Math.abs(b.t.g-t.g))
}
function summaryOf(t){
 const base=rootOf(t),entry=T[base.id],up=upOf(t);
 if(t.kind==='subject')return (S[t.s].note||range(S[t.s]))+' · '+num(byBook[t.s].length);
 if(t.kind==='detail')return up.title;
 if(t.kind==='page')return up.title;
 if(t.kind==='chapter')return num(t.kids.length,'материал материала материалов');
 return entry?.q||''
}
function connectionRow(e,g,mode){
 const v=e.t,r=reason(e);
 return `<a href="${dotLink(v,g,mode)}" class="grel" ${tint(v.s)}><span class="by">${humanEdge(e)} ${ico('more',14)}</span><strong>${v.title}</strong><small>${S[v.s].name}${v.g?' · '+v.g+' кл.':''}</small>${r?`<p>${r}</p>`:''}</a>`
}
function panelCard(t,g,mode,inside){
 const up=upOf(t),entry=T[rootOf(t).id];
 const edges=ordered(t).filter(e=>e.type!=='contains');
 const inherited=around(t).filter(e=>e.via);
 const visible=e=>inside.has(e.t.i);
 const children=t.kids.filter(v=>!g||v.g===g);
 const ref=net.refs[t.s+t.g];
 function group(name,list,open=false){
  if(!list.length)return '';
  return `<details ${open?'open':''}><summary>${name} · ${list.length}</summary>${list.join('')}</details>`
 }
 const out=e=>connectionRow(e,g,visible(e)?mode:'');
 const membership=t.systems.map(k=>`<a class="gchip" href="#graph/0/${t.id}/${k.id}">${k.title}</a>`).join('');
 const source=t.url?`<a class="read" href="${t.url}" target="_blank" rel="noopener noreferrer">Открыть в Alterna ↗</a>`:`<a class="read" href="#${entry?'topic/'+entry.id:'book/'+t.s+'/'+g}">${entry?'Открыть тему':'Темы предмета'} ${ico('arrow',15)}</a>`;
 const jumps=up?`<a class="above" href="${dotLink(up,g)}">↑ ${up.title}</a>`:'';
 return `<div class="pane" ${tint(t.s)}><div class="pTop"><span class="by">${labels[t.kind]}${t.g?' · '+t.g+' класс':''}</span><button class="unpin" title="Снять выбор" aria-label="Снять выбор">${ico('close',17)}</button></div>
 <div class="pTitle">${art(t.s)}<h2>${t.title}</h2></div>${jumps}
 ${t.kind==='topic'||t.kind==='subject'?`<p>${summaryOf(t)}</p>`:''}
 ${t.kind==='detail'&&entry?`<p><b>Вопрос темы</b> · ${entry.q}</p>`:''}
 ${around(t).length?`<button class="orbitOpen">Показать соседей · ${around(t).length} ${ico("graph",16)}</button>`:""}${source}<button class="routeChoose" data-from="${t.id}">${ico('projects')} Найти путь к другой теме</button>
 ${proof(t)}
 ${membership?`<div class="membership">${membership}</div>`:''}
 ${group('Подтемы',children.filter(x=>x.kind==='detail').map(v=>`<a class="branch" href="${dotLink(v,g)}">${v.title} ${ico('more',14)}</a>`),!edges.length)}
 ${group('Заголовки в материале',t.sections.map(h=>`<div class="branch">${h}</div>`))}
 ${group('Связи на карте',edges.filter(e=>visible(e)&&!['peer','course'].includes(e.type)).map(out),true)}
 ${group('За пределами фильтра',edges.filter(e=>!visible(e)).map(out),!edges.some(visible))}
 ${inherited.length?group('Через тему «'+up.title+'»',inherited.map(out),true):''}
 ${group('Изучают рядом',edges.filter(e=>visible(e)&&['peer','course'].includes(e.type)).map(out),true)}
 ${group('Разделы',children.filter(x=>x.kind!=='detail').map(v=>`<a class="branch" href="${dotLink(v,g)}">${v.title} ${ico('more',14)}</a>`),true)}
 </div>`
}
function welcome(g,mode,set){
 const th=themes.find(t=>t.id===mode),s=books.find(t=>t.id===mode);
 const samples=['phys9.4','math3.5','bio7.1','rus1.2','ai10.2','hist5.1'].map(id=>dots[id]).filter(t=>t&&set.has(t.i));
 const ex=samples.concat([...set].map(i=>dotList[i]).filter(t=>!samples.includes(t)&&t.kind!=='subject').sort((a,b)=>b.edges.length-a.edges.length));
 const shown=new Set(),hints=[];
 for(const t of ex){
  if(shown.has(t.s)&&!s)continue;
  shown.add(t.s);hints.push(t);if(hints.length===4)break
 }
 return `<div class="pane"><div class="eyebrow">${ico('spark')} ${th?'Система связей':s?'Предмет':'Как читать граф'}</div><h2>${th?.title||s?.name||'Что с чем связано?'}</h2>
 <p>${th?.q||s?.note||'Нажми на предмет, чтобы раскрыть темы. Приблизь ещё, и появятся подтемы. Выбери одну из них, чтобы увидеть соседей и перейти к другому предмету.'}</p>
 ${mode||g?`<a class="read" href="#graph/0">Показать весь граф ${ico('arrow',15)}</a>`:''}
 <a class="examplePath" href="#path/music1.3/info10.5">${ico('projects',16)} От ноты до аудиофайла ${ico('arrow',15)}</a><h3>С чего начать</h3>${hints.map(t=>`<a class="hint" href="${dotLink(t,g,mode)}" ${tint(t.s)}>${art(t.s)}<div><span class="by">${S[t.s].name}${t.g?' · '+t.g+' кл.':''}</span><strong>${t.title}</strong></div>${ico('more',15)}</a>`).join('')}</div>`
}
let releaseNet=()=>{};
function runGraph(root){
 const g=Number(root.dataset.g), mode=root.dataset.filter,th=themes.find(k=>k.id===mode),sb=books.find(s=>s.id===mode);
 const canvas=$('constellation'),ctx=canvas.getContext('2d'),pane=$('inspector'),bubble=$('bubble');
 const field=$('field'),base=document.createElement('canvas'),bc=base.getContext('2d');
 const pts=new Map(),matches=new Set(th?.ids||[]);
 const shown=new Set(),routes=[],grouped=[];
 for(const subject of books){
  if(sb&&subject!==sb||!has(subject,g))continue;
  const items=[];
  for(const t of dots[subject.id].kids){
   if(g&&g!==t.g)continue;
   const kids=th?t.kids.filter(n=>matches.has(n.i)):t.kids;
   if(th&&!matches.has(t.i)&&!kids.length)continue;
   items.push({t,kids});shown.add(t.i);for(const n of kids)shown.add(n.i)
  }
  if(items.length){shown.add(dots[subject.id].i);grouped.push({s:subject,items})}
 }
 const active=net.edges.filter(([a,b])=>shown.has(a)&&shown.has(b));
 $('gcount').textContent=nice(shown.size)+' узлов · '+nice(active.length)+' связей · '+num(grouped.length,'предмет предмета предметов');
 const count=grouped.length;
 let viaEdge=null;
 let pin=Object.hasOwn(dots,root.dataset.key)?dots[root.dataset.key]:null;
 if(pin&&!shown.has(pin.i))pin=null;
 if(!count){$('inspector').innerHTML='<div class="pane">Подходящих тем пока нет. <a class="read" href="#graph/0">Открыть весь граф</a></div>'; $('gg').onchange=()=>{location.hash='graph/'+$('gg').value};return}
 let route=pin&&root.dataset.end?findPath(pin,dots[root.dataset.end]):[],marks=[];
 let W,H,ratio,zoom=1,ox=0,oy=0,hover=null,cursor=null,mag=false,pending=0,dirty=true,dead=false;
 const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
 const PI=Math.PI, turn=PI*2;
 const hits=[],pairCounts=new Map(),orbit=$('orbit');
 let unit,cell,topicZoom,leafZoom,maxZoom,level=0,flying=0;
 const levels=Array.from($('levels').children);
 for(const [a,b,type] of active){
  const u=dotList[a].s,v=dotList[b].s;
  if(u===v||type==='example')continue;
  const key=[u,v].sort().join('/');
  pairCounts.set(key,(pairCounts.get(key)||0)+1)
 }
 function layout(){
  pts.clear();routes.length=0;
  const cols=Math.max(1,Math.min(count,Math.round(Math.sqrt(count*W/H)))),rows=Math.ceil(count/cols);
  const top=W<570?51:58,bottom=W<570?49:62;
  const sx=(W-12)/cols,sy=(H-top-bottom)/rows;
  cell=Math.min(sx,sy);
  const total=grouped.reduce((n,gr)=>n+gr.items.length,0);
  unit=Math.sqrt(sx*sy/(Math.max(4,total/count)))*.76;
  topicZoom=Math.max(1,72/unit);leafZoom=Math.max(2.6,238/unit);maxZoom=leafZoom*3.2;
  grouped.forEach(({s,items},j)=>{
   const col=j%cols,row=Math.floor(j/cols),last=row===rows-1;
   const dx=(last?(cols-(count-(rows-1)*cols))/2:0)+(count<4?0:row%2?.055:-.055);
   const cx=6+sx*(.5+col+dx),cy=top+sy*(.5+row+Math.sin(j*21)*.045);
   const pitch=.76*Math.sqrt(sx*sy/Math.max(4,items.length));
   const mark=(t,x,y,r,start)=>pts.set(t.i,{x,y,r,t,start,pitch});
   const small=count>16&&W<600;
   const hub=clamp(cell*.215,small?11:15,34);
   mark(dots[s.id],cx,cy,hub,0);
   items.forEach(({t,kids},i)=>{
    const a=2.399963*i+j*.82;
    const d=Math.sqrt((i+1.07)/(items.length+.6));
    const x=cx+Math.cos(a)*d*sx*.432,y=cy+Math.sin(a)*d*sy*.432;
    const visibleAt=th||g||sb?0:(i%4===0?.01:Math.max(1,topicZoom*(.23+.46*((i*17)%19)/19)));
    mark(t,x,y,4.6,visibleAt);
    kids.forEach((v,k)=>{
     const aa=turn*k/kids.length+i*1.1;
     const radius=Math.min(.135*cell,pitch*.329);
     mark(v,x+Math.cos(aa)*radius,y+Math.sin(aa)*radius,3.8,Math.max(1.14,leafZoom*(.36+.36*((k*7+i)%13)/13)))
    })
   })
  });
  const used=new Set();
  for(const {s} of grouped){
   const links=[...pairCounts].filter(([key])=>key.split('/').includes(s.id)).sort((a,b)=>b[1]-a[1]);
   for(const [key,n] of links.slice(0,th?5:3)){
    if(used.has(key))continue;
    used.add(key);
    const [p,q]=key.split('/').map(k=>pts.get(dots[k].i));routes.push([p,q,n])
   }
  }
 }
 const screen=p=>[p.x*zoom+ox,p.y*zoom+oy];
 function line(c,x,y,xx,yy,color,w,curve=0){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);
  c.quadraticCurveTo((x+xx)/2-(yy-y)*curve,(y+yy)/2+(xx-x)*curve,xx,yy);c.stroke()
 }
 function disc(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,turn);c.fill()
 }
 function glow(c,x,y,r,col){
  const grad=c.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,col+'35');grad.addColorStop(1,col+'00');disc(c,x,y,r,grad)
 }
 function capsule(c,x,y,w,h,r,fill,border){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
  if(border){c.strokeStyle=border;c.lineWidth=1;c.stroke()}
 }
 function caption(c,text,x,y,col,size=12){
  c.font='700 '+size+'px Manrope,Arial';c.textAlign='center';c.textBaseline='middle';
  const w=c.measureText(text).width+14;
  capsule(c,x-w/2,y-size/2-5,w,size+10,7,'#081225ee',col+'54');c.fillStyle='#f0f7ff';c.fillText(text,x,y+.5)
 }
 function landscape(c,factor,xx,yy,glass=false){
  const point=p=>[p.x*factor+xx,p.y*factor+yy];
  const visible=(x,y,r=30)=>x>-r&&y>-r&&x<W+r&&y<H+r;
  const span=factor*unit,occupied=[],labelsToDraw=[],hubs=[],spots=[];
  if(!glass){
   hits.length=0;
   level=factor>=leafZoom*.76?2:factor>=topicZoom*.69?1:0;
   for(const [j,button] of levels.entries())button.setAttribute('aria-pressed',String(level===j));
   $('scaleInfo').textContent=factor.toLocaleString('ru-RU',{maximumFractionDigits:1})+'×';
   root.dataset.level=level
  }
  c.fillStyle='#080f20';c.fillRect(0,0,W,H);
  for(const {s} of grouped){
   const p=pts.get(dots[s.id].i),[x,y]=point(p);
   if(visible(x,y,300))glow(c,x,y,clamp(cell*.83*factor,38,280),s.color)
  }
  for(const [a,b,n] of routes){
   const [x,y]=point(a),[u,v]=point(b);
   if(Math.max(x,u)<-150||Math.min(x,u)>W+150||Math.max(y,v)<-150||Math.min(y,v)>H+150)continue;
   const grad=c.createLinearGradient(x,y,u,v);
   const opacity=span>40?'21':W<570?'43':'65';
   grad.addColorStop(0,S[a.t.s].color+opacity);grad.addColorStop(1,S[b.t.s].color+opacity);
   line(c,x,y,u,v,grad,Math.min(2.4,.45+Math.log1p(n)*.26),.086)
  }
  for(const p of pts.values()){
   if(p.start>=factor)continue;
   const t=p.t,sub=t.kind==='subject',leaf=t.kind==='detail'||t.kind==='page';
   let [x,y]=point(p);
   if(!visible(x,y,sub?115:leaf?30:120))continue;
   const col=S[t.s].color;
   if(sub){hubs.push({p,x,y,col});continue}
   const [a,b]=point(pts.get(t.parent));
   const fade=p.start?clamp((factor/p.start-1)*3.2,0,1):1;
   if(fade<.06)continue;
   if(leaf){x=a+(x-a)*(.6+.4*fade);y=b+(y-b)*(.6+.4*fade)}
   const sz=p.pitch*factor;
   const r=(leaf?clamp(sz*.021,1.9,6.1):clamp(sz*.084,1.3,9))*fade;
   c.globalAlpha=fade;
   line(c,a,b,x,y,col+(leaf?'74':sz<42?'4b':'67'),leaf?1:1.12,leaf?.08:.034);
   c.globalAlpha=1;
   spots.push({p,x,y,r,col,leaf,sz})
  }
  for(const {p,x,y,r,col,leaf,sz} of spots){
   const t=p.t;
   if(sz>35&&!leaf)glow(c,x,y,4.6*r,col);
   if(t.kind==='page'||t.kind==='chapter'){
    capsule(c,x-r,y-r,2*r,2*r,r*.3,'#ffd492','#674d2d')
   }else{
    if(r>3.1)disc(c,x,y,r+1.6,'#081225');
    disc(c,x,y,r,col);
    if(!leaf&&r>2.8)disc(c,x,y,r*.44,'#e1faff')
   }
   if(!glass&&visible(x,y,0)){
    if(r>=1.8)hits.push({p,x,y,w:Math.max(r,sz>48?12:5),h:Math.max(r,sz>48?12:5)});
    if(sz>=(leaf?87:30))labelsToDraw.push({p,x,y,r,col,leaf,sz})
   }
  }
  function tag(p,str,x,y,col,font,max,force=false){
   c.font='700 '+font+'px Manrope,Arial';
   const width=v=>c.measureText(v).width;
   let text=str;
   if(width(text)>max){
    while(text.length>2&&width(text+'…')>max)text=text.slice(0,-1);
    text=text.trimEnd()+'…'
   }
   const w=width(text)/2+7,h=font/2+5;
   if(!force){
    if(y<54||y>H-49||w*2>W-10)return false;
    x=clamp(x,w+5,W-w-5);
    if(occupied.some(o=>Math.abs(o.x-x)<o.w+w+3&&Math.abs(o.y-y)<o.h+h+2))return false
   }
   caption(c,text,x,y,col,font);
   const spot={p,x,y,w,h,tag:true};
   occupied.push(spot);hits.push(spot);return true
  }
  for(const {p,x,y,col} of hubs){
   const s=S[p.t.s];
   const r=clamp(p.r*Math.pow(factor,.32),11,33);
   const sheet=iconsheets[s.i>=16?1:0];
   disc(c,x,y,r*1.14,'#0c182b');glow(c,x,y,r*1.75,col);
   c.beginPath();c.arc(x,y,r*1.07,0,turn);c.strokeStyle=col+'75';c.lineWidth=1;c.stroke();
   if(sheet.complete&&sheet.naturalWidth){
    const w=sheet.naturalWidth/4;
    c.globalCompositeOperation='screen';
    c.drawImage(sheet,s.i%4*w,Math.floor(s.i%16/4)*w,w,w,x-r,y-r,r*2,r*2);
    c.globalCompositeOperation='source-over'
   }
   if(!glass){
    const spot={p,x,y,w:r+3,h:r+3};
    hits.push(spot);occupied.push(spot);
    const space=W/Math.max(1,Math.round(Math.sqrt(count*W/H)))*factor;
    const compact=space<96||cell*factor<67;
    const font=clamp(space/10,9,13);
    const tiny={math:'Матем.',stat:'Стат.',info:'Информ.',native:'Род. язык',nlit:'Род. лит.',second:'2-й язык',lit:'Лит-ра',pe:'Физ-ра',eng:'Англ.',soc:'Обществ.',astro:'Астрон.',world:'Окр. мир'};
   if(!compact||space>56)tag(p,compact&&tiny[s.id]||shortNames[s.id]||s.name,x,y+r+(compact?8:11),col,font,Math.min(245,space*.87-9),true)
   }
  }
  if(!glass){
   labelsToDraw.sort((a,b)=>a.leaf-b.leaf||Math.hypot(a.x-W/2,a.y-H/2)-Math.hypot(b.x-W/2,b.y-H/2));
   for(const {p,x,y,r,col,leaf,sz} of labelsToDraw){
    if(occupied.length>105)break;
    const font=clamp((leaf?sz/20:sz/8),10.5,13);
    const name=(!leaf&&!g&&p.t.g?p.t.g+' кл. · ':'')+p.t.title;
    const width=clamp(sz*(leaf?.77:1.74),108,260);
    for(const delta of [r+13,-r-13])if(tag(p,name,x,y+delta,col,font,width))break
   }
   root.dataset.zoom=factor.toFixed(3);
   root.dataset.painted=spots.length+hubs.length;
   root.dataset.leaves=spots.filter(p=>p.leaf).length;
   root.dataset.topics=spots.filter(p=>!p.leaf).length;
   const anchor=hits.find(h=>!h.tag&&h.p.t.kind==='subject'&&h.x>37&&h.y>68&&h.x<W-40&&h.y<H-65);
   if(anchor)root.dataset.anchor=[anchor.x,anchor.y].join(',');
   const leafHit=hits.find(h=>h.p.t.kind==='detail'&&!h.tag&&h.y>62&&h.y<H-65&&h.x>34&&h.x<W-34&&nearest(h.x,h.y)===h.p.t);
   if(leafHit)root.dataset.leaf=[leafHit.x,leafHit.y,leafHit.p.t.id].join(',');else delete root.dataset.leaf
  }
 }
 function update(){
  if(!pending&&!dead)pending=requestAnimationFrame(draw)
 }
 function draw(){
  pending=0;
  if(dead)return;
  if(dirty){landscape(bc,zoom,ox,oy);dirty=false}
  ctx.drawImage(base,0,0,W,H);
  if(route.length){
   marks=tracePath(ctx,route,screen,pts);
   if(!hover)return
  }
  const target=hover||pin;
  if(!hover&&pin?.kind==='subject'&&level===2)return;
  if(!target||!shown.has(target.i))return;
  const p=pts.get(target.i),[x,y]=screen(p);
  if(!p||!hits.some(h=>h.p===p))return;
  const connections=(target.kind==="subject"?ordered(target):around(target)).filter(e=>shown.has(e.t.i)&&hits.some(h=>h.p.t===e.t));
  const neighbors=[...new Map(connections.map(e=>[e.t.i,e.t])).values()].slice(0,10);
  const highlight=(ctx,x,y,r)=>{
   disc(ctx,x,y,r+5,'#071323');disc(ctx,x,y,r+3,'#fff');disc(ctx,x,y,r+1,'#193d4e');disc(ctx,x,y,r-1,'#76ffe6')
  };
  if(!hover)ctx.fillStyle='#02061712',ctx.fillRect(0,0,W,H);
  for(const v of neighbors){
   const [u,w]=screen(pts.get(v.i));
   line(ctx,x,y,u,w,S[v.s].color+'d0',1.45,.09);disc(ctx,u,w,3.8,S[v.s].color);disc(ctx,u,w,1.9,'white')
  }
  if(cursor&&hover&&mag&&!route.length){
   const [cx,cy]=cursor,r=Math.min(106,W*.25,H*.24);
   const m=2.25;
   ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,turn);ctx.clip();
   // Render a second, sharp view at the cursor. Large subject labels stay outside the lens.
   ctx.fillStyle='#081326';ctx.fillRect(cx-r,cy-r,r*2,r*2);
   landscape(ctx,zoom*m,ox*m+cx*(1-m),oy*m+cy*(1-m),true);
   const lx=cx+(x-cx)*m,ly=cy+(y-cy)*m;
   for(const v of neighbors){
    const [u,w]=screen(pts.get(v.i)),u1=cx+(u-cx)*m,w1=cy+(w-cy)*m;
    line(ctx,lx,ly,u1,w1,S[v.s].color,1.6,.09);
    disc(ctx,u1,w1,4.2,S[v.s].color);disc(ctx,u1,w1,1.8,'#fff')
   }
   highlight(ctx,lx,ly,6);ctx.restore();
   ctx.beginPath();ctx.arc(cx,cy,r,0,turn);ctx.strokeStyle='#83f8ec';ctx.lineWidth=2;ctx.stroke()
  }else highlight(ctx,x,y,7)
 }
 function size(){
  const {width:w,height:h}=field.getBoundingClientRect();
  if(!w||!h||dead||W===w&&H===h)return;
  W=w;H=h;ratio=Math.min(2,window.devicePixelRatio||1);
  for(const c of [base,canvas]){
   c.width=Math.round(w*ratio);c.height=Math.round(h*ratio);
   c.getContext('2d').setTransform(ratio,0,0,ratio,0,0)
  }
  const reOpen=!orbit.hidden;
  layout();fit();if(pin&&!route.length){reveal(pin,true);if(reOpen)openOrbit(pin)}
 }
 function closeOrbit(){
  orbit.hidden=true;orbit.replaceChildren()
 }
 function openOrbit(t){
  const friends=around(t);
  if(!friends.length)return;
  hide();
  const compact=W<560,mid=H*.5;
  const half=Math.ceil(friends.length/2),height=compact?Math.min(49,(H-117)/half-4):Math.min(74,(H-120)/half-7);
  const width=compact?W*.392:Math.min(235,W*.308);
  const title=v=>shortNames[v.s]||S[v.s].name;
  const boxes=friends.map((e,j)=>{
   const right=j>=half,n=right?friends.length-half:half;
   const d=(j%half-(n-1)/2);
   const shift=compact?0:Math.pow(d,2)*W*.014;
   const x=(right?W-width/2-9:width/2+9)+(right?-shift:shift),y=mid+d*(height+(compact?Math.max(5,Math.min(24,(H-124)/half-height)):13));
   const u=right?x-width/2:x+width/2;
   return {e,x,y,u}
  });
  const button=({e,x,y})=>`<button class="satellite" data-jump="${e.t.id}" style="--t:${S[e.t.s].color};left:${x}px;top:${y}px;width:${width}px;height:${height}px" title="${e.via?'Через тему «'+e.via.title+'» · ':''}${humanEdge(e)}">
   <small>${e.via?'↳ ':''}${title(e.t)}${e.t.g?' · '+e.t.g+' кл.':''}</small><strong>${e.t.title}</strong></button>`;
  orbit.innerHTML=`<svg aria-hidden="true" width="100%" height="100%">${boxes.map(({e,y,u})=>`<path d="M ${W/2} ${mid} C ${(W+u*2)/4} ${mid} ${(W+u*2)/4} ${y} ${u} ${y}" fill="none" stroke="${S[e.t.s].color}" stroke-width="1.7" ${e.via?'stroke-dasharray="4 4"':''}/><circle cx="${u}" cy="${y}" r="3" fill="${S[e.t.s].color}"/>`).join('')}</svg>
   <div class="core" ${tint(t.s)}>${art(t.s)}<b>${t.title}</b><small>${title(t)}${t.g?' · '+t.g+' кл.':''}</small></div>
   ${boxes.map(button).join('')}
   <span class="orbitWhy" hidden></span>
   <span class="orbitHint">${friends.some(e=>e.via)?'↳ Пунктир ведёт через общую тему':'Выбери соседний узел'}</span>
   <button id="leaveOrbit">${ico('close',16)} На карту</button>`;
  orbit.hidden=false;
  const hint=orbit.querySelector('.orbitWhy');
  for(const [i,el] of [...orbit.querySelectorAll('.satellite')].entries()){
   const e=friends[i];
   el.onpointerenter=el.onfocus=()=>{
    if(compact||half>4&&H<620)return;
    const why=reason(e);
    hint.textContent=(e.via?'Через «'+e.via.title+'» · ':'')+humanEdge(e)+(why?' · '+why:'');
    if(hint.textContent.length<172&&H>510)hint.hidden=false
   };
   el.onpointerleave=el.onblur=()=>hint.hidden=true
  }
  orbit.onkeydown=e=>{if(e.key==='Escape'){closeOrbit();canvas.focus()}}
 }
 orbit.onclick=e=>{
  const id=e.target.closest('[data-jump]')?.dataset.jump;
  if(!id){closeOrbit();return}
  const v=dots[id];
  if(shown.has(v.i)){
   const from=pin,edge=around(from).find(e=>e.t===v);
   select(v,true,edge?{from,edge}:null);openOrbit(v)
  }
  else location.hash=dotLink(v,g)
 };
 function selectLevel(n){
  closeOrbit();hide();
  if(n===0){fit();return}
  const pool=n===1?grouped.map(gr=>pts.get(dots[gr.s.id].i)):[...pts.values()].filter(p=>['topic','chapter'].includes(p.t.kind));
  const dist=p=>Math.hypot(p.x*zoom+ox-W/2,p.y*zoom+oy-H/2);
  const local=pin?pool.filter(p=>p.t.s===pin.s):pool;
  const center=local.reduce((a,b)=>dist(a)<dist(b)?a:b);
  const p=pin&&pin.kind!=='subject'&&n===2?pts.get(pin.i):center;
  fly(p,n===1?topicZoom:detailScale(p))
 }
 function fly(p,z,instant=false){
  if(!p)return;
  stopFlight();
  z=clamp(z,1,maxZoom);
  const start=performance.now(),[x,y]=screen(p),init=zoom;
  function tick(now){
   if(dead)return;
   const f=instant||matchMedia('(prefers-reduced-motion: reduce)').matches?1:1-Math.pow(1-clamp((now-start)/395,0,1),3);
   zoom=init*Math.pow(z/init,f);
   ox=x+(W/2-x)*f-p.x*zoom;oy=y+(H/2-y)*f-p.y*zoom;
   bound();
   flying=f<1?requestAnimationFrame(tick):0
  }
  tick(start)
 }
 function stopFlight(){cancelAnimationFrame(flying);flying=0}
 function detailScale(p){
  return Math.max(.94*leafZoom,(W<560?291:355)/p.pitch)
 }
 function reveal(t,instant=false){
  if(t.kind==='subject')fly(pts.get(t.i),topicZoom,instant);
  else fly(pts.get(t.i),detailScale(pts.get(t.i))*(t.kind==='topic'||t.kind==='chapter'?1:1.13),instant)
 }
 levels.forEach((v,n)=>v.onclick=()=>selectLevel(n));
 function fit(){
  stopFlight();closeOrbit();
  ox=oy=0;zoom=1;hide();dirty=true;update()
 }
 function bound(){
  const bleed=Math.min(W,H)*.33;
  ox=clamp(ox,W-W*zoom-bleed,bleed);oy=clamp(oy,H-H*zoom-bleed,bleed);
  dirty=true;update()
 }
 function scale(z,x=W/2,y=H/2){
  stopFlight();closeOrbit();
  z=clamp(z,1,maxZoom);ox=x-(x-ox)*z/zoom;oy=y-(y-oy)*z/zoom;zoom=z;
  if(z===1){ox=oy=0}hide();bound()
 }
 function nearest(x,y){
  if(route.length){const j=marks.findIndex(([a,b])=>Math.hypot(a-x,b-y)<15);if(j>=0)return route[j].v}
  let best=Infinity,item;
  for(const a of hits){
   if(Math.abs(x-a.x)>a.w+3||Math.abs(y-a.y)>a.h+3)continue;
   const cost=a.tag?0:Math.hypot(x-a.x,y-a.y);
   if(cost<=best){best=cost;item=a.p.t}
  }
  return item||null
 }
 function hide(){hover=cursor=null;bubble.hidden=true;update()}
 function peek(x,y,t=nearest(x,y)){
  if(!t){hide();return}
  if(hover!==t){
   const links=t.kind==='subject'?ordered(t).filter(e=>shown.has(e.t.i)):around(t);
   const next=links.slice(0,3);
   if(t.kind==='detail'&&next.length<3){
    for(const edge of ordered(upOf(t))){
     if(edge.type==='contains'||edge.t.s===t.s||!shown.has(edge.t.i)||next.some(v=>v.t===edge.t))continue;
     next.push({...edge,via:true});if(next.length===3)break
    }
   }
   bubble.innerHTML=`<span class="by">${desc(t)}</span><strong>${t.title}</strong>${next.map(e=>`<div>${e.via?'↳ ':''}<em style="color:${S[e.t.s].color}">${shortNames[e.t.s]||S[e.t.s].name}</em> · ${e.t.title}</div>`).join('')}`;
   bubble.hidden=false
  }
  cursor=[x,y];hover=t;
  const w=bubble.offsetWidth,h=bubble.offsetHeight,d=mag?104:24;
  let left=x+d;if(left+w>W-7)left=x-d-w;
  bubble.style.left=clamp(left,6,W-w-6)+'px';bubble.style.top=(W<530?(y>H/2?46:H-h-48):clamp(y-h*.5,5,H-h-6))+'px';
  update()
 }
 function display(){
  pane.innerHTML=route.length?pathCard(route):pin?panelCard(pin,g,mode,shown):welcome(g,mode,shown);
  if(viaEdge&&pin&&!route.length){
   const {from,edge}=viaEdge;
   const why=reason(edge);
   pane.querySelector('.pTitle').insertAdjacentHTML('afterend',`<div class="trail"><a href="${dotLink(from,g,mode)}">← ${from.title}</a>${edge.via?' · через «'+edge.via.title+'»':''}<p>${humanEdge(edge)}${why?' · '+why:''}</p></div>`)
  }
  pane.scrollTop=0;update()
 }
 function select(t,center=false,trail=null){
  viaEdge=trail;
  closeOrbit();route=[];pin=t;hide();display();
  const url='#graph/'+g+'/'+(t?.id||'_')+(mode?'/'+mode:'');
  if(location.hash!==url)history.pushState(null,'',url);
  if(t&&center)reveal(t)
 }
 function gotoFilter(grade,filter){
  location.hash='graph/'+grade+'/_'+(filter?'/'+filter:'')
 }
 $('gg').onchange=()=>gotoFilter(+$('gg').value,'');
 for(const k of ['gs','gk'])$(k).onchange=()=>gotoFilter(g,$(k).value);
 $('magnify').onclick=()=>{mag=!mag;$('magnify').setAttribute('aria-pressed',String(mag));update()};
 $('zin').onclick=()=>scale(zoom*1.65);$('zout').onclick=()=>scale(zoom/1.65);$('fit').onclick=fit;
 $('glist').onclick=()=>{
  const listing=$('outline');listing.hidden=!listing.hidden;
  if(!listing.hidden){
   listing.innerHTML=grouped.map(({s,items})=>`<details><summary>${s.name} · ${items.length}</summary>${items.map(({t,kids})=>`<div><a href="${dotLink(t,g,mode)}">${t.title}</a><div class="leaflist">${kids.map(n=>`<a href="${dotLink(n,g,mode)}">${n.title}</a>`).join('')}</div></div>`).join('')}</details>`).join('');
   listing.scrollIntoView({block:'start'})
  }
 };
 pane.onclick=e=>{
  if(e.target.closest('.orbitOpen')){openOrbit(pin);if(W<640)field.scrollIntoView({block:'center'});return}
  if(e.target.closest('.routeChoose')){chooseDestination(dots[e.target.closest('.routeChoose').dataset.from]);return}
  if(e.target.closest('button.unpin'))select(null);
  const a=e.target.closest('a[href^="#graph/"]');
  if(a){
   const [,n,k,f='']=a.hash.split('/');
   if(+n===g&&f===mode&&dots[k]&&shown.has(dots[k].i)){
    e.preventDefault();select(dots[k],true)
   }
  }
 };
 const coords=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
 const fingers=new Map();
 let origin=null,moved=false,prev=null,tapped=null;
 canvas.onpointerdown=e=>{
  if(e.button!==0)return;
  tapped=null;stopFlight();canvas.setPointerCapture(e.pointerId);
  origin=coords(e);fingers.set(e.pointerId,origin);
  moved=fingers.size>1;prev=null;hide()
 };
 canvas.onpointermove=e=>{
  const [x,y]=coords(e),was=fingers.get(e.pointerId);
  if(!was){
   if(flying)return;
   if(e.pointerType==='mouse'&&!fingers.size)peek(x,y);
   return
  }
  fingers.set(e.pointerId,[x,y]);
  if(fingers.size>1){
   const [[a,b],[u,v]]=[...fingers.values()],len=Math.hypot(u-a,v-b);
   if(prev&&len>0)scale(zoom*len/prev,(a+u)/2,(b+v)/2);
   prev=len;moved=true;return
  }
  if(Math.hypot(x-origin[0],y-origin[1])>5)moved=true;
  if(moved){ox+=x-was[0];oy+=y-was[1];bound()}
 };
 canvas.onpointerup=e=>{
  if(!fingers.has(e.pointerId))return;
  fingers.delete(e.pointerId);
  tapped=!moved&&!fingers.size?nearest(...coords(e)):null
 };
 // Touch sends a compatibility click after pointerup. Mounting the neighbours
 // before that click lets it land on a new button and make a second jump.
 canvas.onclick=()=>{
  const t=tapped;tapped=null;
  if(!t)return;
  const same=t===pin;
  select(t,true);
  if(['detail','page'].includes(t.kind)||same&&t.kind!=='subject')openOrbit(t)
 };
 canvas.onpointercancel=e=>{tapped=null;fingers.delete(e.pointerId);moved=true;hide()};
 canvas.onpointerleave=e=>{if(e.pointerType!=='touch')hide()};
 canvas.ondblclick=e=>{if(!flying&&orbit.hidden)scale(zoom*1.8,...coords(e))};
 canvas.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey)return;
  if(zoom<=1&&e.deltaY>0)return;
  e.preventDefault();scale(zoom*Math.exp(-clamp(e.deltaY,-150,150)*.0028),...coords(e))
 },{passive:false});
 canvas.onkeydown=e=>{
  const dir=['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].indexOf(e.key);
  if(dir>=0){
   e.preventDefault();
   const center=hover||(pin&&hits.some(h=>h.p.t===pin)?pin:hits[0]?.p.t)||dots[grouped[0].s.id];
   const p=pts.get(center.i),axis=[[-1,0],[0,-1],[1,0],[0,1]][dir];
   let best=Infinity,item;
   for(const {p:v} of hits){
    const x=v.x-p.x,y=v.y-p.y,h=x*axis[0]+y*axis[1];
    if(h<=0)continue;
    const cost=h+3*Math.abs(x*axis[1]-y*axis[0]);
    if(cost<best){best=cost;item=v}
   }
   if(item){const [x,y]=screen(item);peek(x,y,item.t)}
  }
  if(e.key==='Escape'){if(orbit.hidden)select(null);else closeOrbit()}
  if(e.key==='Enter'&&hover){e.preventDefault();const t=hover;select(t,true);if(t.kind==='detail'||t.kind==='page'){openOrbit(t);orbit.querySelector('button')?.focus()}}
  if(e.key==='+'||e.key==='=')scale(zoom*1.5);
  if(e.key==='-')scale(zoom/1.5)
 };
 const ro=new ResizeObserver(size);ro.observe(field);size();display();
 Promise.all([...iconsheets.map(i=>i.decode()),document.fonts.ready]).then(()=>{dirty=true;update()});
 releaseNet=()=>{dead=true;stopFlight();ro.disconnect();cancelAnimationFrame(pending);base.width=0}
}
