/* Data and rules for the silent games: Haul, Shift, Plate, Dyno. Runs in browser and Node. */
(function (root, make) { if (typeof module === 'object') module.exports = make(require('./engine.js'), require('./words.js')); else root.Games = make(root.FO, root.Words); })(this, function (FO, Words) {
  const { rng, shuffle } = FO, range = n => Array.from({ length: n }, (_, i) => i);
  /* n items a day from a list, no repeats until the list runs out */
  const deal = (len, n, day, salt) => { const per = Math.floor(len / n), k = day - 1, c = Math.floor(k / per), s = ((k % per) + per) % per; return shuffle(range(len), rng(salt + c * 101)).slice(s * n, s * n + n); };

  /* ---------- Haul ----------
     Each list has four groups split by ";" from common to barn find. "=" adds other accepted spellings. */
  const TIERS = [{ name: 'Common', miles: 25 }, { name: 'Solid', miles: 50 }, { name: 'Rare', miles: 75 }, { name: 'Barn find', miles: 100 }];
  const BRANDS = {
    'a Japanese car brand': 'toyota,honda,nissan;mazda,subaru,lexus,mitsubishi;acura,infiniti,suzuki,isuzu,daihatsu;datsun,scion,mitsuoka,hino,prince,eunos,autozam,efini,tommykaira,aspark',
    'a German car brand': 'bmw,mercedes-benz=mercedes=benz=merc,audi;volkswagen=vw,porsche;opel,smart,maybach,alpina;borgward,trabant,wartburg,nsu,dkw,auto union,horch,wanderer,ruf,wiesmann,gumpert,apollo,messerschmitt,goggomobil=glas,isdera,amg=mercedes-amg,adler,bitter,melkus,brabus',
    'an Italian car brand': 'ferrari,lamborghini=lambo;maserati,fiat,alfa romeo=alfa;lancia,pagani,abarth;iso=iso rivolta,de tomaso,autobianchi,innocenti,bizzarrini,cisitalia,dallara,piaggio,iveco,osca,siata,pininfarina,italdesign,zagato,giannini,isotta fraschini',
    'a British car brand': 'rolls-royce=rolls,land rover=range rover,jaguar=jag;mini,bentley,aston martin=aston,lotus,mclaren;mg,triumph,vauxhall,morgan,caterham;tvr,noble,rover,austin,morris,ariel,bac=briggs automotive company,hillman,sunbeam,reliant,ac=ac cars,bristol,jensen,daimler,lagonda,wolseley,riley,humber,singer,alvis,marcos,ginetta,ineos,gma=gordon murray=gordon murray automotive,lister,austin-healey=healey,westfield,radical,ascari,standard,vanden plas,levc,armstrong siddeley,allard,delorean',
    'an American car brand, alive or dead': 'ford,chevrolet=chevy,tesla;dodge,jeep,cadillac,gmc,chrysler,ram,buick,lincoln;pontiac,rivian,lucid,hummer,oldsmobile,saturn,mercury,shelby,plymouth;amc=american motors,studebaker,packard,desoto,hudson,nash,tucker,duesenberg,fisker,saleen,ssc,hennessey,panoz,vector,delorean,eagle,geo,imperial,edsel,kaiser,pierce-arrow,cord,auburn,willys,international harvester=international,checker,crosley,stutz,slate,scout,karma,canoo,aptera,rossion,mosler,czinger,franklin,marmon,lasalle,merkur,callaway,rezvani,faraday future=faraday,bollinger,lordstown,scion,rambler',
    'a French car brand': 'renault,peugeot,citroen;bugatti;alpine,ds;simca,matra,panhard,talbot,delage,delahaye,venturi,ligier,hotchkiss,facel vega,aixam,microcar,voisin=avions voisin,amilcar,salmson,de dion-bouton=de dion,lorraine-dietrich,mega',
    'a Korean or Chinese car brand': 'hyundai,kia;genesis,byd;geely,nio,xiaomi,great wall=gwm,daewoo,ssangyong=kgm=kg mobility;xpeng,zeekr,chery,li auto,haval,changan,saic,hongqi,wuling,gac,dongfeng,faw,baic,roewe,leapmotor,lynk & co=lynk,aito,jac,jaecoo,omoda,tank,ora,denza,yangwang,samsung=renault samsung,avatr,baojun,brilliance,aion,exeed,jetour,voyah,trumpchi,neta,maxus,seres,arcfox,mg'
  };
  const ELSEWHERE = 'volvo;saab,skoda,seat,koenigsegg;polestar,tata,mahindra,holden,lada,dacia;cupra,spyker,donkervoort,rimac,proton,perodua,vinfast,tatra,zenvo,hsv,zil,volga,gaz,uaz,zaz,yugo=zastava,marussia,w motors,puch,steyr,ktm,hispano-suiza,pegaso,monteverdi,aurus,maruti,troller,gurgel,togg,artega';
  const MODELS = {
    Toyota: 'corolla,camry,prius,rav4;supra=gr supra,tacoma,tundra,highlander,4runner,yaris,sienna,land cruiser;86=gt86=gr86,celica,mr2,avalon,sequoia,matrix,hilux,c-hr,venza,echo,gr corolla,gr yaris,tercel,fj cruiser,mirai,crown;cressida,starlet,previa,ae86=trueno=sprinter trueno,levin,chaser,mark ii=mark 2,soarer,century,2000gt,aristo,altezza,paseo,solara,corona,aygo,iq,hiace,alphard,estima,bz4x=bz,corolla cross,grand highlander,crown signia,auris,avensis,verso,proace,noah,voxy,vellfire,wish,sera,t100,stout,sports 800,carina,vios,fortuner,innova,urban cruiser,raize,rush,harrier,kluger,cresta,verossa,allion,premio,passo,vitz,sienta,probox,etios,corolla cross',
    Honda: 'civic,accord,cr-v,pilot;odyssey,fit=jazz,hr-v,s2000,nsx,ridgeline,prelude,integra;element,insight,passport,del sol=crx del sol,crx,clarity,city,beat,s660,honda e=e,cr-z,prologue;crosstour,legend,s500,s600,s800,n600,n360,today,stream,stepwgn=step wagon,acty,logo,ballade,quint,vigor,inspire,domani,mobilio,freed,br-v,wr-v,zest,torneo,z600,1300,life,vamos,edix,avancier,elysion,amaze,brio,shuttle,n-box,n-one,concerto,ascot,airwave',
    Nissan: 'altima,gt-r=gtr,rogue,sentra;maxima,350z,370z,z=400z,skyline,pathfinder,leaf,murano,versa,titan,frontier,armada;silvia,240sx,300zx,juke,kicks,xterra,quest,cube,micra=march,patrol,navara,x-trail,qashqai,ariya,240z,180sx;280zx,280z,260z,200sx,pulsar,stagea,cefiro,laurel,gloria,cedric,president,figaro,pao,s-cargo,be-1,fairlady=fairlady z,bluebird,primera,almera,note,nv200,stanza,sunny,terrano,elgrand,serena,safari,axxess,hardbody,fuga,teana,sylphy,sakura,magnite,gazelle,r390,nx=nx2000,multi,rnessa,prairie,tiida,wingroad,livina,presea,leopard,rogue sport,cima',
    Mazda: 'miata=mx-5=mx5 miata,mazda3=3,cx-5,rx-7;mazda6=6,rx-8,cx-30,cx-9,cx-50,cx-90,mazdaspeed3=speed3=ms3,mazda2=2;protege,626,tribute,b-series=b2200=b2300=b3000=b4000,mpv,cx-3,cx-7,mazda5=5,cx-70,cx-60,323,929,mx-6,mx-3,mazdaspeed6=speed6;cosmo,787b,rx-3,rx-2,rx-4,rx-5,millenia,familia,capella,luce,savanna,bongo,az-1,r360,furai,navajo,carol,demio,atenza,axela,mx-30,premacy,glc,xedos,sentia,lantis,verisa,roadster,r100,rotary pickup=repu,k360,cx-80,cx-8,cx-4,cronos,proceed',
    Ford: 'mustang,f-150,focus,explorer;fiesta,fusion,escape,bronco,ranger,gt,edge,expedition,taurus,escort,maverick;crown victoria=crown vic,thunderbird,excursion,flex,ecosport,transit,econoline=e-series,contour,probe,galaxie,fairlane,falcon,model t,mach-e=mustang mach-e,bronco sport,f-250,f-350,mondeo,sierra,capri,gt40,raptor=f-150 raptor,super duty;fairmont,pinto,torino=gran torino,ltd,model a,cortina,puma,kuga,galaxy,s-max,c-max,ka,aerostar,windstar,freestar,freestyle,five hundred,aspire,festiva,tempo,granada,anglia,consul,zephyr,territory,rs200,everest,cougar,scorpio,orion,streetka,b-max,f-100,f-450,tourneo,crestline,customline,elite,zx2,zodiac,starliner,country squire,laser,telstar,figo,courier,ranchero,model b,lightning=f-150 lightning',
    Chevrolet: 'camaro,corvette,silverado,impala;malibu,tahoe,suburban,cruze,equinox,colorado,spark,bolt,chevelle,volt,blazer,sonic;nova,bel air,el camino,s-10,trailblazer,traverse,cavalier,cobalt,aveo,trax,monte carlo,avalanche,astro,hhr,ss,caprice,corvair,lumina;chevette,vega,beretta,corsica,citation,celebrity,uplander,venture,tracker,prizm,metro,biscayne,fleetmaster,express,c10=c-10,apache,monza,kodiak,captiva,orlando,epica,lacetti,nomad,delray,150=one-fifty,210=two-ten,brookwood,kingswood,cheyenne,k5 blazer=k5,montana,onix,3100,townsman,optra,niva,master,deluxe,stylemaster,parkwood,yeoman,sprint,spectrum,luv,brightdrop',
    Ferrari: 'f40,enzo,laferrari=la ferrari,458=458 italia;f50,testarossa,488=488 gtb,f430=430,california,roma,sf90=sf90 stradale,812=812 superfast;360=360 modena,f355=355,288 gto=gto,250 gto,308,348,portofino,purosangue,296=296 gtb,599=599 gtb,f12=f12 berlinetta,550=550 maranello,575,612=612 scaglietti,ff,gtc4lusso=gtc4,f8=f8 tributo,12cilindri;dino=246=dino 246,328,512 tr=512,f512 m,mondial,456,365,275=275 gtb,330,250,400,412,daytona=365 gtb/4,monza sp1=sp1=monza,monza sp2=sp2,849 testarossa=849,f80,amalfi,daytona sp3=sp3,fxx,599xx,488 pista=pista,430 scuderia=scuderia,458 speciale=speciale,166,212,195,340,375,330 p4=p4,250 lm,208,berlinetta boxer=512 bb,superamerica,challenge stradale=360 challenge stradale,333 sp,499p,250 testa rossa',
    Porsche: '911,cayenne,boxster;cayman,macan,panamera,taycan,carrera gt;918=918 spyder,944,928,924,959,356,914,718,911 gt3=gt3,911 gt2=gt2;968,912,550=550 spyder,917,919=919 hybrid,962,956,936,935,934,904,906,908,910,907,909,961,963,911 gt1=gt1,mission e,mission x,597,964,993,996,997,991,992,986,987,981'
  };
  const SPECIAL = [
    ['Name a Formula 1 world champion', 'hamilton=lewis hamilton=lewis,verstappen=max verstappen=max,schumacher=michael schumacher=michael;senna=ayrton senna=ayrton,vettel=sebastian vettel=sebastian,alonso=fernando alonso=fernando,norris=lando norris=lando,antonelli=kimi antonelli;raikkonen=kimi raikkonen,button=jenson button,rosberg=nico rosberg=keke rosberg,prost=alain prost,lauda=niki lauda,hunt=james hunt,hakkinen=mika hakkinen,mansell=nigel mansell;fangio=juan manuel fangio,ascari=alberto ascari,farina=nino farina=giuseppe farina,hawthorn=mike hawthorn,brabham=jack brabham,phil hill,graham hill=hill,damon hill,clark=jim clark,surtees=john surtees,hulme=denny hulme,stewart=jackie stewart,rindt=jochen rindt,fittipaldi=emerson fittipaldi,andretti=mario andretti,scheckter=jody scheckter,jones=alan jones,piquet=nelson piquet,villeneuve=jacques villeneuve'],
    ['Name a tire brand', 'michelin,goodyear,bridgestone;pirelli,firestone,continental,dunlop;yokohama,toyo,hankook,bfgoodrich=bfg,falken,cooper,nitto,kumho,general=general tire;nokian,maxxis,nexen,uniroyal,vredestein,avon,kelly,federal,achilles,sumitomo,mickey thompson,hoosier,kenda,gt radial,sailun,linglong,triangle,giti,accelera,nankang,westlake,apollo,mrf,ceat,fuzion,laufenn,ironman,atturo,semperit,barum,gislaved,matador,sava,debica,fulda,kleber,tigar,zestino,otani,landsail,mastercraft,milestar,delinte,lexani,carlisle,cst,roadstone,marshal,petlas,riken,coker,interco'],
    ['Name a car body style', 'sedan=saloon,truck=pickup=pickup truck,suv;coupe,hatchback=hatch,convertible,van,wagon=station wagon=estate;crossover,minivan=mpv,roadster,limousine=limo,sports car,cabriolet=cabrio;shooting brake,targa,fastback,liftback,notchback,spyder=spider,landau,landaulet,phaeton,ute,hardtop,barchetta,speedster,berlinetta,kei car=kei,kei truck,hearse,camper=campervan,buggy,t-top,fixed head coupe,drophead coupe,town car,brougham,hot hatch,microcar,panel van,box van,supermini,city car,grand tourer=gt'],
    ['Name a fluid a car uses', 'gas=gasoline=petrol=fuel,oil=engine oil=motor oil;coolant=antifreeze=radiator fluid=engine coolant,brake fluid=brake oil,washer fluid=windshield washer fluid=wiper fluid=windshield fluid=windscreen washer fluid=screenwash=washer,diesel;transmission fluid=atf=transmission oil=transmission=gearbox oil,power steering fluid=steering fluid=power steering,water;refrigerant=freon=r134a=ac refrigerant,differential fluid=gear oil=diff oil=differential oil,clutch fluid,def=adblue=diesel exhaust fluid,battery acid=electrolyte,transfer case fluid,ethanol=e85,two-stroke oil=premix,hydrogen,methanol,suspension fluid=hydraulic fluid=lhm,shock oil'],
    ['Name a car brand with an animal in its logo', 'ferrari,lamborghini=lambo,jaguar=jag;porsche,peugeot,dodge,ram;alfa romeo=alfa,saab,shelby,abarth,vauxhall;holden,proton,roewe,eagle,scania,mercury,baojun,iran khodro']
  ];
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
  const nice = s => s.split(' ').map(w => w.split('-').map(p => /\d/.test(p) || p.length < 3 || /^(bmw|gmc|nsu|dkw|amc|ssc|tvr|bac|gma|byd|nio|gac|faw|jac|hsv|zil|gaz|uaz|zaz|ktm|ram|amg|glc|mpv|hhr|luv|nsx|crx|suv|def|mrf|cst|saic|baic|levc|osca|ltd)$/.test(p) ? (p === 'ram' ? 'Ram' : p.toUpperCase()) : p[0].toUpperCase() + p.slice(1)).join('-')).join(' ');
  const parse = s => { const out = [], seen = new Set(); s.split(';').forEach((g, t) => g.split(',').forEach(a => { const f = a.split('='), k = norm(f[0]); if (!k || seen.has(k)) return; seen.add(k); out.push({ name: nice(f[0]), keys: f.map(norm), t }); })); return out; };
  const PROMPTS = [];
  for (const k in BRANDS) PROMPTS.push({ q: `Name ${k}`, list: parse(BRANDS[k]), words: true });
  const all = new Map(); [...Object.values(BRANDS), ELSEWHERE].forEach(s => parse(s).forEach(b => { const o = all.get(b.keys[0]); if (!o || b.t < o.t) all.set(b.keys[0], b); }));
  for (const L of 'abcdefghijklmnoprstvwz') { const list = [...all.values()].filter(b => b.keys[0][0] === L); if (list.length >= 9 && list.filter(b => b.t < 2).length >= 2) PROMPTS.push({ q: `Name a car brand starting with ${L.toUpperCase()}`, list, letter: L, words: true }); }
  for (const m in MODELS) PROMPTS.push({ q: `Name a ${m} model`, list: parse(MODELS[m]), strip: norm(m), words: true });
  SPECIAL.forEach(([q, l]) => PROMPTS.push({ q, list: parse(l) }));
  const near = (a, b, max) => { if (Math.abs(a.length - b.length) > max) return false; let p = range(b.length + 1); for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; } return p[b.length] <= max; };
  const KNOWN = new Set(PROMPTS.flatMap(p => p.list.flatMap(e => e.keys)));
  function answer(p, text) {
    const hit = k => p.list.find(e => e.keys.includes(k)), bare = k => p.strip && k.startsWith(p.strip) ? k.slice(p.strip.length) : k;
    const full = norm(text), a = bare(full); if (!full) return null;
    let e = hit(full) || hit(a); if (e) return e;
    if (p.words) { // "Civic Type R" is a Civic, "Mini Cooper" is a Mini
      const w = text.trim().split(/\s+/); for (let n = w.length - 1; n > 0; n--) { const k = bare(norm(w.slice(0, n).join(' '))); if (k.length >= 3 && (e = hit(k))) return e; }
    }
    if (a.length < 5 || /\d/.test(a) || KNOWN.has(a)) return null; // a real name that is not on this list is never treated as a typo
    const max = a.length >= 9 ? 2 : 1; // a small typo is fine in a longer word
    for (let m = 1; m <= max; m++) if (e = p.list.find(x => x.keys.some(k => k.length >= 5 && !/\d/.test(k) && k[0] === a[0] && near(a, k, m)))) return e;
    return null;
  }
  const haul = (day, seed) => (seed ? shuffle(range(PROMPTS.length), rng(seed)).slice(0, 5) : deal(PROMPTS.length, 5, day, 501)).map(i => PROMPTS[i]);

  /* ---------- Shift ---------- */
  function shift(day, seed) { const r = rng(seed || day * 6151 + 77); return range(5).map(i => { const target = 5500 + Math.floor(r() * 36) * 100, time = 3.1 - i * .3 + r() * .35; return { target, rate: (target - 1000) / time, hide: .62 - i * .06 }; }); }
  const shiftScore = err => Math.round(1000 * Math.exp(-Math.abs(err) / 650)) / 100;

  /* ---------- Plate ---------- */
  const WORDS = {
    'A car brand': 'mazda,honda,tesla,acura,lexus,volvo,buick,dodge,lotus,skoda,dacia,scion,smart,lucid,isuzu,rover',
    'A car model': 'supra,civic,miata,camry,viper,prius,focus,sonic,cruze,jetta,tahoe,pilot,versa,elise,exige,capri,panda,cobra,pinto,senna,macan,yaris,rogue,titan,forte',
    'A car part': 'brake,wheel,rotor,valve,crank,pedal,choke,turbo,motor,radio,trunk,wiper,spoke,frame,strut,gauge,panel,block,visor',
    'A type of car': 'coupe,sedan,truck,wagon,racer',
    'A driving word': 'drift,rally,track,stall,speed,shift,brake'
  };
  const PLATES = [], got = new Set(); for (const c in WORDS) WORDS[c].split(',').forEach(w => { if (!got.has(w)) { got.add(w); PLATES.push({ word: w.toUpperCase(), cat: c }); } });
  /* A guess must be an English word, or a car name we know. */
  const CARWORDS = new Set([...PLATES.map(p => p.word.toLowerCase()), ...[...KNOWN].filter(k => /^[a-z]{5}$/.test(k))]);
  const isWord = g => { const w = g.toLowerCase(); return Words.has(w) || CARWORDS.has(w); };
  const plate = (day, seed) => PLATES[seed ? seed % PLATES.length : deal(PLATES.length, 1, day, 907)[0]];
  function mark(guess, word) { const out = Array(5).fill(0), left = {}; for (let i = 0; i < 5; i++) if (guess[i] === word[i]) out[i] = 2; else left[word[i]] = (left[word[i]] || 0) + 1; for (let i = 0; i < 5; i++) if (!out[i] && left[guess[i]]) { out[i] = 1; left[guess[i]]--; } return out; }

  /* ---------- Dyno ---------- US factory ratings, in horsepower. Each figure was checked against published specs. */
  /* What most people would guess, where that is far from the real figure. Our own estimates, used only to pick tricky rounds. */
  const LOOK = { '1975 Chevrolet Corvette': 320, '1984 Chevrolet Corvette': 320, 'DeLorean DMC-12': 260, 'Ferrari Testarossa': 490, 'Ferrari 308 GTS': 340, '1992 Dodge Viper': 480, '1995 BMW M3': 310, 'Plymouth Prowler': 310, 'Hummer H2': 400, '2005 Ford Mustang GT': 370, 'Subaru WRX': 270, 'Kia Telluride': 230, 'Honda Odyssey': 190, 'Toyota Sienna': 180, 'Toyota RAV4 Prime': 185, '2023 Toyota Prius': 130, 'Ford F-150 Hybrid': 320, 'Kia EV6 GT': 340, 'Ford Mustang V6': 220, 'Hyundai Elantra N': 200, 'Jeep Grand Cherokee SRT8': 330,
    'Toyota Camry V6': 200, 'Mazdaspeed 3': 200, 'Mazda RX-7': 330, 'Honda S2000': 290, 'Acura NSX': 390, 'Toyota Supra Turbo': 450, 'Ford Focus RS': 270, 'Ferrari F40': 600, 'Lexus LFA': 610, 'Rivian R1T': 480, 'Nissan GT-R': 560, 'Scion FR-S': 240, 'Honda Civic Type R': 260, 'Kia Stinger GT': 270, 'Ram 1500 TRX': 480, 'Ferrari Enzo': 750, 'McLaren F1': 740, 'Porsche Carrera GT': 680, 'Nissan 350Z': 320, 'Buick GNX': 230, 'Tesla Model S Plaid': 800, 'Shelby GT350': 580 };
  const CARS = [
    ['1990 Mazda Miata', 116, '#C8102E'], ['1994 Toyota Supra Turbo', 320, '#F4F4F0'], ['1999 Honda Civic Si', 160, '#1450C8'], ['2007 Mazdaspeed 3', 263, '#19191B'], ['2017 Honda Civic Type R', 306, '#F4F4F0'],
    ['2021 Tesla Model S Plaid', 1020, '#C8102E'], ['2015 Dodge Challenger Hellcat', 707, '#7BC043'], ['2018 Dodge Demon', 840, '#F6C500'], ['1994 McLaren F1', 618, '#F26A1B'], ['1990 Ferrari F40', 478, '#C8102E'],
    ['2016 Shelby GT350', 526, '#1450C8'], ['1993 Mazda RX-7', 255, '#F6C500'], ['2004 Subaru WRX STI', 300, '#0A3FA8'], ['2009 Nissan GT-R', 480, '#8E9499'], ['2005 Ford GT', 550, '#F4F4F0'],
    ['2012 Lexus LFA', 552, '#F6C500'], ['2020 Toyota GR Supra 3.0', 335, '#F6C500'], ['2002 BMW M3', 333, '#8E9499'], ['2023 Corvette Z06', 670, '#F26A1B'], ['2020 Corvette Stingray', 490, '#C8102E'],
    ['2008 Dodge Viper SRT10', 600, '#0A3FA8'], ['2000 Honda S2000', 240, '#8E9499'], ['2013 Scion FR-S', 200, '#F26A1B'], ['2008 Smart Fortwo', 70, '#F6C500'], ['2010 Toyota Prius', 134, '#00A39B'],
    ['2021 Ram 1500 TRX', 702, '#19191B'], ['2018 Toyota Camry V6', 301, '#8E9499'], ['2015 Porsche 918 Spyder', 887, '#0B5A3E'], ['1987 Buick GNX', 276, '#19191B'],
    ['1991 Acura NSX', 270, '#C8102E'], ['2015 Ford Mustang GT', 435, '#0A3FA8'], ['2012 Chevrolet Camaro ZL1', 580, '#19191B'], ['2011 Nissan Leaf', 107, '#5BB8E8'], ['2006 Bugatti Veyron', 987, '#0A3FA8'],
    ['2008 Mitsubishi Evo X', 291, '#C8102E'], ['2022 Rivian R1T', 835, '#0B5A3E'], ['2016 Ford Focus RS', 350, '#1450C8'], ['2004 Porsche Carrera GT', 605, '#8E9499'], ['2023 Nissan Z', 400, '#F6C500'],
    ['2022 Toyota GR86', 228, '#C8102E'], ['2012 Fiat 500', 101, '#F4F4F0'], ['2018 Kia Stinger GT', 365, '#C8102E'], ['2020 Shelby GT500', 760, '#7BC043'], ['2015 BMW M3', 425, '#F6C500'],
    ['2019 Mazda Miata', 181, '#8E9499'], ['2003 Ferrari Enzo', 651, '#C8102E'], ['2003 Nissan 350Z', 287, '#F26A1B'],
    // Cars that make more, or a lot less, than they look like they should
    ['1975 Chevrolet Corvette', 165, '#F26A1B'], ['1984 Chevrolet Corvette', 205, '#19191B'], ['1981 DeLorean DMC-12', 130, '#8E9499'], ['1985 Ferrari Testarossa', 380, '#C8102E'], ['1985 Ferrari 308 GTS', 230, '#C8102E'],
    ['1992 Dodge Viper', 400, '#C8102E'], ['1995 BMW M3', 240, '#F6C500'], ['1997 Plymouth Prowler', 214, '#4C2A85'], ['2003 Hummer H2', 316, '#F6C500'], ['2005 Ford Mustang GT', 300, '#C8102E'], ['2002 Subaru WRX', 227, '#0A3FA8'],
    ['2020 Kia Telluride', 291, '#0B5A3E'], ['2021 Honda Odyssey', 280, '#8E9499'], ['2023 Toyota Sienna', 245, '#5BB8E8'], ['2021 Toyota RAV4 Prime', 302, '#C8102E'], ['2023 Toyota Prius', 194, '#1450C8'],
    ['2021 Ford F-150 Hybrid', 430, '#19191B'], ['2023 Kia EV6 GT', 576, '#F6C500'], ['2011 Ford Mustang V6', 305, '#F4F4F0'], ['2022 Hyundai Elantra N', 276, '#5BB8E8'], ['2006 Jeep Grand Cherokee SRT8', 420, '#19191B']
  ].map(([name, hp, paint]) => ({ name, hp, paint, look: LOOK[name.slice(5)] || LOOK[name] || hp, ink: /19191B|C8102E|1450C8|0A3FA8|0B5A3E|4C2A85/.test(paint) ? '#FFFFFF' : '#111111' }));
  /* Eight rounds that get harder: two fair pairs, three close pairs, then three cars at a time.
     About half of the last six are traps, where a losing car looks stronger than the winner. More than that and "pick the slow-looking one" always works. */
  const best = p => p.reduce((a, b) => b.hp > a.hp ? b : a);
  const PAIRS = { fair: [], close: [], trap: [] };
  CARS.forEach((a, i) => CARS.slice(i + 1).forEach(b => {
    if (a.paint === b.paint || a.name.slice(5) === b.name.slice(5)) return; const w = best([a, b]), l = w === a ? b : a, q = w.hp / l.hp, trap = l.look > w.look * 1.03;
    if (!trap && q >= 1.25 && q <= 1.8) PAIRS.fair.push([a, b]); if (!trap && q >= 1.07 && q < 1.25) PAIRS.close.push([a, b]); if (trap && q >= 1.05 && q <= 1.8) PAIRS.trap.push([a, b]);
  }));
  const idOf = p => p.map(c => c.name).sort().join();
  function rounds(r, seen) {
    const out = [], used = new Set(), t2 = 2 + (r() * 3 | 0), t3 = 5 + (r() * 3 | 0), free = p => p.every(c => !used.has(c.name));
    const take = (n, list) => { const p = list.find(p => free(p) && !seen.has(idOf(p))) || list.find(free); p.forEach(c => used.add(c.name)); out[n] = shuffle(p, r); };
    const trio = trap => { const found = []; const pool = shuffle(CARS, r).filter(c => !used.has(c.name)); for (const w of pool) { const l = pool.filter(c => w.hp / c.hp >= 1.06 && w.hp / c.hp <= 1.7 && c.paint !== w.paint), a = l.find(c => trap === c.look > w.look * 1.03), b = a && l.find(c => c !== a && c.paint !== a.paint && c.name.slice(5) !== a.name.slice(5) && (trap || c.look <= w.look * 1.03)); if (b) { found.push([w, a, b]); if (!seen.has(idOf([w, a, b]))) break; } } return found.reverse(); };
    for (const n of [2, 3, 4]) take(n, shuffle(PAIRS[n === t2 ? 'close' : 'trap'], r)); for (const n of [5, 6, 7]) take(n, trio(n === t3)); for (const n of [0, 1]) take(n, shuffle(PAIRS.fair, r));
    out.forEach(p => seen.add(idOf(p))); return out;
  }
  /* Days are dealt in blocks of 100, each day skipping what the block has already used. */
  const dealt = {};
  function dyno(day, seed) {
    if (seed) return rounds(rng(seed), new Set()); const b = Math.floor((day - 1) / 100), k = ((day - 1) % 100 + 100) % 100, B = dealt[b] || (dealt[b] = { seen: new Set(), days: [] });
    while (B.days.length <= k) B.days.push(rounds(rng((b * 100 + B.days.length + 1) * 3571 + 9), B.seen)); return B.days[k];
  }
  return { TIERS, PROMPTS, haul, answer, norm, shift, shiftScore, plate, isWord, PLATES, mark, dyno, best, PAIRS, CARS };
});
