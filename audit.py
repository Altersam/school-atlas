"""Audit every edge and school subtopic in the rendered file. Optional independent PDF readback."""
import re
import hashlib
import json
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import csv, io
import build

sha=lambda raw:hashlib.sha256(raw).hexdigest()
raw=Path('index.html').read_bytes()
d=json.JSONDecoder().raw_decode(raw.decode().split('const ATLAS=',1)[1])[0]
net=d['network']
nodes,edges,systems,review=(net[k] for k in ('nodes','edges','systems','review'))
docs=json.loads(build.read('data/programs.json'))
idx={t[0]:i for i,t in enumerate(nodes)}
assert len(idx)==len(nodes)
out={'sha256':sha(raw),'status':dict(Counter(r[0] for r in review.values()))}
path=Path('qa')
path.mkdir(exist_ok=True)
direct=defaultdict(set)
cross=defaultdict(set)
alllinks=defaultdict(set)
seen=set()
school=[i for i,t in enumerate(nodes) if t[4] in ('topic','detail')]
for j,(a,b,typ,note) in enumerate(edges):
    assert 0<=a<len(nodes) and 0<=b<len(nodes) and a!=b
    x,y=nodes[a],nodes[b]
    key=min(a,b),max(a,b),typ,note
    assert key not in seen,(x[0],y[0],typ)
    seen.add(key)
    if typ=='contains':
        assert y[5]==a and y[2]==x[2]
    elif typ in ('system','later'):
        group=systems[note][2]
        assert a in group and b in group
        if typ=='later':assert x[2]==y[2] and x[3]<y[3]
        else:assert x[2]!=y[2]
    elif typ=='example':
        assert 0<=note<j
        u,v,t,_=edges[note]
        assert t in ('system','bridge','same') and x[2]!=y[2]
        assert {a,b}=={nodes[w][5] if nodes[w][4]=='detail' else w for w in (u,v)}
    elif typ=='course':
        assert x[2]==y[2] and x[4]==y[4]=='topic'
    elif typ=='peer':
        assert x[4]==y[4]=='detail' and x[5]==y[5]
    elif typ in ('bridge','challenge'):
        assert x[2]!=y[2] and len(note)>15
    elif typ=='requires':assert note
    elif typ=='reading':assert x[4]=='topic' and y[4]=='chapter' and y[6]
    elif typ=='same':
        clean=lambda t: re.findall('[а-яa-z0-9]+',t.lower().replace('ё','е'))
        assert clean(x[1])==clean(y[1])
    elif typ=='project':
        proj=next(p for p in d['projects'] if p['id']==note)
        seq=[t['id'] for t in proj['steps']]
        assert seq.index(x[0])+1==seq.index(y[0])
    else:
        assert typ in ('apply','explore','prepare','practice','explain') and x[4]==y[4]=='page'
    for i,k in ((a,b),(b,a)):
        alllinks[i].add(k)
        if typ!='contains':direct[i].add(k)
        if x[2]!=y[2]:cross[i].add(k)
assert all(len({nodes[i][2] for i in ids})>=2 for _,_,ids in systems)
assert {nodes[i][0] for i in school if nodes[i][4]=='detail'}==set(review)
unvisited=set(range(len(nodes)))
sizes=[]
while unvisited:
    queue=[unvisited.pop()]
    for i in queue:
        for j in alllinks[i]:
            if j in unvisited:
                unvisited.remove(j)
                queue.append(j)
    sizes.append(len(queue))
assert sizes==[len(nodes)]
out.update(nodes=len(nodes),edges=len(edges),components=len(sizes),systems=len(systems),
           uniqueCrossPairs=sum(map(len,cross.values()))//2,byType=dict(Counter(e[2] for e in edges)))
for kind in ('topic','detail'):
    members=[i for i in school if nodes[i][4]==kind]
    degree=Counter(len(direct[i]) for i in members)
    missing=[nodes[i][0] for i in members if not cross[i] and (kind=='topic' or not cross[nodes[i][5]])]
    out[kind]={'count':len(members),'neighboursExcludingHierarchy':dict(sorted(degree.items())),
               'crossSubject':sum(bool(cross[i]) for i in members),'noCrossEvenViaTopic':len(missing)}
    print(kind,out[kind],missing[:25])
    assert min(degree)>=4 and max(degree)<=10 and not missing
# Reject regressions even if matching or degree selection changes.
for name,*ids in build.rows('exclusions.csv'):
    members=next(v for k,_,v in systems if k==name)
    assert not {idx[key] for key in ids}.intersection(members)
for key,st in [('pe5.5-6',3),('astro10.5-8',5),('alg9.2-3',14),('bio9.8-4',21),('bio6.3-7',136)]:
    assert idx[key] not in systems[st][2],key
assert any(nodes[a][0]=='phys9.10' and nodes[b][0]=='bio9.8' and k=='requires' for a,b,k,n in edges)

if len(sys.argv)>1:
    import pymupdf
    cache=Path(sys.argv[1])
    files={}
    for k,item in docs.items():
        pdf=(cache/(k+'.pdf')).read_bytes()
        assert sha(pdf)==item['sha256'],k
        with pymupdf.open(stream=pdf,filetype='pdf') as f:
            pages=['']+[p.get_text() for p in f]
        files[int(k)]=pages
        assert all(0<num<len(pages) for num in item['pages'].values()),k
    def terms(txt):
        words=re.findall(r'[a-zа-я]{4,}',unicodedata.normalize("NFC",txt.lower().replace('ё','е').replace('-\n','')))
        return {x[:5] for x in words if x not in ('между','после','перед','более','кроме','когда','который','которых','таких','другие','части','разные','через','виды','роль','задание','формы','случае','ними','двух','одной','несколько')}
    tokens={doc:list(map(terms,pages)) for doc,pages in files.items()}
    unconfirmed=[]
    references=set()
    for key,(status,doc,p,note) in review.items():
        if not p:
            assert not doc and status=='extra',(key,status)
            continue
        assert 0<p<len(files[doc]) and files[doc][p].strip(),(key,doc,p)
        references.add((doc,p))
        title=nodes[idx[key]][1]
        if status=='text' and not terms(title)&tokens[doc][p]:
            unconfirmed.append(f'{key}|{title}|{doc}|{p}|{note}')
    (path/'terms.txt').write_bytes('\n'.join(unconfirmed).encode())
    out['programs']={'verifiedHashes':len(files),'distinctPages':len(references),'subtopicsWithPage':sum(bool(r[2]) for r in review.values()),
                     'textWithoutSharedStem':len(unconfirmed)}
    print(out['programs'])
    assert not unconfirmed,unconfirmed[:8]
    (path/'audit.json').write_bytes((json.dumps(out,ensure_ascii=False,indent=2)+'\n').encode())
# Deterministic spreadsheets to allow independent sorting and review without a browser.
titles=dict(text='Ключевой термин',related='По материалам раздела',extra='Дополнение',legacy='Прежняя программа',future='Будущая программа')
types=dict(contains='Иерархия',bridge='Связь подтем',challenge='Задание',project='Шаг проекта',reading='Глава учебника',
           requires='Переход с объяснением',same='Одинаковое название',system='Общая система',later='Другой класс',
           example='Через подтемы',course='Рядом в курсе',peer='В одной теме',apply='Применение',prepare='Подготовка',
           practice='Практика',explore='Раздел главы',explain='Объяснение')
def sheet(name,rows):
    buf=io.StringIO(newline='')
    writer=csv.writer(buf,delimiter=';')
    for row in rows:
        writer.writerow(["'"+v if isinstance(v,str) and v.lstrip().startswith(('=','+','-','@')) else v for v in row])
    f=ZipInfo(name,(2026,12,13,0,0,0))
    archive.writestr(f,buf.getvalue().encode('utf-8-sig'),compress_type=ZIP_DEFLATED)
def subtopics():
    yield ['ID','Предмет','Класс','Тема','Подтема','Статус','Раздел программы или пояснение','Номер PDF','Страница','Источник','Соседей без иерархии','Другие предметы, узлов напрямую','Межпредметные переходы через тему']
    for i,(key,title,s,g,kind,p,*_) in enumerate(nodes):
        if kind!='detail':continue
        status,doc,page,comment=review[key]
        yield [key,d['subjects'][s]['name'],g,nodes[p][1],title,titles[status],comment,doc if page else '',page or '',
               docs[str(doc)]['url']+'#page='+str(page) if page else '',len(direct[i]),len(cross[i]),len(cross[p])]
def connections():
    yield ['№','Откуда','Название','Предмет','Класс','Куда','Название','Предмет','Класс','Межпредметная','Тип','Система или пояснение','№ подтверждающей связи','Основание']
    for j,(a,b,typ,note) in enumerate(edges):
        x,y=nodes[a],nodes[b]
        reason=note
        if typ in ('system','later'):reason=' · '.join(systems[note][:2])
        elif typ=='example':
            u,v,*_=edges[note]
            reason=' ↔ '.join((nodes[u][1],nodes[v][1]))
        elif typ=='project':reason=next(p['title'] for p in d['projects'] if p['id']==note)
        elif typ=='peer':reason=nodes[x[5]][1]
        elif typ=='reading':reason=y[6]
        how='Структура' if typ in ('contains','course','peer') else 'Подбор по правилу' if typ in ('system','later','example','same') else 'Редакторская связь или учебник'
        yield [j+1,x[0],x[1],d['subjects'][x[2]]['name'],x[3] or '',y[0],y[1],d['subjects'][y[2]]['name'],y[3] or '',
               'да' if x[2]!=y[2] else 'нет',types[typ],reason,note+1 if typ=='example' else '',how]
with ZipFile(path/'registers.zip','w') as archive:
    sheet('Подтемы.csv',subtopics())
    sheet('Связи.csv',connections())
print('OK',out['status'])
