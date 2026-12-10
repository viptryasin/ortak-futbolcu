const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

const USER_AGENT = 'DonekAdamlarOyunu/1.0 (https://onrender.com)';
const WIN_SCORE = 3;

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

// 1) TAKIM OTOMATİK TAMAMLAMA API
app.get('/api/search-teams', async (req, res) => {
  const q = (req.query.q || '').trim();
  if (q.length < 2) return res.json([]);

  const normQ = normalize(q);
  if (teamSearchCache.has(normQ)) {
    return res.json(teamSearchCache.get(normQ));
  }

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

          const p31Ids = (entity.claims.P31 || [])
            .map(c => c.mainsnak?.datavalue?.value?.id)
            .filter(Boolean);

          const desc = entity.descriptions?.tr?.value || entity.descriptions?.en?.value || '';
          const isClub =
            p31Ids.some(cid => clubTypes.has(cid)) ||
            /futbol kulübü|football club|soccer club/i.test(desc);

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

// 2) FUTBOLCU OTOMATİK TAMAMLAMA API
app.get('/api/search-players', async (req, res) => {
  const q = (req.query.q || '').trim();
  if (q.length < 2) return res.json([]);

  const normQ = normalize(q);
  if (playerSearchCache.has(normQ)) {
    return res.json(playerSearchCache.get(normQ));
  }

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

      const isHuman = (entity.claims.P31 || []).some(
        c => c.mainsnak?.datavalue?.value?.id === 'Q5'
      );
      const isFootballer = (entity.claims.P106 || []).some(
        c => c.mainsnak?.datavalue?.value?.id === 'Q937857'
      );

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
}

function resetToTeamSelection(roomId, message) {
  const room = rooms[roomId];
  if (!room) return;

  clearRoomTimers(room);
  room.phase = 'TEAM_SELECT';
  room.teamSubmissions = {};
  room.commonPlayers = [];
  room.timeLeft = 30;

  io.to(roomId).emit('phase_team_select', {
    message,
    players: room.players
  });
}

function handleRoundWin(room, winner, matchedPlayer) {
  clearRoomTimers(room);
  if (winner) winner.score += 1;

  if (winner && winner.score >= WIN_SCORE) {
    room.phase = 'GAME_OVER';
    room.rematchVotes = new Set();

    io.to(room.id).emit('game_over', {
      winner: { id: winner.id, name: winner.name },
      lastAnswer: matchedPlayer.name,
      players: room.players,
      isBotMode: room.isBotMode
    });
    return;
  }

  const sampleNames = room.commonPlayers.slice(0, 6).map(p => p.name).join(', ');
  resetToTeamSelection(
    room.id,
    `🎉 ${winner.name} doğru bildi: ${matchedPlayer.name}! (+1 Puan) | Örnek cevaplar: ${sampleNames}`
  );
}

function startGuessingPhase(room, teamAObj, teamBObj, common) {
  room.phase = 'GUESSING';
  room.commonPlayers = common;
  room.timeLeft = 30;

  io.to(room.id).emit('phase_guessing', {
    teamA: teamAObj.label,
    teamB: teamBObj.label,
    commonCount: common.length,
    timeLeft: room.timeLeft
  });

  clearRoomTimers(room);

  // Bot modundaysa bilgisayar 11-22 saniye arasında bir ortak futbolcu tahmin eder
  if (room.isBotMode) {
    const botDelayMs = (11 + Math.floor(Math.random() * 12)) * 1000;
    room.botGuessTimeout = setTimeout(() => {
      if (!rooms[room.id] || room.phase !== 'GUESSING') return;
      const botPlayer = room.players.find(p => p.id === 'BOT');
      const randomCommon = room.commonPlayers[Math.floor(Math.random() * room.commonPlayers.length)];
      if (botPlayer && randomCommon) {
        handleRoundWin(room, botPlayer, randomCommon);
      }
    }, botDelayMs);
  }

  room.timerInterval = setInterval(() => {
    room.timeLeft -= 1;
    io.to(room.id).emit('timer_tick', { timeLeft: room.timeLeft });

    if (room.timeLeft <= 0) {
      const sampleNames = room.commonPlayers.slice(0, 8).map(p => p.name).join(', ');
      const extra = room.commonPlayers.length > 8 ? ` (+${room.commonPlayers.length - 8} kişi daha)` : '';
      resetToTeamSelection(
        room.id,
        `Süre doldu! Kimse puan alamadı. (Ortak futbolcular: ${sampleNames}${extra}) Yeni takım girin.`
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
  // ONLINE LOBİYE KATIL
  socket.on('join_room', ({ roomId, username }) => {
    leaveCurrentRoom(socket);

    const cleanRoomId = (roomId || '').trim().toUpperCase();
    const cleanUser = (username || '').trim();
    if (!cleanRoomId || !cleanUser) return;

    if (!rooms[cleanRoomId]) {
      rooms[cleanRoomId] = {
        id: cleanRoomId,
        isBotMode: false,
        players: [],
        phase: 'WAITING',
        teamSubmissions: {},
        commonPlayers: [],
        timeLeft: 30,
        timerInterval: null,
        botGuessTimeout: null
      };
    }

    const room = rooms[cleanRoomId];

    if (room.isBotMode || room.players.length >= 2) {
      socket.emit('error_msg', 'Bu lobi dolu (Maksimum 2 kişi).');
      return;
    }

    socket.join(cleanRoomId);
    socket.roomId = cleanRoomId;

    room.players.push({
      id: socket.id,
      name: cleanUser,
      score: 0
    });

    socket.emit('joined_success', { roomId: cleanRoomId, playerId: socket.id, isBotMode: false });
    io.to(cleanRoomId).emit('room_update', { players: room.players });

    if (room.players.length === 2) {
      resetToTeamSelection(cleanRoomId, `2 oyuncu hazır! İlk ${WIN_SCORE} puana ulaşan kazanır. Herkes bir takım girsin.`);
    }
  });

  // BİLGİSAYARA KARŞI (BOT) MAÇ BAŞLAT
  socket.on('start_bot_game', ({ username }) => {
    leaveCurrentRoom(socket);

    const cleanUser = (username || 'Sen').trim() || 'Sen';
    const botRoomId = `BOT_${socket.id}`;

    rooms[botRoomId] = {
      id: botRoomId,
      isBotMode: true,
      players: [
        { id: socket.id, name: cleanUser, score: 0 },
        { id: 'BOT', name: '🤖 Bilgisayar', score: 0 }
      ],
      phase: 'TEAM_SELECT',
      teamSubmissions: {},
      commonPlayers: [],
      timeLeft: 30,
      timerInterval: null,
      botGuessTimeout: null
    };

    socket.join(botRoomId);
    socket.roomId = botRoomId;

    socket.emit('joined_success', { roomId: 'BOT', playerId: socket.id, isBotMode: true });
    resetToTeamSelection(
      botRoomId,
      `Bilgisayara karşı maç başladı! İlk ${WIN_SCORE} puana ulaşan kazanır. Bir futbol takımı seç.`
    );
  });

  // TAKIM GÖNDERME
  socket.on('submit_team', async ({ teamName, teamId }) => {
    const room = rooms[socket.roomId];
    if (!room || room.phase !== 'TEAM_SELECT') return;
    if (!teamName || !teamName.trim()) return;

    // BİLGİSAYARA KARŞI MOD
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

        // Bilgisayar popüler takımlar arasından ortak oyuncusu olan bir rakip takım seçer
        const shuffled = POPULAR_TEAMS
          .filter(t => t.id !== userTeamObj.id)
          .sort(() => Math.random() - 0.5);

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
          resetToTeamSelection(
            room.id,
            `${userTeamObj.label} ile eşleşecek ortak futbolcu bulunamadı! Başka bir takım dene.`
          );
          return;
        }

        startGuessingPhase(room, userTeamObj, chosenBotTeam, common);
      } catch (err) {
        console.error('Bot takım hatası:', err);
        resetToTeamSelection(room.id, 'Veritabanına bağlanırken geçici bir sorun oluştu. Lütfen tekrar dene.');
      }
      return;
    }

    // ONLINE 1V1 MOD
    room.teamSubmissions[socket.id] = {
      name: teamName.trim(),
      id: teamId || null
    };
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
          resetToTeamSelection(
            room.id,
            `${teamAObj.label} ve ${teamBObj.label} takımlarında ortak oynamış futbolcu bulunamadı! Yeni takımlar girin.`
          );
          return;
        }

        startGuessingPhase(room, teamAObj, teamBObj, common);
      } catch (err) {
        console.error('Wikidata hatası:', err);
        resetToTeamSelection(room.id, 'Veritabanına bağlanırken geçici bir sorun oluştu. Lütfen takımları tekrar girin.');
      }
    }
  });

  // TAHMİN GÖNDERME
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

  // TEKRAR OYNA
  socket.on('request_rematch', () => {
    const room = rooms[socket.roomId];
    if (!room || room.phase !== 'GAME_OVER') return;

    if (room.isBotMode) {
      room.players.forEach(p => { p.score = 0; });
      resetToTeamSelection(room.id, `🔥 Yeni maç başladı! İlk ${WIN_SCORE} puana ulaşan kazanır. Takımını seç.`);
      return;
    }

    if (!room.rematchVotes) room.rematchVotes = new Set();
    room.rematchVotes.add(socket.id);

    if (room.rematchVotes.size >= 2 && room.players.length === 2) {
      room.players.forEach(p => { p.score = 0; });
      room.rematchVotes.clear();
      resetToTeamSelection(room.id, `🔥 Yeni maç başladı! İlk ${WIN_SCORE} puana ulaşan kazanır. Takımları girin.`);
    } else {
      const voter = room.players.find(p => p.id === socket.id);
      io.to(room.id).emit('rematch_status', {
        message: `${voter ? voter.name : 'Bir oyuncu'} tekrar oynamak istiyor (${room.rematchVotes.size}/2)...`
      });
    }
  });

  // LOBİDEN / MAÇTAN ÇIKIŞ
  socket.on('leave_room', () => {
    leaveCurrentRoom(socket);
  });

  socket.on('disconnect', () => {
    leaveCurrentRoom(socket);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Sunucu çalışıyor: http://localhost:${PORT}`);
});
