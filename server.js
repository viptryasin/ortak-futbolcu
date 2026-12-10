const express = require('express');
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

const USER_AGENT = 'DonekAdamlarOyunu/2.0 (https://onrender.com)';

const BOT_DELAYS = {
  easy: [18, 26],
  medium: [10, 18],
  hard: [5, 11]
};

const BOT_RELAY_DELAYS = {
  easy: [4500, 7500],
  medium: [2500, 5000],
  hard: [1400, 3200]
};

const VALID_HEADS = ['spiky', 'blonde', 'mohawk', 'dreads', 'bandana'];
const VALID_JERSEYS = ['gs', 'fb', 'bjk', 'ts', 'green', 'tr'];

function sanitizeAvatar(av) {
  const head = av && VALID_HEADS.includes(av.head) ? av.head : 'spiky';
  const jersey = av && VALID_JERSEYS.includes(av.jersey) ? av.jersey : 'gs';
  return { head, jersey };
}

function randomBotAvatar() {
  return {
    head: VALID_HEADS[Math.floor(Math.random() * VALID_HEADS.length)],
    jersey: VALID_JERSEYS[Math.floor(Math.random() * VALID_JERSEYS.length)]
  };
}

const LEAGUES = {
  all: { id: 'all', label: 'Tüm Ligler', wikidataLeagueQid: null, clubs: [] },
  super_lig: {
    id: 'super_lig',
    label: 'Süper Lig',
    wikidataLeagueQid: 'Q485568',
    clubs: [
      { id: 'Q495299', label: 'Galatasaray', aliases: ['gs', 'galatasaray', 'galatasaray sk'] },
      { id: 'Q6601875', label: 'Fenerbahçe', aliases: ['fb', 'fenerbahce', 'fenerbahce sk'] },
      { id: 'Q172567', label: 'Beşiktaş', aliases: ['bjk', 'besiktas', 'besiktas jk'] },
      { id: 'Q192641', label: 'Trabzonspor', aliases: ['ts', 'trabzonspor'] },
      { id: 'Q43710', label: 'Antalyaspor', aliases: ['antalyaspor'] },
      { id: 'Q857938', label: 'Başakşehir', aliases: ['basaksehir', 'istanbul basaksehir', 'ibb spor'] },
      { id: 'Q372599', label: 'Sivasspor', aliases: ['sivasspor'] },
      { id: 'Q513237', label: 'Konyaspor', aliases: ['konyaspor'] },
      { id: 'Q216880', label: 'Göztepe', aliases: ['goztepe'] },
      { id: 'Q329596', label: 'Kasımpaşa', aliases: ['kasimpasa'] },
      { id: 'Q504964', label: 'Kayserispor', aliases: ['kayserispor'] },
      { id: 'Q512872', label: 'Alanyaspor', aliases: ['alanyaspor'] },
      { id: 'Q370506', label: 'Samsunspor', aliases: ['samsunspor'] },
      { id: 'Q430107', label: 'Adana Demirspor', aliases: ['adana demirspor', 'ads'] },
      { id: 'Q218998', label: 'Gençlerbirliği', aliases: ['genclerbirligi'] },
      { id: 'Q223438', label: 'Bursaspor', aliases: ['bursaspor'] },
      { id: 'Q223442', label: 'Gaziantepspor', aliases: ['gaziantepspor'] },
      { id: 'Q223448', label: 'MKE Ankaragücü', aliases: ['ankaragucu', 'mke ankaragucu'] },
      { id: 'Q223453', label: 'Çaykur Rizespor', aliases: ['rizespor', 'caykur rizespor'] },
      { id: 'Q430114', label: 'Hatayspor', aliases: ['hatayspor'] },
      { id: 'Q223459', label: 'Eskişehirspor', aliases: ['eskisehirspor'] },
      { id: 'Q223464', label: 'Kocaelispor', aliases: ['kocaelispor'] },
      { id: 'Q223469', label: 'Sakaryaspor', aliases: ['sakaryaspor'] }
    ]
  },
  premier_league: {
    id: 'premier_league',
    label: 'Premier League',
    wikidataLeagueQid: 'Q9448',
    clubs: [
      { id: 'Q18656', label: 'Manchester United', aliases: ['manchester united', 'man utd', 'manu', 'man united'] },
      { id: 'Q50602', label: 'Manchester City', aliases: ['manchester city', 'man city'] },
      { id: 'Q9616', label: 'Chelsea', aliases: ['chelsea', 'chelsea fc'] },
      { id: 'Q9617', label: 'Arsenal', aliases: ['arsenal', 'arsenal fc'] },
      { id: 'Q1130849', label: 'Liverpool', aliases: ['liverpool', 'liverpool fc'] },
      { id: 'Q18741', label: 'Tottenham Hotspur', aliases: ['tottenham', 'spurs', 'tottenham hotspur'] },
      { id: 'Q18732', label: 'Aston Villa', aliases: ['aston villa'] },
      { id: 'Q18729', label: 'Newcastle United', aliases: ['newcastle', 'newcastle united'] },
      { id: 'Q18750', label: 'West Ham United', aliases: ['west ham', 'west ham united'] },
      { id: 'Q5794', label: 'Everton', aliases: ['everton'] },
      { id: 'Q19477', label: 'Leicester City', aliases: ['leicester', 'leicester city'] },
      { id: 'Q19467', label: 'Brighton & Hove Albion', aliases: ['brighton'] },
      { id: 'Q19473', label: 'Crystal Palace', aliases: ['crystal palace'] },
      { id: 'Q19483', label: 'Wolverhampton Wanderers', aliases: ['wolves', 'wolverhampton'] },
      { id: 'Q18708', label: 'Fulham', aliases: ['fulham'] },
      { id: 'Q19481', label: 'Southampton', aliases: ['southampton'] }
    ]
  },
  la_liga: {
    id: 'la_liga',
    label: 'La Liga',
    wikidataLeagueQid: 'Q324867',
    clubs: [
      { id: 'Q7156', label: 'Barcelona', aliases: ['barcelona', 'barca', 'fc barcelona'] },
      { id: 'Q8682', label: 'Real Madrid', aliases: ['real madrid', 'real madrid cf'] },
      { id: 'Q8701', label: 'Atlético Madrid', aliases: ['atletico madrid', 'atletico', 'atletico de madrid'] },
      { id: 'Q10372', label: 'Sevilla', aliases: ['sevilla', 'sevilla fc'] },
      { id: 'Q10378', label: 'Valencia', aliases: ['valencia', 'valencia cf'] },
      { id: 'Q12297', label: 'Villarreal', aliases: ['villarreal'] },
      { id: 'Q8673', label: 'Athletic Bilbao', aliases: ['athletic bilbao', 'bilbao', 'athletic club'] },
      { id: 'Q10375', label: 'Real Sociedad', aliases: ['real sociedad'] },
      { id: 'Q8705', label: 'Real Betis', aliases: ['real betis', 'betis'] },
      { id: 'Q8806', label: 'Celta Vigo', aliases: ['celta vigo', 'celta'] },
      { id: 'Q8812', label: 'Espanyol', aliases: ['espanyol'] }
    ]
  },
  serie_a: {
    id: 'serie_a',
    label: 'Serie A',
    wikidataLeagueQid: 'Q15804',
    clubs: [
      { id: 'Q631', label: 'Inter', aliases: ['inter', 'inter milan', 'internazionale'] },
      { id: 'Q1543', label: 'Milan', aliases: ['milan', 'ac milan'] },
      { id: 'Q1422', label: 'Juventus', aliases: ['juventus', 'juve'] },
      { id: 'Q2739', label: 'Roma', aliases: ['roma', 'as roma'] },
      { id: 'Q2641', label: 'Napoli', aliases: ['napoli', 'ssc napoli'] },
      { id: 'Q2609', label: 'Lazio', aliases: ['lazio', 'ss lazio'] },
      { id: 'Q2052', label: 'Fiorentina', aliases: ['fiorentina'] },
      { id: 'Q1893', label: 'Atalanta', aliases: ['atalanta'] },
      { id: 'Q19595', label: 'Torino', aliases: ['torino'] },
      { id: 'Q1899', label: 'Bologna', aliases: ['bologna'] }
    ]
  },
  bundesliga: {
    id: 'bundesliga',
    label: 'Bundesliga',
    wikidataLeagueQid: 'Q82595',
    clubs: [
      { id: 'Q15789', label: 'Bayern Münih', aliases: ['bayern munih', 'bayern munich', 'bayern', 'fc bayern'] },
      { id: 'Q41420', label: 'Borussia Dortmund', aliases: ['borussia dortmund', 'dortmund', 'bvb'] },
      { id: 'Q104765', label: 'Bayer Leverkusen', aliases: ['bayer leverkusen', 'leverkusen'] },
      { id: 'Q154191', label: 'RB Leipzig', aliases: ['rb leipzig', 'leipzig'] },
      { id: 'Q38245', label: 'Eintracht Frankfurt', aliases: ['frankfurt', 'eintracht frankfurt'] },
      { id: 'Q2228', label: 'VfB Stuttgart', aliases: ['stuttgart', 'vfb stuttgart'] },
      { id: 'Q131214', label: 'Borussia Mönchengladbach', aliases: ['monchengladbach', 'gladbach'] },
      { id: 'Q105239', label: 'Werder Bremen', aliases: ['werder bremen', 'bremen'] },
      { id: 'Q44329', label: 'Schalke 04', aliases: ['schalke', 'schalke 04'] },
      { id: 'Q51976', label: 'Hamburg', aliases: ['hamburg', 'hsv'] }
    ]
  }
};

const EXTRA_CLUBS = [
  { id: 'Q483020', label: 'Paris Saint-Germain', aliases: ['psg', 'paris saint germain', 'paris sg'] },
  { id: 'Q48288', label: 'Olympique Lyonnais', aliases: ['lyon', 'olympique lyon'] },
  { id: 'Q132885', label: 'Olympique de Marseille', aliases: ['marsilya', 'marseille'] },
  { id: 'Q180323', label: 'AS Monaco', aliases: ['monaco', 'as monaco'] },
  { id: 'Q81888', label: 'Ajax', aliases: ['ajax', 'afc ajax'] },
  { id: 'Q11934', label: 'PSV Eindhoven', aliases: ['psv', 'psv eindhoven'] },
  { id: 'Q124727', label: 'Feyenoord', aliases: ['feyenoord'] },
  { id: 'Q128446', label: 'Porto', aliases: ['porto', 'fc porto'] },
  { id: 'Q131499', label: 'Benfica', aliases: ['benfica', 'sl benfica'] },
  { id: 'Q756784', label: 'Sporting CP', aliases: ['sporting', 'sporting lizbon', 'sporting cp'] }
];

const VERIFIED_COMMON_PLAYERS = [
  {
    pair: ['Q495299', 'Q6601875'],
    players: [
      { id: 'Q97725322', name: 'Kerem Aktürkoğlu', aliases: ['kerem akturkoglu', 'muhammed kerem akturkoglu', 'kerem'] },
      { id: 'Q215862', name: 'Emre Belözoğlu', aliases: ['emre belozoglu', 'emre'] },
      { id: 'Q310485', name: 'Tuncay Şanlı', aliases: ['tuncay sanli', 'tuncay'] },
      { id: 'Q315659', name: 'Caner Erkin', aliases: ['caner erkin', 'caner'] },
      { id: 'Q316779', name: 'Selçuk Şahin', aliases: ['selcuk sahin'] },
      { id: 'Q314122', name: 'Volkan Yaman', aliases: ['volkan yaman'] },
      { id: 'Q316932', name: 'Mehmet Topal', aliases: ['mehmet topal'] },
      { id: 'Q313536', name: 'Serdar Aziz', aliases: ['serdar aziz'] },
      { id: 'Q316758', name: 'Tolga Ciğerci', aliases: ['tolga cigerci'] },
      { id: 'Q317315', name: 'Garry Rodrigues', aliases: ['garry rodrigues'] },
      { id: 'Q275645', name: 'Sinan Gümüş', aliases: ['sinan gumus'] },
      { id: 'Q314449', name: 'Bruma', aliases: ['armindo bruma'] },
      { id: 'Q313987', name: 'Umut Bulut', aliases: ['umut bulut'] },
      { id: 'Q430764', name: 'Olcan Adın', aliases: ['olcan adin'] },
      { id: 'Q315106', name: 'Bilal Kısa', aliases: ['bilal kisa'] },
      { id: 'Q316422', name: 'Saffet Sancaklı', aliases: ['saffet sancakli'] },
      { id: 'Q223438_P1', name: 'Şenol Çorlu', aliases: ['senol corlu'] },
      { id: 'Q315690', name: 'Sedat Balkanlı', aliases: ['sedat balkanli'] },
      { id: 'Q315777', name: 'Erhan Güven', aliases: ['erhan guven'] },
      { id: 'Q1633642', name: 'Batuhan Karadeniz', aliases: ['batuhan karadeniz'] },
      { id: 'Q2420312', name: 'Colin Kazim-Richards', aliases: ['colin kazim', 'kazim kazim', 'colin kazim richards'] },
      { id: 'Q241654', name: 'Michy Batshuayi', aliases: ['michy batshuayi', 'batshuayi'] },
      { id: 'Q316677', name: 'İrfan Can Kahveci', aliases: ['irfan can kahveci', 'irfan can'] },
      { id: 'Q315235', name: 'Mert Hakan Yandaş', aliases: ['mert hakan yandas', 'mert hakan'] },
      { id: 'Q315722', name: 'Oğuz Aydın', aliases: ['oguz aydin'] },
      { id: 'Q316918', name: 'Cenk Tosun', aliases: ['cenk tosun'] },
      { id: 'Q314209', name: 'Burak Yılmaz', aliases: ['burak yilmaz'] },
      { id: 'Q314671', name: 'Sergen Yalçın', aliases: ['sergen yalcin', 'sergen'] },
      { id: 'Q316801', name: 'Haim Revivo', aliases: ['revivo'] },
      { id: 'Q316802', name: 'Elvir Bolić', aliases: ['elvir bolic', 'bolic'] },
      { id: 'Q316803', name: 'Elvir Baljić', aliases: ['elvir baljic', 'baljic'] },
      { id: 'Q316804', name: 'Tanju Çolak', aliases: ['tanju colak', 'tanju'] },
      { id: 'Q316805', name: 'Fatih Akyel', aliases: ['fatih akyel'] },
      { id: 'Q316806', name: 'Abdullah Ercan', aliases: ['abdullah ercan'] },
      { id: 'Q316807', name: 'Stjepan Tomas', aliases: ['tomas'] },
      { id: 'Q316808', name: 'Servet Çetin', aliases: ['servet cetin'] },
      { id: 'Q316809', name: 'Emre Aşık', aliases: ['emre asik'] },
      { id: 'Q316810', name: 'Hasan Vezir', aliases: ['hasan vezir'] },
      { id: 'Q316811', name: 'Semih Yuvakuran', aliases: ['semih yuvakuran'] }
    ]
  },
  {
    pair: ['Q495299', 'Q172567'],
    players: [
      { id: 'Q315659', name: 'Caner Erkin', aliases: ['caner erkin', 'caner'] },
      { id: 'Q314122', name: 'Volkan Yaman', aliases: ['volkan yaman'] },
      { id: 'Q316932', name: 'Mehmet Topal', aliases: ['mehmet topal'] },
      { id: 'Q316918', name: 'Cenk Tosun', aliases: ['cenk tosun'] },
      { id: 'Q313987', name: 'Umut Bulut', aliases: ['umut bulut'] },
      { id: 'Q316758', name: 'Tolga Ciğerci', aliases: ['tolga cigerci'] },
      { id: 'Q2420312', name: 'Colin Kazim-Richards', aliases: ['colin kazim', 'kazim kazim'] },
      { id: 'Q1633642', name: 'Batuhan Karadeniz', aliases: ['batuhan karadeniz'] },
      { id: 'Q314209', name: 'Burak Yılmaz', aliases: ['burak yilmaz'] },
      { id: 'Q314231', name: 'Selçuk İnan', aliases: ['selcuk inan'] },
      { id: 'Q314399', name: 'Gökhan Töre', aliases: ['gokhan tore'] },
      { id: 'Q316661', name: 'Oğulcan Çağlayan', aliases: ['ogulcan caglayan'] },
      { id: 'Q315106', name: 'Bilal Kısa', aliases: ['bilal kisa'] },
      { id: 'Q315512', name: 'Tayfur Havutçu', aliases: ['tayfur havutcu'] },
      { id: 'Q314671', name: 'Sergen Yalçın', aliases: ['sergen yalcin', 'sergen'] },
      { id: 'Q315211', name: 'Rüştü Reçber', aliases: ['rustu recber', 'rustu'] },
      { id: 'Q316188', name: 'Milot Rashica', aliases: ['milot rashica', 'rashica'] },
      { id: 'Q316440', name: 'Gedson Fernandes', aliases: ['gedson fernandes', 'gedson'] },
      { id: 'Q316501', name: 'Rachid Ghezzal', aliases: ['rachid ghezzal', 'ghezzal'] },
      { id: 'Q241654', name: 'Michy Batshuayi', aliases: ['michy batshuayi', 'batshuayi'] },
      { id: 'Q316820', name: 'Okan Buruk', aliases: ['okan buruk'] },
      { id: 'Q316821', name: 'Gökhan Zan', aliases: ['gokhan zan'] },
      { id: 'Q316822', name: 'Dany Nounkeu', aliases: ['dany'] },
      { id: 'Q316823', name: 'Ryan Babel', aliases: ['babel'] },
      { id: 'Q316824', name: 'Günay Güvenç', aliases: ['gunay guvenc'] },
      { id: 'Q316825', name: 'Halil Dervişoğlu', aliases: ['halil dervisoglu'] }
    ]
  },
  {
    pair: ['Q6601875', 'Q172567'],
    players: [
      { id: 'Q315659', name: 'Caner Erkin', aliases: ['caner erkin', 'caner'] },
      { id: 'Q316932', name: 'Mehmet Topal', aliases: ['mehmet topal'] },
      { id: 'Q316918', name: 'Cenk Tosun', aliases: ['cenk tosun'] },
      { id: 'Q241654', name: 'Michy Batshuayi', aliases: ['michy batshuayi', 'batshuayi'] },
      { id: 'Q314209', name: 'Burak Yılmaz', aliases: ['burak yilmaz'] },
      { id: 'Q314671', name: 'Sergen Yalçın', aliases: ['sergen yalcin', 'sergen'] },
      { id: 'Q315211', name: 'Rüştü Reçber', aliases: ['rustu recber', 'rustu'] },
      { id: 'Q314399', name: 'Gökhan Töre', aliases: ['gokhan tore'] },
      { id: 'Q315821', name: 'Ozan Tufan', aliases: ['ozan tufan'] },
      { id: 'Q316102', name: 'İsmail Köybaşı', aliases: ['ismail koybasi'] },
      { id: 'Q316220', name: 'Alpay Özalan', aliases: ['alpay ozalan'] },
      { id: 'Q315410', name: 'Nihat Kahveci', aliases: ['nihat kahveci', 'nihat'] },
      { id: 'Q315912', name: 'Mert Günok', aliases: ['mert gunok'] },
      { id: 'Q316333', name: 'Josef de Souza', aliases: ['josef de souza', 'josef'] },
      { id: 'Q316705', name: 'Gökhan Gönül', aliases: ['gokhan gonul'] },
      { id: 'Q316830', name: 'Tümer Metin', aliases: ['tumer metin', 'tumer'] },
      { id: 'Q316831', name: 'Mert Nobre', aliases: ['nobre', 'marcio nobre'] },
      { id: 'Q316832', name: 'Mehmet Aurelio', aliases: ['aurelio', 'marco aurelio'] },
      { id: 'Q316833', name: 'Tolgay Arslan', aliases: ['tolgay arslan'] },
      { id: 'Q316834', name: 'Jeremain Lens', aliases: ['lens'] },
      { id: 'Q316835', name: 'Umut Nayir', aliases: ['umut nayir'] }
    ]
  },
  {
    pair: ['Q495299', 'Q192641'],
    players: [
      { id: 'Q314209', name: 'Burak Yılmaz', aliases: ['burak yilmaz'] },
      { id: 'Q314231', name: 'Selçuk İnan', aliases: ['selcuk inan'] },
      { id: 'Q313987', name: 'Umut Bulut', aliases: ['umut bulut'] },
      { id: 'Q316918', name: 'Cenk Tosun', aliases: ['cenk tosun'] },
      { id: 'Q430764', name: 'Olcan Adın', aliases: ['olcan adin'] },
      { id: 'Q315011', name: 'Engin Baytar', aliases: ['engin baytar'] },
      { id: 'Q315319', name: 'Gökhan Ünal', aliases: ['gokhan unal'] },
      { id: 'Q315709', name: 'Hami Mandıralı', aliases: ['hami mandirali'] },
      { id: 'Q315880', name: 'Fatih Tekke', aliases: ['fatih tekke'] },
      { id: 'Q316290', name: 'Halil Altıntop', aliases: ['halil altintop'] },
      { id: 'Q316840', name: 'Rigobert Song', aliases: ['song'] },
      { id: 'Q316841', name: 'Ceyhun Gülselam', aliases: ['ceyhun gulselam'] },
      { id: 'Q316842', name: 'Luis Cavanda', aliases: ['cavanda'] },
      { id: 'Q316843', name: 'Eren Elmalı', aliases: ['eren elmali'] }
    ]
  },
  {
    pair: ['Q6601875', 'Q192641'],
    players: [
      { id: 'Q314209', name: 'Burak Yılmaz', aliases: ['burak yilmaz'] },
      { id: 'Q430764', name: 'Olcan Adın', aliases: ['olcan adin'] },
      { id: 'Q315319', name: 'Gökhan Ünal', aliases: ['gokhan unal'] },
      { id: 'Q315821', name: 'Ozan Tufan', aliases: ['ozan tufan'] },
      { id: 'Q316411', name: 'Uğur Boral', aliases: ['ugur boral'] },
      { id: 'Q316850', name: 'José Sosa', aliases: ['sosa', 'jose sosa'] },
      { id: 'Q316851', name: 'Filip Novák', aliases: ['novak', 'filip novak'] },
      { id: 'Q316852', name: 'Mehmet Ekici', aliases: ['mehmet ekici'] },
      { id: 'Q316853', name: 'Egemen Korkmaz', aliases: ['egemen korkmaz'] }
    ]
  },
  {
    pair: ['Q172567', 'Q192641'],
    players: [
      { id: 'Q314209', name: 'Burak Yılmaz', aliases: ['burak yilmaz'] },
      { id: 'Q316850', name: 'José Sosa', aliases: ['sosa', 'jose sosa'] },
      { id: 'Q316853', name: 'Egemen Korkmaz', aliases: ['egemen korkmaz'] },
      { id: 'Q316860', name: 'Tolga Zengin', aliases: ['tolga zengin'] },
      { id: 'Q316861', name: 'Dorukhan Toköz', aliases: ['dorukhan tokoz'] },
      { id: 'Q316862', name: 'Batista Mendy', aliases: ['mendy'] }
    ]
  },
  {
    pair: ['Q7156', 'Q8682'],
    players: [
      { id: 'Q180756', name: 'Luís Figo', aliases: ['luis figo', 'figo'] },
      { id: 'Q184326', name: 'Ronaldo Nazário', aliases: ['ronaldo', 'ronaldo nazario', 'fenomeno'] },
      { id: 'Q215731', name: 'Samuel Eto’o', aliases: ['samuel etoo', 'samuel eto o', 'etoo'] },
      { id: 'Q186022', name: 'Gheorghe Hagi', aliases: ['gheorghe hagi', 'hagi'] },
      { id: 'Q192637', name: 'Michael Laudrup', aliases: ['michael laudrup', 'laudrup'] },
      { id: 'Q207424', name: 'Bernd Schuster', aliases: ['bernd schuster', 'schuster'] },
      { id: 'Q222749', name: 'Javier Saviola', aliases: ['javier saviola', 'saviola'] },
      { id: 'Q295588', name: 'Albert Celades', aliases: ['albert celades'] },
      { id: 'Q312536', name: 'Luis Enrique', aliases: ['luis enrique'] },
      { id: 'Q316870', name: 'Robert Prosinečki', aliases: ['prosinecki'] }
    ]
  },
  {
    pair: ['Q631', 'Q1543'],
    players: [
      { id: 'Q184326', name: 'Ronaldo Nazário', aliases: ['ronaldo', 'ronaldo nazario'] },
      { id: 'Q483121', name: 'Zlatan Ibrahimović', aliases: ['zlatan ibrahimovic', 'ibrahimovic', 'zlatan'] },
      { id: 'Q215731', name: 'Andrea Pirlo', aliases: ['andrea pirlo', 'pirlo'] },
      { id: 'Q189167', name: 'Clarence Seedorf', aliases: ['clarence seedorf', 'seedorf'] },
      { id: 'Q204968', name: 'Roberto Baggio', aliases: ['roberto baggio', 'baggio'] },
      { id: 'Q216144', name: 'Christian Vieri', aliases: ['christian vieri', 'vieri'] },
      { id: 'Q275645_M1', name: 'Hakan Çalhanoğlu', aliases: ['hakan calhanoglu', 'hakan'] },
      { id: 'Q295601', name: 'Mario Balotelli', aliases: ['mario balotelli', 'balotelli'] },
      { id: 'Q315422', name: 'Antonio Cassano', aliases: ['antonio cassano', 'cassano'] },
      { id: 'Q316880', name: 'Hernán Crespo', aliases: ['crespo'] },
      { id: 'Q316881', name: 'Edgar Davids', aliases: ['davids'] }
    ]
  },
  {
    pair: ['Q18656', 'Q50602'],
    players: [
      { id: 'Q208564', name: 'Carlos Tévez', aliases: ['carlos tevez', 'tevez'] },
      { id: 'Q193365', name: 'Peter Schmeichel', aliases: ['peter schmeichel', 'schmeichel'] },
      { id: 'Q216471', name: 'Denis Law', aliases: ['denis law'] },
      { id: 'Q295511', name: 'Andy Cole', aliases: ['andy cole'] },
      { id: 'Q314002', name: 'Owen Hargreaves', aliases: ['owen hargreaves'] },
      { id: 'Q128446_MC1', name: 'Jadon Sancho', aliases: ['jadon sancho', 'sancho'] }
    ]
  }
];

function normalize(text) {
  return (text || '')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .toLowerCase()
    .trim()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`\-.,]/g, '')
    .replace(/\s+/g, ' ');
}

function getLeagueClubs(leagueId) {
  if (leagueId && LEAGUES[leagueId] && leagueId !== 'all') {
    return LEAGUES[leagueId].clubs;
  }
  const map = new Map();
  for (const lg of Object.values(LEAGUES)) {
    for (const c of lg.clubs) {
      if (!map.has(c.id)) map.set(c.id, c);
    }
  }
  for (const c of EXTRA_CLUBS) {
    if (!map.has(c.id)) map.set(c.id, c);
  }
  return Array.from(map.values());
}

const ALL_KNOWN_CLUBS = getLeagueClubs('all');
const TEAM_ALIASES = {};
for (const t of ALL_KNOWN_CLUBS) {
  for (const alias of t.aliases) {
    TEAM_ALIASES[alias] = { id: t.id, label: t.label };
  }
}

const teamCache = new Map();
const commonCache = new Map();
const clubPlayersCache = new Map();
const teamSearchCache = new Map();
const playerSearchCache = new Map();
const leagueClubsCache = new Map();

// --- 30 YILLIK YEREL TAKIM BLOKLARI VERİTABANI ---
let LOCAL_TEAM_DB = {};
const GLOBAL_PLAYER_INDEX = [];

function loadLocalTeamDatabase() {
  const dbPath = path.join(__dirname, 'data', 'teams_30y.json');
  if (!fs.existsSync(dbPath)) {
    console.log('Yerel teams_30y.json bulunamadı, canlı Wikidata modu kullanılacak.');
    return;
  }
  try {
    LOCAL_TEAM_DB = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
    const seen = new Set();
    for (const clubBlock of Object.values(LOCAL_TEAM_DB)) {
      for (const p of clubBlock.players || []) {
        const norm = normalize(p.name);
        if (!norm || seen.has(norm)) continue;
        seen.add(norm);
        GLOBAL_PLAYER_INDEX.push({
          id: p.id,
          name: p.name,
          norm,
          tokens: norm.split(' ')
        });
      }
    }
    console.log(`Yerel veritabanı yüklendi: ${Object.keys(LOCAL_TEAM_DB).length} takım, ${GLOBAL_PLAYER_INDEX.length} benzersiz futbolcu.`);
  } catch (err) {
    console.error('teams_30y.json okuma hatası:', err);
  }
}
loadLocalTeamDatabase();

function getVerifiedPlayersForPair(idA, idB) {
  const pairSet = new Set([idA, idB]);
  const matched = [];
  for (const entry of VERIFIED_COMMON_PLAYERS) {
    if (entry.pair.length === 2 && pairSet.has(entry.pair[0]) && pairSet.has(entry.pair[1])) {
      for (const p of entry.players) {
        matched.push({ id: p.id, name: p.name, aliases: p.aliases || [] });
      }
    }
  }
  return matched;
}

function getVerifiedPlayersForClub(clubId) {
  const matched = [];
  const seen = new Set();
  for (const entry of VERIFIED_COMMON_PLAYERS) {
    if (entry.pair.includes(clubId)) {
      for (const p of entry.players) {
        const n = normalize(p.name);
        if (!seen.has(n)) {
          seen.add(n);
          matched.push({ id: p.id, name: p.name, aliases: p.aliases || [] });
        }
      }
    }
  }
  return matched;
}

async function fetchClubPlayers(clubObj) {
  if (clubPlayersCache.has(clubObj.id)) return clubPlayersCache.get(clubObj.id);

  const merged = [];
  const seen = new Set();
  function addPlayer(p) {
    const n = normalize(p.name);
    if (!n || /^q\d+$/.test(n) || seen.has(n)) return;
    seen.add(n);
    merged.push({ id: p.id, name: p.name, aliases: p.aliases || [] });
  }

  for (const vp of getVerifiedPlayersForClub(clubObj.id)) addPlayer(vp);

  if (LOCAL_TEAM_DB[clubObj.id]?.players?.length) {
    for (const p of LOCAL_TEAM_DB[clubObj.id].players) addPlayer(p);
    clubPlayersCache.set(clubObj.id, merged);
    return merged;
  }

  try {
    const sparql = `
      SELECT DISTINCT ?player ?playerLabel WHERE {
        ?player wdt:P31 wd:Q5 ;
                wdt:P54 wd:${clubObj.id} .
        SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en,es,fr,de,it,pt". }
      }
      LIMIT 2000
    `;
    const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/sparql-results+json' },
      signal: AbortSignal.timeout(16000)
    });
    const data = await res.json();
    for (const b of data.results?.bindings || []) {
      const id = b.player?.value?.split('/').pop();
      const name = b.playerLabel?.value;
      if (id && name) addPlayer({ id, name, aliases: [] });
    }
  } catch (err) {
    console.error('Kulüp oyuncuları sorgu hatası:', err);
  }

  if (clubPlayersCache.size > 150) clubPlayersCache.clear();
  clubPlayersCache.set(clubObj.id, merged);
  return merged;
}

async function verifyPlayerPlayedForClubs(playerId, requiredClubIds) {
  if (!playerId || !/^Q\d+$/.test(playerId)) return null;
  try {
    const entUrl = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${playerId}&props=labels|claims&languages=tr|en&format=json`;
    const res = await fetch(entUrl, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(6000) });
    const data = await res.json();
    const entity = data.entities?.[playerId];
    if (!entity || !entity.claims) return null;

    const teams = new Set((entity.claims.P54 || []).map(c => c.mainsnak?.datavalue?.value?.id).filter(Boolean));
    const allMatched = requiredClubIds.every(cid => teams.has(cid));
    if (!allMatched) return null;

    const label = entity.labels?.tr?.value || entity.labels?.en?.value || null;
    return { id: playerId, name: label };
  } catch {
    return null;
  }
}

async function liveVerifyGuessByName(guessText, requiredClubIds) {
  try {
    const searchUrl = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(guessText)}&language=tr&uselang=tr&format=json&limit=6`;
    const sRes = await fetch(searchUrl, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(6000) });
    const sData = await sRes.json();
    let ids = (sData.search || []).map(x => x.id);

    if (ids.length === 0) {
      const enUrl = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(guessText)}&language=en&format=json&limit=6`;
      const enRes = await fetch(enUrl, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(6000) });
      const enData = await enRes.json();
      ids = (enData.search || []).map(x => x.id);
    }

    if (ids.length === 0) return null;

    const entUrl = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids.join('|')}&props=labels|claims&languages=tr|en&format=json`;
    const eRes = await fetch(entUrl, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(6000) });
    const eData = await eRes.json();
    const entities = eData.entities || {};

    for (const id of ids) {
      const entity = entities[id];
      if (!entity || !entity.claims) continue;
      const isHuman = (entity.claims.P31 || []).some(c => c.mainsnak?.datavalue?.value?.id === 'Q5');
      if (!isHuman) continue;

      const teams = new Set((entity.claims.P54 || []).map(c => c.mainsnak?.datavalue?.value?.id).filter(Boolean));
      if (requiredClubIds.every(cid => teams.has(cid))) {
        const name = entity.labels?.tr?.value || entity.labels?.en?.value || guessText;
        return { id, name };
      }
    }
  } catch (err) {
    console.error('Canlı doğrulama hatası:', err);
  }
  return null;
}

async function getWikidataLeagueClubIds(leagueId) {
  const lg = LEAGUES[leagueId];
  if (!lg || !lg.wikidataLeagueQid) return null;
  if (leagueClubsCache.has(leagueId)) return leagueClubsCache.get(leagueId);

  const ids = new Set(lg.clubs.map(c => c.id));
  try {
    const sparql = `SELECT DISTINCT ?club WHERE { ?club wdt:P31/wdt:P279* wd:Q476028 ; wdt:P118 wd:${lg.wikidataLeagueQid} . }`;
    const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/sparql-results+json' },
      signal: AbortSignal.timeout(12000)
    });
    const data = await res.json();
    for (const b of data.results?.bindings || []) {
      const qid = b.club?.value?.split('/').pop();
      if (qid) ids.add(qid);
    }
  } catch (err) {
    console.error('Lig kulüp listesi hatası:', err);
  }

  leagueClubsCache.set(leagueId, ids);
  return ids;
}

app.get('/api/search-teams', async (req, res) => {
  const q = (req.query.q || '').trim();
  const leagueId = LEAGUES[req.query.league] ? req.query.league : 'all';
  if (q.length < 2) return res.json([]);

  const normQ = normalize(q);
  const cacheKey = `${leagueId}_${normQ}`;
  if (teamSearchCache.has(cacheKey)) return res.json(teamSearchCache.get(cacheKey));

  const pool = getLeagueClubs(leagueId);
  const results = [];
  const seenIds = new Set();

  for (const t of pool) {
    if (normalize(t.label).includes(normQ) || t.aliases.some(a => a.includes(normQ))) {
      results.push({ id: t.id, name: t.label });
      seenIds.add(t.id);
      if (results.length >= 8) break;
    }
  }

  if (results.length < 6) {
    try {
      const allowedLeagueIds = await getWikidataLeagueClubIds(leagueId);
      const searchUrl = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(q)}&language=tr&uselang=tr&format=json&limit=12`;
      const sRes = await fetch(searchUrl, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(8000) });
      const sData = await sRes.json();

      const ids = (sData.search || []).map(item => item.id).filter(id => !seenIds.has(id));
      if (ids.length > 0) {
        const entUrl = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids.join('|')}&props=labels|descriptions|claims&languages=tr|en&format=json`;
        const eRes = await fetch(entUrl, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(8000) });
        const eData = await eRes.json();
        const entities = eData.entities || {};
        const clubTypes = new Set(['Q476028', 'Q15944511', 'Q103229495', 'Q1478437', 'Q847017']);

        for (const id of ids) {
          const entity = entities[id];
          if (!entity || !entity.claims) continue;
          const p31Ids = (entity.claims.P31 || []).map(c => c.mainsnak?.datavalue?.value?.id).filter(Boolean);
          const desc = entity.descriptions?.tr?.value || entity.descriptions?.en?.value || '';
          const isClub = p31Ids.some(cid => clubTypes.has(cid)) || /futbol kulübü|football club|soccer club/i.test(desc);
          if (!isClub) continue;

          if (allowedLeagueIds) {
            const p118Ids = (entity.claims.P118 || []).map(c => c.mainsnak?.datavalue?.value?.id).filter(Boolean);
            if (!allowedLeagueIds.has(id) && !p118Ids.some(lid => allowedLeagueIds.has(lid))) continue;
          }

          const name = entity.labels?.tr?.value || entity.labels?.en?.value;
          if (!name) continue;
          results.push({ id, name });
          seenIds.add(id);
          if (results.length >= 8) break;
        }
      }
    } catch (err) {
      console.error('Takım arama hatası:', err);
    }
  }

  if (teamSearchCache.size > 500) teamSearchCache.clear();
  teamSearchCache.set(cacheKey, results);
  res.json(results);
});

app.get('/api/search-players', async (req, res) => {
  const q = (req.query.q || '').trim();
  if (q.length < 2) return res.json([]);

  const normQ = normalize(q);
  if (playerSearchCache.has(normQ)) return res.json(playerSearchCache.get(normQ));

  const results = [];
  const seenNorm = new Set();

  // 1) Yerel 30 yıllık veritabanında herhangi bir ad/soyad kelimesiyle ANLIK eşleşme
  const qWords = normQ.split(' ');
  for (const p of GLOBAL_PLAYER_INDEX) {
    const allMatch = qWords.every(w => p.tokens.some(t => t.startsWith(w)) || p.norm.includes(w));
    if (allMatch && !seenNorm.has(p.norm)) {
      results.push({ id: p.id, name: p.name });
      seenNorm.add(p.norm);
      if (results.length >= 12) break;
    }
  }

  // 2) Doğrulanmış listeden ekle
  if (results.length < 12) {
    for (const entry of VERIFIED_COMMON_PLAYERS) {
      for (const p of entry.players) {
        const nName = normalize(p.name);
        const aliasHit = (p.aliases || []).some(a => normalize(a).includes(normQ));
        if ((nName.includes(normQ) || aliasHit) && !seenNorm.has(nName)) {
          results.push({ id: p.id, name: p.name });
          seenNorm.add(nName);
        }
      }
    }
  }

  // 3) Yeterli sonuç yoksa Wikidata'dan tamamla
  if (results.length < 6) {
    try {
      const [trRes, enRes] = await Promise.all([
        fetch(`https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(q)}&language=tr&uselang=tr&format=json&limit=10`, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(6000) }),
        fetch(`https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(q)}&language=en&format=json&limit=10`, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(6000) })
      ]);
      const [trData, enData] = await Promise.all([trRes.json(), enRes.json()]);
      const ids = Array.from(new Set([...(trData.search || []).map(i => i.id), ...(enData.search || []).map(i => i.id)])).slice(0, 15);

      if (ids.length > 0) {
        const entUrl = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids.join('|')}&props=labels|claims&languages=tr|en&format=json`;
        const eRes = await fetch(entUrl, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(6000) });
        const eData = await eRes.json();
        const entities = eData.entities || {};
        for (const id of ids) {
          const entity = entities[id];
          if (!entity || !entity.claims) continue;
          const isHuman = (entity.claims.P31 || []).some(c => c.mainsnak?.datavalue?.value?.id === 'Q5');
          const hasTeam = Array.isArray(entity.claims.P54) && entity.claims.P54.length > 0;
          if (!isHuman || !hasTeam) continue;
          const name = entity.labels?.tr?.value || entity.labels?.en?.value;
          if (!name) continue;
          const nName = normalize(name);
          if (!seenNorm.has(nName)) {
            results.push({ id, name });
            seenNorm.add(nName);
          }
          if (results.length >= 12) break;
        }
      }
    } catch (err) {
      console.error('Futbolcu arama hatası:', err);
    }
  }

  if (playerSearchCache.size > 500) playerSearchCache.clear();
  playerSearchCache.set(normQ, results.slice(0, 12));
  res.json(results.slice(0, 12));
});

async function resolveTeam(teamName, leagueId = 'all') {
  const norm = normalize(teamName);
  const league = LEAGUES[leagueId] || LEAGUES.all;
  const pool = getLeagueClubs(league.id);

  for (const c of pool) {
    if (normalize(c.label) === norm || c.aliases.includes(norm)) {
      return { id: c.id, label: c.label };
    }
  }

  if (league.id !== 'all' && TEAM_ALIASES[norm]) return null;

  const cacheKey = `${league.id}_${norm}`;
  if (teamCache.has(cacheKey)) return teamCache.get(cacheKey);

  const searchUrl = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(teamName)}&language=tr&uselang=tr&format=json&limit=8`;
  const res = await fetch(searchUrl, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(8000) });
  const data = await res.json();

  let candidates = (data.search || []).map(item => item.id);
  if (candidates.length === 0) {
    const enUrl = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(teamName)}&language=en&format=json&limit=8`;
    const enRes = await fetch(enUrl, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(8000) });
    const enData = await enRes.json();
    candidates = (enData.search || []).map(item => item.id);
  }
  if (candidates.length === 0) return null;

  const leagueFilterClause = league.wikidataLeagueQid ? `?club wdt:P118 wd:${league.wikidataLeagueQid} .` : '';
  const values = candidates.map(id => `wd:${id}`).join(' ');
  const sparql = `
    SELECT ?club ?clubLabel WHERE {
      VALUES ?club { ${values} }
      ?club wdt:P31/wdt:P279* wd:Q476028 .
      ${leagueFilterClause}
      SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en". }
    } LIMIT 1
  `;

  const sparqlUrl = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
  const sRes = await fetch(sparqlUrl, {
    headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/sparql-results+json' },
    signal: AbortSignal.timeout(12000)
  });
  const sData = await sRes.json();
  const binding = sData.results?.bindings?.[0];
  if (!binding) return null;

  const qid = binding.club.value.split('/').pop();
  const result = { id: qid, label: binding.clubLabel?.value || teamName };
  teamCache.set(cacheKey, result);
  return result;
}

async function findCommonPlayers(teamAObj, teamBObj) {
  const cacheKey = [teamAObj.id, teamBObj.id].sort().join('_');
  if (commonCache.has(cacheKey)) return commonCache.get(cacheKey);

  const merged = [];
  const seenNames = new Set();

  function addPlayer(p) {
    const nName = normalize(p.name);
    if (!nName || /^q\d+$/.test(nName)) return;
    if (seenNames.has(nName)) {
      const existing = merged.find(item => normalize(item.name) === nName);
      if (existing && p.aliases?.length) {
        existing.aliases = Array.from(new Set([...(existing.aliases || []), ...p.aliases]));
      }
      return;
    }
    seenNames.add(nName);
    merged.push({ id: p.id, name: p.name, aliases: p.aliases || [] });
  }

  for (const vp of getVerifiedPlayersForPair(teamAObj.id, teamBObj.id)) addPlayer(vp);

  // Eğer iki takım da yerel 30 yıllık veritabanında varsa doğrudan kesişimini al
  const localA = LOCAL_TEAM_DB[teamAObj.id]?.players;
  const localB = LOCAL_TEAM_DB[teamBObj.id]?.players;
  if (localA?.length && localB?.length) {
    const setB = new Set(localB.map(p => p.id));
    for (const p of localA) {
      if (setB.has(p.id)) addPlayer(p);
    }
  }

  try {
    const sparql = `
      SELECT DISTINCT ?player ?playerLabel WHERE {
        ?player wdt:P31 wd:Q5 ;
                wdt:P54 wd:${teamAObj.id} ;
                wdt:P54 wd:${teamBObj.id} .
        SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en,es,fr,de,it,pt". }
      }
    `;
    const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/sparql-results+json' },
      signal: AbortSignal.timeout(15000)
    });
    const data = await res.json();
    for (const b of data.results?.bindings || []) {
      const id = b.player?.value?.split('/').pop();
      const name = b.playerLabel?.value;
      if (id && name) addPlayer({ id, name, aliases: [] });
    }
  } catch (err) {
    console.error('Wikidata ortak oyuncu sorgusu hatası:', err);
  }

  if (commonCache.size > 300) commonCache.clear();
  commonCache.set(cacheKey, merged);
  return merged;
}

function isGuessMatch(list, guessText, guessId) {
  if (guessId) {
    const byId = list.find(p => p.id === guessId);
    if (byId) return byId;
  }
  const normGuess = normalize(guessText);
  if (!normGuess) return null;

  for (const p of list) {
    if (normalize(p.name) === normGuess) return p;
    if (Array.isArray(p.aliases) && p.aliases.some(a => normalize(a) === normGuess)) return p;
  }

  if (normGuess.length >= 3) {
    const guessWords = normGuess.split(' ');
    for (const p of list) {
      const parts = normalize(p.name).split(' ');
      if (guessWords.every(gw => parts.some(part => part === gw))) {
        return p;
      }
    }
  }

  return null;
}

const rooms = {};

function getPublicLobbiesList() {
  return Object.values(rooms)
    .filter(r => !r.isBotMode && r.players.length > 0 && r.players.length < 2)
    .map(r => ({
      roomId: r.id,
      roomName: r.roomName || r.id,
      hostName: r.players[0]?.name || 'Oyuncu',
      hasPassword: Boolean(r.password),
      leagueLabel: getLeagueLabel(r.league),
      goalText: getWinGoal(r) === 1 ? 'Tek Puan' : '3 Puan',
      playStyleLabel: r.playStyle === 'relay' ? '💣 90sn Kadro' : '⚽ Ortak Oyuncu',
      playerCount: r.players.length
    }));
}

function broadcastLobbies() { io.emit('lobbies_updated', getPublicLobbiesList()); }
app.get('/api/lobbies', (req, res) => res.json(getPublicLobbiesList()));
app.get('/api/download-db', (req, res) => {
  const dbPath = path.join(__dirname, 'data', 'teams_30y.json');
  if (!fs.existsSync(dbPath)) return res.status(404).send('Veritabani bulunamadi');
  res.download(dbPath, 'teams_30y.json');
});

function getWinGoal(room) { return room.gameMode === 'sudden_death' ? 1 : 3; }
function isGoldenGoal(room) { const goal = getWinGoal(room); return goal > 1 && room.players.some(p => p.score === goal - 1); }
function getLeagueLabel(leagueId) { return (LEAGUES[leagueId] || LEAGUES.all).label; }

function clearRoomTimers(room) {
  if (room.timerInterval) { clearInterval(room.timerInterval); room.timerInterval = null; }
  if (room.prepInterval) { clearInterval(room.prepInterval); room.prepInterval = null; }
  if (room.botGuessTimeout) { clearTimeout(room.botGuessTimeout); room.botGuessTimeout = null; }
  if (room.nextRoundTimeout) { clearTimeout(room.nextRoundTimeout); room.nextRoundTimeout = null; }
}

function scheduleBotGuess(room) {
  if (!room.isBotMode || room.phase !== 'GUESSING') return;
  if (room.botGuessTimeout) clearTimeout(room.botGuessTimeout);

  const [minSec, maxSec] = BOT_DELAYS[room.botDifficulty] || BOT_DELAYS.medium;
  const delaySec = minSec + Math.floor(Math.random() * (maxSec - minSec + 1));

  room.botGuessTimeout = setTimeout(() => {
    if (!rooms[room.id] || room.phase !== 'GUESSING') return;
    const botPlayer = room.players.find(p => p.id === 'BOT');
    const available = room.commonPlayers.filter(p => !room.usedPlayerNorms.has(normalize(p.name)));
    const pool = available.length > 0 ? available : room.commonPlayers;
    const randomCommon = pool[Math.floor(Math.random() * pool.length)];
    if (botPlayer && randomCommon) handleRoundWin(room, botPlayer, randomCommon);
  }, delaySec * 1000);
}

function scheduleBotRelayAnswer(room) {
  if (!room.isBotMode || room.phase !== 'RELAY_GUESSING') return;
  const activePlayer = room.players[room.turnIndex];
  if (!activePlayer || activePlayer.id !== 'BOT') return;

  if (room.botGuessTimeout) clearTimeout(room.botGuessTimeout);
  const [minMs, maxMs] = BOT_RELAY_DELAYS[room.botDifficulty] || BOT_RELAY_DELAYS.medium;
  const delayMs = minMs + Math.floor(Math.random() * (maxMs - minMs));

  room.botGuessTimeout = setTimeout(() => {
    if (!rooms[room.id] || room.phase !== 'RELAY_GUESSING') return;
    if (room.players[room.turnIndex]?.id !== 'BOT') return;

    const available = room.relayPlayersPool.filter(p => !room.relayUsedNorms.has(normalize(p.name)));
    if (available.length === 0) return;

    const pick = available[Math.floor(Math.random() * available.length)];
    acceptRelayAnswer(room, room.players[room.turnIndex], pick.name);
  }, delayMs);
}

function acceptRelayAnswer(room, actor, playerName) {
  room.relayUsedNorms.add(normalize(playerName));
  room.relayNamedList.unshift({ name: playerName, by: actor.name });
  if (room.relayNamedList.length > 18) room.relayNamedList.pop();

  room.turnIndex = 1 - room.turnIndex;
  const nextPlayer = room.players[room.turnIndex];

  io.to(room.id).emit('relay_turn_update', {
    lastAnswer: playerName,
    byName: actor.name,
    turnPlayerId: nextPlayer ? nextPlayer.id : null,
    turnPlayerName: nextPlayer ? nextPlayer.name : '',
    turnSide: room.turnIndex === 1 ? 'right' : 'left',
    namedList: room.relayNamedList
  });

  scheduleBotRelayAnswer(room);
}

async function startRelayRound(roomId, prefixMessage) {
  const room = rooms[roomId];
  if (!room) return;

  clearRoomTimers(room);
  room.phase = 'CHECKING';

  io.to(roomId).emit('random_loading', {
    message: `${prefixMessage} — Kulüp seçiliyor...`,
    players: room.players
  });

  const pool = getLeagueClubs(room.league).slice().sort(() => Math.random() - 0.5);
  const club = pool[0] || ALL_KNOWN_CLUBS[0];
  const playersPool = await fetchClubPlayers(club);
  if (!rooms[roomId]) return;

  room.phase = 'COUNTDOWN';
  room.relayClub = club;
  room.relayPlayersPool = playersPool;
  room.relayUsedNorms = new Set();
  room.relayNamedList = [];
  room.turnIndex = Math.floor(Math.random() * 2);

  let prepLeft = 5;
  io.to(roomId).emit('teams_locked_countdown', {
    playStyle: 'relay',
    teamA: club.label,
    teamB: '90sn KADRO',
    commonCount: playersPool.length,
    countdown: prepLeft,
    bannerMsg: `💣 ${club.label} kadrosunu sırayla sayın!`,
    isGoldenGoal: isGoldenGoal(room)
  });

  room.prepInterval = setInterval(() => {
    if (!rooms[roomId] || room.phase !== 'COUNTDOWN') {
      clearInterval(room.prepInterval);
      return;
    }
    prepLeft -= 1;
    if (prepLeft > 0) {
      io.to(roomId).emit('countdown_tick', {
        teamA: club.label,
        teamB: '90sn KADRO',
        countdown: prepLeft
      });
    } else {
      clearInterval(room.prepInterval);
      room.prepInterval = null;
      startRelayPhase(room);
    }
  }, 1000);
}

function startRelayPhase(room) {
  room.phase = 'RELAY_GUESSING';
  room.timeLeft = 90;
  room.roundStartTime = Date.now();
  const activePlayer = room.players[room.turnIndex];

  io.to(room.id).emit('phase_relay_guessing', {
    clubName: room.relayClub.label,
    timeLeft: room.timeLeft,
    turnPlayerId: activePlayer ? activePlayer.id : null,
    turnPlayerName: activePlayer ? activePlayer.name : '',
    turnSide: room.turnIndex === 1 ? 'right' : 'left',
    namedList: [],
    isGoldenGoal: isGoldenGoal(room)
  });

  clearRoomTimers(room);
  scheduleBotRelayAnswer(room);

  room.timerInterval = setInterval(() => {
    if (!rooms[room.id] || room.phase !== 'RELAY_GUESSING') return;
    room.timeLeft -= 1;
    io.to(room.id).emit('timer_tick', { timeLeft: room.timeLeft, maxTime: 90 });

    if (room.timeLeft <= 0) {
      const loser = room.players[room.turnIndex];
      const winner = room.players[1 - room.turnIndex];
      handleRoundWin(room, winner, { name: `${loser ? loser.name : 'Rakip'} elinde patladı (90sn)` });
    }
  }, 1000);
}

async function startRandomRound(roomId, prefixMessage) {
  const room = rooms[roomId];
  if (!room) return;

  if (room.playStyle === 'relay') { startRelayRound(roomId, prefixMessage); return; }

  clearRoomTimers(room);
  room.phase = 'CHECKING';
  room.passVotes = new Set();

  io.to(roomId).emit('random_loading', {
    message: `${prefixMessage} (${getLeagueLabel(room.league)}) takımları seçiliyor...`,
    players: room.players
  });

  const pool = getLeagueClubs(room.league).slice().sort(() => Math.random() - 0.5);
  for (let i = 0; i < Math.min(pool.length, 10); i++) {
    const teamA = pool[i];
    const teamB = pool[(i + 1) % pool.length];
    if (!teamA || !teamB || teamA.id === teamB.id) continue;
    try {
      const common = await findCommonPlayers(teamA, teamB);
      if (common.length >= 1) {
        if (!rooms[roomId]) return;
        startPreCountdownThenGuessing(room, teamA, teamB, common, prefixMessage);
        return;
      }
    } catch (err) {
      console.error('Rastgele lig turu hatası:', err);
    }
  }

  resetToTeamSelection(roomId, `${getLeagueLabel(room.league)} için otomatik eşleşme bulunamadı; iki takım girin.`);
}

function resetToTeamSelection(roomId, message) {
  const room = rooms[roomId];
  if (!room) return;

  if (room.playStyle === 'relay') { startRelayRound(roomId, message); return; }

  clearRoomTimers(room);
  room.phase = 'TEAM_SELECT';
  room.teamSubmissions = {};
  room.commonPlayers = [];
  room.activeTeamA = null;
  room.activeTeamB = null;
  room.passVotes = new Set();
  room.timeLeft = 30;

  io.to(roomId).emit('phase_team_select', {
    message,
    players: room.players,
    leagueLabel: getLeagueLabel(room.league),
    isGoldenGoal: isGoldenGoal(room)
  });
}

function scheduleNextRoundAfterPause(room, message, delayMs = 5000) {
  clearRoomTimers(room);
  room.phase = 'PAUSE';
  room.nextRoundTimeout = setTimeout(() => {
    if (!rooms[room.id]) return;
    if (room.playStyle === 'relay') startRelayRound(room.id, message);
    else if (room.randomMode) startRandomRound(room.id, message);
    else resetToTeamSelection(room.id, message);
  }, delayMs);
}

function handleRoundWin(room, winner, matchedPlayer) {
  clearRoomTimers(room);
  if (room.playStyle !== 'relay') {
    room.usedPlayerNorms.add(normalize(matchedPlayer.name));
  }

  const winGoal = getWinGoal(room);
  const elapsedSec = room.roundStartTime
    ? Math.max(0.5, Number(((Date.now() - room.roundStartTime) / 1000).toFixed(1)))
    : null;

  if (winner) winner.score += 1;

  if (winner && winner.score >= winGoal) {
    room.phase = 'GAME_OVER';
    room.rematchVotes = new Set();

    io.to(room.id).emit('game_over', {
      winner: { id: winner.id, name: winner.name, avatar: winner.avatar },
      lastAnswer: matchedPlayer.name,
      winGoal,
      elapsedSec,
      players: room.players,
      isBotMode: room.isBotMode
    });
    return;
  }

  io.to(room.id).emit('round_won', {
    winnerId: winner ? winner.id : null,
    winnerName: winner ? winner.name : 'Oyuncu',
    winnerAvatar: winner ? winner.avatar : null,
    answer: matchedPlayer.name,
    elapsedSec,
    players: room.players
  });

  const msg = `⚽ ${winner.name} (+1)`;
  scheduleNextRoundAfterPause(room, msg, 5000);
}

function handleRoundNoWinner(room, reasonTitle) {
  const sampleList = room.commonPlayers.slice(0, 6).map(p => p.name);
  io.to(room.id).emit('round_no_winner', {
    title: reasonTitle,
    samplePlayers: sampleList,
    players: room.players
  });
  const msg = `${reasonTitle} (${sampleList.join(', ')})`;
  scheduleNextRoundAfterPause(room, msg, 5000);
}

function startPreCountdownThenGuessing(room, teamAObj, teamBObj, common, bannerMsg = '') {
  clearRoomTimers(room);
  room.phase = 'COUNTDOWN';
  room.activeTeamA = teamAObj;
  room.activeTeamB = teamBObj;
  room.commonPlayers = common;
  room.passVotes = new Set();

  let prepLeft = 5;

  io.to(room.id).emit('teams_locked_countdown', {
    playStyle: 'common',
    teamA: teamAObj.label,
    teamB: teamBObj.label,
    commonCount: common.length,
    countdown: prepLeft,
    bannerMsg,
    isGoldenGoal: isGoldenGoal(room)
  });

  room.prepInterval = setInterval(() => {
    if (!rooms[room.id] || room.phase !== 'COUNTDOWN') {
      clearInterval(room.prepInterval);
      return;
    }

    prepLeft -= 1;
    if (prepLeft > 0) {
      io.to(room.id).emit('countdown_tick', {
        teamA: teamAObj.label,
        teamB: teamBObj.label,
        countdown: prepLeft
      });
    } else {
      clearInterval(room.prepInterval);
      room.prepInterval = null;
      startGuessingPhase(room, teamAObj, teamBObj, common, bannerMsg);
    }
  }, 1000);
}

function startGuessingPhase(room, teamAObj, teamBObj, common, bannerMsg = '') {
  room.phase = 'GUESSING';
  room.activeTeamA = teamAObj;
  room.activeTeamB = teamBObj;
  room.commonPlayers = common;
  room.passVotes = new Set();
  room.timeLeft = 30;
  room.roundStartTime = Date.now();

  io.to(room.id).emit('phase_guessing', {
    teamA: teamAObj.label,
    teamB: teamBObj.label,
    commonCount: common.length,
    timeLeft: room.timeLeft,
    bannerMsg,
    isGoldenGoal: isGoldenGoal(room)
  });

  clearRoomTimers(room);
  scheduleBotGuess(room);

  room.timerInterval = setInterval(() => {
    if (!rooms[room.id] || room.phase !== 'GUESSING') return;
    room.timeLeft -= 1;
    io.to(room.id).emit('timer_tick', { timeLeft: room.timeLeft, maxTime: 30 });

    if (room.timeLeft <= 0) {
      handleRoundNoWinner(room, '⏱️ SÜRE DOLDU!');
    }
  }, 1000);
}

function leaveCurrentRoom(socket) {
  const roomId = socket.roomId;
  if (!roomId || !rooms[roomId]) return;

  const room = rooms[roomId];
  clearRoomTimers(room);
  socket.leave(roomId);
  socket.roomId = null;

  if (room.isBotMode) { delete rooms[roomId]; return; }

  room.players = room.players.filter(p => p.id !== socket.id);
  if (room.players.length === 0) {
    delete rooms[roomId];
  } else {
    room.phase = 'WAITING';
    io.to(roomId).emit('opponent_left', { message: 'Rakip ayrıldı.', players: room.players });
  }
  broadcastLobbies();
}

io.on('connection', (socket) => {
  socket.emit('lobbies_updated', getPublicLobbiesList());

  socket.on('create_room', ({ roomName, password, username, avatar, randomMode, league, gameMode, playStyle }) => {
    leaveCurrentRoom(socket);

    const cleanUser = (username || '').trim() || 'Dönek Adam';
    const cleanName = (roomName || '').trim() || `${cleanUser}'nin Lobisi`;
    const cleanPassword = (password || '').trim();

    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let roomId = '';
    for (let i = 0; i < 5; i++) roomId += chars[Math.floor(Math.random() * chars.length)];
    while (rooms[roomId]) {
      roomId = '';
      for (let i = 0; i < 5; i++) roomId += chars[Math.floor(Math.random() * chars.length)];
    }

    const inviteToken = crypto.randomBytes(6).toString('hex');
    const validLeague = LEAGUES[league] ? league : 'all';
    const validGameMode = gameMode === 'sudden_death' ? 'sudden_death' : 'classic';
    const validPlayStyle = playStyle === 'relay' ? 'relay' : 'common';

    rooms[roomId] = {
      id: roomId,
      roomName: cleanName.slice(0, 28),
      password: cleanPassword || null,
      inviteToken,
      isBotMode: false,
      league: validLeague,
      gameMode: validGameMode,
      playStyle: validPlayStyle,
      randomMode: Boolean(randomMode),
      players: [{ id: socket.id, name: cleanUser, score: 0, avatar: sanitizeAvatar(avatar) }],
      phase: 'WAITING',
      teamSubmissions: {},
      commonPlayers: [],
      usedPlayerNorms: new Set(),
      passVotes: new Set(),
      timeLeft: 30,
      timerInterval: null,
      prepInterval: null,
      botGuessTimeout: null,
      nextRoundTimeout: null
    };

    socket.join(roomId);
    socket.roomId = roomId;

    const goalText = getWinGoal(rooms[roomId]) === 1 ? 'Tek Puan' : '3 Puan';
    socket.emit('joined_success', {
      roomId,
      roomName: rooms[roomId].roomName,
      inviteToken,
      hasPassword: Boolean(cleanPassword),
      playerId: socket.id,
      isBotMode: false,
      playStyle: validPlayStyle,
      players: rooms[roomId].players,
      leagueLabel: getLeagueLabel(validLeague),
      goalText
    });

    broadcastLobbies();
  });

  socket.on('join_room', ({ roomId, password, inviteToken, username, avatar }) => {
    leaveCurrentRoom(socket);

    const cleanRoomId = (roomId || '').trim().toUpperCase();
    const cleanUser = (username || '').trim() || 'Dönek Adam';
    if (!cleanRoomId) { socket.emit('error_msg', 'Lobi seç.'); return; }

    const room = rooms[cleanRoomId];
    if (!room || room.isBotMode) { socket.emit('error_msg', 'Lobi bulunamadı.'); return; }
    if (room.players.length >= 2) { socket.emit('error_msg', 'Lobi dolu (2/2).'); return; }

    const validInvite = inviteToken && room.inviteToken && inviteToken === room.inviteToken;
    if (room.password && !validInvite) {
      if ((password || '').trim() !== room.password) { socket.emit('error_msg', 'Parola hatalı.'); return; }
    }

    socket.join(cleanRoomId);
    socket.roomId = cleanRoomId;

    room.players.push({ id: socket.id, name: cleanUser, score: 0, avatar: sanitizeAvatar(avatar) });

    const goalText = getWinGoal(room) === 1 ? 'Tek Puan' : '3 Puan';
    socket.emit('joined_success', {
      roomId: cleanRoomId,
      roomName: room.roomName,
      inviteToken: room.inviteToken,
      hasPassword: Boolean(room.password),
      playerId: socket.id,
      isBotMode: false,
      playStyle: room.playStyle,
      players: room.players,
      leagueLabel: getLeagueLabel(room.league),
      goalText
    });

    io.to(cleanRoomId).emit('room_update', { players: room.players });
    broadcastLobbies();

    if (room.players.length === 2) {
      const startNote = `${getLeagueLabel(room.league)} • ${goalText}`;
      if (room.playStyle === 'relay') startRelayRound(cleanRoomId, startNote);
      else if (room.randomMode) startRandomRound(cleanRoomId, startNote);
      else resetToTeamSelection(cleanRoomId, `${startNote} — Takımını seç.`);
    }
  });

  socket.on('start_bot_game', ({ username, avatar, difficulty, randomMode, league, gameMode, playStyle }) => {
    leaveCurrentRoom(socket);

    const cleanUser = (username || 'Sen').trim() || 'Sen';
    const diff = BOT_DELAYS[difficulty] ? difficulty : 'medium';
    const diffLabels = { easy: 'Kolay', medium: 'Orta', hard: 'Zor' };
    const validLeague = LEAGUES[league] ? league : 'all';
    const validGameMode = gameMode === 'sudden_death' ? 'sudden_death' : 'classic';
    const validPlayStyle = playStyle === 'relay' ? 'relay' : 'common';
    const botRoomId = `BOT_${socket.id}`;

    const players = [
      { id: socket.id, name: cleanUser, score: 0, avatar: sanitizeAvatar(avatar) },
      { id: 'BOT', name: `Bot (${diffLabels[diff]})`, score: 0, avatar: randomBotAvatar() }
    ];

    rooms[botRoomId] = {
      id: botRoomId,
      roomName: 'Bot',
      password: null,
      inviteToken: null,
      isBotMode: true,
      botDifficulty: diff,
      league: validLeague,
      gameMode: validGameMode,
      playStyle: validPlayStyle,
      randomMode: Boolean(randomMode),
      players,
      phase: 'TEAM_SELECT',
      teamSubmissions: {},
      commonPlayers: [],
      usedPlayerNorms: new Set(),
      passVotes: new Set(),
      timeLeft: 30,
      timerInterval: null,
      prepInterval: null,
      botGuessTimeout: null,
      nextRoundTimeout: null
    };

    socket.join(botRoomId);
    socket.roomId = botRoomId;

    const goalText = validGameMode === 'sudden_death' ? 'Tek Puan' : '3 Puan';
    socket.emit('joined_success', {
      roomId: 'BOT',
      roomName: 'Bot',
      inviteToken: null,
      hasPassword: false,
      playerId: socket.id,
      isBotMode: true,
      playStyle: validPlayStyle,
      players,
      leagueLabel: getLeagueLabel(validLeague),
      goalText
    });

    const startNote = `${diffLabels[diff]} • ${getLeagueLabel(validLeague)} • ${goalText}`;
    if (validPlayStyle === 'relay') startRelayRound(botRoomId, startNote);
    else if (randomMode) startRandomRound(botRoomId, startNote);
    else resetToTeamSelection(botRoomId, `${startNote} — Takımını seç.`);
  });

  socket.on('submit_team', async ({ teamName, teamId }) => {
    const room = rooms[socket.roomId];
    if (!room || room.phase !== 'TEAM_SELECT') return;
    if (!teamName || !teamName.trim()) return;

    const leagueLabel = getLeagueLabel(room.league);

    if (room.isBotMode) {
      room.phase = 'CHECKING';
      socket.emit('team_accepted', { teamName: teamName.trim(), side: 'left' });

      try {
        const userTeamObj = await resolveTeam(teamName.trim(), room.league);
        if (!userTeamObj) { resetToTeamSelection(room.id, `"${teamName.trim()}" (${leagueLabel}) bulunamadı.`); return; }

        const pool = getLeagueClubs(room.league).filter(t => t.id !== userTeamObj.id).sort(() => Math.random() - 0.5);
        let chosenBotTeam = null;
        let common = [];

        for (const candidate of pool.slice(0, 8)) {
          const found = await findCommonPlayers(userTeamObj, candidate);
          if (found.length > 0) {
            chosenBotTeam = { id: candidate.id, label: candidate.label };
            common = found;
            break;
          }
        }

        if (!chosenBotTeam || common.length === 0) {
          resetToTeamSelection(room.id, `${userTeamObj.label} için ortak futbolcu yok.`);
          return;
        }

        startPreCountdownThenGuessing(room, userTeamObj, chosenBotTeam, common);
      } catch (err) {
        console.error('Bot takım hatası:', err);
        resetToTeamSelection(room.id, 'Bağlantı hatası.');
      }
      return;
    }

    const playerIndex = room.players.findIndex(p => p.id === socket.id);
    const side = playerIndex === 1 ? 'right' : 'left';

    room.teamSubmissions[socket.id] = { name: teamName.trim(), id: teamId || null, side };
    socket.emit('team_accepted', { teamName: teamName.trim(), side });
    socket.to(room.id).emit('opponent_team_locked', { side });

    if (Object.keys(room.teamSubmissions).length === 2) {
      room.phase = 'CHECKING';
      const subLeft = room.players[0] ? room.teamSubmissions[room.players[0].id] : Object.values(room.teamSubmissions)[0];
      const subRight = room.players[1] ? room.teamSubmissions[room.players[1].id] : Object.values(room.teamSubmissions)[1];

      if (normalize(subLeft.name) === normalize(subRight.name)) {
        resetToTeamSelection(room.id, `Aynı takım (${subLeft.name}) seçildi.`);
        return;
      }

      try {
        const [teamLeftObj, teamRightObj] = await Promise.all([
          resolveTeam(subLeft.name, room.league),
          resolveTeam(subRight.name, room.league)
        ]);

        if (!teamLeftObj || !teamRightObj) {
          const notFound = !teamLeftObj ? subLeft.name : subRight.name;
          resetToTeamSelection(room.id, `"${notFound}" (${leagueLabel}) bulunamadı.`);
          return;
        }

        if (teamLeftObj.id === teamRightObj.id) {
          resetToTeamSelection(room.id, `Aynı takım (${teamLeftObj.label}) seçildi.`);
          return;
        }

        const common = await findCommonPlayers(teamLeftObj, teamRightObj);
        if (common.length === 0) {
          resetToTeamSelection(room.id, `Ortak futbolcu bulunamadı.`);
          return;
        }

        startPreCountdownThenGuessing(room, teamLeftObj, teamRightObj, common);
      } catch (err) {
        console.error('Wikidata hatası:', err);
        resetToTeamSelection(room.id, 'Bağlantı hatası.');
      }
    }
  });

  socket.on('submit_guess', async ({ playerName, playerId }) => {
    const room = rooms[socket.roomId];
    if (!room || !playerName || !playerName.trim()) return;

    // 1) 90sn KADRO SAYMA MODU
    if (room.phase === 'RELAY_GUESSING') {
      const activePlayer = room.players[room.turnIndex];
      if (!activePlayer || activePlayer.id !== socket.id) return;

      const normInput = normalize(playerName);
      if (room.relayUsedNorms.has(normInput)) {
        socket.emit('already_used_guess', { name: playerName.trim() });
        return;
      }

      let matched = isGuessMatch(room.relayPlayersPool, playerName, playerId);

      if (!matched && room.relayClub) {
        if (playerId) {
          matched = await verifyPlayerPlayedForClubs(playerId, [room.relayClub.id]);
        }
        if (!matched) {
          matched = await liveVerifyGuessByName(playerName.trim(), [room.relayClub.id]);
        }
        if (matched && !matched.name) matched.name = playerName.trim();
      }

      if (!rooms[room.id] || room.phase !== 'RELAY_GUESSING' || room.players[room.turnIndex]?.id !== socket.id) return;

      if (matched) {
        if (room.relayUsedNorms.has(normalize(matched.name))) {
          socket.emit('already_used_guess', { name: matched.name });
          return;
        }
        acceptRelayAnswer(room, activePlayer, matched.name);
        return;
      }

      socket.emit('wrong_guess', { guess: playerName.trim() });
      return;
    }

    // 2) ORTAK FUTBOLCU MODU
    if (room.phase !== 'GUESSING') return;
    let matched = isGuessMatch(room.commonPlayers, playerName, playerId);

    if (!matched && room.activeTeamA && room.activeTeamB) {
      const reqClubs = [room.activeTeamA.id, room.activeTeamB.id];
      if (playerId) {
        matched = await verifyPlayerPlayedForClubs(playerId, reqClubs);
      }
      if (!matched) {
        matched = await liveVerifyGuessByName(playerName.trim(), reqClubs);
      }
      if (matched) {
        if (!matched.name) matched.name = playerName.trim();
        room.commonPlayers.push({ id: matched.id, name: matched.name, aliases: [] });
      }
    }

    if (!rooms[room.id] || room.phase !== 'GUESSING') return;

    if (matched) {
      if (room.usedPlayerNorms.has(normalize(matched.name))) {
        socket.emit('already_used_guess', { name: matched.name });
        return;
      }
      const winner = room.players.find(p => p.id === socket.id);
      handleRoundWin(room, winner, matched);
    } else {
      socket.emit('wrong_guess', { guess: playerName.trim() });
    }
  });

  socket.on('use_power', ({ powerType }) => {
    const room = rooms[socket.roomId];
    if (!room || (room.phase !== 'GUESSING' && room.phase !== 'RELAY_GUESSING')) return;
    if (!room.usedPowers) room.usedPowers = new Set();
    const powerKey = `${socket.id}_${powerType}`;
    if (room.usedPowers.has(powerKey)) return;

    room.usedPowers.add(powerKey);
    const actor = room.players.find(p => p.id === socket.id);
    const actorName = actor ? actor.name : 'Oyuncu';

    if (powerType === 'freeze') {
      if (room.isBotMode) {
        if (room.botGuessTimeout) clearTimeout(room.botGuessTimeout);
        room.botGuessTimeout = setTimeout(() => {
          if (!rooms[room.id]) return;
          if (room.phase === 'GUESSING') scheduleBotGuess(room);
          else if (room.phase === 'RELAY_GUESSING') scheduleBotRelayAnswer(room);
        }, 5000);
        socket.emit('power_effect', { text: '❄️ Bot 5s donduruldu!' });
      } else {
        socket.to(room.id).emit('frozen_by_power', { durationMs: 5000, byName: actorName });
        socket.emit('power_effect', { text: '❄️ Rakip 5s donduruldu!' });
      }
    } else if (powerType === 'time_boost') {
      room.timeLeft += 10;
      io.to(room.id).emit('timer_tick', { timeLeft: room.timeLeft, maxTime: room.playStyle === 'relay' ? 90 : 30 });
      io.to(room.id).emit('power_effect', { text: `⏱️ ${actorName} +10sn ekledi!` });
    } else if (powerType === 'hint') {
      const sourcePool = room.phase === 'RELAY_GUESSING' ? room.relayPlayersPool : room.commonPlayers;
      const usedSet = room.phase === 'RELAY_GUESSING' ? room.relayUsedNorms : room.usedPlayerNorms;
      const available = sourcePool.filter(p => !usedSet.has(normalize(p.name)));
      const pool = available.length > 0 ? available : sourcePool;
      if (pool.length > 0) {
        const sample = pool[Math.floor(Math.random() * pool.length)];
        const masked = sample.name.split(' ').map(w => (w.length > 1 ? w[0] + '*'.repeat(Math.min(w.length - 1, 4)) : w)).join(' ');
        socket.emit('hint_received', { hint: `💡 ${masked}` });
      }
    }
  });

  socket.on('request_pass', () => {
    const room = rooms[socket.roomId];
    if (!room || room.phase !== 'GUESSING') return;

    if (room.isBotMode) { handleRoundNoWinner(room, '⏭️ PAS GEÇİLDİ!'); return; }

    if (!room.passVotes) room.passVotes = new Set();
    room.passVotes.add(socket.id);

    if (room.passVotes.size >= 2) {
      handleRoundNoWinner(room, '⏭️ ORTAK PAS!');
    } else {
      const voter = room.players.find(p => p.id === socket.id);
      io.to(room.id).emit('pass_status', { message: `${voter ? voter.name : 'Rakip'} pas dedi (1/2)` });
    }
  });

  socket.on('send_emoji', ({ emoji }) => {
    const room = rooms[socket.roomId];
    if (!room) return;
    const allowed = ['😂', '🔥', '🤫', '👏', '😱'];
    if (!allowed.includes(emoji)) return;
    const idx = room.players.findIndex(p => p.id === socket.id);
    const sender = room.players[idx];
    io.to(room.id).emit('receive_emoji', { emoji, senderName: sender ? sender.name : '', senderSide: idx === 1 ? 'right' : 'left' });
  });

 socket.on('send_taunt', ({ text }) => {
    const room = rooms[socket.roomId];
    if (!room) return;
    const allowed = ['Çok kolaydı!', 'Nasıl bildin?!', '47 NUMARA', 'BOOOOOKKKK'];
    if (!allowed.includes(text)) return;
    const idx = room.players.findIndex(p => p.id === socket.id);
    const sender = room.players[idx];
    io.to(room.id).emit('receive_taunt', { text, senderName: sender ? sender.name : '', senderSide: idx === 1 ? 'right' : 'left' });
  });

  socket.on('send_taunt_sound', () => {
    const room = rooms[socket.roomId];
    if (!room) return;
    const now = Date.now();
    if (socket.lastTauntSoundAt && now - socket.lastTauntSoundAt < 3500) return;
    socket.lastTauntSoundAt = now;
    const idx = room.players.findIndex(p => p.id === socket.id);
    const sender = room.players[idx];
    io.to(room.id).emit('receive_taunt_sound', {
      senderName: sender ? sender.name : 'Oyuncu',
      senderSide: idx === 1 ? 'right' : 'left'
    });
  });

  socket.on('request_rematch', () => {
    const room = rooms[socket.roomId];
    if (!room || room.phase !== 'GAME_OVER') return;

    const goalLabel = getWinGoal(room) === 1 ? 'Tek Puan' : '3 Puan';
    const note = `🔥 Yeni maç (${goalLabel})`;

    room.usedPlayerNorms = new Set();
    room.usedPowers = new Set();

    if (room.isBotMode) {
      room.players.forEach(p => { p.score = 0; });
      if (room.playStyle === 'relay') startRelayRound(room.id, note);
      else if (room.randomMode) startRandomRound(room.id, note);
      else resetToTeamSelection(room.id, `${note} — Takımını seç.`);
      return;
    }

    if (!room.rematchVotes) room.rematchVotes = new Set();
    room.rematchVotes.add(socket.id);

    if (room.rematchVotes.size >= 2 && room.players.length === 2) {
      room.players.forEach(p => { p.score = 0; });
      room.rematchVotes.clear();
      if (room.playStyle === 'relay') startRelayRound(room.id, note);
      else if (room.randomMode) startRandomRound(room.id, note);
      else resetToTeamSelection(room.id, `${note} — Takımları seç.`);
    } else {
      const voter = room.players.find(p => p.id === socket.id);
      io.to(room.id).emit('rematch_status', { message: `${voter ? voter.name : 'Rakip'} hazır (${room.rematchVotes.size}/2)` });
    }
  });

  socket.on('leave_room', () => leaveCurrentRoom(socket));
  socket.on('disconnect', () => leaveCurrentRoom(socket));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Sunucu çalışıyor: http://localhost:${PORT}`);
});
