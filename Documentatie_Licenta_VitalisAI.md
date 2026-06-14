# VitalisAI - Platforma web inteligenta de monitorizare a sanatatii si nutritiei

**Lucrare de licenta**
Facultatea de Informatica
Sesiunea 2026

---

## Rezumat

Lucrarea de fata prezinta VitalisAI, o platforma web dedicata monitorizarii sanatatii si nutritiei, dezvoltata in cadrul proiectului de licenta. Problema abordata este absenta unui instrument digital accesibil, in limba romana, care sa permita utilizatorilor sa isi gestioneze simultan alimentatia, activitatea fizica, obiectivele personale si starea generala de sanatate. Solutia propusa consta intr-o aplicatie web full-stack construita cu Node.js, Express si PostgreSQL, care pune la dispozitie un jurnal alimentar cu calcul caloric personalizat bazat pe formula Mifflin-St Jeor, un modul de monitorizare a activitatii fizice, un forum comunitar cu sistem de cautare, un modul de chat si un asistent AI integrat. Scopul aplicatiei este sa faciliteze adoptarea unui stil de viata sanatos prin centralizarea tuturor datelor de wellness intr-o singura platforma adaptata contextului romanesc. Rezultatele obtinute includ un sistem complet functional cu autentificare JWT securizata, panou de administrare si un set de peste 30 de endpoint-uri REST care acopera toate fluxurile utilizatorului, de la inregistrare pana la consultarea istoricului nutritional si interactiunea in comunitate.

---

## Abstract (English)

This paper presents VitalisAI, a web platform for health and nutrition monitoring, developed as a bachelor's thesis project. The problem addressed is the lack of an accessible digital tool in the Romanian language that allows users to simultaneously manage their diet, physical activity, personal goals, and general health status. The proposed solution is a full-stack web application built with Node.js, Express, and PostgreSQL, providing a food journal with personalized caloric calculation based on the Mifflin-St Jeor formula, a physical activity tracking module, a community forum with search functionality, a chat module, and an integrated AI assistant. The application's purpose is to facilitate the adoption of a healthy lifestyle by centralizing all wellness data in a single platform adapted to the Romanian context. The results include a fully functional system with secure JWT authentication, an administration panel, and a complete set of over 30 REST API endpoints covering all user flows, from registration to browsing nutritional history and community interaction.

---

## Cuprins

1. Introducere
   - 1.1 Context si prezentare generala
   - 1.2 Scopul lucrarii
   - 1.3 Motivatia alegerii temei
   - 1.4 Structura lucrarii
2. Preliminarii
   - 2.1 Starea actuala a domeniului
   - 2.2 Arhitectura aplicatiei
   - 2.3 Tehnologii folosite
     - 2.3.1 Frontend
     - 2.3.2 Backend
     - 2.3.3 Baza de date
3. Implementare si functionalitati
   - 3.1 Prezentare generala
   - 3.2 Functionalitatile utilizatorului standard
   - 3.3 Functionalitatile administratorului
   - 3.4 Detalii tehnice
     - 3.4.1 Sistemul de autentificare
     - 3.4.2 Calculul caloric personalizat
     - 3.4.3 Modulul de forum cu full-text search
     - 3.4.4 Sistemul de audit
     - 3.4.5 Upload si validarea fisierelor
     - 3.4.6 Modulul de asistent AI
     - 3.4.7 Modulul de sanatate si programari medicale
4. Concluzii si directii viitoare
   - 4.1 Ce face aplicatia VitalisAI
   - 4.2 Rezultatele obtinute si gradul de atingere a obiectivelor
   - 4.3 Impactul si utilitatea aplicatiei
   - 4.4 Directii viitoare
5. Bibliografie
6. Anexe

---

# Capitolul 1 - Introducere

## 1.1 Context si prezentare generala

Secolul al XXI-lea a adus cu sine o schimbare fundamentala in modul in care oamenii isi gestioneaza propria sanatate. Accesul larg la internet si proliferarea dispozitivelor inteligente au creat premisele unei tranzitii de la modelul traditional, reactiv, de interactiune cu sistemul medical, catre un model preventiv, centrat pe monitorizarea continua a starii de bine. Aceasta schimbare de paradigma a generat o crestere exploziva a pietei aplicatiilor de sanatate digitala, piata care a atins o valoare estimata la aproximativ 18,68 miliarde de dolari in 2025 si se preconizeaza ca va ajunge la 67,97 miliarde de dolari pana in 2034, cu o rata anuala de crestere de 15,94% (Grand View Research, 2025). Aceasta evolutie reflecta nu doar un interes crescut al consumatorilor, ci si o recunoastere institutionala tot mai clara a rolului pe care tehnologia il poate juca in sanatatea publica.

In Romania, contextul specific este deosebit de ingrijorator si justifica nevoia urgenta de astfel de instrumente digitale. Conform celor mai recente date ale Organizatiei Mondiale a Sanatatii, Romania se plaseaza pe primul loc in Europa din perspectiva ratei obezitatii, cu aproximativ 38% din populatia adulta afectata. Daca extindem analiza la supraponderalitate, procentul creste la peste 62% din totalul cetatenilor. Sedentarismul reprezinta un factor major care alimenteaza aceasta criza: doar 30% dintre romani ating pragul recomandat de cel putin 150 de minute de activitate fizica moderata pe saptamana, in timp ce 63% declara ca nu practica niciodata sport sau activitati fizice regulate (Institutul National de Sanatate Publica, 2024). Situatia este la fel de alarmanta in randul copiilor, unde aproape 40% au probleme cu greutatea, consecinta directa a stilului de viata sedentar si a alimentatiei necorespunzatoare. Potrivit OECD, rata obezitatii in randul adolescentilor de 15 ani a crescut de la 16% in 2014 la 26% in 2022, o tendinta ingrijoratoare care indica faptul ca problema se agraveaza de la o generatie la alta.

Paradoxal, interesul romanilor pentru sanatate in mediul digital se afla intr-o continua crestere. Conform unui raport PwC Romania din 2025, aproape 70% dintre respondenti utilizeaza aplicatii sau dispozitive inteligente pentru a-si monitoriza starea de sanatate. Inteligenta artificiala castiga teren rapid in acest domeniu: procentul platformelor bazate pe AI consultate pentru informatii medicale a crescut de la 9% in 2025 la 16% in 2026, reflectand o schimbare generationala clara, in special in randul persoanelor cu varste intre 28 si 37 de ani. Mai mult, 41% dintre romani utilizeaza deja aplicatii pentru personalizarea exercitiilor fizice, iar 40% apeleaza la astfel de instrumente pentru planificarea meselor. Cu toate acestea, oferta de aplicatii dedicate, in limba romana si adaptate specificului cultural local, ramane extrem de limitata.

Problema identificata este, prin urmare, una complexa si cu mai multe dimensiuni. Pe de o parte, exista un deficit sever de sanatate publica legat de stilul de viata al romanilor. Pe de alta parte, exista o cerere crescanda pentru instrumente digitale de monitorizare a sanatatii. Totusi, piata romaneasca nu ofera solutii complete, gratuite si localizate care sa raspunda acestei nevoi. Aceasta decalaj reprezinta oportunitatea pe care VitalisAI isi propune sa o valorifice.

## 1.2 Scopul lucrarii

VitalisAI isi propune sa ofere un raspuns concret la aceasta problema printr-o platforma web completa care centralizeaza principalele dimensiuni ale sanatatii unui utilizator intr-un singur loc accesibil. Aplicatia este conceputa in jurul mai multor module functionale care actioneaza complementar.

Primul modul central este jurnalul alimentar, care permite inregistrarea meselor zilnice cu calcul automat de calorii, proteine, carbohidrati si grasimi, toate raportate la un obiectiv caloric personalizat calculat pe baza datelor fizice ale utilizatorului. Al doilea modul vizeaza monitorizarea activitatii fizice, permitand logarea exercitiilor si calculul caloriilor consumate. Cel de-al treilea modul se ocupa de gestionarea obiectivelor, adica setarea si urmarirea progresului fata de tinte personale precum slabirea, mentinerea greutatii sau cresterea masei musculare.

Pe langa aceste module de urmarire a datelor de sanatate, platforma integreaza si o dimensiune sociala puternica. Forumul comunitar ofera un spatiu de interactiune si suport reciproc intre utilizatori, iar modulul de chat faciliteaza mesageria directa si de grup. Asistentul AI integrat completeaza oferta, permitand utilizatorilor sa obtina informatii si recomandari personalizate prin intermediul unui model de limbaj. In fine, platforma medicala reprezinta infrastructura pentru viitoarea integrare cu nutritionisti si medici, iar panoul de administrare asigura gestionarea eficienta a conturilor si monitorizarea activitatii pe platforma.

Este important de subliniat faptul ca aplicatia nu isi propune sa inlocuiasca consultul medical de specialitate, ci sa il completeze, oferind utilizatorului un instrument de auto-monitorizare zilnica accesibil, gratuit si in limba romana.

## 1.3 Motivatia alegerii temei

Alegerea acestei teme a pornit dintr-o observatie simpla, dar cu implicatii profunde: Romania se confrunta cu una dintre cele mai grave crize de sanatate publica din Europa, alimentata in mare masura de factori comportamentali care pot fi influentati prin educatie si monitorizare constanta. Sedentarismul si alimentatia dezechilibrata sunt factori de risc majori pentru bolile cardiovasculare, diabet si obezitate, boli care plaseaza Romania pe locuri nedorite in statisticile europene. Convinsa ca tehnologia poate contribui semnificativ la schimbarea acestei realitati, am ales sa dezvolt o platforma care sa adreseze aceasta problema in mod direct si concret.

Pe plan personal, tema imbina doua domenii de interes profund: informatica si sanatatea preventiva. Dezvoltarea unui proiect care nu este doar un exercitiu academic, ci raspunde unei nevoi reale si are potentialul unui impact social direct, a reprezentat o motivatie puternica pe parcursul intregului proces de implementare. Complexitatea tehnica a proiectului, care acopera simultan un backend REST securizat, o baza de date relationala extinsa, un frontend responsiv si integrari cu servicii externe, a oferit oportunitatea de a aplica si consolida un spectru larg de competente dobandite pe parcursul studiilor.

Din perspectiva profesionala, proiectul acopera competente tehnice direct aplicabile in industria software: proiectarea schemelor de baze de date relationale cu PostgreSQL, construirea unui API REST cu Express.js, implementarea autentificarii bazate pe token-uri JWT, aplicarea masurilor de securitate conform bunelor practici OWASP si dezvoltarea unei interfete web responsive cu Tailwind CSS. Toate acestea sunt abilitati solicitate pe piata muncii si pe care acest proiect mi-a oferit ocazia sa le pun in practica intr-un context realist.

## 1.4 Structura lucrarii

Lucrarea este organizata in patru capitole principale care urmaresc un fir logic de la contextul general pana la detaliile tehnice ale implementarii. Capitolul 1 prezinta domeniul, problema identificata, scopul aplicatiei si motivatia alegerii temei. Capitolul 2 analizeaza solutiile existente pe piata, descrie arhitectura aleasa si prezinta justificarea tehnica a fiecarei tehnologii utilizate in proiect. Capitolul 3 detaliaza modulele aplicatiei din perspectiva functionalitatilor oferite pe roluri de utilizator si prezinta implementarea tehnica a celor mai importante functionalitati, insotita de fragmente de cod relevante si explicatii detaliate. Capitolul 4 evalueaza gradul de atingere a obiectivelor propuse, discuta impactul aplicatiei si propune directii concrete de dezvoltare ulterioara. Lucrarea se incheie cu bibliografia si anexele, care includ diagrama bazei de date, lista completa a endpoint-urilor API si configuratia de mediu necesara.

---

# Capitolul 2 - Preliminarii

## 2.1 Starea actuala a domeniului

Piata aplicatiilor de nutritie si wellness este un spatiu dinamic si competitiv, dominat de cateva solutii internationale cu notorietate globala, fiecare cu o abordare distincta si un public-tinta bine definit. Analiza acestora este esentiala pentru a intelege pozitionarea VitalisAI si pentru a justifica deciziile de design luate pe parcursul dezvoltarii.

**MyFitnessPal** reprezinta liderul incontestabil al pietei, cu peste 200 de milioane de utilizatori inregistrati la nivel global. Punctul sau forte principal este baza de date de alimente, cea mai extinsa din industrie, cu peste 14 milioane de intrari, care acopera produse din aproape orice tara din lume. Pe langa urmarirea caloriilor si macronutrientilor, aplicatia ofera scanare de coduri de bare, import de retete din adrese web si integrare cu mai mult de 50 de aplicatii si dispozitive fitness. Cu toate acestea, dimensiunea bazei de date reprezinta si principalul sau dezavantaj: un volum atat de mare de intrari generate de utilizatori contine inevitabil date incorecte sau duplicate, ceea ce poate compromite acuratetea calculelor nutritionale. In plus, aplicatia nu este disponibila in limba romana si nu ofera nicio functionalitate sociala sau comunitara.

**Cronometer** abordeaza urmarirea nutritionala dintr-o perspectiva diferita, punand accentul pe precizia datelor. Baza de date a aplicatiei contine exclusiv intrari verificate din surse autorizate, precum USDA FoodData Central si OpenFoodFacts, ceea ce o face preferata persoanelor care doresc informatii detaliate si de incredere despre micronutrienti, vitamine si minerale, nu doar macronutrienti. Dezavantajul principal al Cronometer consta in interfata mai putin intuitiva comparativ cu MyFitnessPal si in absenta completa a oricarei functionalitati sociale sau comunitare, ceea ce il face o solutie orientata exclusiv catre utilizatorii cu o preocupare tehnica pentru nutritie.

**Noom** adopta o abordare radical diferita fata de celelalte doua solutii, punand accent pe psihologia comportamentala si pe schimbarea obiceiurilor alimentare pe termen lung, mai degraba decat pe simpla urmarire caloristica. Aplicatia ofera lectii zilnice despre psihologia alimentatiei, coaching personal si un sistem de clasificare a alimentelor bazat pe densitatea calorica. Aceasta abordare holistica vine insa cu un cost semnificativ: Noom este de 2,5 ori mai scump decat MyFitnessPal Premium pe baza anuala, ceea ce il face inaccesibil pentru o mare parte din utilizatorii potentiali.

**DAHNA** reprezinta singura aplicatie romaneasca relevanta in domeniu, cu peste 12.000 de utilizatori activi pe platformele Android si iOS, dezvoltata cu expertiza cardiologilor si nutritionistilor romani. Aplicatia adreseaza nevoia de localizare si reprezinta un pas important in directia corecta. Cu toate acestea, DAHNA este o aplicatie mobila nativa, ceea ce impune instalarea pe dispozitiv si limiteaza accesul de pe calculatoare de birou. Acoperirea sa functionala este mai restransa si nu include un forum comunitar, un sistem de chat sau un asistent AI integrat.

Analizand comparativ aceste solutii, se poate observa un spatiu functional neacoperit: nu exista pe piata o platforma web completa, in limba romana, care sa combine urmarirea nutritionala cu functionalitati sociale solide, asistenta AI si un panou de administrare, toate oferite gratuit. Exact acest spatiu il ocupa VitalisAI.

| Criteriu | MyFitnessPal | Cronometer | Noom | DAHNA | VitalisAI |
|---|---|---|---|---|---|
| Limba romana | Nu | Nu | Nu | Da | Da |
| Acces web (fara instalare) | Da | Da | Da | Nu | Da |
| Forum comunitar | Nu | Nu | Nu | Nu | Da |
| Chat privat si de grup | Nu | Nu | Nu | Nu | Da |
| Asistent AI integrat | Nu | Nu | Nu | Nu | Da |
| Calcul caloric personalizat | Da | Da | Da | Da | Da |
| Acces gratuit complet | Partial | Partial | Nu | Da | Da |
| Panou de administrare | Nu | Nu | Nu | Nu | Da |

## 2.2 Arhitectura aplicatiei

### 2.2.1 Modelul arhitectural ales

VitalisAI este construita pe un model arhitectural monolitic, ales in mod deliberat pentru simplitatea implementarii si a mentinerii intr-un context academic individual. Intr-o arhitectura monolitica, toate componentele aplicatiei, inclusiv logica de autentificare, modulul de nutritie, forumul, chat-ul si panoul de administrare, ruleaza in cadrul aceluiasi proces si sunt deployate impreuna ca o singura unitate. Aceasta abordare contrasta cu arhitectura de microservicii, in care fiecare componenta functionala ar reprezenta un serviciu independent, cu propria baza de cod, propria baza de date si propriul ciclu de deploy.

Decizia de a nu adopta microserviciile a fost motivata de mai multe considerente practice. In primul rand, la scala actuala a proiectului, complexitatea operationala introdusa de o arhitectura distribuita, care include orchestrarea containerelor, gestionarea comunicarii inter-servicii, monitorizarea distribuita si tracing-ul cererilor pe mai multe servicii, nu ar fi adus beneficii proportionale cu efortul suplimentar investit. In al doilea rand, microserviciile introduc latenta suplimentara prin apelurile de retea intre servicii, o penalizare inexistenta in arhitectura monolitica unde toate componentele comunica in memorie. In al treilea rand, pentru un proiect dezvoltat individual, mentinerea unui singur codebase si a unei singure baze de date este semnificativ mai eficienta din perspectiva timpului de dezvoltare.

Cu toate acestea, organizarea interna a codului respecta bunele practici de separare a responsabilitatilor. Fiecare zona functionala are rutele, regulile de validare si logica proprie clar delimitate in cadrul fisierului server.js, printr-o organizare pe sectiuni comentate si bine definite. Aceasta structura permite o eventuala refactorizare in microservicii in viitor, fara a necesita rescrierea logicii de business.

### 2.2.2 Stratificarea sistemului

Sistemul este alcatuit din trei straturi principale care interactioneaza intre ele intr-un mod bine definit: stratul de prezentare, stratul de logica de afaceri si stratul de persistenta a datelor. Aceasta separare in straturi este inspirata din modelul arhitectural clasic pe trei niveluri (three-tier architecture), adaptat la specificul aplicatiei web.

Stratul de prezentare, cunoscut si ca frontend, este construit din pagini HTML statice servite direct de catre backend prin Express.js. Fiecare pagina este un document HTML complet, cu stiluri Tailwind CSS aplicate si cu un bloc de script JavaScript inline plasat la finalul paginii. Scriptul fiecarei pagini este responsabil exclusiv de logica acelei pagini: incarcarea datelor la initializare, gestionarea evenimentelor utilizatorului si actualizarea DOM-ului ca raspuns la actiunile utilizatorului sau la raspunsurile serverului. Comunicarea cu backend-ul se realizeaza exclusiv prin cereri HTTP asincrone folosind API-ul fetch() nativ al browserului, fara reincarcarea paginii. Nu exista un framework JavaScript dedicat pentru gestionarea starii pe client, deoarece complexitatea starii la nivelul paginilor individuale nu justifica aceasta abstractizare suplimentara.

Stratul de logica de afaceri, cunoscut si ca backend, rezida in intregime in fisierul server.js si utilizeaza framework-ul Express.js ca fundament. Rolul sau este de a actiona ca intermediar intre frontend si baza de date, aplicand regulile de business, validand datele de intrare, gestionand autentificarea si autorizarea si returnand raspunsuri structurate in format JSON. Backend-ul nu serveste doar date: gestioneaza si fisierele statice din directorul public, aplica middleware de securitate la nivel global si expune endpoint-uri dedicate pentru fiecare operatiune pe care clientul trebuie sa o poata efectua. Arhitectura REST (Representational State Transfer) a API-ului respecta conventiile standard: verbele HTTP (GET, POST, PUT, DELETE) exprima tipul operatiunii, URL-urile exprima resursa vizata, iar codurile de stare HTTP exprima rezultatul operatiunii.

Stratul de persistenta a datelor este asigurat de PostgreSQL, un sistem de gestiune a bazelor de date relational de tip open-source. Accesul la baza de date se face printr-un pool de conexiuni gestionat de biblioteca pg, cunoscuta si ca node-postgres, configurata in fisierul db.js. Pool-ul de conexiuni este o tehnica de optimizare care mentine un set de conexiuni deschise catre baza de date si le reutilizeaza pentru cererile succesive, eliminand latenta crearii unei noi conexiuni la fiecare cerere HTTP. Toate interogarile catre baza de date utilizeaza parametri precompilati, transmisi separat de textul interogarii SQL, o practica esentiala care elimina complet riscul atacurilor de tip SQL injection.

Diagrama de mai jos ilustreaza arhitectura three-tier a aplicatiei VitalisAI si fluxul de comunicare dintre straturi:

```mermaid
flowchart TB
    subgraph BROWSER["Stratul de Prezentare (Browser)"]
        direction TB
        P1[HTML5 + Tailwind CSS]
        P2[JavaScript Vanilla\nfetch API]
        P3[shared.js\nauthGuard · logout · toast]
        P4[Chart.js\ngrafice progres]
    end

    subgraph SERVER["Stratul de Logica de Afaceri (Node.js / Express)"]
        direction TB
        M1[Middleware Global\nhelmet · cors · rate-limit · logger]
        M2[autentificat\nJWT verify]
        M3[esteAdmin\nrol ADMIN]
        M4[express-validator\nsanitize-html]
        subgraph ROUTES["Endpoint-uri REST"]
            R1[/api/auth]
            R2[/api/food-journal]
            R3[/api/forum]
            R4[/api/ai/chat]
            R5[/api/medical]
            R6[/api/admin]
        end
        EXT[OpenAI API\ngpt-4o-mini]
    end

    subgraph DB["Stratul de Persistenta (PostgreSQL)"]
        direction TB
        D1[users · physical_profiles\ngoals · audit_logs]
        D2[food_entries · activity_logs\nprogress_logs]
        D3[forum_posts · forum_comments\nforum_categories]
        D4[appointments · doctors\nmedical_records]
        D5[pg.Pool\nmax:10 · timeout:5s]
    end

    BROWSER -- "HTTP/JSON\nAuthorization: Bearer JWT" --> SERVER
    SERVER -- "JSON response" --> BROWSER
    M1 --> M2 --> M4 --> ROUTES
    M2 --> M3 --> R6
    R4 -- "HTTPS / REST" --> EXT
    ROUTES -- "SQL parametrizat" --> D5
    D5 --> D1 & D2 & D3 & D4
```

### 2.2.3 Fluxul unei cereri HTTP

Pentru a intelege mai bine cum interactioneaza aceste straturi, este util sa urmarim traseul complet al unei cereri HTTP tipice, de exemplu adaugarea unui aliment in jurnalul alimentar.

Utilizatorul introduce datele alimentului in formularul de pe pagina /jurnal-alimentar si apasa butonul de salvare. Scriptul JavaScript al paginii preia datele din formular, construieste un obiect JSON si trimite o cerere HTTP de tip POST catre endpoint-ul /api/food-journal, adaugand in header-ul Authorization token-ul JWT extras din localStorage.

Cererea ajunge la serverul Express.js, unde este procesata mai intai de middleware-ul global. Helmet adauga headerele de securitate la raspuns, logger-ul inregistreaza cererea in consola cu metoda, URL-ul si adresa IP, iar Express parseaza corpul JSON al cererii si il plaseaza pe obiectul req.body. Dupa middleware-ul global, cererea ajunge la handlerul rutei POST /api/food-journal. Primul lucru pe care il face handlerul este sa invoce middleware-ul autentificat(), care extrage token-ul JWT din header, il verifica cu jwt.verify() si, daca este valid, plaseaza datele utilizatorului decodate pe req.utilizator. Daca tokenul lipseste sau este invalid, cererea este respinsa imediat cu HTTP 401, fara a mai continua procesarea. Daca autentificarea reuseste, controlul trece la lantul de validari express-validator, care verifica fiecare camp al cererii: meal_type trebuie sa fie una dintre valorile acceptate, food_name trebuie sa aiba intre 1 si 200 de caractere si este igienizat cu sanitize-html, valorile nutritionale trebuie sa fie numere pozitive in limite rezonabile. Daca validarea esueaza, se returneaza HTTP 400 cu detaliile erorilor. Daca validarea trece, handlerul asincron executa interogarea SQL de INSERT catre baza de date PostgreSQL prin pool-ul de conexiuni. PostgreSQL executa interogarea, insereaza randul si returneaza inregistrarea creata. Handlerul construieste un obiect JSON cu cheia succes si datele intrarii create si trimite raspunsul HTTP 201 catre client. Scriptul JavaScript al paginii primeste raspunsul, extrage datele intrarii noi si actualizeaza DOM-ul adaugand randul corespunzator in tabelul de alimente, fara a reincarca pagina.

Acest flux, desi descris detaliat, se desfasoara in cateva zeci de milisecunde in practica, datorita modelului asincron al Node.js si eficientei pool-ului de conexiuni PostgreSQL.

### 2.2.4 Sistemul de middleware

Un concept central al arhitecturii Express.js este middleware-ul, o functie care are acces la obiectele cererii (req) si raspunsului (res) si poate fie sa proceseze cererea si sa o transmita mai departe in lantul de middleware, fie sa opreasca procesarea si sa trimita un raspuns. In VitalisAI, middleware-ul este organizat in doua categorii: global si per-ruta.

Middleware-ul global este aplicat tuturor cererilor, indiferent de ruta, si include: helmet() pentru configurarea headerelor de securitate HTTP, cors() pentru controlul originilor permise (toate in development, exclusiv domeniul de productie in modul production), express.json() pentru parsarea corpurilor JSON, express.urlencoded() pentru parsarea datelor din formulare, express.static() pentru servirea fisierelor statice din directorul public si logger-ul personalizat care inregistreaza fiecare cerere cu metoda, codul de stare, URL-ul si durata.

Middleware-ul per-ruta este aplicat selectiv, numai rutelor care il necesita. Cel mai important este autentificat(), care protejeaza toate rutele ce necesita un utilizator autentificat. Un nivel superior de protectie este oferit de esteAdmin(), care se aplica dupa autentificat() pe rutele rezervate administratorilor si verifica ca rolul utilizatorului autentificat este ADMIN. Pe rutele de autentificare, se aplica authLimiter, un middleware de rate limiting care limiteaza numarul de incercari de autentificare. Pe ruta asistentului AI, se aplica aiLimiter cu parametri mai restrictivi, pentru a proteja bugetul API-ului extern.

### 2.2.5 Structura fisierelor proiectului

Organizarea fisierelor proiectului reflecta separarea clara intre stratul de prezentare si stratul de logica de afaceri. La radacina proiectului se afla server.js, fisierul principal al backend-ului, db.js cu configuratia pool-ului de conexiuni, package.json cu dependentele si scripturile, tailwind.config.js cu configuratia framework-ului CSS si fisierul .env cu variabilele de mediu sensibile care nu sunt incluse in controlul versiunilor.

Directorul public contine toate resursele servite direct browserului. Subdirectorul pages contine cele 13 fisiere HTML ale paginilor aplicatiei. Subdirectorul css contine fisierul tailwind.css compilat, care este rezultatul procesarii sursei din src/tailwind.css prin compilatorul Tailwind. Subdirectorul js contine fisierul shared.js, un modul JavaScript incarcat pe toate paginile protejate, care implementeaza garda de autentificare, functia de delogare, sistemul de notificari toast si afisarea link-ului de administrare pentru utilizatorii cu rol ADMIN. Subdirectorul uploads/forum contine fisierele incarcate de utilizatori ca atasamente la postarile de forum, organizate cu nume unice generate la momentul incarcarii. Subdirectorul errors contine pagina HTML pentru eroarea 403.

Directorul database contine fisierul data_base.sql cu schema completa PostgreSQL si fisierul seed_demo.js cu date demonstrative pentru testarea aplicatiei. Directorul src contine fisierul sursa tailwind.css de la care compilatorul genereaza output-ul final din directorul public/css.

## 2.3 Tehnologii folosite

### 2.3.1 Frontend

**HTML5 si JavaScript Vanilla**

HTML5 si JavaScript Vanilla au fost utilizate pentru construirea tuturor celor 13 pagini ale aplicatiei. In cadrul proiectului, acestea au permis implementarea rapida a interfetei fara overhead-ul unui framework modern, mentinand numarul de dependente la un nivel minim. Alegerea JavaScript vanilla in locul unor solutii precum React sau Vue a fost o decizie constienta, motivata de natura paginilor aplicatiei: fiecare pagina reprezinta un ecran distinct, cu propria logica izolata, care incarca date la initializare si raspunde la actiunile utilizatorului prin apeluri API si actualizari punctuale ale DOM-ului. Acest model de interactiune nu necesita un sistem de componente reactive sau un arbore de stare global, iar adaugarea unui framework pentru o astfel de arhitectura ar fi introdus complexitate fara beneficii reale.

Fiecare pagina HTML contine la finalul sau un bloc de script inline care gestioneaza intreaga logica a acelei pagini. La incarcarea paginii, scriptul verifica prezenta token-ului JWT in localStorage prin intermediul functiei authGuard() din shared.js. Daca tokenul lipseste, utilizatorul este redirectionat imediat catre pagina de autentificare. Daca tokenul este prezent, scriptul trimite cereri HTTP catre API-ul backend folosind fetch() si populeaza interfata cu datele primite. Toate cererile catre rutele protejate includ token-ul JWT in header-ul Authorization astfel:

```javascript
const raspuns = await fetch('/api/food-journal?date=' + data, {
    headers: {
        'Authorization': 'Bearer ' + localStorage.getItem('vitalis_token')
    }
});
const date = await raspuns.json();
```

Un element important al frontend-ului este fisierul shared.js, un modul JavaScript incarcat pe toate paginile protejate ale aplicatiei, care centralizeaza functionalitati comune pentru a evita duplicarea codului. Acesta implementeaza functia authGuard() pentru garda de autentificare, functia logout() care sterge tokenul si redirectioneaza catre autentificare, functia showToast() pentru notificari vizuale temporare, functia renderTopnav() care injecteaza bara de navigare in fiecare pagina si functia renderFooter() care adauga footer-ul consistent. Bara de navigare este construita dinamic din JavaScript, cu link-ul activ marcat vizual si cu link-ul de administrare afisat exclusiv utilizatorilor cu rolul ADMIN, detectat prin decodarea payload-ului JWT stocat local. Aceasta abordare elimina necesitatea unui server-side rendering al navigatiei si asigura consistenta vizuala pe toate paginile fara duplicarea codului HTML.

**Tailwind CSS v3**

Tailwind CSS v3 a fost utilizat ca framework de stilizare, compilat local prin comanda npm run build:css definita in package.json, care proceseaza fisierul sursa din src/tailwind.css si genereaza output-ul optimizat in public/css/tailwind.css. In cadrul aplicatiei, Tailwind a permis construirea unui design consistent si responsiv fara necesitatea scrierii unui CSS personalizat extensiv si fara riscul conflictelor de specificitate, o problema frecventa in proiectele CSS traditionale.

Modelul utility-first al Tailwind inseamna ca stilurile sunt aplicate direct in markup prin clase cu functie unica, fiecare clasa realizand o singura proprietate CSS. In loc sa definesti o clasa semantica cu mai multe proprietati, compui stilul din mai multe utilitare. De exemplu, un card din interfata aplicatiei este stilizat astfel:

```html
<div class="bg-white border border-line rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
```

Fiecare clasa face un singur lucru: bg-white seteaza fundalul alb, border adauga o bordura, border-line foloseste culoarea personalizata pentru bordura, rounded-xl aplica raza de rotunjire, p-5 adauga padding uniform, shadow-sm aplica o umbra subtila si hover:shadow-md o intensifica la hover. Aceasta abordare este mai usor de intretinut decat clasele CSS semantice, deoarece comportamentul vizual este imediat vizibil in markup, fara a fi necesara navigarea intre fisiere HTML si CSS.

Fisierul tailwind.config.js defineste extensii ale temei implicite specifice brandului VitalisAI. Paleta de culori include culoarea primara primary definita ca #C5DC53 (un verde-galben lime), varianta sa mai inchisa primary-dark, o varianta de text primary-ink pentru lizibilitate pe fundaluri deschise si o varianta de suprafata subtila primary-soft. Culorile neutre ale aplicatiei, cream pentru fundalul paginilor de marketing, app pentru fundalul paginilor din aplicatie, ink pentru texte principale, dark-gray pentru textul de corp, mid-gray pentru texte secundare si line pentru borduri, asigura o coerenta vizuala pe intreaga platforma. Culorile semantice pentru stari (success, warning, danger, info), fiecare cu o varianta solida pentru text si o varianta pastelata pentru fundal, sunt utilizate consistent in mesajele de feedback ale aplicatiei.

Fonturile Bricolage Grotesque, utilizata pentru titluri datorita caracterului sau expresiv si modern, si Inter, utilizata pentru textul de corp datorita lizibilitatii sale excelente la dimensiuni mici, sunt inregistrate in configuratia Tailwind ca familii personalizate si pot fi aplicate cu clasele font-bricolage si font-inter in orice element din markup.

**Chart.js v4**

Chart.js v4 a fost utilizat pentru vizualizarea datelor pe paginile de dashboard si statistici, incarcat din CDN-ul jsDelivr. In cadrul aplicatiei, acesta permite redarea graficelor de evolutie calorica zilnica, graficelor de distributie a macronutrientilor si graficelor de progres al greutatii. Chart.js a fost ales datorita API-ului sau simplu bazat pe canvas HTML5, documentatiei excelente si setului mare de tipuri de grafice disponibile. Graficele sunt create imperativ in scripturile inline ale paginilor, pasand datele primite de la API catre constructorul Chart cu configuratia de tip, culori si optiuni de afisare.

**Swiper.js v11**

Swiper.js v11, incarcat din CDN-ul jsDelivr, a fost utilizat exclusiv pentru implementarea carousel-ului de testimoniale de pe pagina principala (landing page). Biblioteca este initiata cu configuratia de autoplay, paginare si suport pentru gesturile tactile, oferind o experienta fluida atat pe desktop cat si pe dispozitivele mobile. Alegerea s-a bazat pe maturitatea bibliotecii, dimensiunea compacta si absenta dependentelor externe.

### 2.3.2 Backend

**Node.js**

Node.js, in versiune minima 18.0.0, serveste drept runtime pentru intregul server al aplicatiei. Node.js executa cod JavaScript in afara browserului, pe server, folosind motorul V8 al Google Chrome. A fost ales in primul rand datorita modelului sau de executie asincron si non-blocant, bazat pe bucla de evenimente (event loop). Intr-un server traditional bazat pe fire de executie (threads), fiecare cerere HTTP ocupa un fir dedicat pe durata procesarii, inclusiv pe durata asteptarii unui raspuns de la baza de date sau de la un API extern. Daca numarul de cereri simultane depaseste numarul de fire disponibile, cererile noi sunt puse in coada de asteptare. Node.js abordeaza aceasta problema diferit: un singur fir proceseaza toate cererile, dar, in loc sa astepte blocant raspunsul de la baza de date, inregistreaza o functie de callback sau foloseste async/await si continua procesarea altor cereri. Cand raspunsul de la baza de date soseste, bucla de evenimente preia callback-ul si finalizeaza procesarea cererii originale. Aceasta abordare face Node.js extrem de eficient pentru aplicatii cu multe operatiuni I/O simultane, cum este VitalisAI.

Compatibilitatea nativa cu formatul JSON reprezinta un avantaj suplimentar semnificativ: datele din baza de date PostgreSQL sunt automat serializate in JSON prin biblioteca pg si trimise catre client fara conversii intermediare, iar datele primite de la client in format JSON sunt parsate nativ de Express prin express.json(), disponibile imediat ca obiecte JavaScript pe req.body.

**Express.js v4**

Express.js v4 a fost utilizat ca framework web peste Node.js, oferind un strat de abstractizare care simplifica definirea rutelor, aplicarea middleware-ului si gestionarea cererilor si raspunsurilor HTTP. Fara Express, definirea unui handler pentru o ruta ar necesita parsarea manuala a URL-ului, a metodei HTTP si a corpului cererii. Cu Express, acelasi lucru se exprima concis prin app.get('/ruta', handler) sau app.post('/ruta', handler).

Rutarea in Express este organizata secvential in server.js: mai intai sunt definite middleware-urile globale, apoi rutele HTML care servesc paginile, urmate de rutele API grupate pe domenii functionale (autentificare, profil utilizator, jurnal alimentar, forum, chat, administrare). Fiecare ruta de API urmeaza conventia REST: metoda HTTP exprima operatiunea (GET pentru citire, POST pentru creare, PUT pentru actualizare, DELETE pentru stergere), URL-ul exprima resursa vizata, iar corpul cererii sau parametrii de query contin datele suplimentare necesare.

Un aspect important al implementarii este gestionarea erorilor: fiecare handler asincron este inconjurat de un bloc try/catch care prinde erorile neастептate, le logeaza in consola cu un prefix descriptiv si returneaza un raspuns HTTP 500 cu un mesaj generic catre client in modul de productie, respectiv mesajul complet al erorii in modul de dezvoltare, pentru a facilita depanarea.

**Pachetele npm utilizate si justificarea alegerii lor**

Ecosistemul npm ofera o biblioteca vasta de pachete pentru aproape orice functionalitate. Pentru VitalisAI au fost selectate pachete mature, cu mentenanta activa si cu o comunitate larga, pentru a minimiza riscul de vulnerabilitati nerezolvate sau de abandonment.

Pachetul jsonwebtoken v9 implementeaza standardul JWT (RFC 7519) si ofera functiile jwt.sign() pentru crearea token-urilor si jwt.verify() pentru verificarea si decodarea lor. A fost ales datorita adoptiei sale universale in ecosistemul Node.js si auditurilor de securitate regulate ale codului sursa.

Pachetul bcryptjs v3 implementeaza algoritmul de hash bcrypt, proiectat specific pentru hash-uirea parolelor. Spre deosebire de algoritmii de hash general-purpose precum SHA-256, bcrypt este intentionat incet si computationally expensive, datorita unui parametru de cost configurabil. La cost factor 12, o singura operatiune de hash dureaza aproximativ 300 de milisecunde pe hardware modern, ceea ce inseamna ca un atacator care a obtinut baza de date cu hash-uri poate testa cel mult cateva mii de parole pe secunda, in loc de miliarde. Pachetul a fost ales in varianta bcryptjs (implementare pura JavaScript) in locul bcrypt (cu extensie nativa C++) pentru compatibilitate mai buna cross-platform si eliminarea dependentelor de compilatoare native.

Pachetul pg v8, cunoscut ca node-postgres, este clientul oficial PostgreSQL pentru Node.js si cel mai utilizat in ecosistem. Suporta conexiuni SSL, pool de conexiuni, interogari parametrizate si notificari asincrone. Fisierul db.js configureaza pool-ul cu maximum 10 conexiuni simultane, un timeout de 5 secunde pentru obtinerea unei conexiuni libere si un timeout de 30 de secunde pentru inchiderea conexiunilor inactive, parametri adecvati pentru o aplicatie web de dimensiunea VitalisAI.

Pachetul express-validator v7 ofera un set de validatori si sanitizatori integratabili in lantul de middleware al Express. Fiecare camp al cererii poate fi validat cu reguli precum isEmail(), isLength(), isFloat(), isIn() si sanitizat cu trim(), normalizeEmail() sau customSanitizer(). Rezultatele validarii sunt colectate cu validationResult(req) si verificate inainte de orice procesare a datelor, asigurand ca logica de business nu primeste niciodata date malformate sau out-of-range.

Pachetul helmet v8 configureaza automat 15 headere HTTP de securitate prin middleware-ul helmet() aplicat global pe toate cererile. Cel mai important este Content-Security-Policy (CSP), care specifica explicit sursele de la care pot fi incarcate scripturi, stiluri, fonturi si imagini. In VitalisAI, CSP este configurata sa permita scripturi si stiluri din acelasi origin ('self') si din CDN-ul jsDelivr pentru bibliotecile externe, fonturi din Google Fonts si date URL pentru imagini encodate. Orice alta sursa este blocata automat de browser, prevenind injectia de scripturi malitioase chiar si in cazul unui atac XSS partial reusit. Alte headere configurate de helmet includ X-Frame-Options care previne incarcarea aplicatiei in iframe-uri (anti-clickjacking), X-Content-Type-Options care previne type sniffing-ul, si Referrer-Policy care limiteaza informatiile trimise la navigarea catre alte domenii.

Pachetul express-rate-limit v8 este aplicat pe doua seturi de rute cu parametri diferiti. Pe rutele de autentificare /api/auth/register si /api/auth/login, limita este de maximum 10 cereri per adresa IP in orice fereastra de 15 minute. Aceasta limita este suficient de permisiva pentru utilizarea legitima, un utilizator normal nu va incerca sa se autentifice de 10 ori in 15 minute, dar suficient de restrictiva pentru a face atacurile de brute-force si credential stuffing ineficiente din punct de vedere al timpului. Pe ruta asistentului AI /api/ai/chat, limita este de maximum 15 cereri per minut, protejand bugetul API-ului extern impotriva unui utilizator care ar incerca sa trimita cereri in bucla.

Pachetul sanitize-html v2 curata textul liber furnizat de utilizatori, eliminand toate tag-urile HTML inainte ca datele sa fie stocate in baza de date. Functia curataText() definita in server.js proceseaza orice valoare string prin sanitize-html cu o configuratie care nu permite niciun tag si niciun atribut HTML, reducand rezultatul la text pur. Aceasta masura previne atacurile XSS la sursa: chiar daca un utilizator introduce cod HTML malitios intr-un camp text, acesta este eliminat complet inainte de stocare si nu va fi afisat niciodata altor utilizatori.

Pachetul multer v2 gestioneaza upload-ul de fisiere multipart/form-data. Este configurat cu stocare pe disk, limite de dimensiune si un filtru care verifica atat extensia cat si tipul MIME al fisierului, prevenind upload-ul de fisiere executabile mascate cu extensii permise.

Pachetul cors v2 configureaza politica Cross-Origin Resource Sharing, permitand cererile din orice origine in modul de dezvoltare si exclusiv din domeniul de productie vitalisai.ro in modul production. Pachetul dotenv v17 incarca variabilele de mediu din fisierul .env in process.env la pornirea serverului, permitand configurarea separata a credentialelor pentru fiecare mediu fara a le hardcoda in codul sursa.

### 2.3.3 Baza de date

PostgreSQL a fost ales ca sistem de gestiune a bazelor de date, o alegere sustinuta de tendintele recente din industrie: conform StackOverflow Developer Survey 2024, PostgreSQL a depasit MySQL, fiind utilizat de peste 45% dintre dezvoltatori. Avantajele concrete care au contat pentru VitalisAI sunt full-text search nativ cu dictionar pentru limba romana (folosit in modulul de forum), suportul pentru coloane generate (folosit pentru calculul automat al BMI) si suportul DDL tranzactional care protejeaza integritatea schemei la migrari.

Accesul la baza de date se face printr-un pool de conexiuni configurat in fisierul db.js. Pool-ul mentine un set de conexiuni deschise si le reutilizeaza, eliminand latenta crearii unei noi conexiuni TCP la fiecare cerere HTTP. Este configurat cu maximum 10 conexiuni simultane, timeout de 5 secunde pentru obtinerea unei conexiuni libere si idle timeout de 30 de secunde. Configuratia SSL este conditionata de variabila DB_SSL, permitand acelasi cod sa functioneze atat local cat si in cloud.

Schema bazei de date, definita in database/data_base.sql, este organizata in 12 blocuri logice care acopera utilizatorii si autentificarea, jurnalul zilnic, nutritia, obiectivele, modulul medical, forumul, realizarile, notificarile, consultatiile AI, integrarile externe, auditul si chat-ul. Fisierul este idempotent, putand fi executat de mai multe ori fara erori. Doua caracteristici tehnice merita mentionate: functia trigger fn_set_updated_at() actualizeaza automat campul updated_at la orice modificare a unui rand, iar coloana bmi din physical_profiles este o coloana generata de PostgreSQL, calculata automat din greutate si inaltime fara niciun calcul in codul aplicatiei:

```sql
bmi DECIMAL(4,1) GENERATED ALWAYS AS (
    CASE WHEN height_cm > 0
        THEN ROUND((weight_kg / POWER(height_cm/100.0, 2))::NUMERIC, 1)
        ELSE NULL END
) STORED
```

Schema include si indecsi expliciti pe coloanele folosite frecvent in filtrari: idx_users_email pentru autentificare, idx_food_entries_user_date pentru incarcarea jurnalului zilnic si un index GIN pe coloana name din foods pentru full-text search in baza de alimente.

---

# Capitolul 3 - Implementare si functionalitati

## 3.1 Prezentare generala

VitalisAI este o aplicatie web multi-pagina cu 13 pagini functionale, fiecare accesibila printr-o ruta dedicata servita de Express.js. Aplicatia implementeaza un sistem de roluri cu doua niveluri principale: utilizator standard, avand rolul USER, si administrator, avand rolul ADMIN. Sistemul de autentificare este bazat pe token-uri JWT cu o durata de valabilitate configurabila prin variabila de mediu JWT_EXPIRES_IN, setata implicit la 7 zile. Tokenul este stocat in localStorage de catre client si transmis la fiecare cerere catre rutele protejate prin header-ul Authorization de tip Bearer.

Pagina principala, accesibila la ruta /, reprezinta landing page-ul platformei si este singura pagina publica vizibila fara autentificare, impreuna cu paginile de autentificare si inregistrare. Pagina /panou reprezinta dashboard-ul personal al utilizatorului, oferind o vedere de ansamblu asupra activitatii recente. Paginile /profil si /cont permit gestionarea datelor fizice si respectiv a setarilor contului. Jurnalul alimentar este accesibil la ruta /jurnal-alimentar, activitatea fizica la /activitate-fizica si obiectivele la /obiective. Componentele sociale ale platformei sunt accesibile la /forum pentru forumul comunitar si /mesaje pentru sistemul de chat. Asistentul AI este disponibil la /asistent-ai, iar platforma medicala la /platforma-medicala. Panoul de administrare, disponibil la /administrare, este accesibil exclusiv utilizatorilor cu rolul ADMIN, accesul oricarui alt utilizator la aceasta ruta generand un raspuns HTTP 403.

## 3.2 Functionalitatile utilizatorului standard

Procesul de inregistrare al unui utilizator nou incepe cu completarea formularului de pe pagina /inregistrare. Utilizatorul furnizeaza numele complet, adresa de email si o parola care trebuie sa respecte cerintele minime de complexitate: minimum 8 caractere, cel putin o litera majuscula si cel putin o cifra. Aceste cerinte sunt validate atat pe client, prin JavaScript inline, cat si pe server, prin express-validator, inainte ca datele sa fie procesate. Optional, in acelasi pas, utilizatorul poate introduce datele fizice initiale: inaltimea, greutatea, varsta si sexul. La finalizarea cu succes a inregistrarii, serverul emite un token JWT si utilizatorul este autentificat automat, fara a fi necesar un pas suplimentar de autentificare. La autentificarile ulterioare, procesul implica trimiterea emailului si parolei, verificarea hash-ului stocat cu bcrypt si emiterea unui nou token JWT in caz de succes.

Jurnalul alimentar reprezinta modulul central al aplicatiei. Utilizatorul poate inregistra mesele zilnice impartite in patru categorii: mic dejun, pranz, cina si gustare. Pentru fiecare aliment introdus, poate specifica denumirea, cantitatea, unitatea de masura si valorile nutritionale, respectiv caloriile, proteinele, carbohidratii si grasimile. Aplicatia calculeaza automat totalurile zilnice si le compara cu obiectivul caloric personalizat, calculat pe baza datelor fizice ale utilizatorului. Intrarea poate fi editata sau stearsa ulterior, iar utilizatorul poate vizualiza statistici despre evolutia consumului caloric pe o perioada de pana la 90 de zile in urma.

Profilul fizic al utilizatorului poate fi completat si actualizat oricand de pe pagina /profil. Datele gestionate includ inaltimea in centimetri, greutatea in kilograme, varsta, genul, nivelul de activitate fizica si obiectivul de sanatate. Pe baza acestor date, baza de date calculeaza automat indicele de masa corporala, care este afișat in interfata fara niciun calcul suplimentar in codul aplicatiei. Nivelul de activitate poate fi setat intr-una dintre cele cinci categorii predefinite: sedentar, usor activ, moderat, activ si foarte activ, iar obiectivul de sanatate poate fi slabire, mentinere, masa musculara sau sanatate generala.

Modulul de activitate fizica permite logarea sesiunilor de exercitii cu informatii despre tipul de activitate, durata, numarul de pasi si caloriile arse. Datele sunt organizate cronologic si pot fi filtrate pe intervale de date pentru o vizualizare facilitata a progresului in timp.

Modulul de obiective si progres permite utilizatorului sa seteze tinte personale si sa urmareasca evolutia indicatorilor cheie, inclusiv greutatea si consumul caloric zilnic, sub forma unor grafice de evolutie in timp.

Forumul comunitar este un spatiu de interactiune in care utilizatorii pot crea postari in categorii predefinite, pot adauga comentarii la postarile altora, pot aprecia postarile prin sistemul de like-uri si pot cauta continut prin intermediul unui motor de cautare full-text. O optiune speciala permite postarea anonima pentru utilizatorii care doresc sa discute subiecte sensibile fara a-si dezvalui identitatea. Postarile pot include fisiere atasate, cu suport pentru imagini, documente si fisiere video.

Modulul de chat pune la dispozitia utilizatorilor atat conversatii directe (mesaje private intre doi utilizatori), cat si conversatii de grup cu membri multipli. Sistemul permite cautarea utilizatorilor activi de pe platforma pentru initierea de conversatii noi si afiseaza contorul de mesaje necitite pentru fiecare conversatie.

Asistentul AI ofera o interfata de chat cu un model de limbaj integrat prin API extern. Pentru a preveni abuzul si a gestiona costurile asociate, sistemul aplica o limita zilnica de 40 de mesaje per utilizator, resetata automat la miezul noptii, si o limita de rata de 15 mesaje pe minut. Contorul de utilizare este stocat in memorie pe server.

Modulul de sanatate, accesibil la /platforma-medicala, ofera utilizatorului un spatiu dedicat gestionarii informatiilor medicale personale. Prin intermediul acestuia, utilizatorul poate inregistra programari la medici sau nutritionisti, poate tine un jurnal al consultatiilor anterioare si poate urmari evolutia valorilor de sanatate in timp.

Setarile contului, accesibile la /cont, permit utilizatorului sa isi schimbe numele afisat si parola. Schimbarea parolei impune confirmarea parolei curente inainte de procesarea noii parole, o masura de securitate standard care previne modificarile neautorizate in cazul in care sesiunea este compromisa.

## 3.3 Functionalitatile administratorului

Panoul de administrare este accesibil exclusiv utilizatorilor cu rolul ADMIN si este protejat prin doua straturi de middleware: autentificat(), care verifica prezenta si valabilitatea token-ului JWT, si esteAdmin(), care verifica ca rolul utilizatorului autentificat este intr-adevar ADMIN. Orice tentativa de acces din partea unui utilizator cu alt rol genereaza un raspuns HTTP 403.

In cadrul panoului de administrare, administratorul are acces la lista completa a utilizatorilor inregistrati pe platforma, impreuna cu toate datele de profil, inclusiv datele fizice, nivelul de activitate, obiectivul de sanatate, data inregistrarii si data ultimei autentificari. Aceasta lista este ordonata descrescator dupa data inregistrarii, astfel incat conturile noi sunt vizibile imediat.

O sectiune de statistici globale ofera o vedere de ansamblu asupra activitatii platformei, afisand numarul total de utilizatori, numarul de utilizatori activi in acel moment, numarul de conturi noi create in ultimele 24 de ore si numarul de conturi noi din ultima saptamana. Aceste statistici sunt calculate live, direct din baza de date, la fiecare accesare a panoului.

Administratorul poate activa sau dezactiva orice cont de utilizator printr-o actiune simpla de comutare (toggle). Un cont dezactivat nu mai poate fi folosit pentru autentificare: serverul verifica campul is_active inainte de a emite un token JWT si returneaza un raspuns HTTP 403 pentru conturile inactive. Sistemul include o protectie care previne dezactivarea propriului cont de catre administrator, pentru a evita blocarea accidentala. Toate actiunile administrative, inclusiv activarile si dezactivarile de conturi, sunt inregistrate automat in tabelul audit_logs, asigurand trasabilitatea completa a modificarilor efectuate.

## 3.4 Detalii tehnice

### 3.4.1 Sistemul de autentificare

Autentificarea in VitalisAI este implementata prin token-uri JWT (JSON Web Token), conform standardului deschis RFC 7519 pentru transmiterea sigura de informatii intre parti ca obiecte JSON semnate. Un token JWT este format din trei parti codificate in Base64Url si separate prin puncte: header-ul, care contine tipul tokenului si algoritmul de semnare (HS256), payload-ul, care contine informatiile (claims) despre utilizator, si semnatura, care garanteaza integritatea tokenului.

Aceasta functionalitate permite crearea unui cont nou si autentificarea automata la finalizarea inregistrarii. Implementarea se realizeaza prin validarea datelor de intrare cu express-validator, hash-uirea parolei cu bcrypt la un cost factor de 12, inserarea utilizatorului in baza de date si emiterea unui token JWT, dupa care utilizatorul este considerat autentificat. Codul sursa al acestei functionalitati este prezentat mai jos:

```javascript
// hash parola (cost factor 12 - aproximativ 300ms pe hardware modern)
const parolaHash = await bcrypt.hash(password, 12);

const { rows } = await db.query(
    `INSERT INTO users (full_name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, full_name, email, role`,
    [fullName, email, parolaHash]
);

const token = semneazaToken(rows[0]);
res.status(201).json({ succes: true, token, utilizator: rows[0] });
```

Functia semneazaToken() creeaza token-ul JWT cu payload-ul care contine id-ul, emailul si rolul utilizatorului si il semneaza cu secretul din variabila de mediu JWT_SECRET. Durata de valabilitate este configurabila prin variabila JWT_EXPIRES_IN:

```javascript
function semneazaToken(utilizator) {
    return jwt.sign(
        { id: utilizator.id, email: utilizator.email, role: utilizator.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
}
```

Middleware-ul autentificat() protejeaza rutele sensibile prin extragerea token-ului din header-ul Authorization, verificarea semnaturii cu jwt.verify() si plasarea datelor utilizatorului decodate pe obiectul req.utilizator pentru a fi folosite in handler-ul propriu-zis. Daca tokenul lipseste, este malformat sau a expirat, cererea este respinsa cu un raspuns HTTP 401:

```javascript
function autentificat(req, res, next) {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer '))
        return res.status(401).json({ eroare: 'Token lipsa.' });
    try {
        req.utilizator = jwt.verify(auth.split(' ')[1], process.env.JWT_SECRET);
        next();
    } catch {
        res.status(401).json({ eroare: 'Token invalid sau expirat.' });
    }
}
```

Protectia anti-brute-force este asigurata prin express-rate-limit aplicat pe rutele de autentificare: maxim 10 incercari per adresa IP in orice fereastra de 15 minute. Depasirea acestei limite genereaza un raspuns HTTP 429 cu un mesaj informativ.

### 3.4.2 Calculul caloric personalizat

Aceasta functionalitate permite determinarea necesarului caloric zilnic specific fiecarui utilizator, in loc de a folosi o valoare generica. Implementarea se realizeaza prin formula Mifflin-St Jeor, publicata in 1990 in The American Journal of Clinical Nutrition, pentru calculul ratei metabolice bazale (BMR), multiplicata cu factorul de activitate corespunzator pentru a obtine necesarul energetic total zilnic (TDEE), ajustat ulterior in functie de obiectivul declarat al utilizatorului. Formula Mifflin-St Jeor este recomandata de Academia Americana de Nutritie si Dietetica si are o precizie de aproximativ plus/minus 10% fata de valorile masurate prin calorimetrie indirecta, facand-o cea mai precisa formula de estimare a metabolismului bazal disponibila pentru utilizare practica.

Formula difera in functie de gen: pentru persoanele de gen masculin, BMR se calculeaza ca 10 inmultit cu greutatea in kilograme, plus 6,25 inmultit cu inaltimea in centimetri, minus 5 inmultit cu varsta in ani, plus 5. Pentru persoanele de gen feminin, formula este aceeasi dar cu constanta finala -161 in loc de +5. TDEE-ul se obtine inmultind BMR-ul cu un factor de activitate care variaza de la 1,2 pentru persoanele sedentare pana la 1,9 pentru persoanele foarte active. In final, tinta calorica este ajustata in functie de obiectivul declarat: un deficit de 500 de kilocalorii pe zi pentru slabire (corespunzator pierderii a aproximativ 0,5 kilograme pe saptamana), zero pentru mentinere, un surplus de 300 de kilocalorii pentru cresterea masei musculare si zero pentru sanatate generala. Tinta minima este limitata la 1200 de kilocalorii pe zi pentru a preveni deficitele calorice periculoase:

```javascript
const bmr = p.gender === 'masculin'
    ? 10 * p.weight_kg + 6.25 * p.height_cm - 5 * p.age + 5
    : 10 * p.weight_kg + 6.25 * p.height_cm - 5 * p.age - 161;

const factorActivitate = {
    sedentar: 1.2, usor_activ: 1.375,
    moderat: 1.55, activ: 1.725, foarte_activ: 1.9
};
const tdee = bmr * (factorActivitate[p.activity_level] || 1.2);

const ajustObiectiv = {
    slabire: -500,
    mentinere: 0,
    masa_musculara: +300,
    sanatate_generala: 0
};
const targetCal = Math.max(1200, Math.round(tdee + (ajustObiectiv[p.goal] || 0)));
```

Pe baza tintei calorice totale, obiectivele pentru macronutrienti sunt calculate folosind distributia recomandata de 25% proteine, 50% carbohidrati si 25% grasimi, aplicand valorile calorice standard: 1 gram de proteina si 1 gram de carbohidrat furnizeaza fiecare 4 kilocalorii, in timp ce 1 gram de grasime furnizeaza 9 kilocalorii:

```javascript
goal = {
    calories: targetCal,
    protein:  Math.round(targetCal * 0.25 / 4),
    carbs:    Math.round(targetCal * 0.50 / 4),
    fat:      Math.round(targetCal * 0.25 / 9),
};
```

### 3.4.3 Modulul de forum cu full-text search

Aceasta functionalitate permite utilizatorilor sa caute in continutul postarilor de forum in mod eficient, fara a necesita iterarea manuala prin toate inregistrarile. Implementarea se realizeaza prin mecanismul de full-text search nativ al PostgreSQL, bazat pe tipurile tsvector si tsquery, cu dictionarul pentru limba romana care asigura lemmatizarea corecta a cuvintelor romanesti. Aceasta abordare este superioara cautarii prin operatorul LIKE, deoarece suporta stemming (reducerea cuvintelor la radacina lor), ignorarea cuvintelor comune (stop words) si interogari complexe cu operatori logici, totul beneficiind de suportul indexarii pentru performanta optima.

Atunci cand utilizatorul introduce un termen de cautare, acesta este integrat dinamic in interogarea SQL de listare a postarilor:

```javascript
if (q) {
    params.push(q);
    whereClauses.push(
        `to_tsvector('romanian', fp.title || ' ' || fp.content)
         @@ plainto_tsquery('romanian', $${params.length})`
    );
}
```

Interogarea completa de listare a postarilor combina filtrarea pe categorie, cautarea full-text, imbinarile cu tabelele de categorii si utilizatori si verificarea starii de apreciere a postarilor de catre utilizatorul curent, printr-un subquery corelat:

```sql
SELECT fp.id, fp.title, fp.content, fp.created_at, fp.likes_count,
       fp.comments_count, fc.name AS category_name,
       u.full_name AS author_name, fp.is_anonymous, fp.attachments,
       EXISTS(
           SELECT 1 FROM forum_likes fl
           WHERE fl.post_id = fp.id AND fl.user_id = $1
       ) AS liked_by_me
FROM forum_posts fp
LEFT JOIN forum_categories fc ON fc.id = fp.category_id
LEFT JOIN users u ON u.id = fp.user_id
WHERE fp.status = 'ACTIV'
ORDER BY fp.created_at DESC
LIMIT $2 OFFSET $3
```

Rezultatele sunt paginate cu un maxim configurabil de 50 de postari pe pagina si suporta offset pentru navigare intre pagini, asigurand performanta acceptabila indiferent de numarul total de postari din baza de date.

### 3.4.4 Sistemul de audit

Aceasta functionalitate permite trasabilitatea completa a actiunilor efectuate in platforma, esentiala pentru securitate, conformitate GDPR si diagnosticarea problemelor. Implementarea se realizeaza prin helper-ul logAudit(), o functie asicrona care scrie in tabelul audit_logs dupa orice operatiune care modifica date de utilizator sau date de cont. Fiecare inregistrare de audit capteaza: id-ul utilizatorului care a efectuat actiunea, tipul actiunii, resursa afectata, id-ul resursei, adresa IP a solicitantului, user-agent-ul browserului si detalii optionale in format JSON pentru context suplimentar:

```javascript
async function logAudit({ userId, action, resource, resourceId, ip, userAgent, details }) {
    try {
        await db.query(
            `INSERT INTO audit_logs
               (user_id, action, resource, resource_id, ip_address, user_agent, details)
             VALUES ($1,$2,$3,$4,$5,$6,$7)`,
            [userId||null, action, resource||null, resourceId||null,
             ip||null, userAgent||null, details ? JSON.stringify(details) : null]
        );
    } catch (err) {
        console.error('[AUDIT] Nu s-a putut scrie log:', err.message);
    }
}
```

Eroarea de scriere a log-ului este prinsa si logata in consola, dar nu se propaga catre apelant, pentru a evita ca o eroare in sistemul de audit sa afecteze operatiunile principale ale aplicatiei. Actiunile auditate includ: REGISTER la crearea unui cont nou, LOGIN la fiecare autentificare reusita, UPDATE_PROFILE si UPDATE_ACCOUNT la modificarea datelor personale, CHANGE_PASSWORD la schimbarea parolei, ACTIVATE_USER si DEACTIVATE_USER la actiunile administrative asupra conturilor, si FORUM_POST_CREATE si FORUM_POST_DELETE pentru operatiunile pe forum.

### 3.4.5 Upload si validarea fisierelor

Aceasta functionalitate permite atasarea de fisiere la postarile de forum, imbogatind interactiunile din comunitate cu suport pentru imagini, documente si videoclipuri. Implementarea se realizeaza prin biblioteca multer, configurata cu stocare pe disk si un filtru de securitate dublu care verifica atat extensia fisierului cat si tipul MIME declarat, prevenind incarcarea fisierelor potential periculoase mascate cu extensii acceptate.

```javascript
const ALLOWED_TYPES = /jpeg|jpg|png|gif|webp|pdf|doc|docx|txt|mp4|mov/;
const forumUpload = multer({
    storage: forumStorage,
    limits: { fileSize: 10 * 1024 * 1024, files: 5 },
    fileFilter: (_req, file, cb) => {
        const ext  = path.extname(file.originalname).toLowerCase().slice(1);
        const mime = file.mimetype;
        if (ALLOWED_TYPES.test(ext) && ALLOWED_TYPES.test(mime))
            return cb(null, true);
        cb(new Error('Tip de fisier nepermis.'));
    }
});
```

Limita este setata la maximum 10 megabytes per fisier si maximum 5 fisiere per postare. Fisierele acceptate includ imagini in formatele JPEG, PNG, GIF si WebP, documente in formatele PDF, DOC, DOCX si TXT si videoclipuri in formatele MP4 si MOV. Fiecare fisier incarcat primeste un nume unic generat din timestamp-ul curent si o secventa aleatoare, prevenind coliziunile de nume si evitand expunerea numelor originale ale fisierelor in URL-urile publice.

### 3.4.6 Modulul de asistent AI

Din perspectiva utilizatorului, asistentul AI functioneaza ca un consultant personal de nutritie si sanatate disponibil oricand direct in platforma. Dupa ce isi completeaza profilul fizic, utilizatorul poate deschide pagina asistentului si poate incepe o conversatie in limba romana, exact ca intr-o aplicatie de mesagerie. Poate intreba, de exemplu, cat ar trebui sa manance intr-o zi pentru a slabi, ce alimente sunt bogate in proteine, cum ar arata un plan de mese pentru o saptamana sau ce exercitii sunt potrivite pentru nivelul sau de activitate. Asistentul raspunde tinand cont de datele fizice ale utilizatorului, asa ca doua persoane cu obiective diferite vor primi recomandari diferite, adaptate situatiei lor concrete. Conversatia este continua: asistentul isi aminteste ce s-a discutat anterior in aceeasi sesiune, astfel incat utilizatorul poate rafina intrebarile sau poate cere detalii suplimentare fara a repeta contextul. Un contor vizibil in interfata afiseaza cate mesaje mai are disponibile in ziua respectiva din limita de 40, iar la epuizarea acestora primeste un mesaj care il informeaza ca poate reveni a doua zi.

Asistentul AI este accesibil la ruta /asistent-ai si ofera o interfata de conversatie prin care utilizatorul poate solicita sfaturi nutritionale, planuri de masa sau calcule calorice, primind raspunsuri personalizate in limba romana. Integrarea se face prin API-ul OpenAI Chat Completions, folosind modelul gpt-4o-mini, ales in locul unui model propriu datorita calitatii ridicate a raspunsurilor, costului redus per token si cunostintelor sale extinse despre nutritie si sanatate fara necesitatea unui pas de fine-tuning.

Endpoint-ul POST /api/ai/chat este protejat prin trei straturi aplicate in cascada: autentificare JWT, rate limiting de 15 cereri per IP pe minut si validarea mesajului cu express-validator. In absenta variabilei OPENAI_API_KEY, serverul returneaza fallback: true, iar frontend-ul trece automat la un mod local cu raspunsuri predefinite, fara a expune eroarea utilizatorului.

Limitarea abuzului este dubla: rata per IP si o limita zilnica de 40 de mesaje per utilizator autentificat, implementata printr-un Map in-memory cu chei de forma userId:YYYY-MM-DD. Cheia se schimba automat la miezul noptii, resetand contorul fara nicio actiune explicita. Numarul de mesaje ramase este returnat in fiecare raspuns prin campul remaining si afisat vizibil in interfata.

Comportamentul asistentului este definit printr-un system prompt fix care stabileste domeniul (nutritie, fitness, sanatate), limba de raspuns (romana), stilul (clar si concis) si limitarea etica esentiala: asistentul nu ofera diagnostice medicale si redirectioneaza utilizatorul catre un specialist cand intrebarea depaseste sfera sa de competenta. Datele de profil ale utilizatorului (varsta, greutate, inaltime, obiectiv, nivel de activitate) sunt injectate optional in context la fiecare cerere, permitand modelului sa personalizeze raspunsurile fara a necesita intrebari suplimentare.

Pentru a sustine conversatii coerente multi-turn, frontend-ul trimite ultimele 12 mesaje din istoric la fiecare cerere noua. Apelul catre OpenAI foloseste temperatura 0.6 si limita de 600 de tokeni pentru raspuns, cu un AbortController de 30 de secunde care previne blocarea in cazul unui timeout. La fiecare raspuns reusit, actiunea este inregistrata in audit_logs cu modelul utilizat si numarul de tokeni consumati, pentru monitorizarea costurilor.

### 3.4.7 Modulul de sanatate si programari medicale

Modulul de sanatate reprezinta componenta platformei dedicata gestionarii informatiilor medicale ale utilizatorului si interactiunii cu specialistii din domeniu, in special medici si nutritionisti. Acesta este accesibil la ruta /platforma-medicala si grupeaza trei tipuri de date: programari, semne vitale si istoricul medical.

Din perspectiva utilizatorului, modulul functioneaza ca un dosar medical digital. Utilizatorul poate inregistra o programare noua la un specialist prin specificarea datei si orei, tipului de consultatie si unor note optionale. O programare poate avea unul dintre urmatoarele statusuri: PENDING (in asteptare), CONFIRMED (confirmata), COMPLETED (finalizata) sau CANCELLED (anulata). Utilizatorul poate anula oricand o programare existenta, actiunea actualizand statusul corespunzator in baza de date. Toate programarile sunt afisate cronologic, cu cele mai recente primele, astfel incat utilizatorul are mereu o vedere clara asupra urmatoarelor consultatii planificate.

Sectiunea de semne vitale permite inregistrarea valorilor masurate periodic, precum tensiunea arteriala, pulsul, glicemia, saturatia de oxigen sau temperatura corporala. Fiecare inregistrare contine data masuratoriisi valorile specifice, pastrate in coloane dedicate ale tabelului de vitale. Evolutia acestor valori in timp constituie o sursa de informatie valoroasa atat pentru utilizator, cat si pentru specialistul cu care acesta se consulta.

Istoricul medical pastreaza o cronologie a consultatiilor, diagnosticelor si tratamentelor anterioare. Fiecare intrare contine data, tipul evenimentului (consultatie, diagnostic, tratament, analize sau alt eveniment), titlul, detalii despre medic, tratament aplicat si note suplimentare. Aceste date sunt serializate in campul description ca obiect JSON si deserializate la citire, permitand o structura flexibila fara a necesita coloane separate pentru fiecare camp optional.

La nivel de API, modulul expune endpoint-uri REST grupate pe trei resurse, toate protejate prin middleware-ul autentificat(): GET si POST /api/medical/records pentru lista si crearea intrarilor din istoricul medical, PUT si DELETE /api/medical/records/:id pentru editarea si stergerea, GET si POST /api/medical/vitals pentru semnele vitale si gestionarea lor individuala, respectiv GET, POST si PUT /api/medical/appointments/:id/cancel pentru programari. Tabelul appointments din baza de date stocheaza fiecare programare cu referinta la utilizator, data, tipul, statusul si notele asociate. Triggerul trg_appt_upd mentine automat coloana updated_at sincronizata la fiecare modificare, la fel ca in restul tabelelor critice ale aplicatiei. Toate operatiile de creare, modificare si stergere sunt inregistrate in audit_logs prin apelul logAudit(), asigurand trasabilitatea completa a actiunilor utilizatorului.

---

# Capitolul 4 - Concluzii si directii viitoare

## 4.1 Ce face aplicatia VitalisAI

VitalisAI este o platforma web dedicata monitorizarii sanatatii si nutritiei, dezvoltata integral in limba romana, care ofera intr-un singur loc toate instrumentele necesare adoptarii unui stil de viata sanatos. Modulul central este jurnalul alimentar, care inregistreaza mesele zilnice si calculeaza automat aportul caloric si macronutrientii, comparandu-le cu un obiectiv personalizat determinat prin formula Mifflin-St Jeor pe baza datelor fizice ale utilizatorului. Alaturate acestuia, modulul de activitate fizica si cel de obiective permit inregistrarea exercitiilor si urmarirea progresului in timp.

Platforma include si o componenta sociala formata din doua module: un forum comunitar cu cautare full-text in limba romana, postare anonima si suport pentru fisiere atasate, si un sistem de mesagerie care suporta atat conversatii private cat si de grup. Asistentul AI integrat, bazat pe un model de limbaj de mari dimensiuni, ofera sfaturi nutritionale personalizate direct in platforma, in limba romana, fara necesitatea unui cont extern. Panoul de administrare, rezervat utilizatorilor cu rol de administrator, permite gestionarea conturilor si monitorizarea statisticilor de utilizare in timp real.

Din perspectiva tehnica, aplicatia este construita pe Node.js, Express si PostgreSQL, expune peste 30 de endpoint-uri REST si implementeaza un set complet de masuri de securitate, incluzand autentificare JWT, hash bcrypt, rate limiting, sanitizare a inputurilor si headere HTTP de securitate.

## 4.2 Rezultatele obtinute si gradul de atingere a obiectivelor

Toate obiectivele propuse au fost atinse integral. Platforma este functionala, cu 13 pagini si fluxuri complete de utilizare, autentificare securizata, calcul caloric personalizat, forum cu full-text search, chat, asistent AI si panou de administrare. Securitatea a fost tratata ca o dimensiune transversala, prezenta in toate fluxurile, nu doar in cele considerate critice, respectand bunele practici din lista OWASP Top 10. Interfata, mesajele de eroare, raspunsurile API si codul sursa folosesc exclusiv limba romana, asigurand o experienta autentica pentru utilizatorul roman.

## 4.3 Impactul si utilitatea aplicatiei

VitalisAI adreseaza o nevoie reala si neacoperita pe piata romaneasca. In contextul in care Romania inregistreaza una dintre cele mai ridicate rate de obezitate din Europa si in care aproape 70% dintre romani utilizeaza deja instrumente digitale pentru monitorizarea sanatatii, existenta unei platforme complete, gratuite si in limba romana reprezinta o valoare adaugata clara. Spre deosebire de solutiile internationale precum MyFitnessPal sau Cronometer, VitalisAI combina urmarirea nutritionala cu functionalitati comunitare si asistenta AI integrata, oferind un punct unic de acces pentru nevoile de wellness ale utilizatorului roman.

## 4.4 Directii viitoare

Pe termen scurt, prioritatea principala este integrarea cu o baza de date de alimente structurate, precum OpenFoodFacts API, care ar permite auto-completarea valorilor nutritionale si eliminarea introducerii manuale. Scanarea codurilor de bare prin camera dispozitivului si notificarile push pentru mementouri de hidratare si mese ar imbunatati semnificativ experienta zilnica.

Pe termen mediu, activarea platformei medicale cu consultii online si integrarea cu dispozitive wearable precum Google Fit sau Fitbit ar creste substantial valoarea platformei. Din perspectiva tehnica, migrarea token-urilor JWT in cookie-uri httpOnly, persistarea contorizatorilor AI in baza de date si adaugarea unui set de teste automate sunt imbunatatiri concrete care ar creste robustezia si securitatea sistemului.

---

# Bibliografie

**Sanatate publica — Romania, obezitate, sedentarism:**

[1] World Health Organization. (2024). Obesity and Overweight — Fact Sheet. WHO. https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight

[2] OECD / European Commission. (2023). Romania: Country Health Profile 2023. State of Health in the EU. OECD Publishing. https://health.ec.europa.eu/system/files/2023-12/2023_chp_ro_english.pdf

[3] WHO Regional Office for Europe. (2022). WHO European Regional Obesity Report 2022. WHO/Europe, Copenhagen. https://iris.who.int/handle/10665/353747

[4] WHO/Europe. (2021). Physical Activity Factsheet — Romania 2021. WHO Europe. https://www.who.int/europe/publications/m/item/physical-activity-factsheet-romania-2021

[5] Institutul National de Sanatate Publica (INSP). (2022). Analiza de situatie: Campania nationala a informarii despre efectele activitatii fizice 2022. CNEPSS. https://insp.gov.ro/download/cnepss/stare-de-sanatate/determinantii_starii_de_sanatate/activitate_fizica/ANALIZA-DE-SITUATIE-AF-2022.pdf

[6] Institutul National de Sanatate Publica (INSP). (2023). Informare privind evaluarea starii de nutritie a copiilor din ciclul primar — Studiul COSI. INSP Romania. https://insp.gov.ro/2023/05/05/informare-studiul-cosi/

[7] Ministerul Sanatatii Romania. (2023). Strategia Nationala de Sanatate 2023-2030: Pentru sanatate, impreuna. Aprobata prin HG nr. 1004/2023. https://ms.ro/media/documents/Anexa_1_-_SNS.pdf

[8] Eurostat. (2021). Overweight and obesity — BMI statistics. Statistics Explained, European Commission. https://ec.europa.eu/eurostat/statistics-explained/index.php/Overweight_and_obesity_-_BMI_statistics

**Piata aplicatiilor de sanatate digitala:**

[9] Grand View Research. (2024). Digital Health Market Size and Share — Industry Report, 2033. https://www.grandviewresearch.com/industry-analysis/digital-health-market

[10] PwC. (2024). AI-Powered Healthcare: Shaping the Future of Population Health. PricewaterhouseCoopers. https://www.pwc.com/m1/en/publications/documents/2024/shaping-the-future-of-population-health.pdf

[11] Statista. (2025). Nutrition Apps — Worldwide: Market Forecast. Statista Market Insights. https://www.statista.com/outlook/hmo/digital-health/digital-fitness-well-being/health-wellness-coaching/nutrition-apps/worldwide

**Aplicatii de nutritie — analiza comparativa:**

[12] Desnanto, A.A. et al. (2021). MyFitnessPal Smartphone Application: Relative Validity and Intercoder Reliability Among Dietitians. PMC / NCBI. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11221275/

[13] Tchang, B.G. et al. (2023). Weight Loss Maintenance After a Digital Commercial Behavior Change Program (Noom Weight). PMC / NCBI. https://pmc.ncbi.nlm.nih.gov/articles/PMC10551118/

[14] Preda, A. et al. (2023). DAHNA — An Integrated Innovative Mobile Application for the Screening and Personalised Management of the Atherosclerotic Cardiovascular Disease Risk. European Heart Journal, 44(Supplement_2). https://academic.oup.com/eurheartj/article/44/Supplement_2/ehad655.2386/7392618

[15] Abeltino, A. et al. (2024). Digital Applications for Diet Monitoring, Planning, and Precision Nutrition: A State of the Art. Nutrition Reviews, 83(2), e574. https://academic.oup.com/nutritionreviews/article/83/2/e574/7667651

**Arhitectura web, REST, three-tier:**

[16] Fielding, R.T. (2000). Architectural Styles and the Design of Network-based Software Architectures. Teza de doctorat, University of California, Irvine. https://ics.uci.edu/~fielding/pubs/dissertation/top.htm

[17] IBM. (2024). What Is Three-Tier Architecture? IBM Think. https://www.ibm.com/think/topics/three-tier-architecture

[18] Amazon Web Services. (2024). Monolithic vs. Microservices Architecture. AWS. https://aws.amazon.com/compare/the-difference-between-monolithic-and-microservices-architecture/

**Node.js si Express.js:**

[19] OpenJS Foundation. (2025). Overview of Blocking vs Non-Blocking I/O. Node.js Learn. https://nodejs.org/learn/asynchronous-work/overview-of-blocking-vs-non-blocking

[20] OpenJS Foundation. (2025). The Node.js Event Loop. Node.js Learn. https://nodejs.org/learn/asynchronous-work/event-loop-timers-and-nexttick

[21] OpenJS Foundation. (2025). Express.js — Fast, Unopinionated, Minimalist Web Framework for Node. https://expressjs.com/

[22] Stack Overflow. (2024). 2024 Stack Overflow Developer Survey — Technology. https://survey.stackoverflow.co/2024/technology

**PostgreSQL:**

[23] The PostgreSQL Global Development Group. (2025). PostgreSQL Documentation — Current Version. https://www.postgresql.org/docs/current/index.html

[24] The PostgreSQL Global Development Group. (2025). PostgreSQL Documentation: Generated Columns. https://www.postgresql.org/docs/current/ddl-generated-columns.html

[25] node-postgres Contributors. (2025). Connection Pooling — node-postgres Documentation. https://node-postgres.com/features/pooling

**JWT si autentificare:**

[26] Jones, M., Bradley, J., si Sakimura, N. (2015). RFC 7519 — JSON Web Token (JWT). IETF RFC Editor. https://www.rfc-editor.org/rfc/rfc7519.html

[27] OWASP Foundation. (2024). JSON Web Token Cheat Sheet. OWASP Cheat Sheet Series. https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_for_Java_Cheat_Sheet.html

**Securitatea parolelor — bcrypt:**

[28] Provos, N., si Mazieres, D. (1999). A Future-Adaptable Password Scheme. Proceedings of the USENIX Annual Technical Conference 1999. https://www.usenix.org/conference/1999-usenix-annual-technical-conference/future-adaptable-password-scheme

[29] National Institute of Standards and Technology (NIST). (2024). SP 800-63B — Digital Identity Guidelines: Authentication and Lifecycle Management. https://pages.nist.gov/800-63-4/sp800-63b.html

**Securitate web — OWASP, XSS, SQL injection, Helmet:**

[30] OWASP Foundation. (2021). OWASP Top Ten 2021 — Web Application Security Risks. https://owasp.org/Top10/2021/

[31] OWASP Foundation. (2021). SQL Injection Prevention — OWASP Cheat Sheet Series. https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html

[32] OWASP Foundation. (2021). Cross Site Scripting Prevention — OWASP Cheat Sheet Series. https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html

[33] Helmet.js Contributors. (2025). Helmet.js — Help Secure Express Apps with Various HTTP Headers. https://helmetjs.github.io/

**Formula Mifflin-St Jeor, BMR, macronutrienti, BMI:**

[34] Mifflin, M.D., St Jeor, S.T., Hill, L.A., Scott, B.J., Daugherty, S.A., si Koh, Y.O. (1990). A New Predictive Equation for Resting Energy Expenditure in Healthy Individuals. American Journal of Clinical Nutrition, 51(2), 241-247. https://ajcn.nutrition.org/article/S0002-9165(23)16698-6/fulltext

[35] Karagun, B., si Baklaci, N. (2024). Comparative Analysis of Basal Metabolic Rate Measurement Methods in Overweight and Obese Individuals. Medicine, 103(35), e39542. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11365691/

[36] National Academies of Sciences. (2005). Calories: Total Macronutrient Intake, Energy Expenditure, and Net Energy Stores. NCBI Bookshelf. https://www.ncbi.nlm.nih.gov/books/NBK218769/

**OpenAI API si inteligenta artificiala in sanatate:**

[37] OpenAI. (2023). GPT-4 Technical Report. arXiv:2303.08774. https://arxiv.org/abs/2303.08774

[38] Wang, L. et al. (2025). Artificial Intelligence Applications to Personalized Dietary Recommendations: A Systematic Review. Healthcare (MDPI), 13(12), 1417. https://www.mdpi.com/2227-9032/13/12/1417

[39] Cascella, M. et al. (2024). Large Language Models in Medicine: A Review of Current Clinical Trials Across Healthcare Applications. PMC / NCBI. https://pmc.ncbi.nlm.nih.gov/articles/PMC11575759/

**Aplicatii web de sanatate, e-health si comunitati online:**

[40] Milne-Ives, M. et al. (2023). Potential Associations Between Behavior Change Techniques and Engagement with Mobile Health Apps: A Systematic Review. Frontiers in Psychology, 14, 1227443. https://pmc.ncbi.nlm.nih.gov/articles/PMC10545861/

**Lucrari de licenta similare din domeniu:**

[41] Debreten, E. (2020). NutriHealthApp — Aplicatie mobila pentru monitorizarea nutritiei si sanatatii. Lucrare de licenta, Universitatea Tehnica Cluj-Napoca, Facultatea de Automatica si Calculatoare. Coordonator: conf. dr. ing. Civan A. http://users.utcluj.ro/~civan/thesis_files/2020_DebreteniEla.pdf

[42] Prodan, A. (2019). Aplicatie web pentru monitorizarea si gestionarea informatiilor legate de sanatate. Lucrare de licenta, Universitatea Tehnica Cluj-Napoca, Facultatea de Automatica si Calculatoare. Coordonator: conf. dr. ing. Civan A. http://users.utcluj.ro/~civan/thesis_files/2019_ProdanAndreea.pdf

[43] Bull, T. (2018). Developing a Meal Planner with Nutritional Tracker Web Application. Lucrare de licenta, Loughborough University, Department of Computer Science. Disponibila la: https://www.scribd.com/document/770246762/COC251-Developing-a-Meal-Planner-With-Nutritional-Tracker-Web-Application

---

# Anexe

## Anexa A - Diagrama relatiilor principale din baza de date

```mermaid
erDiagram
    users {
        serial id PK
        varchar full_name
        varchar email
        varchar password_hash
        varchar role
        boolean is_active
        timestamptz created_at
    }
    physical_profiles {
        serial id PK
        integer user_id FK
        decimal height_cm
        decimal weight_kg
        varchar activity_level
        varchar goal
        decimal bmi
    }
    food_entries {
        serial id PK
        integer user_id FK
        date entry_date
        varchar meal_type
        varchar food_name
        numeric calories
        numeric protein_g
        numeric carbs_g
        numeric fat_g
    }
    activity_logs {
        serial id PK
        integer user_id FK
        date log_date
        integer steps
        integer calories_out
        varchar exercise_type
    }
    goals {
        serial id PK
        integer user_id FK
        varchar type
        decimal target_value
        date start_date
        varchar status
    }
    forum_posts {
        serial id PK
        integer user_id FK
        integer category_id FK
        varchar title
        text content
        boolean is_anonymous
        integer likes_count
    }
    forum_comments {
        serial id PK
        integer post_id FK
        integer user_id FK
        integer parent_id FK
        text content
    }
    appointments {
        serial id PK
        integer user_id FK
        integer doctor_id FK
        timestamptz scheduled_at
        varchar type
        varchar status
    }
    doctors {
        serial id PK
        varchar full_name
        varchar speciality
        varchar city
        boolean is_available
    }
    medical_records {
        serial id PK
        integer user_id FK
        integer doctor_id FK
        date date
        varchar type
        varchar title
    }
    audit_logs {
        serial id PK
        integer user_id FK
        varchar action
        varchar resource
        timestamptz created_at
    }
    ai_consultations {
        serial id PK
        integer user_id FK
        text prompt
        text response
        varchar model_used
        timestamptz created_at
    }
    forum_categories {
        serial id PK
        varchar slug
        varchar name
        varchar color
    }

    users ||--o| physical_profiles : "1:1"
    users ||--o{ food_entries : "1:N"
    users ||--o{ activity_logs : "1:N"
    users ||--o{ goals : "1:N"
    users ||--o{ forum_posts : "1:N"
    users ||--o{ forum_comments : "1:N"
    users ||--o{ appointments : "1:N"
    users ||--o{ medical_records : "1:N"
    users ||--o{ audit_logs : "1:N"
    users ||--o{ ai_consultations : "1:N"
    forum_posts ||--o{ forum_comments : "1:N"
    forum_posts }o--|| forum_categories : "N:1"
    forum_comments ||--o{ forum_comments : "reply"
    appointments }o--o| doctors : "N:1"
    medical_records }o--o| doctors : "N:1"
```

## Anexa B - Lista endpoint-urilor API

| Metoda | Endpoint | Autentificare | Descriere |
|---|---|---|---|
| GET | /api/health | Nu | Health check conexiune DB |
| POST | /api/auth/register | Nu | Inregistrare utilizator nou |
| POST | /api/auth/login | Nu | Autentificare si emitere token |
| GET | /api/user/profile | Da | Profil utilizator curent |
| PUT | /api/user/profile | Da | Actualizare profil fizic |
| PUT | /api/user/account | Da | Actualizare nume afisat |
| PUT | /api/user/password | Da | Schimbare parola |
| POST | /api/user/avatar | Da | Upload avatar profil |
| GET | /api/food-journal | Da | Jurnal alimentar pentru o data |
| POST | /api/food-journal | Da | Adauga intrare in jurnal |
| PUT | /api/food-journal/:id | Da | Editeaza o intrare existenta |
| DELETE | /api/food-journal/:id | Da | Sterge o intrare |
| GET | /api/food-journal/stats | Da | Statistici calorice pe N zile |
| GET | /api/forum/categories | Da | Lista categorii forum |
| GET | /api/forum/posts | Da | Lista postari cu filtrare si cautare |
| POST | /api/forum/posts | Da | Creare postare noua |
| DELETE | /api/forum/posts/:id | Da | Stergere postare proprie |
| GET | /api/forum/posts/:id/comments | Da | Comentariile unei postari |
| POST | /api/forum/posts/:id/comments | Da | Adauga comentariu |
| POST | /api/forum/posts/:id/like | Da | Toggle apreciere postare |
| POST | /api/forum/upload | Da | Upload fisiere atasament |
| GET | /api/chat/users | Da | Lista utilizatori pentru DM nou |
| GET | /api/chat/conversations | Da | Toate conversatiile utilizatorului |
| POST | /api/chat/conversations/direct | Da | Pornire sau accesare DM |
| POST | /api/chat/conversations/group | Da | Creare grup de chat |
| GET | /api/chat/conversations/:id/messages | Da | Mesajele unei conversatii |
| POST | /api/chat/conversations/:id/messages | Da | Trimite mesaj |
| GET | /api/admin/users | Da - ADMIN | Lista completa utilizatori |
| GET | /api/admin/stats | Da - ADMIN | Statistici globale platforma |
| PUT | /api/admin/users/:id/toggle-active | Da - ADMIN | Activare sau dezactivare cont |

## Anexa C - Variabile de mediu necesare

Aplicatia necesita un fisier .env in radacina proiectului cu urmatoarele variabile configurate:

```env
# Configurare server
PORT=3000
NODE_ENV=development

# Securitate autentificare
JWT_SECRET=cheie_secreta_minim_32_caractere_aleatoare
JWT_EXPIRES_IN=7d

# Conexiune PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=vitalisai
DB_USER=postgres
DB_PASSWORD=parola_baza_de_date

# Asistent AI (optional)
OPENAI_API_KEY=cheie_api_openai
AI_DAILY_LIMIT=40
```
