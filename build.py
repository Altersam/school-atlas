"""Build the offline atlas. Python 3.10+ without third-party modules."""
from pathlib import Path
import base64, json, os, re
from collections import Counter, defaultdict
from itertools import combinations

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)

def read(path):
    return Path(path).read_text(encoding="utf-8-sig")

def rows(file):
    for line in read("data/" + file).splitlines():
        if line.strip():
            yield [part.strip() for part in line.split("|")]

def generate():
    subjects, skills, topics, projects, links = {}, {}, {}, [], []
    for i, (s,name,start,end,group,color,*note) in enumerate(rows("subjects.csv")):
        assert s not in subjects and re.fullmatch(r"[a-z]+",s)
        subjects[s] = dict(id=s,i=i,name=name,start=int(start),end=int(end),group=int(group),
                          color="#"+color,note=note[0] if note else "",tag=note[1] if len(note)>1 else "")
    for k,title,tip in rows("skills.csv"):
        assert k not in skills
        skills[k] = dict(id=k,title=title,tip=tip)
    counts, questions, titles = Counter(), set(), set()
    for file in ("stem","people","words","creative","applied"):
        for s,g,title,k,q in rows(file+".txt"):
            g=int(g)
            assert subjects[s]["start"]<=g<=subjects[s]["end"] and k in skills,(s,g,k)
            assert title and q and q not in questions and (s,g,title) not in titles,(s,g,title,q)
            titles.add((s,g,title))
            questions.add(q)
            counts[s,g]+=1
            id=f"{s}{g}.{counts[s,g]}"
            topics[id]=dict(id=id,s=s,g=g,title=title,k=k,q=q)
    assert len(subjects)==32 and len(skills)==26
    for s,b in subjects.items():
        for g in range(b["start"],b["end"]+1):
            assert counts[s,g]>=2,(s,g)
    pairs=set()
    for a,b,q in rows("bridges.csv"):
        assert topics[a]["g"]==topics[b]["g"] and topics[a]["s"]!=topics[b]["s"] and q,(a,b)
        assert tuple(sorted((a,b))) not in pairs
        pairs.add(tuple(sorted((a,b))))
        links.append(dict(a=a,b=b,q=q))
    pc=Counter()
    for g,title,goal,*lines in rows("projects.csv"):
        g=int(g)
        pc[g]+=1
        steps=[]
        for line in lines:
            short,task=line.split(" ",1)
            s,i=re.fullmatch(r"([a-z]+)(\d+)",short).groups()
            id=f"{s}{g}.{i}"
            assert id in topics and task,(g,id)
            steps.append(dict(id=id,task=task))
        assert len({topics[t["id"]]["s"] for t in steps})>=3
        projects.append(dict(id=f"{g}-{pc[g]}",g=g,title=title,goal=goal,steps=steps))
    assert all(pc[g]>=2 for g in range(1,12))
    by_method=defaultdict(list)
    for t in topics.values():
        by_method[t['k']].append(t)
    # Links sharing a method are computed on demand in the UI. Count unordered pairs once.
    common=set()
    for k in skills:
        assert len({t["s"] for t in by_method[k]})>=2,k
        for a,b in combinations(by_method[k],2):
            if a["s"]!=b["s"]:
                common.add(tuple(sorted([a["id"],b["id"]])))
    same=set()
    for a,b in common|pairs:
        if topics[a]["g"]==topics[b]["g"]:
            same.update([a,b])
    assert same==set(topics),set(topics)-same
    meta=dict(subjects=len(subjects),grades=len(counts),topics=len(topics),methods=len(skills),
              curated=len(links),projects=len(projects),methodPairs=len(common),uniquePairs=len(common|pairs),
              sameGrade=len(same),byGrade=[sum(t['g']==g for t in topics.values()) for g in range(1,12)])
    print(json.dumps(meta))
    return dict(subjects=subjects,skills=skills,topics=topics,projects=projects,links=links,meta=meta)

def uri(path,mime):
    return 'data:'+mime+';base64,'+base64.b64encode(Path(path).read_bytes()).decode()

def build():
    from semantic import form_graph
    data=generate()
    form_graph(data,rows)
    assets=''
    for font in sorted(Path('fonts').glob('*.woff2')):
        _,sub,w,_=font.stem.split('-')
        rng="U+0400-052F,U+2116" if sub=="cyrillic" else "U+0000-024F,U+2000-206F,U+20AC,U+2122"
        assets+=f"@font-face{{font-family:Manrope;src:url({uri(font,'font/woff2')}) format('woff2');font-weight:{w};unicode-range:{rng};font-display:swap}}\n"
    for letter in "ab":
        assets+=".art."+letter+"{background-image:url("+uri(f"images/icons-{letter}.webp","image/webp")+")}\n"
    raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    html=read('template.html').replace('/* STYLE */',assets+read('style.css')+'\n'+read('network.css')).replace(
        '/* DATA */',raw).replace('/* SCRIPT */',read('app.js').replace('/* NETWORK */',read('network.js'))).replace(
        '/* LICENSE */',read('fonts/MANROPE-OFL.txt').replace('--','—'))
    Path('index.html').write_bytes(html.encode())
    print("index.html",Path('index.html').stat().st_size,"bytes")

if __name__=="__main__":
    build()
