const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

const USER_AGENT = 'DonekAdamlarOyunu/1.0 (https://onrender.com)';
const WIN_SCORE = 3;

const BOT_DELAYS = {
  easy: [18, 26],
  medium: [10, 18],
  hard: [5, 11]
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

const POPULAR_TEAMS = [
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
  { id: 'Q7156', label: 'Barcelona', aliases: ['barcelona', 'barca', 'fc barcelona'] },
  { id: 'Q8682', label: 'Real Madrid', aliases: ['real madrid'] },
  { id: 'Q8701', label: 'Atlético Madrid', aliases: ['atletico madrid'] },
  { id: 'Q483020', label: 'Paris Saint-Germain', aliases: ['psg', 'paris saint germain'] },
  { id: 'Q631', label: 'Inter', aliases: ['inter', 'inter milan'] },
  { id: 'Q1543', label: 'Milan', aliases: ['milan', 'ac milan'] },
  { id: 'Q1422', label: 'Juventus', aliases: ['juventus', 'juve'] },
  { id: 'Q2739', label: 'Roma', aliases: ['roma', 'as roma'] },
  { id: 'Q2641', label: 'Napoli', aliases: ['napoli'] },
  { id: 'Q18656', label: 'Manchester United', aliases: ['manchester united', 'man utd'] },
  { id: 'Q50602', label: 'Manchester City', aliases: ['manchester city', 'man city'] },
  { id: 'Q9616', label: 'Chelsea', aliases: ['chelsea'] },
  { id: 'Q9617', label: 'Arsenal', aliases: ['arsenal'] },
  { id: 'Q1130849', label: 'Liverpool', aliases: ['liverpool'] },
  { id: 'Q18741', label: 'Tottenham Hotspur', aliases: ['tottenham', 'spurs'] },
  { id: 'Q15789', label: 'Bayern Münih', aliases: ['bayern munih', 'bayern munich', 'bayern'] },
  { id: 'Q41420', label: 'Borussia Dortmund', aliases: ['borussia dortmund', 'dortmund', 'bvb'] },
  { id: 'Q81888', label: 'Ajax', aliases: ['ajax'] },
  { id: 'Q128446', label: 'Porto', aliases: ['porto', 'fc porto'] },
  { id: 'Q131499', label: 'Benfica', aliases: ['benfica'] }
];

const TEAM_ALIASES = {};
for (const t of POPULAR_TEAMS) {
  for (const alias of t.aliases) {
    TEAM_ALIASES[alias] = { id: t.id, label: t.label };
  }
}

const teamCache = new Map();
const commonCache = new Map();
const teamSearchCache = new Map();
const playerSearchCache = new Map();

// TAKIM OTOMATİK TAMAMLAMA
app.get('/api/search-teams', async (req, res) => {
  const q = (req.query.q || '').trim();
  if (q.length < 2) return res.json([]);

  const normQ = normalize(q);
  if (teamSearchCache.has(normQ)) return res.json(teamSearchCache.get(normQ));

  const results = [];
  const seenIds = new Set();

  for (const t of POPULAR_TEAMS) {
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

  if (teamSearchCache.size > 300) teamSearchCache.clear();
  teamSearchCache.set(normQ, results);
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

    if (playerSearchCache.size > 300) playerSearchCache.clear();
    playerSearchCache.set(normQ, results);
    res.json(results);
  } catch (err) {
    console.error('Futbolcu arama hatası:', err);
    res.json([]);
  }
});

async function resolveTeam(teamName) {
  const norm = normalize(teamName);
  if (TEAM_ALIASES[norm]) return TEAM_ALIASES[norm];
  if (teamCache.has(norm)) return teamCache.get(norm);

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

  const values = candidates.map(id => `wd:${id}`).join(' ');
  const sparql = `
    SELECT ?club ?clubLabel WHERE {
      VALUES ?club { ${values} }
      ?club wdt:P31/wdt:P279* wd:Q476028 .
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
  teamCache.set(norm, result);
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
    message: `${prefixMessage} Rastgele takımlar seçiliyor...`,
    players: room.players
  });

  const pool = POPULAR_TEAMS.slice().sort(() => Math.random() - 0.5);
  for (let i = 0; i < 8; i++) {
    const teamA = pool[i % pool.length];
    const teamB = pool[(i + 5) % pool.length];
    if (teamA.id === teamB.id) continue;
    try {
      const common = await findCommonPlayers(teamA, teamB);
      if (common.length >= 2) {
        if (!rooms[roomId]) return;
        startGuessingPhase(room, teamA, teamB, common, prefixMessage);
        return;
      }
    } catch (err) {
      console.error('Rastgele tur hatası:', err);
    }
  }

  // Yedek garanti eşleşme
  const fallbackA = POPULAR_TEAMS[0]; // Galatasaray
  const fallbackB = POPULAR_TEAMS[1]; // Fenerbahçe
  const common = await findCommonPlayers(fallbackA, fallbackB).catch(() => []);
  if (rooms[roomId] && common.length > 0) {
    startGuessingPhase(room, fallbackA, fallbackB, common, prefixMessage);
  } else if (rooms[roomId]) {
    resetToTeamSelection(roomId, 'Rastgele eşleşme bulunamadı, takımları manuel girin.');
  }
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
    players: room.players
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
  const elapsedSec = room.roundStartTime
    ? Math.max(0.5, Number(((Date.now() - room.roundStartTime) / 1000).toFixed(1)))
    : null;

  if (winner) winner.score += 1;

  if (winner && winner.score >= WIN_SCORE) {
    room.phase = 'GAME_OVER';
    room.rematchVotes = new Set();

    io.to(room.id).emit('game_over', {
      winner: { id: winner.id, name: winner.name },
      lastAnswer: matchedPlayer.name,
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
  socket.on('join_room', ({ roomId, username, randomMode }) => {
    leaveCurrentRoom(socket);

    const cleanRoomId = (roomId || '').trim().toUpperCase();
    const cleanUser = (username || '').trim();
    if (!cleanRoomId || !cleanUser) return;

    if (!rooms[cleanRoomId]) {
      rooms[cleanRoomId] = {
        id: cleanRoomId,
        isBotMode: false,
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

    socket.emit('joined_success', {
      roomId: cleanRoomId,
      playerId: socket.id,
      isBotMode: false,
      randomMode: room.randomMode
    });
    io.to(cleanRoomId).emit('room_update', { players: room.players });

    if (room.players.length === 2) {
      if (room.randomMode) {
        startRandomRound(cleanRoomId, `2 oyuncu hazır! İlk ${WIN_SCORE} puana ulaşan kazanır.`);
      } else {
        resetToTeamSelection(cleanRoomId, `2 oyuncu hazır! İlk ${WIN_SCORE} puana ulaşan kazanır. Herkes bir takım girsin.`);
      }
    }
  });

  socket.on('start_bot_game', ({ username, difficulty, randomMode }) => {
    leaveCurrentRoom(socket);

    const cleanUser = (username || 'Sen').trim() || 'Sen';
    const diff = BOT_DELAYS[difficulty] ? difficulty : 'medium';
    const diffLabels = { easy: 'Kolay', medium: 'Orta', hard: 'Zor' };
    const botRoomId = `BOT_${socket.id}`;

    rooms[botRoomId] = {
      id: botRoomId,
      isBotMode: true,
      botDifficulty: diff,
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

    socket.emit('joined_success', {
      roomId: 'BOT',
      playerId: socket.id,
      isBotMode: true,
      randomMode: Boolean(randomMode)
    });

    if (randomMode) {
      startRandomRound(botRoomId, `Hızlı Bot Maçı (${diffLabels[diff]}) başladı!`);
    } else {
      resetToTeamSelection(
        botRoomId,
        `Bot Maçı (${diffLabels[diff]}) başladı! İlk ${WIN_SCORE} puana ulaşan kazanır. Takımını seç.`
      );
    }
  });

  socket.on('submit_team', async ({ teamName, teamId }) => {
    const room = rooms[socket.roomId];
    if (!room || room.phase !== 'TEAM_SELECT') return;
    if (!teamName || !teamName.trim()) return;

    if (room.isBotMode) {
      room.phase = 'CHECKING';
      socket.emit('team_accepted', { teamName: teamName.trim() });

      try {
        const userTeamObj = teamId
          ? { id: teamId, label: teamName.trim() }
          : await resolveTeam(teamName.trim());

        if (!userTeamObj) {
          resetToTeamSelection(room.id, `"${teamName.trim()}" adında bir futbol kulübü bulunamadı! Başka bir takım gir.`);
          return;
        }

        const shuffled = POPULAR_TEAMS.filter(t => t.id !== userTeamObj.id).sort(() => Math.random() - 0.5);
        let chosenBotTeam = null;
        let common = [];

        for (const candidate of shuffled.slice(0, 6)) {
          const found = await findCommonPlayers(userTeamObj, candidate);
          if (found.length > 0) {
            chosenBotTeam = { id: candidate.id, label: candidate.label };
            common = found;
            break;
          }
        }

        if (!chosenBotTeam || common.length === 0) {
          resetToTeamSelection(room.id, `${userTeamObj.label} ile eşleşecek ortak futbolcu bulunamadı! Başka bir takım dene.`);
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
          subA.id ? Promise.resolve({ id: subA.id, label: subA.name }) : resolveTeam(subA.name),
          subB.id ? Promise.resolve({ id: subB.id, label: subB.name }) : resolveTeam(subB.name)
        ]);

        if (!teamAObj || !teamBObj) {
          const notFound = !teamAObj ? subA.name : subB.name;
          resetToTeamSelection(room.id, `"${notFound}" adında bir futbol kulübü bulunamadı! Yeni takımlar girin.`);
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

  // PAS İSTEĞİ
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

  // İPUCU İSTEĞİ (BOT MODU - MAÇ BAŞINA 1 KEZ)
  socket.on('request_hint', () => {
    const room = rooms[socket.roomId];
    if (!room || !room.isBotMode || room.phase !== 'GUESSING' || room.hintUsed) return;
    if (!room.commonPlayers.length) return;

    room.hintUsed = true;
    const sample = room.commonPlayers[Math.floor(Math.random() * room.commonPlayers.length)];
    const parts = sample.name.split(' ');
    const masked = parts.map(w => w.length > 1 ? w[0] + '*'.repeat(Math.min(w.length - 1, 4)) : w).join(' ');

    socket.emit('hint_received', {
      hint: `💡 İpucu: ${masked}`
    });
  });

  // HIZLI EMOJİ TEPKİSİ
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

  // TEKRAR OYNA
  socket.on('request_rematch', () => {
    const room = rooms[socket.roomId];
    if (!room || room.phase !== 'GAME_OVER') return;

    if (room.isBotMode) {
      room.players.forEach(p => { p.score = 0; });
      room.hintUsed = false;
      if (room.randomMode) {
        startRandomRound(room.id, '🔥 Yeni maç başladı!');
      } else {
        resetToTeamSelection(room.id, `🔥 Yeni maç başladı! İlk ${WIN_SCORE} puana ulaşan kazanır. Takımını seç.`);
      }
      return;
    }

    if (!room.rematchVotes) room.rematchVotes = new Set();
    room.rematchVotes.add(socket.id);

    if (room.rematchVotes.size >= 2 && room.players.length === 2) {
      room.players.forEach(p => { p.score = 0; });
      room.rematchVotes.clear();
      if (room.randomMode) {
        startRandomRound(room.id, '🔥 Yeni maç başladı!');
      } else {
        resetToTeamSelection(room.id, `🔥 Yeni maç başladı! İlk ${WIN_SCORE} puana ulaşan kazanır. Takımları girin.`);
      }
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
