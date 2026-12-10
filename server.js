const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 10000;
const USER_AGENT = 'DonekAdamlarServer/3.0 (https://onrender.com)';

app.use(express.static(path.join(__dirname, 'public')));

const LEAGUE_LABELS = {
  all: 'Tüm Ligler',
  super_lig: 'Süper Lig',
  premier_league: 'Premier League',
  la_liga: 'La Liga',
  serie_a: 'Serie A',
  bundesliga: 'Bundesliga'
};

const CLUBS = [
  // Süper Lig
  { id: 'Q495299', name: 'Galatasaray', league: 'super_lig', aliases: ['gs', 'cimbom'] },
  { id: 'Q6601875', name: 'Fenerbahçe', league: 'super_lig', aliases: ['fb', 'fener'] },
  { id: 'Q172567', name: 'Beşiktaş', league: 'super_lig', aliases: ['bjk', 'kartal'] },
  { id: 'Q192641', name: 'Trabzonspor', league: 'super_lig', aliases: ['ts', 'trabzon'] },
  { id: 'Q43710', name: 'Antalyaspor', league: 'super_lig', aliases: ['antalya'] },
  { id: 'Q857938', name: 'Başakşehir', league: 'super_lig', aliases: ['istanbul basaksehir', 'ibb'] },
  { id: 'Q372599', name: 'Sivasspor', league: 'super_lig', aliases: ['sivas'] },
  { id: 'Q513237', name: 'Konyaspor', league: 'super_lig', aliases: ['konya'] },
  { id: 'Q216880', name: 'Göztepe', league: 'super_lig', aliases: ['gozgoz'] },
  { id: 'Q329596', name: 'Kasımpaşa', league: 'super_lig', aliases: ['kasimpasa'] },
  { id: 'Q504964', name: 'Kayserispor', league: 'super_lig', aliases: ['kayseri'] },
  { id: 'Q512872', name: 'Alanyaspor', league: 'super_lig', aliases: ['alanya'] },
  { id: 'Q370506', name: 'Samsunspor', league: 'super_lig', aliases: ['samsun'] },
  { id: 'Q430107', name: 'Adana Demirspor', league: 'super_lig', aliases: ['ads', 'adana demir'] },
  { id: 'Q218998', name: 'Gençlerbirliği', league: 'super_lig', aliases: ['gencler'] },
  { id: 'Q223438', name: 'Bursaspor', league: 'super_lig', aliases: ['bursa'] },
  { id: 'Q223448', name: 'MKE Ankaragücü', league: 'super_lig', aliases: ['ankaragucu'] },
  { id: 'Q223453', name: 'Çaykur Rizespor', league: 'super_lig', aliases: ['rize', 'rizespor'] },

  // Premier League
  { id: 'Q18656', name: 'Manchester United', league: 'premier_league', aliases: ['man utd', 'manchester utd', 'united'] },
  { id: 'Q50602', name: 'Manchester City', league: 'premier_league', aliases: ['man city', 'city'] },
  { id: 'Q9616', name: 'Chelsea', league: 'premier_league', aliases: ['chelsea fc'] },
  { id: 'Q9617', name: 'Arsenal', league: 'premier_league', aliases: ['arsenal fc', 'topcular'] },
  { id: 'Q1130849', name: 'Liverpool', league: 'premier_league', aliases: ['liverpool fc', 'lfc'] },
  { id: 'Q18741', name: 'Tottenham Hotspur', league: 'premier_league', aliases: ['tottenham', 'spurs'] },
  { id: 'Q18732', name: 'Aston Villa', league: 'premier_league', aliases: ['villa'] },
  { id: 'Q18729', name: 'Newcastle United', league: 'premier_league', aliases: ['newcastle'] },
  { id: 'Q18750', name: 'West Ham United', league: 'premier_league', aliases: ['west ham'] },
  { id: 'Q5794', name: 'Everton', league: 'premier_league', aliases: ['everton fc'] },
  { id: 'Q19477', name: 'Leicester City', league: 'premier_league', aliases: ['leicester'] },

  // La Liga
  { id: 'Q7156', name: 'Barcelona', league: 'la_liga', aliases: ['fc barcelona', 'barca'] },
  { id: 'Q8682', name: 'Real Madrid', league: 'la_liga', aliases: ['real', 'madrid'] },
  { id: 'Q8701', name: 'Atlético Madrid', league: 'la_liga', aliases: ['atletico', 'atleti'] },
  { id: 'Q10372', name: 'Sevilla', league: 'la_liga', aliases: ['sevilla fc'] },
  { id: 'Q10378', name: 'Valencia', league: 'la_liga', aliases: ['valencia cf'] },
  { id: 'Q12297', name: 'Villarreal', league: 'la_liga', aliases: ['villarreal cf'] },
  { id: 'Q8673', name: 'Athletic Bilbao', league: 'la_liga', aliases: ['bilbao', 'athletic club'] },
  { id: 'Q10375', name: 'Real Sociedad', league: 'la_liga', aliases: ['sociedad'] },
  { id: 'Q8705', name: 'Real Betis', league: 'la_liga', aliases: ['betis'] },

  // Serie A
  { id: 'Q631', name: 'Inter', league: 'serie_a', aliases: ['inter milan', 'internazionale'] },
  { id: 'Q1543', name: 'Milan', league: 'serie_a', aliases: ['ac milan'] },
  { id: 'Q1422', name: 'Juventus', league: 'serie_a', aliases: ['juve'] },
  { id: 'Q2739', name: 'Roma', league: 'serie_a', aliases: ['as roma'] },
  { id: 'Q2641', name: 'Napoli', league: 'serie_a', aliases: ['ssc napoli'] },
  { id: 'Q2609', name: 'Lazio', league: 'serie_a', aliases: ['ss lazio'] },
  { id: 'Q2052', name: 'Fiorentina', league: 'serie_a', aliases: ['acf fiorentina'] },
  { id: 'Q1893', name: 'Atalanta', league: 'serie_a', aliases: ['atalanta bc'] },

  // Bundesliga
  { id: 'Q15789', name: 'Bayern Münih', league: 'bundesliga', aliases: ['bayern', 'bayern munich', 'fc bayern'] },
  { id: 'Q41420', name: 'Borussia Dortmund', league: 'bundesliga', aliases: ['dortmund', 'bvb'] },
  { id: 'Q104765', name: 'Bayer Leverkusen', league: 'bundesliga', aliases: ['leverkusen'] },
  { id: 'Q154191', name: 'RB Leipzig', league: 'bundesliga', aliases: ['leipzig'] },
  { id: 'Q38245', name: 'Eintracht Frankfurt', league: 'bundesliga', aliases: ['frankfurt'] },
  { id: 'Q2228', name: 'VfB Stuttgart', league: 'bundesliga', aliases: ['stuttgart'] },
  { id: 'Q44329', name: 'Schalke 04', league: 'bundesliga', aliases: ['schalke'] },

  // Avrupa Devleri (Tüm Ligler havuzu)
  { id: 'Q483020', name: 'Paris Saint-Germain', league: 'europe', aliases: ['psg', 'paris'] },
  { id: 'Q48288', name: 'Olympique Lyonnais', league: 'europe', aliases: ['lyon'] },
  { id: 'Q132885', name: 'Olympique de Marseille', league: 'europe', aliases: ['marsilya', 'marseille'] },
  { id: 'Q180323', name: 'AS Monaco', league: 'europe', aliases: ['monaco'] },
  { id: 'Q81888', name: 'Ajax', league: 'europe', aliases: ['afc ajax'] },
  { id: 'Q11934', name: 'PSV Eindhoven', league: 'europe', aliases: ['psv'] },
  { id: 'Q124727', name: 'Feyenoord', league: 'europe', aliases: [] },
  { id: 'Q128446', name: 'Porto', league: 'europe', aliases: ['fc porto'] },
  { id: 'Q131499', name: 'Benfica', league: 'europe', aliases: ['sl benfica'] },
  { id: 'Q756784', name: 'Sporting CP', league: 'europe', aliases: ['sporting', 'sporting lizbon'] }
];

// Garanti derbi / popüler ortak futbolcular (ek güvence)
const VERIFIED_COMMON_PLAYERS = [
  { id: 'Q318928', name: 'Burak Yılmaz', clubs: ['Q495299', 'Q6601875', 'Q172567', 'Q192641'] },
  { id: 'Q558050', name: 'Caner Erkin', clubs: ['Q495299', 'Q6601875', 'Q172567', 'Q631'] },
  { id: 'Q558042', name: 'Gökhan Gönül', clubs: ['Q6601875', 'Q172567', 'Q218998'] },
  { id: 'Q455305', name: 'Mehmet Topal', clubs: ['Q495299', 'Q6601875', 'Q172567', 'Q857938', 'Q10378'] },
  { id: 'Q213031', name: 'Emre Belözoğlu', clubs: ['Q495299', 'Q6601875', 'Q857938', 'Q631', 'Q18729', 'Q8701'] },
  { id: 'Q954392', name: 'Sergen Yalçın', clubs: ['Q495299', 'Q6601875', 'Q172567', 'Q192641'] },
  { id: 'Q313114', name: 'Haim Revivo', clubs: ['Q495299', 'Q6601875'] },
  { id: 'Q717134', name: 'Tümer Metin', clubs: ['Q6601875', 'Q172567'] },
  { id: 'Q350763', name: 'Colin Kazım-Richards', clubs: ['Q495299', 'Q6601875', 'Q223438', 'Q124727'] },
  { id: 'Q734614', name: 'Serdar Aziz', clubs: ['Q495299', 'Q6601875', 'Q223438'] },
  { id: 'Q20988749', name: 'Michy Batshuayi', clubs: ['Q495299', 'Q6601875', 'Q172567', 'Q9616', 'Q41420', 'Q10378', 'Q132885'] },
  { id: 'Q16234469', name: 'Gedson Fernandes', clubs: ['Q495299', 'Q172567', 'Q223453', 'Q131499', 'Q18741'] },
  { id: 'Q15830868', name: 'Rafa Silva', clubs: ['Q172567', 'Q131499'] },
  { id: 'Q2791568', name: 'Rachid Ghezzal', clubs: ['Q172567', 'Q223453', 'Q48288', 'Q180323', 'Q19477', 'Q2052'] },
  { id: 'Q2805514', name: 'Ozan Tufan', clubs: ['Q6601875', 'Q192641', 'Q512872', 'Q223438'] },
  { id: 'Q46896', name: 'Zlatan Ibrahimović', clubs: ['Q7156', 'Q631', 'Q1543', 'Q1422', 'Q18656', 'Q483020', 'Q81888'] },
  { id: 'Q529207', name: 'Ronaldo Nazário', clubs: ['Q7156', 'Q8682', 'Q631', 'Q1543', 'Q11934'] },
  { id: 'Q165115', name: 'Andrea Pirlo', clubs: ['Q631', 'Q1543', 'Q1422'] },
  { id: 'Q483051', name: 'Clarence Seedorf', clubs: ['Q8682', 'Q631', 'Q1543', 'Q81888'] },
  { id: 'Q179126', name: 'Hakan Çalhanoğlu', clubs: ['Q631', 'Q1543', 'Q104765'] },
  { id: 'Q17497', name: 'Luís Figo', clubs: ['Q7156', 'Q8682', 'Q631', 'Q756784'] },
  { id: 'Q172025', name: 'Samuel Eto\'o', clubs: ['Q7156', 'Q8682', 'Q631', 'Q9616', 'Q5794', 'Q43710', 'Q513237'] },
  { id: 'Q182756', name: 'Thibaut Courtois', clubs: ['Q8682', 'Q8701', 'Q9616'] },
  { id: 'Q192871', name: 'Cesc Fàbregas', clubs: ['Q7156', 'Q9616', 'Q9617', 'Q180323'] },
  { id: 'Q172372', name: 'Robin van Persie', clubs: ['Q6601875', 'Q18656', 'Q9617', 'Q124727'] },
  { id: 'Q164551', name: 'Alexis Sánchez', clubs: ['Q7156', 'Q18656', 'Q9617', 'Q631', 'Q132885'] },
  { id: 'Q152849', name: 'Robert Lewandowski', clubs: ['Q7156', 'Q15789', 'Q41420'] },
  { id: 'Q153533', name: 'İlkay Gündoğan', clubs: ['Q7156', 'Q50602', 'Q41420'] },
  { id: 'Q151823', name: 'Toni Kroos', clubs: ['Q8682', 'Q15789', 'Q104765'] }
];

function normalizeText(str) {
  return String(str || '')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const CLUB_BY_ID = new Map(CLUBS.map(c => [c.id, c]));
const CLUB_PLAYERS_MAP = new Map();
let GLOBAL_PLAYER_INDEX = [];

function loadLocalDatabase() {
  const dbPath = path.join(__dirname, 'data', 'teams_30y.json');
  CLUB_PLAYERS_MAP.clear();
  const globalSeen = new Set();
  const globalList = [];

  if (fs.existsSync(dbPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
      for (const [clubId, entry] of Object.entries(raw)) {
        const list = [];
        const seenInClub = new Set();
        for (const p of entry.players || []) {
          if (!p || !p.id || !p.name) continue;
          const norm = normalizeText(p.name);
          if (!norm || seenInClub.has(p.id)) continue;
          seenInClub.add(p.id);
          list.push({ id: p.id, name: p.name, norm });

          if (!globalSeen.has(p.id)) {
            globalSeen.add(p.id);
            globalList.push({ id: p.id, name: p.name, norm });
          }
        }
        CLUB_PLAYERS_MAP.set(clubId, list);
      }
    } catch (err) {
      console.error('Yerel veritabanı okuma hatası:', err.message);
    }
  }

  // Garanti listeyi de belleğe ekle
  for (const vp of VERIFIED_COMMON_PLAYERS) {
    const norm = normalizeText(vp.name);
    if (!globalSeen.has(vp.id)) {
      globalSeen.add(vp.id);
      globalList.push({ id: vp.id, name: vp.name, norm });
    }
    for (const cid of vp.clubs) {
      const arr = CLUB_PLAYERS_MAP.get(cid) || [];
      if (!arr.some(x => x.id === vp.id || x.norm === norm)) {
        arr.push({ id: vp.id, name: vp.name, norm });
        CLUB_PLAYERS_MAP.set(cid, arr);
      }
    }
  }

  GLOBAL_PLAYER_INDEX = globalList;
  console.log(`Yerel veritabanı yüklendi: ${CLUB_PLAYERS_MAP.size} takım, ${GLOBAL_PLAYER_INDEX.length} benzersiz futbolcu.`);
}

loadLocalDatabase();
async function repairSparseClubs() {
  const sparseClubs = CLUBS.filter(c => (CLUB_PLAYERS_MAP.get(c.id) || []).length < 40);
  if (!sparseClubs.length) return;

  const knownIds = new Set(CLUBS.map(c => c.id));
  let updated = false;

  for (const club of sparseClubs) {
    const currentList = CLUB_PLAYERS_MAP.get(club.id) || [];
    const candidateIds = new Set();
    const queries = [club.name, `${club.name} futbol`, `${club.name} FK`, `${club.name} SK`];

    for (const q of queries) {
      for (const lang of ['tr', 'en']) {
        try {
          const url = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(q)}&language=${lang}&format=json&limit=8`;
          const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(6000) });
          const data = await res.json();
          for (const item of data.search || []) {
            if (!knownIds.has(item.id)) candidateIds.add(item.id);
          }
        } catch {}
      }
      if (candidateIds.size >= 8) break;
    }

    let bestList = currentList;
    for (const candId of Array.from(candidateIds).slice(0, 8)) {
      try {
        const sparql = `SELECT DISTINCT ?player ?playerLabel WHERE { ?player wdt:P54 wd:${candId} . SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en". } } LIMIT 1500`;
        const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
        const res = await fetch(url, {
          headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/sparql-results+json' },
          signal: AbortSignal.timeout(12000)
        });
        if (!res.ok) continue;
        const data = await res.json();
        const parsed = [];
        const seen = new Set();
        for (const b of data.results?.bindings || []) {
          const id = b.player?.value?.split('/').pop();
          const name = b.playerLabel?.value;
          const norm = normalizeText(name);
          if (!id || !name || !norm || /^Q\d+$/.test(name) || seen.has(id)) continue;
          seen.add(id);
          parsed.push({ id, name, norm });
        }
        if (parsed.length > bestList.length) bestList = parsed;
        if (bestList.length >= 200) break;
      } catch {}
    }

    if (bestList.length > currentList.length) {
      CLUB_PLAYERS_MAP.set(club.id, bestList);
      updated = true;
      console.log(`Eksik takım onarıldı: ${club.name} (${currentList.length} -> ${bestList.length} futbolcu)`);
    }
  }

  if (updated) {
    const dbPath = path.join(__dirname, 'data', 'teams_30y.json');
    const outObj = {};
    for (const c of CLUBS) {
      outObj[c.id] = {
        label: c.name,
        players: (CLUB_PLAYERS_MAP.get(c.id) || []).map(p => ({ id: p.id, name: p.name }))
      };
    }
    try {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
      fs.writeFileSync(dbPath, JSON.stringify(outObj, null, 2), 'utf8');
    } catch {}
  }
}

setTimeout(repairSparseClubs, 3000);

function getCommonPlayers(teamAId, teamBId) {
  const listA = CLUB_PLAYERS_MAP.get(teamAId) || [];
  const listB = CLUB_PLAYERS_MAP.get(teamBId) || [];
  const idsB = new Set(listB.map(p => p.id));
  const normsB = new Set(listB.map(p => p.norm));

  const common = [];
  const addedNorms = new Set();

  for (const p of listA) {
    if ((idsB.has(p.id) || normsB.has(p.norm)) && !addedNorms.has(p.norm)) {
      addedNorms.add(p.norm);
      common.push(p);
    }
  }

  for (const vp of VERIFIED_COMMON_PLAYERS) {
    if (vp.clubs.includes(teamAId) && vp.clubs.includes(teamBId)) {
      const norm = normalizeText(vp.name);
      if (!addedNorms.has(norm)) {
        addedNorms.add(norm);
        common.push({ id: vp.id, name: vp.name, norm });
      }
    }
  }

  return common;
}

function matchGuessInPool(guessName, guessId, pool) {
  if (guessId) {
    const byId = pool.find(p => p.id === guessId);
    if (byId) return byId;
  }
  const normGuess = normalizeText(guessName);
  if (!normGuess) return null;

  const exact = pool.find(p => p.norm === normGuess);
  if (exact) return exact;

  // Tek kelime (soyad veya ad) eşleşmesi (en az 3 harf)
  if (normGuess.length >= 3 && !normGuess.includes(' ')) {
    const tokenMatches = pool.filter(p => p.norm.split(' ').includes(normGuess));
    if (tokenMatches.length >= 1) return tokenMatches[0];
  }

  return null;
}

async function verifyCommonPlayerLive(playerId, teamAId, teamBId) {
  if (!playerId || !/^Q\d+$/.test(playerId) || !/^Q\d+$/.test(teamAId) || !/^Q\d+$/.test(teamBId)) return false;
  try {
    const sparql = `ASK { wd:${playerId} wdt:P54 wd:${teamAId}, wd:${teamBId} . }`;
    const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/sparql-results+json' },
      signal: AbortSignal.timeout(4500)
    });
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data.boolean);
  } catch {
    return false;
  }
}

async function verifySingleClubPlayerLive(playerId, clubId) {
  if (!playerId || !/^Q\d+$/.test(playerId) || !/^Q\d+$/.test(clubId)) return false;
  try {
    const sparql = `ASK { wd:${playerId} wdt:P54 wd:${clubId} . }`;
    const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/sparql-results+json' },
      signal: AbortSignal.timeout(4500)
    });
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data.boolean);
  } catch {
    return false;
  }
}

function getLeagueClubs(league) {
  if (!league || league === 'all') return CLUBS;
  return CLUBS.filter(c => c.league === league);
}

function resolveClubInput(teamName, teamId, league) {
  const allowed = getLeagueClubs(league);
  if (teamId) {
    const foundById = allowed.find(c => c.id === teamId) || CLUB_BY_ID.get(teamId);
    if (foundById) return foundById;
  }
  const q = normalizeText(teamName);
  if (!q) return null;

  let match = allowed.find(c => normalizeText(c.name) === q || (c.aliases || []).some(a => normalizeText(a) === q));
  if (match) return match;

  match = allowed.find(c => normalizeText(c.name).includes(q) || (c.aliases || []).some(a => normalizeText(a).includes(q)));
  if (match) return match;

  if (teamId && /^Q\d+$/.test(teamId) && teamName) {
    return { id: teamId, name: teamName.trim(), league: league || 'all', aliases: [] };
  }
  return null;
}

function pickRandomValidPair(league) {
  const pool = getLeagueClubs(league);
  for (let attempt = 0; attempt < 60; attempt++) {
    const i = Math.floor(Math.random() * pool.length);
    let j = Math.floor(Math.random() * pool.length);
    if (i === j) j = (j + 1) % pool.length;
    const common = getCommonPlayers(pool[i].id, pool[j].id);
    if (common.length >= 3) {
      return { teamA: pool[i], teamB: pool[j], common };
    }
  }
  return {
    teamA: CLUB_BY_ID.get('Q495299'),
    teamB: CLUB_BY_ID.get('Q6601875'),
    common: getCommonPlayers('Q495299', 'Q6601875')
  };
}

function pickRandomRelayClub(league) {
  const pool = getLeagueClubs(league);
  const rich = pool.filter(c => (CLUB_PLAYERS_MAP.get(c.id) || []).length >= 40);
  const list = rich.length ? rich : pool;
  return list[Math.floor(Math.random() * list.length)];
}

// --- REST API ENDPOINTLERİ ---

app.get('/api/lobbies', (req, res) => {
  res.json(getPublicLobbiesList());
});

app.get('/api/download-db', (req, res) => {
  const dbPath = path.join(__dirname, 'data', 'teams_30y.json');
  if (!fs.existsSync(dbPath)) return res.status(404).send('Veritabani bulunamadi');
  res.download(dbPath, 'teams_30y.json');
});

app.get('/api/search-teams', (req, res) => {
  const q = normalizeText(req.query.q || '');
  const league = req.query.league || 'all';
  if (!q) return res.json([]);

  const pool = getLeagueClubs(league);
  const matches = pool
    .filter(c => normalizeText(c.name).includes(q) || (c.aliases || []).some(a => normalizeText(a).includes(q)))
    .slice(0, 10)
    .map(c => ({ id: c.id, name: c.name }));

  res.json(matches);
});

app.get('/api/search-players', async (req, res) => {
  const rawQ = String(req.query.q || '').trim();
  const q = normalizeText(rawQ);
  if (q.length < 2) return res.json([]);

  const startsWith = [];
  const includes = [];

  for (const p of GLOBAL_PLAYER_INDEX) {
    if (p.norm.startsWith(q) || p.norm.split(' ').some(w => w.startsWith(q))) {
      startsWith.push({ id: p.id, name: p.name });
    } else if (p.norm.includes(q)) {
      includes.push({ id: p.id, name: p.name });
    }
    if (startsWith.length >= 12) break;
  }

  const combined = [...startsWith, ...includes].slice(0, 12);
  if (combined.length >= 5) return res.json(combined);

  // Yerelde az sonuç varsa Wikidata canlı tamamlama
  try {
    const url = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(rawQ)}&language=tr&uselang=tr&format=json&limit=8`;
    const r = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(3500) });
    const data = await r.json();
    const seen = new Set(combined.map(x => x.id));
    for (const item of data.search || []) {
      const desc = (item.description || '').toLowerCase();
      if ((desc.includes('futbol') || desc.includes('football') || desc.includes('soccer')) && !seen.has(item.id)) {
        seen.add(item.id);
        combined.push({ id: item.id, name: item.label });
      }
    }
  } catch {}

  res.json(combined.slice(0, 12));
});

// --- ODA & OYUN YÖNETİMİ ---

const rooms = {};

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return rooms[code] ? generateRoomCode() : code;
}

function getWinGoal(gameMode) {
  return gameMode === 'sudden_death' ? 1 : 3;
}

function getGoalText(gameMode) {
  return gameMode === 'sudden_death' ? 'Tek Can' : '3 Puan';
}

function isRoomGoldenGoal(room) {
  if (room.gameMode === 'sudden_death') return true;
  if (room.players.length < 2) return false;
  const target = room.winGoal - 1;
  return room.players[0].score >= target && room.players[1].score >= target;
}

function sanitizePlayers(room) {
  return room.players.map(p => ({
    id: p.id,
    name: p.name,
    avatar: p.avatar,
    score: p.score
  }));
}

function getPublicLobbiesList() {
  const list = [];
  for (const r of Object.values(rooms)) {
    if (r.isBotMode || r.players.length !== 1) continue;
    list.push({
      roomId: r.id,
      roomName: r.roomName,
      playStyleLabel: r.playStyle === 'relay' ? '💣 90sn Kadro' : '⚽ Ortak Oyuncu',
      leagueLabel: LEAGUE_LABELS[r.league] || 'Tüm Ligler',
      goalText: getGoalText(r.gameMode),
      hasPassword: Boolean(r.password)
    });
  }
  return list;
}

function broadcastLobbies() {
  io.emit('lobbies_updated', getPublicLobbiesList());
}

function clearRoomTimers(room) {
  if (!room) return;
  clearInterval(room.roundTimer);
  clearInterval(room.countdownTimer);
  clearTimeout(room.nextRoundTimer);
  clearTimeout(room.botTimer);
  room.roundTimer = null;
  room.countdownTimer = null;
  room.nextRoundTimer = null;
  room.botTimer = null;
}

function scheduleBotCommonGuess(room, delayOverrideMs = null) {
  if (!room.isBotMode || room.phase !== 'guessing') return;
  clearTimeout(room.botTimer);

  const ranges = { easy: [15000, 22000], medium: [9000, 15000], hard: [5000, 9500] };
  const [minMs, maxMs] = ranges[room.botDifficulty] || ranges.medium;
  const delay = delayOverrideMs !== null ? delayOverrideMs : (minMs + Math.floor(Math.random() * (maxMs - minMs)));

  room.botTimer = setTimeout(() => {
    if (room.phase !== 'guessing') return;
    const unused = room.commonPlayers.filter(p => !room.usedPlayerNorms.has(p.norm));
    if (!unused.length) return;
    const pick = unused[Math.floor(Math.random() * unused.length)];
    handleCommonRoundWin(room, 'BOT', pick.name);
  }, delay);
}

function scheduleBotRelayTurn(room, delayOverrideMs = null) {
  if (!room.isBotMode || room.phase !== 'relay_guessing') return;
  const currentPlayer = room.players[room.relayTurnIndex];
  if (!currentPlayer || currentPlayer.id !== 'BOT') return;

  clearTimeout(room.botTimer);
  const ranges = { easy: [4500, 7500], medium: [3000, 5200], hard: [1800, 3400] };
  const [minMs, maxMs] = ranges[room.botDifficulty] || ranges.medium;
  const delay = delayOverrideMs !== null ? delayOverrideMs : (minMs + Math.floor(Math.random() * (maxMs - minMs)));

  room.botTimer = setTimeout(() => {
    if (room.phase !== 'relay_guessing') return;
    const turnP = room.players[room.relayTurnIndex];
    if (!turnP || turnP.id !== 'BOT') return;

    const unused = room.relayClubPlayers.filter(p => !room.usedPlayerNorms.has(p.norm));
    if (!unused.length) return;
    const pick = unused[Math.floor(Math.random() * unused.length)];
    processRelayCorrectAnswer(room, 'BOT', pick);
  }, delay);
}

function startNewRound(room) {
  if (!room || room.players.length < 2) return;
  clearRoomTimers(room);

  room.usedPlayerNorms = new Set();
  room.passRequests = new Set();
  room.teamSelections = {};
  room.roundStartedAt = null;
  const golden = isRoomGoldenGoal(room);

  if (room.playStyle === 'relay') {
    const club = pickRandomRelayClub(room.league);
    room.relayClub = club;
    room.relayClubPlayers = CLUB_PLAYERS_MAP.get(club.id) || [];
    room.relayNamedList = [];
    room.relayTurnIndex = Math.floor(Math.random() * 2);
    room.phase = 'relay_guessing';
    room.timeLeft = 90;
    room.maxTime = 90;
    room.roundStartedAt = Date.now();

    const turnPlayer = room.players[room.relayTurnIndex];
    const turnSide = room.relayTurnIndex === 1 ? 'right' : 'left';

    io.to(room.id).emit('phase_relay_guessing', {
      clubName: club.name,
      timeLeft: room.timeLeft,
      turnPlayerId: turnPlayer.id,
      turnPlayerName: turnPlayer.name,
      turnSide,
      namedList: room.relayNamedList,
      isGoldenGoal: golden
    });

    if (room.isBotMode && turnPlayer.id === 'BOT') scheduleBotRelayTurn(room);

    room.roundTimer = setInterval(() => {
      room.timeLeft -= 1;
      io.to(room.id).emit('timer_tick', { timeLeft: room.timeLeft, maxTime: room.maxTime });

      if (room.timeLeft <= 0) {
        clearRoomTimers(room);
        const loserIndex = room.relayTurnIndex;
        const winnerIndex = 1 - loserIndex;
        const winner = room.players[winnerIndex];
        winner.score += 1;

        if (winner.score >= room.winGoal) {
          room.phase = 'gameover';
          io.to(room.id).emit('game_over', {
            winner: { id: winner.id, name: winner.name, avatar: winner.avatar },
            lastAnswer: `${club.name} Süre Doldu`,
            winGoal: room.winGoal,
            elapsedSec: 90,
            players: sanitizePlayers(room)
          });
        } else {
          room.phase = 'round_end';
          io.to(room.id).emit('round_won', {
            winnerId: winner.id,
            winnerName: winner.name,
            winnerAvatar: winner.avatar,
            answer: `${club.name} (Süre rakibin sırasında bitti)`,
            elapsedSec: 90,
            players: sanitizePlayers(room)
          });
          room.nextRoundTimer = setTimeout(() => startNewRound(room), 5200);
        }
      }
    }, 1000);

    return;
  }

  // ORTAK OYUNCU MODU
  if (room.randomMode) {
    room.phase = 'random_loading';
    io.to(room.id).emit('random_loading', {
      message: '🎲 Rastgele takımlar eşleştiriliyor...',
      players: sanitizePlayers(room)
    });

    const pair = pickRandomValidPair(room.league);
    room.nextRoundTimer = setTimeout(() => {
      beginCountdownAndGuessing(room, pair.teamA, pair.teamB, pair.common);
    }, 900);
  } else {
    room.phase = 'team_select';
    io.to(room.id).emit('phase_team_select', {
      message: 'Takımını seç!',
      players: sanitizePlayers(room),
      leagueLabel: LEAGUE_LABELS[room.league] || 'Tüm Ligler',
      isGoldenGoal: golden
    });
  }
}

function beginCountdownAndGuessing(room, teamA, teamB, commonPlayers) {
  clearRoomTimers(room);
  room.teamA = teamA;
  room.teamB = teamB;
  room.commonPlayers = commonPlayers;
  room.phase = 'countdown';

  let countdown = 5;
  const golden = isRoomGoldenGoal(room);
  const bannerMsg = `${teamA.name} ⚔️ ${teamB.name}`;

  io.to(room.id).emit('teams_locked_countdown', {
    teamA: teamA.name,
    teamB: teamB.name,
    commonCount: commonPlayers.length,
    countdown,
    bannerMsg,
    isGoldenGoal: golden
  });

  room.countdownTimer = setInterval(() => {
    countdown -= 1;
    if (countdown > 0) {
      io.to(room.id).emit('countdown_tick', {
        teamA: teamA.name,
        teamB: teamB.name,
        countdown
      });
    } else {
      clearInterval(room.countdownTimer);
      room.countdownTimer = null;
      startCommonGuessingPhase(room);
    }
  }, 1000);
}

function startCommonGuessingPhase(room) {
  room.phase = 'guessing';
  room.timeLeft = 30;
  room.maxTime = 30;
  room.roundStartedAt = Date.now();
  const golden = isRoomGoldenGoal(room);
  const bannerMsg = `${room.teamA.name} ⚔️ ${room.teamB.name}`;

  io.to(room.id).emit('phase_guessing', {
    teamA: room.teamA.name,
    teamB: room.teamB.name,
    commonCount: room.commonPlayers.length,
    timeLeft: room.timeLeft,
    bannerMsg,
    isGoldenGoal: golden
  });

  if (room.isBotMode) scheduleBotCommonGuess(room);

  room.roundTimer = setInterval(() => {
    room.timeLeft -= 1;
    io.to(room.id).emit('timer_tick', { timeLeft: room.timeLeft, maxTime: room.maxTime });

    if (room.timeLeft <= 0) {
      clearRoomTimers(room);
      room.phase = 'round_end';
      const samples = room.commonPlayers.slice(0, 3).map(p => p.name);
      io.to(room.id).emit('round_no_winner', {
        title: 'SÜRE DOLDU!',
        samplePlayers: samples,
        players: sanitizePlayers(room)
      });
      room.nextRoundTimer = setTimeout(() => startNewRound(room), 5200);
    }
  }, 1000);
}

function handleCommonRoundWin(room, winnerId, answerName) {
  if (room.phase !== 'guessing') return;
  clearRoomTimers(room);

  const winner = room.players.find(p => p.id === winnerId);
  if (!winner) return;

  winner.score += 1;
  const elapsedSec = room.roundStartedAt ? Math.max(1, Math.round((Date.now() - room.roundStartedAt) / 1000)) : null;

  if (winner.score >= room.winGoal) {
    room.phase = 'gameover';
    io.to(room.id).emit('game_over', {
      winner: { id: winner.id, name: winner.name, avatar: winner.avatar },
      lastAnswer: answerName,
      winGoal: room.winGoal,
      elapsedSec,
      players: sanitizePlayers(room)
    });
  } else {
    room.phase = 'round_end';
    io.to(room.id).emit('round_won', {
      winnerId: winner.id,
      winnerName: winner.name,
      winnerAvatar: winner.avatar,
      answer: answerName,
      elapsedSec,
      players: sanitizePlayers(room)
    });
    room.nextRoundTimer = setTimeout(() => startNewRound(room), 5200);
  }
}

function processRelayCorrectAnswer(room, playerId, matchedPlayer) {
  const idx = room.players.findIndex(p => p.id === playerId);
  if (idx === -1) return;
  const sender = room.players[idx];

  room.usedPlayerNorms.add(matchedPlayer.norm);
  room.relayNamedList.unshift({ id: matchedPlayer.id, name: matchedPlayer.name, by: sender.name });
  room.relayTurnIndex = 1 - room.relayTurnIndex;

  const nextPlayer = room.players[room.relayTurnIndex];
  const nextSide = room.relayTurnIndex === 1 ? 'right' : 'left';

  io.to(room.id).emit('relay_turn_update', {
    lastAnswer: matchedPlayer.name,
    byName: sender.name,
    turnPlayerId: nextPlayer.id,
    turnPlayerName: nextPlayer.name,
    turnSide: nextSide,
    namedList: room.relayNamedList.slice(0, 18)
  });

  if (room.isBotMode && nextPlayer.id === 'BOT') {
    scheduleBotRelayTurn(room);
  }
}

// --- SOCKET.IO BAĞLANTILARI ---

io.on('connection', (socket) => {
  socket.on('create_room', ({ username, avatar, roomName, password, league, gameMode, playStyle, randomMode }) => {
    const roomId = generateRoomCode();
    const inviteToken = crypto.randomBytes(6).toString('hex');
    const cleanName = (username || '').trim().slice(0, 18) || 'Oyuncu 1';
    const cleanRoomName = (roomName || '').trim().slice(0, 28) || `${cleanName} Lobisi`;
    const cleanPwd = (password || '').trim().slice(0, 20);
    const validLeague = LEAGUE_LABELS[league] ? league : 'all';
    const validStyle = playStyle === 'relay' ? 'relay' : 'common';
    const validMode = gameMode === 'sudden_death' ? 'sudden_death' : 'classic';

    const room = {
      id: roomId,
      roomName: cleanRoomName,
      password: cleanPwd,
      inviteToken,
      league: validLeague,
      gameMode: validMode,
      winGoal: getWinGoal(validMode),
      playStyle: validStyle,
      randomMode: validStyle === 'relay' ? true : Boolean(randomMode),
      isBotMode: false,
      phase: 'waiting',
      players: [
        {
          id: socket.id,
          name: cleanName,
          avatar: avatar || { head: 'spiky', jersey: 'gs' },
          score: 0,
          usedPowers: new Set(),
          rematch: false
        }
      ],
      teamSelections: {},
      commonPlayers: [],
      usedPlayerNorms: new Set()
    };

    rooms[roomId] = room;
    socket.roomId = roomId;
    socket.join(roomId);

    socket.emit('joined_success', {
      roomId: room.id,
      roomName: room.roomName,
      inviteToken: room.inviteToken,
      hasPassword: Boolean(room.password),
      playerId: socket.id,
      isBotMode: false,
      players: sanitizePlayers(room),
      leagueLabel: LEAGUE_LABELS[room.league],
      goalText: getGoalText(room.gameMode)
    });

    broadcastLobbies();
  });

  socket.on('join_room', ({ roomId, username, avatar, password, inviteToken }) => {
    const code = String(roomId || '').trim().toUpperCase();
    const room = rooms[code];
    if (!room) {
      socket.emit('error_msg', 'Lobi bulunamadı.');
      return;
    }
    if (room.isBotMode || room.players.length >= 2) {
      socket.emit('error_msg', 'Bu lobi dolu.');
      return;
    }
    if (room.password) {
      const validInvite = inviteToken && inviteToken === room.inviteToken;
      if (!validInvite && String(password || '').trim() !== room.password) {
        socket.emit('error_msg', 'Parola hatalı.');
        return;
      }
    }

    const cleanName = (username || '').trim().slice(0, 18) || 'Oyuncu 2';
    room.players.push({
      id: socket.id,
      name: cleanName,
      avatar: avatar || { head: 'blonde', jersey: 'fb' },
      score: 0,
      usedPowers: new Set(),
      rematch: false
    });

    socket.roomId = room.id;
    socket.join(room.id);

    socket.emit('joined_success', {
      roomId: room.id,
      roomName: room.roomName,
      inviteToken: room.inviteToken,
      hasPassword: Boolean(room.password),
      playerId: socket.id,
      isBotMode: false,
      players: sanitizePlayers(room),
      leagueLabel: LEAGUE_LABELS[room.league],
      goalText: getGoalText(room.gameMode)
    });

    io.to(room.id).emit('room_update', { players: sanitizePlayers(room) });
    broadcastLobbies();
    startNewRound(room);
  });

  socket.on('start_bot_game', ({ username, avatar, difficulty, randomMode, league, gameMode, playStyle }) => {
    const roomId = `BOT_${generateRoomCode()}`;
    const cleanName = (username || '').trim().slice(0, 18) || 'Dönek Adam';
    const validLeague = LEAGUE_LABELS[league] ? league : 'all';
    const validStyle = playStyle === 'relay' ? 'relay' : 'common';
    const validMode = gameMode === 'sudden_death' ? 'sudden_death' : 'classic';
    const validDiff = ['easy', 'medium', 'hard'].includes(difficulty) ? difficulty : 'medium';

    const room = {
      id: roomId,
      roomName: 'Bot Maçı',
      password: '',
      inviteToken: '',
      league: validLeague,
      gameMode: validMode,
      winGoal: getWinGoal(validMode),
      playStyle: validStyle,
      randomMode: validStyle === 'relay' ? true : Boolean(randomMode),
      isBotMode: true,
      botDifficulty: validDiff,
      phase: 'waiting',
      players: [
        {
          id: socket.id,
          name: cleanName,
          avatar: avatar || { head: 'spiky', jersey: 'gs' },
          score: 0,
          usedPowers: new Set(),
          rematch: false
        },
        {
          id: 'BOT',
          name: `Bot (${validDiff === 'easy' ? 'Kolay' : validDiff === 'hard' ? 'Zor' : 'Orta'})`,
          avatar: { head: 'mohawk', jersey: 'fb' },
          score: 0,
          usedPowers: new Set(),
          rematch: true
        }
      ],
      teamSelections: {},
      commonPlayers: [],
      usedPlayerNorms: new Set()
    };

    rooms[roomId] = room;
    socket.roomId = roomId;
    socket.join(roomId);

    socket.emit('joined_success', {
      roomId: room.id,
      roomName: room.roomName,
      inviteToken: '',
      hasPassword: false,
      playerId: socket.id,
      isBotMode: true,
      players: sanitizePlayers(room),
      leagueLabel: LEAGUE_LABELS[room.league],
      goalText: getGoalText(room.gameMode)
    });

    startNewRound(room);
  });

  socket.on('submit_team', ({ teamName, teamId }) => {
    const room = rooms[socket.roomId];
    if (!room || room.phase !== 'team_select') return;

    const idx = room.players.findIndex(p => p.id === socket.id);
    if (idx === -1 || room.teamSelections[socket.id]) return;

    const club = resolveClubInput(teamName, teamId, room.league);
    if (!club) return;

    // Rakibin seçtiği aynı takımı seçmeyi engelle
    const otherPlayer = room.players[1 - idx];
    if (otherPlayer && room.teamSelections[otherPlayer.id] && room.teamSelections[otherPlayer.id].id === club.id) {
      return;
    }

    room.teamSelections[socket.id] = club;
    const side = idx === 1 ? 'right' : 'left';
    socket.emit('team_accepted', { teamName: club.name, side });
    socket.to(room.id).emit('opponent_team_locked', { side });

    // Bot modundaysa bot hemen ortak oyuncusu olan bir takım seçsin
    if (room.isBotMode && !room.teamSelections['BOT']) {
      const candidates = getLeagueClubs(room.league).filter(c => c.id !== club.id);
      let chosenBotClub = candidates[0] || CLUB_BY_ID.get('Q6601875');
      for (let i = 0; i < 30; i++) {
        const randC = candidates[Math.floor(Math.random() * candidates.length)];
        if (randC && getCommonPlayers(club.id, randC.id).length >= 2) {
          chosenBotClub = randC;
          break;
        }
      }
      room.teamSelections['BOT'] = chosenBotClub;
      socket.emit('opponent_team_locked', { side: 'right' });
    }

    if (room.players.length === 2 && room.teamSelections[room.players[0].id] && room.teamSelections[room.players[1].id]) {
      const teamA = room.teamSelections[room.players[0].id];
      const teamB = room.teamSelections[room.players[1].id];
      const common = getCommonPlayers(teamA.id, teamB.id);
      beginCountdownAndGuessing(room, teamA, teamB, common);
    }
  });

  socket.on('submit_guess', async ({ playerName, playerId }) => {
    const room = rooms[socket.roomId];
    if (!room) return;

    const cleanGuess = String(playerName || '').trim();
    if (!cleanGuess) return;

    // 1) ORTAK OYUNCU MODU
    if (room.phase === 'guessing') {
      let matched = matchGuessInPool(cleanGuess, playerId, room.commonPlayers);

      if (!matched && playerId && room.teamA && room.teamB) {
        const liveOk = await verifyCommonPlayerLive(playerId, room.teamA.id, room.teamB.id);
        if (liveOk && room.phase === 'guessing') {
          matched = { id: playerId, name: cleanGuess, norm: normalizeText(cleanGuess) };
          room.commonPlayers.push(matched);
        }
      }

      if (room.phase !== 'guessing') return;

      if (matched) {
        handleCommonRoundWin(room, socket.id, matched.name);
      } else {
        socket.emit('wrong_guess', { guess: cleanGuess });
      }
      return;
    }

    // 2) 90sn KADRO (RELAY) MODU
    if (room.phase === 'relay_guessing') {
      const turnPlayer = room.players[room.relayTurnIndex];
      if (!turnPlayer || turnPlayer.id !== socket.id) return;

      let matched = matchGuessInPool(cleanGuess, playerId, room.relayClubPlayers);

      if (!matched && playerId && room.relayClub) {
        const liveOk = await verifySingleClubPlayerLive(playerId, room.relayClub.id);
        if (liveOk && room.phase === 'relay_guessing') {
          matched = { id: playerId, name: cleanGuess, norm: normalizeText(cleanGuess) };
          room.relayClubPlayers.push(matched);
        }
      }

      if (room.phase !== 'relay_guessing') return;

      if (!matched) {
        socket.emit('wrong_guess', { guess: cleanGuess });
        return;
      }

      if (room.usedPlayerNorms.has(matched.norm)) {
        socket.emit('already_used_guess', { name: matched.name });
        return;
      }

      processRelayCorrectAnswer(room, socket.id, matched);
    }
  });

  socket.on('request_pass', () => {
    const room = rooms[socket.roomId];
    if (!room || room.phase !== 'guessing') return;

    room.passRequests.add(socket.id);
    if (room.isBotMode || room.passRequests.size >= 2) {
      clearRoomTimers(room);
      room.phase = 'round_end';
      const samples = room.commonPlayers.slice(0, 3).map(p => p.name);
      io.to(room.id).emit('round_no_winner', {
        title: 'PAS GEÇİLDİ!',
        samplePlayers: samples,
        players: sanitizePlayers(room)
      });
      room.nextRoundTimer = setTimeout(() => startNewRound(room), 5200);
    } else {
      socket.emit('pass_status', { message: 'Rakibin pas onayı bekleniyor...' });
      socket.to(room.id).emit('pass_status', { message: 'Rakip pas geçmek istiyor!' });
    }
  });

  socket.on('use_power', ({ powerType }) => {
    const room = rooms[socket.roomId];
    if (!room || (room.phase !== 'guessing' && room.phase !== 'relay_guessing')) return;

    const player = room.players.find(p => p.id === socket.id);
    if (!player || player.usedPowers.has(powerType)) return;

    if (powerType === 'freeze') {
      player.usedPowers.add('freeze');
      socket.emit('power_effect', { text: '❄️ Rakip 5 saniye donduruldu!' });
      socket.to(room.id).emit('frozen_by_power', { durationMs: 5000, byName: player.name });

      if (room.isBotMode) {
        if (room.phase === 'guessing') scheduleBotCommonGuess(room, 11000);
        else if (room.phase === 'relay_guessing') scheduleBotRelayTurn(room, 6500);
      }
    } else if (powerType === 'time_boost') {
      player.usedPowers.add('time_boost');
      room.timeLeft += 10;
      room.maxTime = Math.max(room.maxTime, room.timeLeft);
      io.to(room.id).emit('timer_tick', { timeLeft: room.timeLeft, maxTime: room.maxTime });
      socket.emit('power_effect', { text: '⏱️ Süreye +10 saniye eklendi!' });
    } else if (powerType === 'hint') {
      const pool = room.phase === 'relay_guessing' ? room.relayClubPlayers : room.commonPlayers;
      const unused = pool.filter(p => !room.usedPlayerNorms.has(p.norm));
      if (!unused.length) return;
      player.usedPowers.add('hint');
      const pick = unused[Math.floor(Math.random() * unused.length)];
      const masked = pick.name
        .split(' ')
        .map(w => (w.length <= 1 ? w : w[0] + '*'.repeat(Math.min(5, w.length - 1))))
        .join(' ');
      socket.emit('hint_received', { hint: `💡 İpucu: ${masked}` });
    }
  });

  socket.on('send_emoji', ({ emoji }) => {
    const room = rooms[socket.roomId];
    if (!room) return;
    const allowed = ['😂', '🔥', '🤫', '👏', '😱'];
    if (!allowed.includes(emoji)) return;
    const idx = room.players.findIndex(p => p.id === socket.id);
    io.to(room.id).emit('receive_emoji', { emoji, senderSide: idx === 1 ? 'right' : 'left' });
  });

  socket.on('send_taunt', ({ text }) => {
    const room = rooms[socket.roomId];
    if (!room) return;
    const allowed = ['Çok kolaydı!', 'Nasıl bildin?!', '47 NUMARA', 'BOOOOOKKKK'];
    if (!allowed.includes(text)) return;
    const idx = room.players.findIndex(p => p.id === socket.id);
    const sender = room.players[idx];
    io.to(room.id).emit('receive_taunt', {
      text,
      senderName: sender ? sender.name : '',
      senderSide: idx === 1 ? 'right' : 'left'
    });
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
    if (!room || room.phase !== 'gameover') return;
    const player = room.players.find(p => p.id === socket.id);
    if (!player) return;

    player.rematch = true;
    if (room.isBotMode || room.players.every(p => p.rematch)) {
      room.players.forEach(p => {
        p.score = 0;
        p.usedPowers = new Set();
        p.rematch = room.isBotMode && p.id === 'BOT';
      });
      io.to(room.id).emit('room_update', { players: sanitizePlayers(room) });
      startNewRound(room);
    } else {
      socket.emit('rematch_status', { message: 'Rakibin onayı bekleniyor...' });
      socket.to(room.id).emit('rematch_status', { message: 'Rakip tekrar oynamak istiyor!' });
    }
  });

  function handlePlayerLeave() {
    const roomId = socket.roomId;
    if (!roomId || !rooms[roomId]) return;
    const room = rooms[roomId];
    clearRoomTimers(room);

    room.players = room.players.filter(p => p.id !== socket.id);
    socket.leave(roomId);
    socket.roomId = null;

    if (room.players.length === 0 || room.isBotMode) {
      delete rooms[roomId];
    } else {
      room.phase = 'waiting';
      io.to(roomId).emit('opponent_left', {
        message: 'Rakip ayrıldı.',
        players: sanitizePlayers(room)
      });
    }
    broadcastLobbies();
  }

  socket.on('leave_room', handlePlayerLeave);
  socket.on('disconnect', handlePlayerLeave);
});

server.listen(PORT, () => {
  console.log(`Sunucu çalışıyor: http://localhost:${PORT}`);
});
