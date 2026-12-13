"""Build the navigable, typed graph. Data files are trusted editor input."""
import json,re
from pathlib import Path
from collections import Counter, defaultdict

# Each chapter has an explicitly selected point of entry from the school catalogue.
# A matching anchor describes a possible application, not the age rating of a book.
ANCHORS = {
 'p': 'phys7.1 phys7.2 phys7.5 phys7.6 phys7.7 phys8.1 phys8.3 phys8.4 phys8.5 phys8.7 phys9.6 phys9.1 phys9.2 phys9.3 phys9.4 phys9.5 phys9.7 phys11.7 phys10.1 phys10.2 phys10.3 phys10.4 phys10.5 phys10.6 phys10.7 phys11.8 phys11.1 phys11.2 phys9.5 phys11.3 phys11.4 phys11.5 phys11.6 phys11.6 phys11.7',
 'i': 'info7.1 info7.1 info7.2 info7.3 info11.1 info11.1 info10.1 info11.8 info7.4 info7.4 info7.4 info10.3 info7.4 info8.1 info8.2 info10.6 info9.3 info10.6 info11.2 info7.6 info10.5 info7.1 info9.2 info9.3 info11.2 info10.2 info10.3 info10.6 info10.6 info10.4 info8.3 info8.3 info8.5 info8.4 info8.5 info8.5 info9.5 info9.5 info9.5 info9.5 info9.5 info8.6 info8.3 info8.5 info8.6 info7.5 info7.7 info9.6 info9.6 info11.6 info11.5 info7.5',
 'a': 'ai7.1 geo9.3 ai10.1 alg11.4 stat10.3 alg11.5 ai9.1 ai10.1 ai10.4 alg11.4 info10.1 info10.5 ai10.3 ai9.2 ai10.3 ai10.3 ai8.2 info10.4 ai11.1 ai11.2 project11.2'
}

def load(file):
    return json.loads(Path("data",file+".json").read_text(encoding="utf-8-sig"))

def form_graph(data,rows):
    subjects,topics=data['subjects'],data['topics']
    nodes=[]; lookup={}; edges=[]; pairs=set(); bookid={}
    docs=load("programs")
    refs={s:[doc['url'],p] for doc in docs.values() for s,p in doc["pages"].items()}
    def node(key,title,s,g,kind,parent='',url='',sub=None):
        assert key not in lookup and title.strip(),(key,title)
        idx=len(nodes)
        lookup[key]=idx
        nodes.append([key,title,s,g,kind,lookup[parent] if parent else -1,url,sub or []])
        return idx
    def connect(a,b,ty,note=''):
        i,j=lookup[a],lookup[b]
        assert i!=j
        if (min(i,j),max(i,j),ty,note) not in pairs:
            pairs.add((min(i,j),max(i,j),ty,note)); edges.append([i,j,ty,note])
    for s,b in subjects.items():node(s,b['name'],s,0,'subject')
    for key,t in topics.items():
        node(key,t['title'],t['s'],t['g'],'topic',t['s'])
        connect(t['s'],key,'contains')
    depth=Counter()
    for part in ('stem','people','words','creative','applied'):
        counts=Counter()
        for rec,detail in zip(rows(part+'.txt'),rows('depth-'+part+'.csv'),strict=True):
            s,g,name,_,_=rec; counts[s,g]+=1
            key=f'{s}{g}.{counts[s,g]}'
            assert detail[0]==name and topics[key]['title']==name,(key,name,detail[0])
            assert len(detail)>=5 and len(set(t.lower() for t in detail))==len(detail),(key,detail)
            for i,small in enumerate(detail[1:],1):
                leaf=f'{key}-{i}'
                node(leaf,small,s,int(g),'detail',key)
                connect(key,leaf,'contains')
                depth[s]+=1
    for b in data['links']:connect(b['a'],b['b'],'challenge',b['q'])
    for p in data['projects']:
        for a,b in zip(p['steps'],p['steps'][1:]):connect(a['id'],b['id'],'project',p['id'])
    imported=load("alterna")
    for code,cc in imported['books'].items():
        s=dict(p='phys',a='ai',i='info')[code]
        for j,(c,anchor) in enumerate(zip(cc,ANCHORS[code].split(),strict=True)):
            ch=code+'ch'+str(j)
            g=int(c['grade'] or 0)
            node(ch,c['name'],s,g,'chapter',s,c['url'])
            connect(s,ch,'contains')
            connect(anchor,ch,'reading')
            for n,it in enumerate(c['items']):
                page=ch+'p'+str(n)
                bookid[it['id']]=page
                title=it['title']
                if title in ('Обзор главы','Практика','Python-студия','Лабораторные работы'):
                    title=('Обзор' if title=='Обзор главы' else title)+' · '+c['name']
                node(page,title,s,g,'page',ch,it['url'],it['sections'])
                connect(ch,page,'contains')
    for a,relation,b,note in imported['edges']:
        connect(bookid[a],bookid[b],relation,note)
    from relations import enrich, eligible, evidence
    # A common method alone is insufficient for a semantic edge.
    systems=[]; keysets=defaultdict(set)
    # Resolve ambiguous words by discipline, e.g. transport in cell biology vs traffic.
    blocked={
        'Свет и зрение':'lit obzr','Звук и слух':'hist','Ритм и период':'bio earth','Энергия и работа':'info','Вода и круговорот':'hist','Климат и погода':'lit',
        'Космос и время':'hist music orks pe project','Движение и скорость':'hist info music read','Ток и магнитное поле':'ai hist',
        'Размеры и погрешность':'ai info music soc','Площадь и объём':'hist stat','Масштаб и место':'lit','Симметрия и узор':'stat','Проекция и объёмный вид':'eng',
        'Доля и пропорция':'lit rus','Изменение и график':'info','Вероятность и прогноз':'read lit culture','Сеть и маршрут':'art','Алгоритм и исполнитель':'music',
        'Код и сообщение':'pe project','Пиксель и цвет':'hist lit music nlit read','Язык и контекст':'math','Системы управления':'art soc',
        'Труд и производство':'bio pe rus','Город и население':'bio','Государство и право':'pe','Культура и память':'bio info','Сказка и миф':'earth',
        'Нравственный выбор':'stat','Образ и настроение':'bio','Сцена и композиция':'geo info econ project tech','Человек в движении':'info','Классификация живого':'draft rus art',
        'Форма и конструкция':'info lit pe stat','Книга и её устройство':'info','Последовательность и рост':'geo eng','Состав и раствор':'ai math','Границы и страны':'bio phys',
        'Наблюдение и опыт':'hist lit rus','Письменность и история':'ai info','Миф и символ':'bio','Герой и характер':'project','Семья и отношения':'bio info',
        'Вопрос и ответ':'math stat','Предложение и смысл':'econ soc','Время и режим':'law math','Дерево и иерархия':'art','Уравнение как модель':'info',
        'Равенство и баланс':'ai geo music orks pe','Давление в среде':'stat info math','Транспорт и инфраструктура':'bio','Архитектура и пространство':'law','Обмен и торговля':'bio chem',
    }
    reject=defaultdict(set)
    for system,*keys in rows('exclusions.csv'):
        assert set(keys)<=lookup.keys(),set(keys)-lookup.keys()
        reject[system].update(keys)
    for n,(name,question,*patterns) in enumerate(rows('systems.csv')):
        rx=re.compile(r'(?<!\w)(?:'+'|'.join(patterns)+')')
        members=[]
        for i,(key,title,s,g,kind,*_) in enumerate(nodes):
            if kind=='subject' or key in reject[name]:continue
            if s in blocked.get(name,'').split():continue
            if name=="Архитектура и пространство" and re.search(r'земск|стоглав|соборн',title,re.I):continue
            if name=="Классификация живого" and s in ('info','ai','stat'):continue
            if name=="Изменчивость признаков" and s not in ('stat','bio'):continue
            if kind=='page' and ' · ' in title:continue
            if rx.search(title.lower().replace("ё","е")) and eligible(name,s,title):
                members.append(i);keysets[i].add(n)
        assert len({nodes[i][2] for i in members})>=2,('Narrow focus',name,len(members))
        systems.append([name,question,members])
    for a,b,note in rows('steps.csv'):connect(a,b,'requires',note)
    enrich(nodes,lookup,edges,systems,rows,connect)
    reviews=evidence(rows,nodes,docs)
    degrees=Counter(i for a,b,*_ in edges for i in [a,b])
    assert len(degrees)==len(nodes)
    kinds=Counter(n[4] for n in nodes)
    breakdown=Counter(edge[2] for edge in edges)
    cross=sum(nodes[a][2]!=nodes[b][2] for a,b,*_ in edges)
    summary=dict(nodes=len(nodes),edges=len(edges),kinds=dict(kinds),types=dict(breakdown),
                 distinctPairs=len(set((min(a,b),max(a,b)) for a,b,*_ in edges)),
                 cross=cross,systems=len(systems),references=len(refs),documents=len(docs),
                 bySubject=dict(depth),systemNodes=len(keysets))
    print(json.dumps(summary,ensure_ascii=False))
    data['network']=dict(nodes=nodes,edges=edges,systems=systems,summary=summary,refs=refs,review=reviews,docs={k:d["url"] for k,d in docs.items()})
