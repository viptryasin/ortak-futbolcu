const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

// Metinleri karşılaştırma için standartlaştır (Türkçe karakter + küçük harf)
function normalize(text) {
  return text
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
    .replace(/\s+/g, ' ');
}

// Örnek Futbolcu - Takım Veritabanı (İstediğin kadar genişletebilirsin)
const PLAYERS_DB = [
  { name: "Burak Yılmaz", teams: ["Beşiktaş", "Fenerbahçe", "Galatasaray", "Trabzonspor", "Lille"] },
  { name: "Caner Erkin", teams: ["Fenerbahçe", "Beşiktaş", "Galatasaray", "Inter", "CSKA Moskova"] },
  { name: "Sergen Yalçın", teams: ["Beşiktaş", "Fenerbahçe", "Galatasaray", "Trabzonspor"] },
  { name: "Arda Turan", teams: ["Galatasaray", "Atletico Madrid", "Barcelona", "Başakşehir"] },
  { name: "Mesut Özil", teams: ["Real Madrid", "Arsenal", "Fenerbahçe", "Başakşehir", "Schalke 04"] },
  { name: "Zlatan Ibrahimovic", teams: ["Ajax", "Juventus", "Inter", "Barcelona", "Milan", "PSG", "Manchester United"] },
  { name: "Cristiano Ronaldo", teams: ["Sporting", "Manchester United", "Real Madrid", "Juventus", "Al Nassr"] },
  { name: "Lionel Messi", teams: ["Barcelona", "PSG", "Inter Miami"] },
  { name: "Neymar", teams: ["Santos", "Barcelona", "PSG", "Al Hilal"] },
  { name: "Angel Di Maria", teams: ["Benfica", "Real Madrid", "Manchester United", "PSG", "Juventus"] },
  { name: "Mauro Icardi", teams: ["Sampdoria", "Inter", "PSG", "Galatasaray"] },
  { name: "Edin Dzeko", teams: ["Wolfsburg", "Manchester City", "Roma", "Inter", "Fenerbahçe"] },
  { name: "Michy Batshuayi", teams: ["Chelsea", "Beşiktaş", "Fenerbahçe", "Galatasaray", "Borussia Dortmund"] },
  { name: "Gheorghe Hagi", teams: ["Real Madrid", "Barcelona", "Galatasaray"] },
  { name: "Wesley Sneijder", teams: ["Ajax", "Real Madrid", "Inter", "Galatasaray"] },
  { name: "Didier Drogba", teams: ["Marsilya", "Chelsea", "Galatasaray"] },
  { name: "Pepe", teams: ["Porto", "Real Madrid", "Beşiktaş"] },
  { name: "Ricardo Quaresma", teams: ["Sporting", "Barcelona", "Porto", "Inter", "Chelsea", "Beşiktaş"] },
  { name: "Robert Lewandowski", teams: ["Borussia Dortmund", "Bayern Münih", "Barcelona"] },
  { name: "Hakan Çalhanoğlu", teams: ["Hamburg", "Bayer Leverkusen", "Milan", "Inter"] },
  { name: "İlkay Gündoğan", teams: ["Borussia Dortmund", "Manchester City", "Barcelona"] },
  { name: "Kylian Mbappe", teams: ["Monaco", "PSG", "Real Madrid"] },
  { name: "Luis Figo", teams: ["Sporting", "Barcelona", "Real Madrid", "Inter"] },
  { name: "Ronaldo Nazario", teams: ["PSV", "Barcelona", "Inter", "Real Madrid", "Milan"] }
];

// İki takımda da oynamış futbolcuları bul
function findCommonPlayers(teamA, teamB) {
  const normA = normalize(teamA);
  const normB = normalize(teamB);

  return PLAYERS_DB.filter(player => {
    const normTeams = player.teams.map(normalize);
    return normTeams.includes(normA) && normTeams.includes(normB);
  });
}

// Aktif lobiler
const rooms = {};

function clearRoomTimer(room) {
  if (room.timerInterval) {
    clearInterval(room.timerInterval);
    room.timerInterval = null;
  }
}

function resetToTeamSelection(roomId, message) {
  const room = rooms[roomId];
  if (!room) return;

  clearRoomTimer(room);
  room.phase = 'TEAM_SELECT';
  room.teamSubmissions = {};
  room.commonPlayers = [];
  room.timeLeft = 30;

  io.to(roomId).emit('phase_team_select', {
    message,
    players: room.players
  });
}

io.on('connection', (socket) => {
  // Lobiye katıl veya oluştur
  socket.on('join_room', ({ roomId, username }) => {
    const cleanRoomId = (roomId || '').trim().toUpperCase();
    const cleanUser = (username || '').trim();
    if (!cleanRoomId || !cleanUser) return;

    if (!rooms[cleanRoomId]) {
      rooms[cleanRoomId] = {
        id: cleanRoomId,
        players: [],
        phase: 'WAITING', // WAITING | TEAM_SELECT | GUESSING
        teamSubmissions: {},
        commonPlayers: [],
        timeLeft: 30,
        timerInterval: null
      };
    }

    const room = rooms[cleanRoomId];

    if (room.players.length >= 2) {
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

    socket.emit('joined_success', { roomId: cleanRoomId, playerId: socket.id });
    io.to(cleanRoomId).emit('room_update', { players: room.players });

    // 2 kişi tamamlandıysa oyunu başlat
    if (room.players.length === 2) {
      resetToTeamSelection(cleanRoomId, '2 oyuncu hazır! Herkes bir futbol takımı ismi girsin.');
    }
  });

  // Takım ismi gönderme
  socket.on('submit_team', ({ teamName }) => {
    const room = rooms[socket.roomId];
    if (!room || room.phase !== 'TEAM_SELECT') return;
    if (!teamName || !teamName.trim()) return;

    room.teamSubmissions[socket.id] = teamName.trim();
    socket.emit('team_accepted', { teamName: teamName.trim() });

    // İki oyuncu da takımını girdiyse kontrol et
    if (Object.keys(room.teamSubmissions).length === 2) {
      const teams = Object.values(room.teamSubmissions);
      const [teamA, teamB] = teams;

      if (normalize(teamA) === normalize(teamB)) {
        resetToTeamSelection(room.id, `İkiniz de aynı takımı (${teamA}) seçtiniz! Lütfen farklı takımlar girin.`);
        return;
      }

      // Ortak futbolcuları önceden belirle
      const common = findCommonPlayers(teamA, teamB);

      if (common.length === 0) {
        resetToTeamSelection(
          room.id,
          `${teamA} ve ${teamB} takımlarında ortak oynamış futbolcu bulunamadı! Yeni takım isimleri girin.`
        );
        return;
      }

      // Ortak futbolcu var -> 30 saniyelik tahmin aşamasını başlat
      room.phase = 'GUESSING';
      room.commonPlayers = common;
      room.timeLeft = 30;

      io.to(room.id).emit('phase_guessing', {
        teamA,
        teamB,
        commonCount: common.length,
        timeLeft: room.timeLeft
      });

      clearRoomTimer(room);
      room.timerInterval = setInterval(() => {
        room.timeLeft -= 1;
        io.to(room.id).emit('timer_tick', { timeLeft: room.timeLeft });

        if (room.timeLeft <= 0) {
          const missedNames = room.commonPlayers.map(p => p.name).join(', ');
          resetToTeamSelection(
            room.id,
            `Süre doldu! Kimse puan alamadı. (Ortak futbolcular: ${missedNames}) Yeni takımlar girin.`
          );
        }
      }, 1000);
    }
  });

  // Futbolcu tahmini gönderme
  socket.on('submit_guess', ({ playerName }) => {
    const room = rooms[socket.roomId];
    if (!room || room.phase !== 'GUESSING') return;
    if (!playerName || !playerName.trim()) return;

    const normGuess = normalize(playerName);
    const matched = room.commonPlayers.find(p => normalize(p.name) === normGuess);

    if (matched) {
      // İlk bulan kişiye puan ver
      const winner = room.players.find(p => p.id === socket.id);
      if (winner) winner.score += 1;

      const allCommon = room.commonPlayers.map(p => p.name).join(', ');
      resetToTeamSelection(
        room.id,
        `🎉 ${winner.name} doğru bildi: ${matched.name}! (+1 Puan) | Diğer olası cevaplar: ${allCommon}`
      );
    } else {
      socket.emit('wrong_guess', { guess: playerName.trim() });
    }
  });

  // Oyuncu ayrıldığında
  socket.on('disconnect', () => {
    const roomId = socket.roomId;
    if (!roomId || !rooms[roomId]) return;

    const room = rooms[roomId];
    clearRoomTimer(room);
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
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Sunucu çalışıyor: http://localhost:${PORT}`);
});
