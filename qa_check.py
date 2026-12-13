"""Browser checks. Run after build.py. Install Python Playwright, Chromium and WebKit."""
import json, os, hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parent)
QA=Path("qa")
QA.mkdir(exist_ok=True)
URL=Path("index.html").resolve().as_uri()
report={"sha256":hashlib.sha256(Path("index.html").read_bytes()).hexdigest(),"browsers":[]}
errors=[]

AUDIT=r"""()=>{
 const out={...meta,rendered:0,subjectPairs:0,withExamples:0,withMethod:0,withNeither:0,pairViews:0,topicLinks:0,projectSteps:0,checkedUrls:0};
 const check=(v,desc)=>{if(!v)throw Error(desc)};
 const valid=hash=>{
  const [page,x,y,z]=hash.slice(1).split('/');
  switch(page){
   case 'graph':return +x>=0&&+x<=11&&(!y||y==='_'||!!dots[y]);
   case 'topic':return T[x]&&(!y||P.some(p=>p.id===y&&p.steps.some(t=>t.id===x)));
   case 'book':return S[x]&&has(S[x],+y);
   case 'projects':case 'books':case 'methods':case 'matrix':return +x>=0&&+x<=11;
   case 'links':return (!y||S[y]&&S[z]&&y!==z);
   case 'skill':return K[x]&&filterG(byKey[x],+y).length>0;
   case 'project':return P.some(p=>p.id===x)
  }
  return false
 };
 const inspect=html=>{
  check(!/undefined|NaN|object Object/.test(html),'bad HTML '+html.slice(0,200));
  for (const [,url] of html.matchAll(/href="(#[^"]+)"/g)){
   check(valid(url),url);out.checkedUrls++
  }
 };
 for(const t of topics){
  const cards=neighbours(t);
  check(cards.length>0&&cards.length<=4&&cards.some(c=>c.u.g===t.g),t.id);
  for(const {u,q} of cards){
   check(t.s!==u.s&&(!q?t.k===u.k:bridges[u.id].some(c=>c.t===t&&c.q===q)),t.id+' -> '+u.id);
   out.topicLinks++
  }
  inspect(topic(t));out.rendered++
 }
 for(const g of [0,...grades]){
  const bs=books.filter(b=>has(b,g));
  inspect(home(g));inspect(projects(g));inspect(matrix(g));inspect(linksPage(g,0,0,true));
  for(const b of bs)inspect(book(b,g));
  for(const k of skills)if(filterG(byKey[k.id],g).length)inspect(skill(k,g));
  for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){
   const a=bs[i].id,b=bs[j].id,html=compare(g,a,b);inspect(html);
   out.pairViews++;
   if(!g){
    out.subjectPairs++;
    if(html.includes('Совместное задание')||html.includes('Проекты вместе'))out.withExamples++;
    if(html.includes('Общие приёмы'))out.withMethod++;
    if(html.includes('Прямой связи'))out.withNeither++
   }
  }
 }
 for(const p of P){
  inspect(project(p));
  for(const step of p.steps){
   const html=topic(T[step.id],p);
   check(html.includes('class="track"'),p.id);inspect(html);out.projectSteps++
  }
 }
 return out
}"""

LAYOUT=r"""()=>{
 const root=document.getElementById('content'), bad=[];
 const take=(id,html)=>{
  root.innerHTML=html;
  const w=document.documentElement.clientWidth,delta=document.body.scrollWidth-w;
  if(delta>1)bad.push([id,w,delta]);
  for(const el of root.querySelectorAll('strong,.choose,.by,h1,h2,.cover,.tabs,.axis,.grades,.sat,.row>div')){
   if(el.scrollWidth>el.clientWidth+3){bad.push([id,el.className,el.textContent.slice(0,55),el.scrollWidth-el.clientWidth]);break}
  }
 };
 for(const g of [0,...grades]){
  take('home'+g,home(g));take('projects'+g,projects(g));
  take('compare'+g,linksPage(g,features[g][0],features[g][1]))
 }
 for(const b of books)take(b.id,book(b,0));
 for(const k of skills)take(k.id,skill(k,0));
 for(const p of P)take(p.id,project(p));
 for(const t of topics.filter((t,i)=>t.title.length>42||i%19===0))take(t.id,topic(t));
 take('maxlinks',linksPage(0,'culture','art'));
 take('matrix',matrix(0,'culture'));take('grades',matrix(7,'culture'));
 render();
 return bad
}"""
def visit(page, route):
    page.goto(URL+"#"+route)
    page.wait_for_function("document.querySelector('main h1')!==null")
    page.evaluate("document.fonts.ready")
    page.wait_for_function("location.hash.slice(1).split('/')[0]!=='topic'||document.querySelector('.focus')!==null")

NETWORK=r"""()=>{
 const out={...facts};
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 const seen=new Set(),pending=[dotList[0]];
 for(const t of pending){
   if(seen.has(t.i))continue;
   seen.add(t.i);
   for(const e of t.edges)if(!seen.has(e.t.i))pending.push(e.t)
 }
 check(seen.size===dotList.length,'components');
 const urls=new Set();
 const all=new Set(dotList.map(t=>t.i));
 for(const t of dotList){
  check(t.title&&dots[t.id]===t&&t.edges.length,t.id);
  if(t.url){
   check(/^https:\/\/(?:physics|informatics|ai)\.alterna-edu\.ru\//.test(t.url),t.url);
   urls.add(t.url)
  }
  if(t.kind==='topic'){
   check(t.kids.length>=5,t.title);
   check(t.edges.some(e=>e.t.s!==t.s&&e.t.g===t.g),t.id+' no peer');
  }
  if(t.kind==='detail')check(upOf(t).kind==='topic'&&upOf(t).g===t.g,t.id);
  const html=panelCard(t,0,'',all);
  check(!/undefined|\[object Object\]/.test(html),'card '+t.id);
  for(const [,key] of html.matchAll(/href="#graph\/\d+\/([^"/]+)(?:\/[^"]+)?"/g))check(Object.hasOwn(dots,key),key);
  for(const e of t.edges){
    if(['system','later'].includes(e.type)){
     const k=themes[e.note];
     check(k.ids.includes(t.i)&&k.ids.includes(e.t.i),'invalid membership');
     if(e.type==='later'&&e.out)check(e.t.g>t.g&&e.t.s===t.s,t.id+' age')
    }
    if(e.type==='method')check(T[t.id].k===e.note&&T[e.t.id].k===e.note,t.id+' method')
  }
 }
 for(const sys of themes)check(new Set(sys.ids.map(i=>dotList[i].s)).size>=2,'narrow '+sys.title);
 out.connected=seen.size;out.bookUrls=urls.size;out.panels=dotList.length;
 return out
}"""

def graph_checks(page,w):
    visit(page,'graph/0')
    page.wait_for_selector('#constellation')
    page.wait_for_function("document.querySelector('#gcount').textContent.length>0")
    assert page.evaluate('document.body.scrollWidth <= document.documentElement.clientWidth+1'),w
    if w in [390,1440]:
        page.mouse.move(2,2)
        page.evaluate("Promise.all(iconsheets.map(i=>i.decode()))")
        page.wait_for_timeout(160)
        page.screenshot(path=QA/("graph.png" if w==1440 else "graph-mobile.png"))
        canvas=page.locator('#constellation')
        box=canvas.bounding_box()
        x,y=box["width"]*.46,box["height"]*.34
        page.mouse.move(box["x"]+x,box["y"]+y)
        page.wait_for_selector('#bubble:visible')
        assert page.locator('#bubble strong').inner_text().strip()
        page.wait_for_timeout(120)
        if w==1440:page.screenshot(path=QA/'lens.png')
        canvas.click(position={"x":x,"y":y})
        page.wait_for_selector('.pTitle')
        assert "#graph/0/" in page.url
        page.locator('#zin').click()
        page.locator('#zout').click()
        page.locator('#fit').click()
        page.locator('#magnify').click()
        assert page.get_attribute('#magnify','aria-pressed')=='false'
        page.select_option('#gs','phys')
        page.wait_for_function("document.querySelector('.atlasGraph')?.dataset.filter==='phys'")
        page.select_option('#gk','k2')
        page.wait_for_function("document.querySelector('.atlasGraph')?.dataset.filter==='k2'")
        page.select_option('#gg','7')
        page.wait_for_function("document.querySelector('.atlasGraph')?.dataset.g==='7'")
        page.click('#glist')
        assert page.locator('#outline details').count()>5
        visit(page,'graph/0/phys9.4')
        page.wait_for_selector('.pTitle:has-text("Колебания и звук")')
        page.locator('.grel').first.click()
        page.wait_for_function("location.hash!=='#graph/0/phys9.4'")
        page.go_back()
        page.wait_for_selector('.pTitle:has-text("Колебания и звук")')
        page.click(".routeChoose")
        page.fill('#query','Высота звука')
        page.locator('#results a[href="#path/phys9.4/music1.3"]').click()
        page.wait_for_selector('.pathNode')
        assert page.locator('.pathNode').count()>=2
        visit(page,"path/music1.3/info10.5")
        page.wait_for_selector('.pathNode:has-text("Кодирование графики и звука")')
        assert page.locator('.pathNode').count()==3
        assert 'Колебания и звук' in page.locator('.pathNode').nth(1).inner_text()
        if w==1440:
            page.mouse.move(1,1)
            page.wait_for_timeout(160)
            page.screenshot(path=QA/'path.png')
        visit(page,'graph/0/phys9.4-1')
        page.wait_for_selector('.pTop:has-text("Подтема")')
        visit(page,'graph/0/ach0p0')
        page.wait_for_selector('.pTop:has-text("Материал Alterna")')
        assert page.locator('#inspector a.read').get_attribute('href').startswith('https://ai.alterna-edu.ru/')
        page.click('#search')
        query=page.evaluate("dots['math3.5-1'].title")
        page.fill('#query',query)
        page.wait_for_selector('#results a[href="#graph/0/math3.5-1"]')
        page.keyboard.press('Escape')
    visit(page,'books/0')
    page.wait_for_selector('.cover')

def run(br, engine, widths):
    page=br.new_page(viewport=dict(width=widths[0],height=940),offline=engine=="chromium")
    # WebKit on Windows also blocks file: URLs in offline mode. Deny all HTTP instead.
    page.route("http://**/*",lambda route:route.abort())
    page.route("https://**/*",lambda route:route.abort())
    page.set_default_timeout(12000)
    page.on("pageerror",lambda e: errors.append([engine,str(e)]))
    page.on("request",lambda req:errors.append(["network",req.url[:120]]) if req.url.startswith("http") else None)
    visit(page,"books/0")
    if engine=="chromium":
        report["graph"]=page.evaluate(AUDIT)
        report["network"]=page.evaluate(NETWORK)
        print(report["graph"],flush=True)
    for w in widths:
        page.set_viewport_size(dict(width=w,height=844 if w<600 else 1000))
        graph_checks(page,w)
        got=page.evaluate(LAYOUT)
        if got: print(engine,w,len(got),got[:5],flush=True)
        errors.extend([[engine,w,bad] for bad in got])
        if w==1440 or w==390 and engine=="webkit":
            visit(page,"books/0")
            page.screenshot(path=QA/("desktop.png" if w==1440 else "mobile.png"))
            visit(page,"topic/math3.5")
            page.screenshot(path=QA/("map.png" if w==1440 else "mobile-map.png"))
            visit(page,"matrix/0")
            page.screenshot(path=QA/("matrix.png" if w==1440 else "list.png"))
    page.set_viewport_size(dict(width=widths[0],height=900))
    visit(page,"books/0")
    page.locator('.grades a[href="#books/7"]').click()
    page.locator('.cover[href="#book/ai/7"]').click()
    page.locator('.row[href="#topic/ai7.2"]').click()
    page.locator('.sat[href="#topic/bio7.1"]').click()
    page.wait_for_selector('.focus:has-text("Систематика растений")')
    page.go_back()
    page.wait_for_selector('.focus:has-text("Признаки объектов")')
    page.locator('.method').click()
    page.wait_for_selector('h1:has-text("Классификация")')
    page.locator('#search').click()
    page.fill('#query','СЧЕТ И ЧИСЛА')
    page.press('#query','Enter')
    page.wait_for_selector('.focus:has-text("Счёт и числа")')
    page.keyboard.press("/")
    page.fill('#query','xyznonexistent')
    assert "Совпадений нет" in page.locator('#results').inner_text()
    page.keyboard.press("Escape")
    page.click("#help"); page.wait_for_selector('#refs')
    assert page.locator('#refs a').count()==6
    page.click("#about .close")
    visit(page,'projects/7')
    page.locator('.tile[href="#project/7-2"]').click()
    page.locator('.step').first.click()
    for i in range(1,5):
        page.wait_for_selector(f'.track:has-text("Шаг {i} из 4")')
        page.locator('.track .btn').click()
    page.wait_for_selector(".step")
    assert page.locator('.step').count()==4
    visit(page,'matrix/0')
    if widths[0]>1000:
        item=page.locator('.cell[data-x="phys"][data-y="alg"]')
        item.hover()
        assert 'Физика и Алгебра' in page.locator('#mxTip').inner_text()
        item.click()
    else:
        page.select_option("#side1","phys")
        page.locator('.matrixList a[href="#links/0/phys/alg"]').click()
    page.wait_for_selector('.pair:has-text("пешехода")')
    page.select_option('#side1','math')
    page.wait_for_function("location.hash==='#links/0/math/alg' && document.querySelector('#side1').closest('.choose').innerText.includes('Математика')")
    page.select_option('#side2','music')
    page.wait_for_selector('.pair:has-text("песне")')
    page.locator('.grades a[href="#links/3/math/music"]').click()
    page.wait_for_selector('.pair:has-text("песне")')
    assert page.locator('.pair .row[href="#topic/music3.1"]').count()>=1
    page.locator('.pair .row[href="#topic/music3.1"]').first.click()
    page.wait_for_selector('.focus:has-text("Куплет и припев")')
    report["browsers"].append(dict(name=engine,version=br.version,widths=widths,interactions="OK"))
    page.close()
with sync_playwright() as pw:
 for engine,widths in [('chromium',[1440,1024,915,768,412,375,320]),('webkit',[390,320,768,1280])]:
    options={}
    if engine=="webkit" and os.environ.get("ATLAS_WEBKIT"):
        options["executable_path"]=os.environ["ATLAS_WEBKIT"]
    br=getattr(pw,engine).launch(**options)
    run(br,engine,widths)
    br.close()
print("Errors",len(errors),errors[:5],flush=True)
assert not errors
report.update(offline=True,errors=0)
(QA/"report.json").write_text(json.dumps(report,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
