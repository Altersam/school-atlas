"""Reproducible relation selection. Structural, editorial and inferred edges stay distinct."""
from collections import Counter, defaultdict
import re

# Homonyms and domain restrictions. A positive hit is necessary but not sufficient.
EXCLUDE = {
 'Ресурсы и отходы':'переработк.*(токен|мотив|текст|информац)',
 'Масштаб и место':'координатор|масштаб последств',
 'Бумага и сгиб':'сгибател|пластилин',
 'Ткань и узор':'орнаментальн.*мелод',
 'Волна и частота':'амплитуд.*движен|температур',
 'Вектор и направление':'примитив|растр|векторн.*(изображ|график)',
 'Время и режим':'ограничиваем шаг',
 'Этапы производства':'сборка слов',
 'Горы и рельеф':'рельеф.*(изображ|скульптур|украшен)|скульптур.*рельеф',
 'Свет и зрение':'разговор с солнечным|светов.*год|светск|светов.*пояс',
 'Звук и слух':'слухи|чтение вслух',
 'Ритм и период':'периодич.*(таблиц|элемент|химическ|свойств)|тактил|ударение.*словар',
 'Энергия и работа':'двигательн|энергичн',
 'Вода и круговорот':'осадк.*(реакц|раствор)|образовани.*осадк|конденсац.*полимер',
 'Климат и погода':'ветеран|метеорит|метеор[ыа]?\\b|солнечн.*ветер|погоди|психологическ',
 'Космос и время':'модел.*атома|планетарн.*атом|календар.*праздник',
 'Движение и скорость':'траектори.*(жизн|образов|обучен|карьер)',
 'Ток и магнитное поле':'проводник.*(файл|папк)',
 'Площадь и объём':'красн.*площад|площад.*(город|столиц)|кубическ.*уравн',
 'Проекция и объёмный вид':'перспектив.*(развити|професс|эконом|роста)|проекци.*вектор',
 'Доля и пропорция':'координатн.*четверт|знаменател.*прогресси|лун|дроб.*(алгебр|выражен)|дробление',
 'Изменение и график':'книжн.*график|компьютерн.*график|растров.*график|график.*редактор|векторн.*график',
 'Данные и разброс':'среднее (ухо|образование|течение)|опрос.*(датчик|устройств)|выборк.*запрос|выброс.*атмосфер|размах.*рук',
 'Сеть и маршрут':'граф (монте|толст|орлов)',
 'Логика и довод':'аргумент.*(функци|логарифм|процедур|метод[ау]|комплексн)|именованн.*аргумент',
 'Алгоритм и исполнитель':'ветвлен.*(дерев|крон|побег|корн)',
 'Код и сообщение':'генетическ.*код|кодекс',
 'Пиксель и цвет':'цвет[ыок]|цвет.*(насеком|опылен)',
 'Системы управления':'рефлекси',
 'Город и население':'миграци.*(животн|птиц)',
 'Традиции и праздники':'традиционн.*(эконом|рын|командн|общество)',
 'Сказка и миф':'легенд.*(карт|план|схем|диаграмм)',
 'Голос рассказчика':'оценк.*усили|лиц[ао].*глагол',
 'Сцена и композиция':'композици.*функци|композиционн.*материал|сценари.*(программ|экономик|развити)',
 'Классификация живого':'определител.*матриц|лист.*бумаг',
 'Проект и испытание':'прототип.*геро',
 'Форма и конструкция':'архитектур.*(компьютер|эвм|нейрон|модел|сет[ие])',
 'Состав и раствор':'раствор циркул',
 'Материалы и свойства':'металлург',
 'Почва и растения':'обратн.*всасыван',
 'Миф и символ':'гербар|гимнаст',
 'Семья и отношения':'языков.*сем|сем.*язык|семейств|поколен.*(компьютер|эвм|сетей)',
 'Стих и песня':'романск',
 'Спорт и общество':'бог|олимпиад.*(школьник|предмет|математик)',
 'Равенство и баланс':'баланс.*(движени|тела)|равенств.*(прав|полов|граждан)',
 'Давление в среде':'давлен.*(групп|сверстник|окружен)|противодействи.*давлен|психологическ|[пП]аскал.*(язык|треугольник)',
 'Транспорт и инфраструктура':'транспортир',
 'Архитектура и пространство':'архитектур.*(компьютер|эвм|нейрон|модел|сет[ие])|земск|стоглав|соборн',
 'Обмен и торговля':'бал в день|импорты|экспорт.*(файл|данн|изображ)|импорт.*(файл|данн|библиотек|модул)',
 'Государственные символы':'гимнаст',
 'Речь и произношение':'согласн.*(правил|услов|план)',
 'Дыхание и нагрузка':'пульс.*(музык|ритм|дол[ия])|клеточн.*дыхани|дыхани.*растен',
 'Окружность и вращение':'диаметр.*граф|радиус.*атом|циркуляц|радиус-вектор',
 'Путь и ориентиры':'компас-3d',
 'Родственные слова':'приставк.*(си\\b|единиц)|сложн.*словосочетан',
 'Память о войне':'1812',
 'Интеллект и авторство':'генеративн.*(орган|растен|почк)|крепостн',
 'Поиск и проверка':'источник.*ток',
}
ONLY = {
 'Волна и частота':'alg info music phys',
 'Звук и слух':'music phys bio info ai world tech pe',
 'Архитектура и пространство':'art world hist geo tech draft lit read music culture orks earth native nlit eng second',
 'Голос рассказчика':'rus lit eng native nlit second read art music',
 'Предложение и смысл':'rus lit eng native nlit second read',
 'Давление в среде':'phys world bio earth chem astro tech pe',
 'Пиксель и цвет':'info art phys world ai tech draft math eng second',
 'Вода и круговорот':'world bio earth phys astro tech obzr',
 'Климат и погода':'world earth phys bio eng second astro obzr stat',
 'Энергия и работа':'world earth phys bio chem astro tech obzr econ pe',
 'Доля и пропорция':'math alg stat chem geo econ phys tech art draft earth bio info soc',
 'Изменение и график':'math alg stat phys earth econ bio chem ai astro geo',
 'Спорт и общество':'pe hist world eng second soc music',
 'Площадь и объём':'math geo alg draft earth phys tech chem world',
 'Состав и раствор':'world bio chem phys tech',
 'Изменчивость признаков':'stat bio',
 'Почва и растения':'world bio earth tech chem',
 'Алгоритм и исполнитель':'math info ai tech project world draft',
 'Данные и разброс':'math alg stat info ai econ earth soc project bio phys world pe',
 'Логика и довод':'math geo stat info soc project rus lit eng second native read nlit law ai',
 'Семья и отношения':'world orks culture native nlit lit read rus eng second soc law econ hist art music',
 'Вопрос и ответ':'eng second read lit native nlit rus project soc',
 'Классификация живого':'world bio earth',
 'Образ и настроение':'art music lit nlit read world eng second native rus',
 'Стих и песня':'music lit nlit read world eng second native rus culture orks',
 'Проекция и объёмный вид':'draft geo tech art math info phys',
 'Границы и страны':'earth hist soc law econ world eng second',
 'Сеть и маршрут':'world earth geo hist econ info stat math ai tech obzr eng second',
 'Уравнение как модель':'alg geo math phys chem stat astro',
 'Равенство и баланс':'alg math phys chem stat econ earth',
 'Родственные слова':'rus native eng second read nlit',
 'Частицы и заряд':'chem phys astro',
 'Речь и произношение':'rus native eng second read nlit lit music',
 'Говорящий и адресат':'rus native eng second read nlit lit',
 'Знак на карте':'earth world hist math obzr pe',
 'Путь и ориентиры':'earth world hist math obzr pe eng second',
 'Ландшафт и жизнь':'earth bio world',
 'Построение программы':'info ai tech math',
 'Проверка результата':'info ai tech math alg geo stat phys project draft',
}
VETO={k:re.compile(v) for k,v in EXCLUDE.items()}

def eligible(name,s,title):
    return ((name not in ONLY or s in ONLY[name].split()) and
            (name not in VETO or not VETO[name].search(title.lower().replace("ё","е"))))

def evidence(rows,nodes,docs):
    checks={}
    for part in ('people','stem','words'):
        for key,status,doc,page,note in rows('review-'+part+'.csv'):
            assert key not in checks and status in {'text','related','extra','legacy','future'} and note,(key,status,note)
            page=int(page)
            assert (page>0 and doc in docs) or (doc=='0' and page==0 and status in ('extra','legacy','future')),(key,status,doc,page)
            checks[key]=[status,int(doc),page,note]
    want={a[0] for a in nodes if a[4]=='detail'}
    assert checks.keys()==want,sorted(checks.keys()^want)[:20]
    return checks

def enrich(nodes,lookup,edges,systems,rows,connect):
    """Select bounded distinct neighbours in passes. Never promote a shared skill."""
    for a,b,note in rows('tasks.csv'):
        assert nodes[lookup[a]][2]!=nodes[lookup[b]][2] and note,(a,b)
        connect(a,b,'challenge',note)
    for part in ('people','stem','words'):
        for a,b,note in rows('cross-'+part+'.csv'):
            x,y=nodes[lookup[a]],nodes[lookup[b]]
            assert x[2]!=y[2] and note and 'detail' in (x[4],y[4]), (a,b)
            connect(a,b,'bridge',note)

    near=[set() for _ in nodes]
    subjects=[set() for _ in nodes]
    groups=defaultdict(list)
    for i,(_,_,s,g,k,p,*_) in enumerate(nodes):
        if k=='detail':groups[p].append(i)
    def record(i,j):
        for a,b in ((i,j),(j,i)):
            near[a].add(b)
            if nodes[a][2]!=nodes[b][2]:subjects[a].add(nodes[b][2])
    for i,j,typ,_ in edges:
        if typ!='contains':record(i,j)

    def offer(i,j,kind,note='',limit=10):
        if i==j or j in near[i] or max(len(near[i]),len(near[j]))>=limit:return False
        if nodes[i][5]==j or nodes[j][5]==i:return False
        connect(nodes[i][0],nodes[j][0],kind,note)
        record(i,j)
        return True

    # Exact repetitions and curated concept sets. Thin, specific systems first.
    words=[{x[:6] for x in re.findall('[а-яa-z]{5,}',t[1].lower().replace('ё','е'))} for t in nodes]
    names=defaultdict(list)
    for i,t in enumerate(nodes):
        key=" ".join(re.findall(r'[а-яa-z0-9]+',t[1].lower().replace("ё","е")))
        if t[4] in ('topic','detail','page') and len(key)>=8 and key not in ('практика','обобщение','повторение'):
            names[key].append(i)
    for group in names.values():
        for i in group:
            for j in group:
                if i<j and nodes[i][2:4]!=nodes[j][2:4]:offer(i,j,'same')

    matches=defaultdict(dict)
    for n,(_,_,members) in enumerate(systems):
        for i in members:
            for j in members:
                if i==j or nodes[i][5]==nodes[j][5]:continue
                gap=abs(nodes[i][3]-nodes[j][3])
                if nodes[i][2]==nodes[j][2] and (not gap or nodes[i][4]!=nodes[j][4] or not min(nodes[i][3],nodes[j][3])):continue
                matches[i].setdefault(j,[]).append(n)
    def order(i,j):
        opts=matches[i][j]
        a,b=nodes[i],nodes[j]
        return (-len(opts),-len(words[i]&words[j]),abs(a[3]-b[3]),a[4]!=b[4],
                min(len(systems[k][2]) for k in opts),len(near[j]),j)
    def best(i,within):
        choices=[j for j in matches[i] if j not in near[i] and len(near[j])<6 and
                 ((nodes[i][2]==nodes[j][2])==within) and i!=nodes[j][5] and j!=nodes[i][5]]
        if not choices:return
        j=min(choices,key=lambda j:(nodes[j][2] in subjects[i],order(i,j)))
        n=min(matches[i][j],key=lambda k:(len(systems[k][2]),k))
        if within:
            if nodes[j][3]<nodes[i][3]:i,j=j,i
            offer(i,j,'later',n)
        else:offer(i,j,'system',n)
    for target in (1,2,3,4):
        for i in sorted(matches,key=lambda i:(len(subjects[i]),len(matches[i]),i)):
            if len(subjects[i])<target and len(near[i])<6:best(i,False)
    for i in matches:
        if len(near[i])<6:best(i,True)

    # Roll specific cross-curricular evidence up to the two topic cards.
    # An index into edges retains the exact supporting example and its explanation.
    parents=defaultdict(list)
    for j,(a,b,kind,_) in enumerate(edges):
        if kind not in ('bridge','system','same') or nodes[a][2]==nodes[b][2]:continue
        x,y=[nodes[i][5] if nodes[i][4]=='detail' else i for i in (a,b)]
        if (x,y)==(a,b) or any(nodes[i][4]!='topic' for i in (x,y)):continue
        parents[x].append((y,j));parents[y].append((x,j))
    for target in (1,2,3,4,5):
        for i in sorted(parents,key=lambda i:(len(subjects[i]),len(parents[i]),i)):
            if len(subjects[i])>=target or len(near[i])>=8:continue
            def rank(item):
                j,k=item
                return (nodes[j][2] in subjects[i],edges[k][2]!='bridge',abs(nodes[i][3]-nodes[j][3]),len(near[j]),k)
            for j,k in sorted(parents[i],key=rank):
                if offer(i,j,'example',k,9):break

    # Every topic and subtopic keeps a local reading path. Same-section links
    # are labelled separately, never counted as cross-subject concept matches.
    course=defaultdict(list)
    for i,t in enumerate(nodes):
        if t[4]=='topic':course[t[2]].append(i)
    for series,kind in ((course,'course'),(groups,'peer')):
        for members in series.values():
            rank={v:i for i,v in enumerate(members)}
            for a,b in zip(members,members[1:]):
                if nodes[a][3]==nodes[b][3] and max(len(near[a]),len(near[b]))<8:offer(a,b,kind)
            for aim in range(1,5):
                for i in sorted(members,key=lambda i:(len(near[i]),i)):
                    if len(near[i])>=aim:continue
                    def weight(j):
                        return (abs(nodes[i][3]-nodes[j][3]),-len(words[i]&words[j]),abs(rank[i]-rank[j]),len(near[j]),j)
                    for j in sorted(members,key=weight):
                        if offer(i,j,kind):break
    for kind in ('topic','detail'):
        ids=[i for i,t in enumerate(nodes) if t[4]==kind]
        print(kind,'nonstructural',dict(sorted(Counter(len(near[i]) for i in ids).items())),
              'direct cross',sum(bool(subjects[i]) for i in ids))
        bad=[nodes[i][0] for i in ids if not 4<=len(near[i])<=10]
        assert not bad,(kind,bad[:20])
        if kind=='topic':
            missing=[nodes[i][0] for i in ids if not subjects[i]]
            assert not missing,('No cross-subject neighbour',missing)
