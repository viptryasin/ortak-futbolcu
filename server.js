const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

const USER_AGENT = 'DonekAdamlarOyunu/1.0 (https://onrender.com)';

const BOT_DELAYS = {
  easy: [18, 26],
  medium: [10, 18],
  hard: [5, 11]
};

// LİG TANIMLARI VE KULÜP HAVUZLARI
const LEAGUES = {
  all: {
    id: 'all',
    label: 'Tüm Ligler',
    wikidataLeagueQid: null,
    clubs: []
  },
  super_lig: {
    id: 'super_lig',
    label: 'Süper Lig',
    wikidataLeagueQid: 'Q485568',
    clubs: [
      { id: 'Q495299', label: 'Galatasaray', aliases: ['gs', 'galatasaray'] },
      { id: 'Q6601875', label: 'Fenerbahçe', aliases: ['fb', 'fenerbahce'] },
      { id: 'Q172567', label: 'Beşiktaş', aliases: ['bjk', 'besiktas'] },
      { id: 'Q192641', label: 'Trabzonspor', aliases: ['ts', 'trabzonspor'] },
      { id: 'Q43710', label: 'Antalyaspor', aliases: ['antalyaspor'] },
      { id: 'Q857938', label: 'Başakşehir', aliases: ['basaksehir', 'istanbul basaksehir'] },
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
      { id: 'Q430114', label: 'Hatayspor', aliases: ['hatayspor'] }
    ]
  },
  premier_league: {
    id: 'premier_league',
    label: 'Premier League',
    wikidataLeagueQid: 'Q9448',
    clubs: [
      { id: 'Q18656', label: 'Manchester United', aliases: ['manchester united', 'man utd', 'manu'] },
      { id: 'Q50602', label: 'Manchester City', aliases: ['manchester city', 'man city'] },
      { id: 'Q9616', label: 'Chelsea', aliases: ['chelsea'] },
      { id: 'Q9617', label: 'Arsenal', aliases: ['arsenal'] },
      { id: 'Q1130849', label: 'Liverpool', aliases: ['liverpool'] },
      { id: 'Q18741', label: 'Tottenham Hotspur', aliases: ['tottenham', 'spurs'] },
      { id: 'Q18732', label: 'Aston Villa', aliases: ['aston villa'] },
      { id: 'Q18729', label: 'Newcastle United', aliases: ['newcastle', 'newcastle united'] },
      { id: 'Q18750', label: 'West Ham United', aliases: ['west ham'] },
      { id: 'Q5794', label: 'Everton', aliases: ['everton'] },
      { id: 'Q19477', label: 'Leicester City', aliases: ['leicester', 'leicester city'] },
      { id: 'Q19467', label: 'Brighton & Hove Albion', aliases: ['brighton'] },
      { id: 'Q19473', label: 'Crystal Palace', aliases: ['crystal palace'] },
      { id: 'Q19483', label: 'Wolverhampton Wanderers', aliases: ['wolves', 'wolverhampton'] }
    ]
  },
  la_liga: {
    id: 'la_liga',
    label: 'La Liga',
    wikidataLeagueQid: 'Q324867',
    clubs: [
      { id: 'Q7156', label: 'Barcelona', aliases: ['barcelona', 'barca', 'fc barcelona'] },
      { id: 'Q8682', label: 'Real Madrid', aliases: ['real madrid'] },
      { id: 'Q8701', label: 'Atlético Madrid', aliases: ['atletico madrid', 'atletico'] },
      { id: 'Q10372', label: 'Sevilla', aliases: ['sevilla'] },
      { id: 'Q10378', label: 'Valencia', aliases: ['valencia'] },
      { id: 'Q12297', label: 'Villarreal', aliases: ['villarreal'] },
      { id: 'Q8673', label: 'Athletic Bilbao', aliases: ['athletic bilbao', 'bilbao'] },
      { id: 'Q10375', label: 'Real Sociedad', aliases: ['real sociedad'] },
      { id: 'Q8705', label: 'Real Betis', aliases: ['real betis', 'betis'] }
    ]
  },
  serie_a: {
    id: 'serie_a',
    label: 'Serie A',
    wikidataLeagueQid: 'Q15804',
    clubs: [
      { id: 'Q631', label: 'Inter', aliases: ['inter', 'inter milan'] },
      { id: 'Q1543', label: 'Milan', aliases: ['milan', 'ac milan'] },
      { id: 'Q1422', label: 'Juventus', aliases: ['juventus', 'juve'] },
      { id: 'Q2739', label: 'Roma', aliases: ['roma', 'as roma'] },
      { id: 'Q2641', label: 'Napoli', aliases: ['napoli'] },
      { id: 'Q2609', label: 'Lazio', aliases: ['lazio'] },
      { id: 'Q2052', label: 'Fiorentina', aliases: ['fiorentina'] },
      { id: 'Q1893', label: 'Atalanta', aliases: ['atalanta'] }
    ]
  },
  bundesliga: {
    id: 'bundesliga',
    label: 'Bundesliga',
    wikidataLeagueQid: 'Q82595',
    clubs: [
      { id: 'Q15789', label: 'Bayern Münih', aliases: ['bayern munih', 'bayern munich', 'bayern'] },
      { id: 'Q41420', label: 'Borussia Dortmund', aliases: ['borussia dortmund', 'dortmund', 'bvb'] },
      { id: 'Q104765', label: 'Bayer Leverkusen', aliases: ['bayer leverkusen', 'leverkusen'] },
      { id: 'Q154191', label: 'RB Leipzig', aliases: ['rb leipzig', 'leipzig'] },
      { id: 'Q38245', label: 'Eintracht Frankfurt', aliases: ['frankfurt', 'eintracht frankfurt'] },
      { id: 'Q2228', label: 'VfB Stuttgart', aliases: ['stuttgart', 'vfb stuttgart'] },
      { id: 'Q131214', label: 'Borussia Mönchengladbach', aliases: ['monchengladbach', 'gladbach'] },
      { id: 'Q105239', label: 'Werder Bremen', aliases: ['werder bremen', 'bremen'] }
    ]
  }
};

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
const teamSearchCache = new Map();
const playerSearchCache = new Map();
const leagueClubsCache = new Map();

// LİGE GÖRE WIKIDATA KULÜP ID LİSTESİ
async function getWikidataLeagueClubIds(leagueId) {
  const lg = LEAGUES[leagueId];
  if (!lg || !lg.wikidataLeagueQid) return null;
  if (leagueClubsCache.has(leagueId)) return leagueClubsCache.get(leagueId);

  const ids = new Set(lg.clubs.map(c => c.id));
  try {
    const sparql = `
      SELECT DISTINCT ?club WHERE {
        ?club wdt:P31/wdt:P279* wd:Q476028 ;
              wdt:P118 wd:${lg.wikidataLeagueQid} .
      }
      LIMIT 120
    `;
    const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/sparql-results+json' }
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

// TAKIM OTOMATİK TAMAMLAMA (LİG FİLTRELİ)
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
    const match =
      normalize(t.label).includes(normQ) ||
      t.aliases.some(a => a.includes(normQ));
    if (match) {
      results.push({ id: t.id, name: t.label });
      seenIds.add(t.id);
      if (results.length >= 6) break;
    }
  }

  if (results.length < 5) {
    try {
      const allowedLeagueIds = await getWikidataLeagueClubIds(leagueId);
      const searchUrl = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(q)}&language=tr&uselang=tr&format=json&limit=10`;
      const sRes = await fetch(searchUrl, { headers: { 'User-Agent': USER_AGENT } });
      const sData = await sRes.json();

      const ids = (sData.search || []).map(item => item.id).filter(id => !seenIds.has(id));
      if (ids.length > 0) {
        const entUrl = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids.join('|')}&props=labels|descriptions|claims&languages=tr|en&format=json`;
        const eRes = await fetch(entUrl, { headers: { 'User-Agent': USER_AGENT } });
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
            const inLeague = allowedLeagueIds.has(id) || p118Ids.some(lid => allowedLeagueIds.has(lid));
            if (!inLeague) continue;
          }

          const name = entity.labels?.tr?.value || entity.labels?.en?.value;
          if (!name) continue;
          results.push({ id, name });
          seenIds.add(id);
          if (results.length >= 6) break;
        }
      }
    } catch (err) {
      console.error('Takım arama hatası:', err);
    }
  }

  if (teamSearchCache.size > 400) teamSearchCache.clear();
  teamSearchCache.set(cacheKey, results);
  res.json(results);
});

// FUTBOLCU OTOMATİK TAMAMLAMA
app.get('/api/search-players', async (req, res) => {
  const q = (req.query.q || '').trim();
  if (q.length < 2) return res.json([]);

  const normQ = normalize(q);
  if (playerSearchCache.has(normQ)) return res.json(playerSearchCache.get(normQ));

  try {
    const searchUrl = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(q)}&language=tr&uselang=tr&format=json&limit=12`;
    const sRes = await fetch(searchUrl, { headers: { 'User-Agent': USER_AGENT } });
    const sData = await sRes.json();

    const ids = (sData.search || []).map(item => item.id);
    if (ids.length === 0) return res.json([]);

    const entUrl = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids.join('|')}&props=labels|claims&languages=tr|en&format=json`;
    const eRes = await fetch(entUrl, { headers: { 'User-Agent': USER_AGENT } });
    const eData = await eRes.json();
    const entities = eData.entities || {};

    const results = [];
    for (const id of ids) {
      const entity = entities[id];
      if (!entity || !entity.claims) continue;
      const isHuman = (entity.claims.P31 || []).some(c => c.mainsnak?.datavalue?.value?.id === 'Q5');
      const isFootballer = (entity.claims.P106 || []).some(c => c.mainsnak?.datavalue?.value?.id === 'Q937857');
      if (!isHuman || !isFootballer) continue;
      const name = entity.labels?.tr?.value || entity.labels?.en?.value;
      if (!name) continue;
      results.push({ id, name });
      if (results.length >= 6) break;
    }

    if (playerSearchCache.size > 400) playerSearchCache.clear();
    playerSearchCache.set(normQ, results);
    res.json(results);
  } catch (err) {
    console.error('Futbolcu arama hatası:', err);
    res.json([]);
  }
});

async function resolveTeam(teamName, leagueId = 'all') {
  const norm = normalize(teamName);
  const league = LEAGUES[leagueId] || LEAGUES.all;
  const pool = getLeagueClubs(league.id);

  // Önce seçili lig havuzunda ara
  for (const c of pool) {
    if (normalize(c.label) === norm || c.aliases.includes(norm)) {
      return { id: c.id, label: c.label };
    }
  }

  // Lig kısıtlıysa, bilinen başka bir ligdeki kulübü reddet
  if (league.id !== 'all' && TEAM_ALIASES[norm]) {
    return null;
  }

  const cacheKey = `${league.id}_${norm}`;
  if (teamCache.has(cacheKey)) return teamCache.get(cacheKey);

  const searchUrl = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(teamName)}&language=tr&uselang=tr&format=json&limit=6`;
  const res = await fetch(searchUrl, { headers: { 'User-Agent': USER_AGENT } });
  const data = await res.json();

  let candidates = (data.search || []).map(item => item.id);
  if (candidates.length === 0) {
    const enUrl = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(teamName)}&language=en&format=json&limit=6`;
    const enRes = await fetch(enUrl, { headers: { 'User-Agent': USER_AGENT } });
    const enData = await enRes.json();
    candidates = (enData.search || []).map(item => item.id);
  }
  if (candidates.length === 0) return null;

  const leagueFilterClause = league.wikidataLeagueQid
    ? `?club wdt:P118 wd:${league.wikidataLeagueQid} .`
    : '';

  const values = candidates.map(id => `wd:${id}`).join(' ');
  const sparql = `
    SELECT ?club ?clubLabel WHERE {
      VALUES ?club { ${values} }
      ?club wdt:P31/wdt:P279* wd:Q476028 .
      ${leagueFilterClause}
      SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en". }
    }
    LIMIT 1
  `;

  const sparqlUrl = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
  const sRes = await fetch(sparqlUrl, {
    headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/sparql-results+json' }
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

  const sparql = `
    SELECT DISTINCT ?player ?playerLabel WHERE {
      ?player wdt:P106 wd:Q937857 .
      ?player wdt:P54 wd:${teamAObj.id} .
      ?player wdt:P54 wd:${teamBObj.id} .
      SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en,es,fr,de,it,pt". }
    }
    LIMIT 100
  `;

  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/sparql-results+json' }
  });
  const data = await res.json();

  const players = (data.results?.bindings || [])
    .map(b => ({
      id: b.player?.value?.split('/').pop(),
      name: b.playerLabel?.value
    }))
    .filter(p => p.id && p.name && !/^Q\d+$/.test(p.name));

  commonCache.set(cacheKey, players);
  return players;
}

const rooms = {};

function getWinGoal(room) {
  return room.gameMode === 'sudden_death' ? 1 : 3;
}

function getLeagueLabel(leagueId) {
  return (LEAGUES[leagueId] || LEAGUES.all).label;
}

function clearRoomTimers(room) {
  if (room.timerInterval) {
    clearInterval(room.timerInterval);
    room.timerInterval = null;
  }
  if (room.botGuessTimeout) {
    clearTimeout(room.botGuessTimeout);
    room.botGuessTimeout = null;
  }
  if (room.nextRoundTimeout) {
    clearTimeout(room.nextRoundTimeout);
    room.nextRoundTimeout = null;
  }
}

async function startRandomRound(roomId, prefixMessage) {
  const room = rooms[roomId];
  if (!room) return;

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
        startGuessingPhase(room, teamA, teamB, common, prefixMessage);
        return;
      }
    } catch (err) {
      console.error('Rastgele lig turu hatası:', err);
    }
  }

  // Lig içinde ortak oyuncu bulunamazsa takımları manuel seçtirmeye düş
  resetToTeamSelection(
    roomId,
    `${getLeagueLabel(room.league)} için otomatik eşleşme bulunamadı; iki takım girin.`
  );
}

function resetToTeamSelection(roomId, message) {
  const room = rooms[roomId];
  if (!room) return;

  clearRoomTimers(room);
  room.phase = 'TEAM_SELECT';
  room.teamSubmissions = {};
  room.commonPlayers = [];
  room.passVotes = new Set();
  room.timeLeft = 30;

  io.to(roomId).emit('phase_team_select', {
    message,
    players: room.players,
    leagueLabel: getLeagueLabel(room.league)
  });
}

function proceedNextRound(roomId, message) {
  const room = rooms[roomId];
  if (!room) return;
  if (room.randomMode) {
    room.nextRoundTimeout = setTimeout(() => {
      startRandomRound(roomId, message);
    }, 1800);
  } else {
    resetToTeamSelection(roomId, message);
  }
}

function handleRoundWin(room, winner, matchedPlayer) {
  clearRoomTimers(room);
  const winGoal = getWinGoal(room);
  const elapsedSec = room.roundStartTime
    ? Math.max(0.5, Number(((Date.now() - room.roundStartTime) / 1000).toFixed(1)))
    : null;

  if (winner) winner.score += 1;

  if (winner && winner.score >= winGoal) {
    room.phase = 'GAME_OVER';
    room.rematchVotes = new Set();

    io.to(room.id).emit('game_over', {
      winner: { id: winner.id, name: winner.name },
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
    elapsedSec,
    players: room.players
  });

  const sampleNames = room.commonPlayers.slice(0, 5).map(p => p.name).join(', ');
  const msg = `🎉 ${winner.name} doğru bildi: ${matchedPlayer.name}! (+1 Puan) | Örnekler: ${sampleNames}`;
  proceedNextRound(room.id, msg);
}

function startGuessingPhase(room, teamAObj, teamBObj, common, bannerMsg = '') {
  room.phase = 'GUESSING';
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
    hintAvailable: room.isBotMode && !room.hintUsed
  });

  clearRoomTimers(room);

  if (room.isBotMode) {
    const [minSec, maxSec] = BOT_DELAYS[room.botDifficulty] || BOT_DELAYS.medium;
    const delaySec = minSec + Math.floor(Math.random() * (maxSec - minSec + 1));
    room.botGuessTimeout = setTimeout(() => {
      if (!rooms[room.id] || room.phase !== 'GUESSING') return;
      const botPlayer = room.players.find(p => p.id === 'BOT');
      const randomCommon = room.commonPlayers[Math.floor(Math.random() * room.commonPlayers.length)];
      if (botPlayer && randomCommon) {
        handleRoundWin(room, botPlayer, randomCommon);
      }
    }, delaySec * 1000);
  }

  room.timerInterval = setInterval(() => {
    room.timeLeft -= 1;
    io.to(room.id).emit('timer_tick', { timeLeft: room.timeLeft });

    if (room.timeLeft <= 0) {
      const sampleNames = room.commonPlayers.slice(0, 6).map(p => p.name).join(', ');
      const extra = room.commonPlayers.length > 6 ? ` (+${room.commonPlayers.length - 6})` : '';
      proceedNextRound(
        room.id,
        `⏱️ Süre doldu! (Ortak futbolcular: ${sampleNames}${extra})`
      );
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

  if (room.isBotMode) {
    delete rooms[roomId];
    return;
  }

  room.players = room.players.filter(p => p.id !== socket.id);
  if (room.players.length === 0) {
    delete rooms[roomId];
  } else {
    room.phase = 'WAITING';
    io.to(roomId).emit('opponent_left', {
      message: 'Rakip lobiden ayrıldı. Yeni bir oyuncu bekleniyor...',
      players: room.players
    });
  }
}

io.on('connection', (socket) => {
  socket.on('join_room', ({ roomId, username, randomMode, league, gameMode }) => {
    leaveCurrentRoom(socket);

    const cleanRoomId = (roomId || '').trim().toUpperCase();
    const cleanUser = (username || '').trim();
    if (!cleanRoomId || !cleanUser) return;

    const validLeague = LEAGUES[league] ? league : 'all';
    const validGameMode = gameMode === 'sudden_death' ? 'sudden_death' : 'classic';

    if (!rooms[cleanRoomId]) {
      rooms[cleanRoomId] = {
        id: cleanRoomId,
        isBotMode: false,
        league: validLeague,
        gameMode: validGameMode,
        randomMode: Boolean(randomMode),
        players: [],
        phase: 'WAITING',
        teamSubmissions: {},
        commonPlayers: [],
        passVotes: new Set(),
        hintUsed: false,
        timeLeft: 30,
        timerInterval: null,
        botGuessTimeout: null,
        nextRoundTimeout: null
      };
    }

    const room = rooms[cleanRoomId];

    if (room.isBotMode || room.players.length >= 2) {
      socket.emit('error_msg', 'Bu lobi dolu (Maksimum 2 kişi).');
      return;
    }

    socket.join(cleanRoomId);
    socket.roomId = cleanRoomId;

    room.players.push({ id: socket.id, name: cleanUser, score: 0 });

    const goalText = getWinGoal(room) === 1 ? 'Tek Puan' : '3 Puan';
    socket.emit('joined_success', {
      roomId: cleanRoomId,
      playerId: socket.id,
      isBotMode: false,
      leagueLabel: getLeagueLabel(room.league),
      goalText
    });
    io.to(cleanRoomId).emit('room_update', { players: room.players });

    if (room.players.length === 2) {
      const startNote = `2 oyuncu hazır! [${getLeagueLabel(room.league)} • ${goalText}]`;
      if (room.randomMode) {
        startRandomRound(cleanRoomId, startNote);
      } else {
        resetToTeamSelection(cleanRoomId, `${startNote} Takımlarınızı girin.`);
      }
    }
  });

  socket.on('start_bot_game', ({ username, difficulty, randomMode, league, gameMode }) => {
    leaveCurrentRoom(socket);

    const cleanUser = (username || 'Sen').trim() || 'Sen';
    const diff = BOT_DELAYS[difficulty] ? difficulty : 'medium';
    const diffLabels = { easy: 'Kolay', medium: 'Orta', hard: 'Zor' };
    const validLeague = LEAGUES[league] ? league : 'all';
    const validGameMode = gameMode === 'sudden_death' ? 'sudden_death' : 'classic';
    const botRoomId = `BOT_${socket.id}`;

    rooms[botRoomId] = {
      id: botRoomId,
      isBotMode: true,
      botDifficulty: diff,
      league: validLeague,
      gameMode: validGameMode,
      randomMode: Boolean(randomMode),
      players: [
        { id: socket.id, name: cleanUser, score: 0 },
        { id: 'BOT', name: `🤖 Bot (${diffLabels[diff]})`, score: 0 }
      ],
      phase: 'TEAM_SELECT',
      teamSubmissions: {},
      commonPlayers: [],
      passVotes: new Set(),
      hintUsed: false,
      timeLeft: 30,
      timerInterval: null,
      botGuessTimeout: null,
      nextRoundTimeout: null
    };

    socket.join(botRoomId);
    socket.roomId = botRoomId;

    const goalText = validGameMode === 'sudden_death' ? 'Tek Puan' : '3 Puan';
    socket.emit('joined_success', {
      roomId: 'BOT',
      playerId: socket.id,
      isBotMode: true,
      leagueLabel: getLeagueLabel(validLeague),
      goalText
    });

    const startNote = `Bot (${diffLabels[diff]}) • ${getLeagueLabel(validLeague)} • ${goalText}`;
    if (randomMode) {
      startRandomRound(botRoomId, `${startNote} başladı!`);
    } else {
      resetToTeamSelection(botRoomId, `${startNote} başladı! Takımını seç.`);
    }
  });

  socket.on('submit_team', async ({ teamName, teamId }) => {
    const room = rooms[socket.roomId];
    if (!room || room.phase !== 'TEAM_SELECT') return;
    if (!teamName || !teamName.trim()) return;

    const leagueLabel = getLeagueLabel(room.league);

    if (room.isBotMode) {
      room.phase = 'CHECKING';
      socket.emit('team_accepted', { teamName: teamName.trim() });

      try {
        const userTeamObj = await resolveTeam(teamName.trim(), room.league);

        if (!userTeamObj) {
          resetToTeamSelection(
            room.id,
            `"${teamName.trim()}" bu ligde (${leagueLabel}) bulunamadı! Başka bir takım gir.`
          );
          return;
        }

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
          resetToTeamSelection(
            room.id,
            `${userTeamObj.label} ile ${leagueLabel} içinde ortak futbolcu bulunamadı! Başka bir takım dene.`
          );
          return;
        }

        startGuessingPhase(room, userTeamObj, chosenBotTeam, common);
      } catch (err) {
        console.error('Bot takım hatası:', err);
        resetToTeamSelection(room.id, 'Veritabanına bağlanırken geçici bir sorun oluştu. Tekrar dene.');
      }
      return;
    }

    room.teamSubmissions[socket.id] = { name: teamName.trim(), id: teamId || null };
    socket.emit('team_accepted', { teamName: teamName.trim() });

    if (Object.keys(room.teamSubmissions).length === 2) {
      room.phase = 'CHECKING';
      const [subA, subB] = Object.values(room.teamSubmissions);

      if (normalize(subA.name) === normalize(subB.name)) {
        resetToTeamSelection(room.id, `İkiniz de aynı takımı (${subA.name}) seçtiniz! Farklı takımlar girin.`);
        return;
      }

      try {
        const [teamAObj, teamBObj] = await Promise.all([
          resolveTeam(subA.name, room.league),
          resolveTeam(subB.name, room.league)
        ]);

        if (!teamAObj || !teamBObj) {
          const notFound = !teamAObj ? subA.name : subB.name;
          resetToTeamSelection(
            room.id,
            `"${notFound}" bu ligde (${leagueLabel}) bulunamadı! Yeni takımlar girin.`
          );
          return;
        }

        if (teamAObj.id === teamBObj.id) {
          resetToTeamSelection(room.id, `İkiniz de aynı takımı (${teamAObj.label}) seçtiniz! Farklı takımlar girin.`);
          return;
        }

        const common = await findCommonPlayers(teamAObj, teamBObj);
        if (common.length === 0) {
          resetToTeamSelection(room.id, `${teamAObj.label} ve ${teamBObj.label} için ortak futbolcu bulunamadı! Yeni takımlar girin.`);
          return;
        }

        startGuessingPhase(room, teamAObj, teamBObj, common);
      } catch (err) {
        console.error('Wikidata hatası:', err);
        resetToTeamSelection(room.id, 'Veritabanına bağlanırken geçici bir sorun oluştu. Tekrar girin.');
      }
    }
  });

  socket.on('submit_guess', ({ playerName, playerId }) => {
    const room = rooms[socket.roomId];
    if (!room || room.phase !== 'GUESSING') return;
    if (!playerName || !playerName.trim()) return;

    let matched = null;
    if (playerId) {
      matched = room.commonPlayers.find(p => p.id === playerId);
    } else {
      const normGuess = normalize(playerName);
      matched = room.commonPlayers.find(p => normalize(p.name) === normGuess);
    }

    if (matched) {
      const winner = room.players.find(p => p.id === socket.id);
      handleRoundWin(room, winner, matched);
    } else {
      socket.emit('wrong_guess', { guess: playerName.trim() });
    }
  });

  socket.on('request_pass', () => {
    const room = rooms[socket.roomId];
    if (!room || room.phase !== 'GUESSING') return;

    if (room.isBotMode) {
      const sampleNames = room.commonPlayers.slice(0, 5).map(p => p.name).join(', ');
      proceedNextRound(room.id, `⏭️ Pas geçildi! (Ortak futbolcular: ${sampleNames})`);
      return;
    }

    if (!room.passVotes) room.passVotes = new Set();
    room.passVotes.add(socket.id);

    if (room.passVotes.size >= 2) {
      const sampleNames = room.commonPlayers.slice(0, 5).map(p => p.name).join(', ');
      proceedNextRound(room.id, `⏭️ İki oyuncu da pas geçti! (Ortak futbolcular: ${sampleNames})`);
    } else {
      const voter = room.players.find(p => p.id === socket.id);
      io.to(room.id).emit('pass_status', {
        message: `${voter ? voter.name : 'Rakip'} pas geçmek istiyor (1/2)...`
      });
    }
  });

  socket.on('request_hint', () => {
    const room = rooms[socket.roomId];
    if (!room || !room.isBotMode || room.phase !== 'GUESSING' || room.hintUsed) return;
    if (!room.commonPlayers.length) return;

    room.hintUsed = true;
    const sample = room.commonPlayers[Math.floor(Math.random() * room.commonPlayers.length)];
    const parts = sample.name.split(' ');
    const masked = parts.map(w => w.length > 1 ? w[0] + '*'.repeat(Math.min(w.length - 1, 4)) : w).join(' ');

    socket.emit('hint_received', { hint: `💡 İpucu: ${masked}` });
  });

  socket.on('send_emoji', ({ emoji }) => {
    const room = rooms[socket.roomId];
    if (!room) return;
    const allowed = ['😂', '🔥', '🤫', '👏', '😱'];
    if (!allowed.includes(emoji)) return;
    const sender = room.players.find(p => p.id === socket.id);
    io.to(room.id).emit('receive_emoji', {
      emoji,
      senderName: sender ? sender.name : ''
    });
  });

  socket.on('request_rematch', () => {
    const room = rooms[socket.roomId];
    if (!room || room.phase !== 'GAME_OVER') return;

    const goalLabel = getWinGoal(room) === 1 ? 'Tek Puan' : '3 Puan';
    const note = `🔥 Yeni maç (${getLeagueLabel(room.league)} • ${goalLabel}) başladı!`;

    if (room.isBotMode) {
      room.players.forEach(p => { p.score = 0; });
      room.hintUsed = false;
      if (room.randomMode) startRandomRound(room.id, note);
      else resetToTeamSelection(room.id, `${note} Takımını seç.`);
      return;
    }

    if (!room.rematchVotes) room.rematchVotes = new Set();
    room.rematchVotes.add(socket.id);

    if (room.rematchVotes.size >= 2 && room.players.length === 2) {
      room.players.forEach(p => { p.score = 0; });
      room.rematchVotes.clear();
      if (room.randomMode) startRandomRound(room.id, note);
      else resetToTeamSelection(room.id, `${note} Takımları girin.`);
    } else {
      const voter = room.players.find(p => p.id === socket.id);
      io.to(room.id).emit('rematch_status', {
        message: `${voter ? voter.name : 'Bir oyuncu'} tekrar oynamak istiyor (${room.rematchVotes.size}/2)...`
      });
    }
  });

  socket.on('leave_room', () => leaveCurrentRoom(socket));
  socket.on('disconnect', () => leaveCurrentRoom(socket));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Sunucu çalışıyor: http://localhost:${PORT}`);
});
