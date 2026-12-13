/* Course tree, lesson links and semantic connections. */
const net=ATLAS.network, facts=net.summary;
const dotList=net.nodes.map(([id,title,s,g,kind,parent,url,sections],i)=>({id,title,s,g,kind,parent,url,sections,i,edges:[],kids:[],systems:[]}));
const dots=Object.fromEntries(dotList.map(t=>[t.id,t]));
const themes=net.systems.map(([title,q,ids],i)=>({id:'k'+(i+1),title,q,ids}));
const labels={subject:'Предмет',topic:'Тема',detail:'Подтема',chapter:'Глава Alterna',page:'Материал Alterna'};
const terms={system:'Общее понятие',challenge:'Совместное задание',project:'Шаг проекта',later:'Развитие темы',reading:'Дополнительное чтение',same:'То же понятие',requires:'Знания для следующего шага',apply:'Применение',practice:'Практика',explore:'Раздел главы',prepare:'Подготовка',explain:'Объяснение',contains:'В составе темы'};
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
    :e.type==='method'?6:e.type==='system'?2.8:e.type==='later'?2.5:e.type==='same'?1.5:1.12;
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
 <h2>Как связаны темы</h2><p>Один из возможных путей. Задания и объяснения имеют приоритет перед совпадениями по приёму.</p>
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
 <button id="magnify" aria-pressed="true" title="Включить или выключить лупу">${ico('search',15)} Лупа</button>
 <div id="bubble" hidden></div>
 <div class="glegend"><span>Тема</span><span>Подтема</span><span>Alterna</span></div></div>
 <aside id="inspector" aria-label="Тема и связи"></aside></div>
 <div class="gfoot"><span class="deskGuide">Наведи для увеличения · Нажми для выбора · Перетаскивай карту</span><span class="touchGuide">Коснись узла для выбора · Разведи пальцы для увеличения</span><button id="glist">Список тем ${ico('more',16)}</button></div>
 <div id="outline" hidden></div>
 </section>`
}
function networkShortcut(t){
 const v=dots[t.id],url=net.refs[t.s+t.g];
 return `<section class="subtopics"><div class="across"><h2>Подтемы</h2><a class="by" href="${dotLink(v)}">На графе ${ico('arrow',16)}</a></div>
 <div class="leaflist">${v.kids.map(n=>`<a href="${dotLink(n)}">${n.title} ${ico('more',15)}</a>`).join('')}</div>
 ${url?`<a href="${url[0]}#page=${url[1]}" class="source" target="_blank" rel="noopener">Программа для ориентира · стр. ${url[1]} ↗</a>`:''}</section>`
}
function humanEdge(e){
 const {type,note,out}=e;
 if(type==='method')return 'Общий приём · '+K[note].title;
 if(type==='contains')return out?labels[e.t.kind]:'Часть раздела';
 if(type==='system'||type==='later')return (type==='later'?(out?'Позже · ':'Ранее · '):'')+themes[note].title;
 if(type==='project')return P.find(p=>p.id===note)?.title;
 if(type==='requires'||type==='prepare')return out?'К чему ведёт':'На что опирается';
 return terms[type]
}
function reason(e){
 if(e.type==='method')return K[e.note].tip;
 if(e.type==='system'||e.type==='later')return themes[e.note].q;
 if(e.type==='project')return P.find(p=>p.id===e.note)?.goal;
 return e.note
}
function ordered(t){
 const priority=['challenge','requires','project','prepare','apply','explain','reading','system','later','same','practice','explore','method','contains'];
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
 const inherited=t.kind==='detail'?ordered(up).filter(e=>e.type!=='contains'&&e.t.s!==t.s&&!edges.some(b=>b.t===e.t)).slice(0,4):[];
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
 ${source}<button class="routeChoose" data-from="${t.id}">${ico('projects')} Найти путь к другой теме</button>
 ${ref&&!t.url?`<a class="source" href="${ref[0]}#page=${ref[1]}" target="_blank" rel="noopener noreferrer">Программа · стр. ${ref[1]} ↗</a>`:''}
 ${membership?`<div class="membership">${membership}</div>`:''}
 ${group('Подтемы',children.filter(x=>x.kind==='detail').map(v=>`<a class="branch" href="${dotLink(v,g)}">${v.title} ${ico('more',14)}</a>`),!edges.length)}
 ${group('Заголовки в материале',t.sections.map(h=>`<div class="branch">${h}</div>`))}
 ${group('Связи на карте',edges.filter(visible).map(out),true)}
 ${group('За пределами фильтра',edges.filter(e=>!visible(e)).map(out),!edges.some(visible))}
 ${inherited.length?group('Через тему «'+up.title+'»',inherited.map(out),!edges.length):''}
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
 return `<div class="pane"><div class="eyebrow">${ico('spark')} ${th?'Система связей':s?'Предмет':'Как читать граф'}</div><h2>${th?.title||s?.name||'От темы к открытию'}</h2>
 <p>${th?.q||s?.note||'Выбери любую точку. В лупе появятся её название и ближайшие связи, а здесь можно будет узнать, что их объединяет.'}</p>
 ${mode||g?`<a class="read" href="#graph/0">Показать весь граф ${ico('arrow',15)}</a>`:''}
 <a class="examplePath" href="#path/music1.3/info10.5">${ico('projects',16)} От ноты до аудиофайла ${ico('arrow',15)}</a><h3>С чего начать</h3>${hints.map(t=>`<a class="hint" href="${dotLink(t,g,mode)}" ${tint(t.s)}>${art(t.s)}<div><span class="by">${S[t.s].name}${t.g?' · '+t.g+' кл.':''}</span><strong>${t.title}</strong></div>${ico('more',15)}</a>`).join('')}</div>`
}
let releaseNet=()=>{};
function runGraph(root){
 const g=Number(root.dataset.g), mode=root.dataset.filter,th=themes.find(k=>k.id===mode),sb=books.find(s=>s.id===mode);
 const canvas=$('constellation'),ctx=canvas.getContext('2d'),pane=$('inspector'),bubble=$('bubble');
 const field=$('field'),base=document.createElement('canvas'),bc=base.getContext('2d');
 const pts=new Map(), buckets=new Map(),matches=new Set(th?.ids||[]);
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
 let pin=Object.hasOwn(dots,root.dataset.key)?dots[root.dataset.key]:null;
 if(pin&&!shown.has(pin.i))pin=null;
 if(!count){$('inspector').innerHTML='<div class="pane">Подходящих тем пока нет. <a class="read" href="#graph/0">Открыть весь граф</a></div>'; $('gg').onchange=()=>{location.hash='graph/'+$('gg').value};return}
 let route=pin&&root.dataset.end?findPath(pin,dots[root.dataset.end]):[],marks=[];
 let W,H,ratio,zoom=1,ox=0,oy=0,hover=null,cursor=null,mag=true,pending=0,dirty=true,dead=false;
 const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
 const PI=Math.PI, turn=PI*2;
 function layout(){
  pts.clear();routes.length=0;buckets.clear();
  const cols=Math.max(1,Math.min(count,Math.round(Math.sqrt(count*W/H)))),rows=Math.ceil(count/cols);
  const top=W<570?37:16,bottom=W<570?41:35;
  const sx=(W-16)/cols,sy=(H-top-bottom)/rows;
  grouped.forEach(({s,items},j)=>{
   const col=j%cols,row=Math.floor(j/cols),last=row===rows-1;
   const dx=(last?(cols-(count-(rows-1)*cols))/2:0)+(count<4?0:row%2?.045:-.045);
   const cx=8+sx*(.5+col+dx),cy=top+sy*(.5+row+Math.sin(j*21)*.065);
   const mark=(t,x,y,r)=>pts.set(t.i,{x,y,r,t});
   const small=count>16&&W<600;
   const hub=clamp(Math.min(sx,sy)*.135,small?6:11,25);
   mark(dots[s.id],cx,cy,hub);
   const scale=clamp(Math.sqrt(sx*sy/items.length)/23,.48,2.4);
   items.forEach(({t,kids},i)=>{
    const a=2.399963*i+j*.82;
    const d=Math.sqrt(.103+.83*(i+.55)/items.length);
    const x=cx+Math.cos(a)*d*sx*.405,y=cy+Math.sin(a)*d*sy*.40;
    const r=clamp(2.0*scale,small?.94:1.55,4.4);
    mark(t,x,y,r);
    kids.forEach((v,k)=>{
     const aa=2.399963*k+i*1.1;
     const radius=Math.min(.128*Math.min(sx,sy),13*scale)*Math.sqrt((k+1)/kids.length);
     mark(v,x+Math.cos(aa)*radius,y+Math.sin(aa)*radius,clamp(r*.51,.55,2.1))
    })
   })
  });
  const used=new Set();
  for(const [a,b,type,note] of active){
   if(type==='contains')continue;
   const p=pts.get(a),q=pts.get(b);
   if(p.t.s===q.t.s)continue;
   const pair=[p.t.s,q.t.s].sort().join();
   if(th&&type==='system'&&note!==themes.indexOf(th))continue;
   if(used.has(pair)&&!th)continue;
   if(!th&&!['challenge','requires','project','apply','prepare'].includes(type))continue;
   if(routes.length>=(th?170:Math.max(30,count*2)))break;
   used.add(pair);routes.push([p,q])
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
  c.fillStyle='#080f20';c.fillRect(0,0,W,H);
  for(const {s} of grouped){
   const p=pts.get(dots[s.id].i),[x,y]=point(p);
   if(visible(x,y,170))glow(c,x,y,clamp(p.r*6*factor,38,195),s.color)
  }
  for(const [a,b] of routes){
   const [x,y]=point(a),[u,v]=point(b);
   line(c,x,y,u,v,S[a.t.s].color+(th?'49':'29'),.86,.13)
  }
  const stretch=Math.pow(factor,.43);
  for(const p of pts.values()){
   const [x,y]=point(p);if(!visible(x,y,5)||p.t.kind==='subject')continue;
   const parent=pts.get(p.t.parent),[a,b]=point(parent),col=S[p.t.s].color;
   const r=p.r*stretch,leaf=p.t.kind==='detail'||p.t.kind==='page';
   if(!leaf||factor>1.3||th||sb)line(c,a,b,x,y,col+(leaf?'4d':'63'),leaf?.62:1);
   if(p.t.kind==='page'||p.t.kind==='chapter'){
    c.fillStyle='#ffd492';c.fillRect(x-r,y-r,r*2,r*2)
   }else{
    disc(c,x,y,r,col+(leaf?'af':'ff'));
    if(!leaf&&r>2.2)disc(c,x,y,r*.44,'#e1faff')
   }
  }
  if(!glass&&(factor>=3||count<=2)){
   const occupied=[];
   for(const p of pts.values()){
    const [x,y]=point(p);
    if(!visible(x,y,0)||p.t.kind==='subject'||p.t.kind==='detail'&&factor<6)continue;
    const label=p.t.title.length>24?p.t.title.slice(0,23)+'…':p.t.title;
    if(occupied.some(([a,b])=>Math.abs(a-x)<162&&Math.abs(b-y)<40))continue;
    if(occupied.length>36)break;
    occupied.push([x,y]);caption(c,label,x,y+18,S[p.t.s].color,10)
   }
  }
  for(const {s} of grouped){
   const p=pts.get(dots[s.id].i),[x,y]=point(p);
   if(!visible(x,y,100))continue;
   const r=clamp(p.r*stretch,10,33);
   const sheet=iconsheets[s.i>=16?1:0];
   disc(c,x,y,r*1.2,'#0c182b');glow(c,x,y,r*1.65,s.color);
   if(sheet.complete&&sheet.naturalWidth){
    const w=sheet.naturalWidth/4;
    c.globalCompositeOperation='screen';
    c.drawImage(sheet,s.i%4*w,Math.floor(s.i%16/4)*w,w,w,x-r,y-r,r*2,r*2);
    c.globalCompositeOperation='source-over'
   }
   if((count<=16||W>540||factor>1.65)&&!glass){
    const font=clamp((W/Math.max(1,Math.round(Math.sqrt(count*W/H))))/12,9.5,13);
    caption(c,shortNames[s.id]||s.name,x,y+r+10,s.color,font)
   }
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
  if(!target||!shown.has(target.i))return;
  const p=pts.get(target.i),[x,y]=screen(p);
  const connections=ordered(target).filter(e=>shown.has(e.t.i));
  const neighbors=[...new Map(connections.map(e=>[e.t.i,e.t])).values()].slice(0,18);
  const highlight=(ctx,x,y,r)=>{
   disc(ctx,x,y,r+5,'#071323');disc(ctx,x,y,r+3,'#fff');disc(ctx,x,y,r+1,'#193d4e');disc(ctx,x,y,r-1,'#76ffe6')
  };
  if(!hover)ctx.fillStyle='#02061744',ctx.fillRect(0,0,W,H);
  for(const v of neighbors){
   const [u,w]=screen(pts.get(v.i));
   line(ctx,x,y,u,w,S[v.s].color+'d0',1.45,.09);disc(ctx,u,w,3.8,S[v.s].color);disc(ctx,u,w,1.9,'white')
  }
  if(target.kind==='detail'&&neighbors.length<3){
   const parent=upOf(target),[px,py]=screen(pts.get(parent.i));
   ctx.setLineDash([4,5]);
   for(const e of ordered(parent).filter(e=>shown.has(e.t.i)&&e.t.s!==target.s).slice(0,3)){
    const [u,v]=screen(pts.get(e.t.i));
    line(ctx,px,py,u,v,S[e.t.s].color,1.6,.12);disc(ctx,u,v,3.8,S[e.t.s].color);
   }
   ctx.setLineDash([])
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
  layout();fit()
 }
 function fit(){
  ox=oy=0;zoom=1;hide();dirty=true;update()
 }
 function bound(){
  ox=clamp(ox,W-W*zoom-26,26);oy=clamp(oy,H-H*zoom-26,26);
  dirty=true;update()
 }
 function scale(z,x=W/2,y=H/2){
  z=clamp(z,1,16);ox=x-(x-ox)*z/zoom;oy=y-(y-oy)*z/zoom;zoom=z;
  if(z===1){ox=oy=0}hide();bound()
 }
 function nearest(x,y){
  if(route.length){const j=marks.findIndex(([a,b])=>Math.hypot(a-x,b-y)<15);if(j>=0)return route[j].v}
  let best=Infinity,item;
  for(const p of pts.values()){
   const [u,v]=screen(p);
   const distance=Math.hypot(x-u,y-v);
   const cost=p.t.kind==='subject'&&(distance<Math.max(8,p.r*.88)||Math.abs(y-v-p.r-10)<9&&Math.abs(x-u)<32&&zoom===1&&W>540)?0:distance;
   if(cost<best){best=cost;item=p.t}
  }
  return best<42?item:null
 }
 function hide(){hover=cursor=null;bubble.hidden=true;update()}
 function peek(x,y,t=nearest(x,y)){
  if(!t){hide();return}
  if(hover!==t){
   const links=ordered(t).filter(e=>shown.has(e.t.i));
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
  pane.scrollTop=0;update()
 }
 function select(t,center=false){
  route=[];pin=t;hide();display();
  const url='#graph/'+g+'/'+(t?.id||'_')+(mode?'/'+mode:'');
  if(location.hash!==url)history.pushState(null,'',url);
  if(t&&center){
   const p=pts.get(t.i);zoom=Math.max(2.4,zoom);
   ox=W/2-p.x*zoom;oy=H/2-p.y*zoom;bound()
  }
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
 let origin=null,moved=false,prev=null;
 canvas.onpointerdown=e=>{
  if(e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  origin=coords(e);fingers.set(e.pointerId,origin);
  moved=fingers.size>1;prev=null;hide()
 };
 canvas.onpointermove=e=>{
  const [x,y]=coords(e),was=fingers.get(e.pointerId);
  if(!was){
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
  if(!moved&&!fingers.size){
   const t=nearest(...coords(e));
   if(t){select(t,e.pointerType!=='mouse'||pin===t);if(W<600){const [tx,ty]=screen(pts.get(t.i));peek(tx,ty,t)}}
  }
 };
 canvas.onpointercancel=e=>{fingers.delete(e.pointerId);moved=true;hide()};
 canvas.onpointerleave=e=>{if(e.pointerType!=='touch')hide()};
 canvas.ondblclick=e=>scale(zoom*1.8,...coords(e));
 canvas.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey)return;
  if(zoom<=1&&e.deltaY>0)return;
  e.preventDefault();scale(zoom*Math.exp(-clamp(e.deltaY,-150,150)*.0028),...coords(e))
 },{passive:false});
 canvas.onkeydown=e=>{
  const dir=['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].indexOf(e.key);
  if(dir>=0){
   e.preventDefault();
   const center=hover||pin||dots[grouped[0].s.id];
   const p=pts.get(center.i),axis=[[-1,0],[0,-1],[1,0],[0,1]][dir];
   let best=Infinity,item;
   for(const v of pts.values()){
    const x=v.x-p.x,y=v.y-p.y,h=x*axis[0]+y*axis[1];
    if(h<=0)continue;
    const cost=h+3*Math.abs(x*axis[1]-y*axis[0]);
    if(cost<best){best=cost;item=v}
   }
   if(item){const [x,y]=screen(item);peek(x,y,item.t)}
  }
  if(e.key==='Escape'){hide();select(null)}
  if(e.key==='Enter'&&hover){e.preventDefault();select(hover,true)}
  if(e.key==='+'||e.key==='=')scale(zoom*1.5);
  if(e.key==='-')scale(zoom/1.5)
 };
 const ro=new ResizeObserver(size);ro.observe(field);size();display();
 Promise.all([...iconsheets.map(i=>i.decode()),document.fonts.ready]).then(()=>{dirty=true;update()});
 releaseNet=()=>{dead=true;ro.disconnect();cancelAnimationFrame(pending);base.width=0}
}
