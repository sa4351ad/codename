// ============================================================
//  خادم لعبة "كود نيم" بالعربية - Codenames Arabic Server
//  Node.js + Express + Socket.io
// ============================================================

const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

// ------------------------------------------------------------
// بنك الكلمات العربية (يمكنك إضافة المزيد بحرية)
// ------------------------------------------------------------
const WORD_BANK = [
  "أسد", "قمر", "شمس", "بحر", "جبل", "نهر", "صحراء", "نخلة", "سيف", "درع",
  "قلعة", "برج", "جسر", "مطار", "سفينة", "قطار", "سيارة", "دراجة", "طائرة", "صاروخ",
  "كتاب", "قلم", "ساعة", "مرآة", "مفتاح", "باب", "نافذة", "سلم", "كرسي", "طاولة",
  "تفاحة", "برتقال", "عنب", "موز", "بطيخ", "خبز", "قهوة", "شاي", "عسل", "سكر",
  "ملك", "ملكة", "جندي", "طبيب", "معلم", "مهندس", "فنان", "شاعر", "قاضي", "تاجر",
  "ثعلب", "ذئب", "نمر", "فيل", "زرافة", "قرد", "حصان", "جمل", "غزال", "أرنب",
  "نجمة", "كوكب", "مجرة", "غيمة", "مطر", "برق", "رعد", "ثلج", "ريح", "نار",
  "ذهب", "فضة", "ماس", "لؤلؤة", "تاج", "خاتم", "قلادة", "ساعة يد", "محفظة", "حقيبة",
  "مسجد", "كنيسة", "مدرسة", "مستشفى", "مكتبة", "متحف", "حديقة", "سوق", "مصنع", "مزرعة",
  "موسيقى", "رقص", "مسرح", "سينما", "لوحة", "تمثال", "خريطة", "بوصلة", "تلسكوب", "مجهر",
  "حاسوب", "هاتف", "شاشة", "كاميرا", "روبوت", "بطارية", "مصباح", "ساعة رملية", "مظلة", "نظارة"
];

// ------------------------------------------------------------
// حالة الغرف (Rooms) في الذاكرة
// ------------------------------------------------------------
// rooms[roomCode] = {
//   players: { socketId: { name, team, role } },
//   board: [{ word, color, revealed }] * 25,
//   currentTeam: 'red' | 'blue',
//   phase: 'lobby' | 'clue' | 'guessing' | 'ended',
//   clue: { word, number, guessesLeft } | null,
//   scores: { red: n, blue: n },
//   startingTeam: 'red' | 'blue',
//   winner: 'red' | 'blue' | null,
//   log: [ 'نص الحدث', ... ]
// }
const rooms = {};

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildBoard(startingTeam) {
  const words = shuffle(WORD_BANK).slice(0, 25);
  const first = startingTeam === 'red' ? 9 : 8;
  const second = startingTeam === 'red' ? 8 : 9;
  const colorList = [];
  for (let i = 0; i < first; i++) colorList.push(startingTeam);
  const otherTeam = startingTeam === 'red' ? 'blue' : 'red';
  for (let i = 0; i < second; i++) colorList.push(otherTeam);
  for (let i = 0; i < 7; i++) colorList.push('neutral');
  colorList.push('assassin');
  const shuffledColors = shuffle(colorList);
  return words.map((word, i) => ({
    word,
    color: shuffledColors[i],
    revealed: false
  }));
}

function createRoom(roomCode) {
  const startingTeam = Math.random() < 0.5 ? 'red' : 'blue';
  rooms[roomCode] = {
    players: {},
    board: buildBoard(startingTeam),
    currentTeam: startingTeam,
    startingTeam,
    phase: 'lobby',
    clue: null,
    scores: { red: 0, blue: 0 },
    winner: null,
    log: [`بدأت اللعبة، دور فريق ${startingTeam === 'red' ? 'الأحمر' : 'الأزرق'} أولاً`]
  };
  return rooms[roomCode];
}

function countRemaining(board, team) {
  return board.filter(c => c.color === team && !c.revealed).length;
}

// ما يُرسل لكل لاعب يعتمد على دوره (رئيس جواسيس يرى الألوان، العميل لا يراها إلا بعد الكشف)
function getPublicState(room, forRole) {
  const board = room.board.map(cell => {
    if (cell.revealed || forRole === 'spymaster') {
      return { word: cell.word, color: cell.color, revealed: cell.revealed };
    }
    return { word: cell.word, color: null, revealed: false };
  });
  return {
    board,
    currentTeam: room.currentTeam,
    phase: room.phase,
    clue: room.clue,
    scores: room.scores,
    winner: room.winner,
    log: room.log.slice(-8),
    players: Object.values(room.players).map(p => ({
      name: p.name, team: p.team, role: p.role
    }))
  };
}

function broadcastState(roomCode) {
  const room = rooms[roomCode];
  if (!room) return;
  for (const [socketId, player] of Object.entries(room.players)) {
    const state = getPublicState(room, player.role);
    io.to(socketId).emit('gameState', state);
  }
}

function addLog(room, text) {
  room.log.push(text);
  if (room.log.length > 50) room.log.shift();
}

// ------------------------------------------------------------
// Socket.io
// ------------------------------------------------------------
io.on('connection', (socket) => {

  socket.on('joinRoom', ({ roomCode, name }) => {
    roomCode = (roomCode || 'عام').trim().toUpperCase();
    name = (name || 'لاعب').trim().slice(0, 20);
    if (!rooms[roomCode]) createRoom(roomCode);
    const room = rooms[roomCode];

    room.players[socket.id] = { name, team: null, role: null };
    socket.join(roomCode);
    socket.data.roomCode = roomCode;

    addLog(room, `${name} انضم إلى الغرفة`);
    broadcastState(roomCode);
  });

  socket.on('chooseRole', ({ team, role }) => {
    const roomCode = socket.data.roomCode;
    const room = rooms[roomCode];
    if (!room) return;
    const player = room.players[socket.id];
    if (!player) return;

    if (role === 'spymaster') {
      const alreadyHasSpymaster = Object.values(room.players)
        .some(p => p.team === team && p.role === 'spymaster' && p !== player);
      if (alreadyHasSpymaster) {
        io.to(socket.id).emit('errorMsg', 'هذا الفريق لديه رئيس جواسيس بالفعل');
        return;
      }
    }

    player.team = team;
    player.role = role;
    addLog(room, `${player.name} اختار: ${team === 'red' ? 'الفريق الأحمر' : 'الفريق الأزرق'} - ${role === 'spymaster' ? 'رئيس الجواسيس' : 'عميل'}`);
    broadcastState(roomCode);
  });

  socket.on('startGame', () => {
    const roomCode = socket.data.roomCode;
    const room = rooms[roomCode];
    if (!room) return;

    const players = Object.values(room.players);
    const hasRedSpy = players.some(p => p.team === 'red' && p.role === 'spymaster');
    const hasBlueSpy = players.some(p => p.team === 'blue' && p.role === 'spymaster');
    const hasRedAgent = players.some(p => p.team === 'red' && p.role === 'agent');
    const hasBlueAgent = players.some(p => p.team === 'blue' && p.role === 'agent');

    if (!hasRedSpy || !hasBlueSpy || !hasRedAgent || !hasBlueAgent) {
      io.to(socket.id).emit('errorMsg', 'يجب أن يكون لكل فريق رئيس جواسيس وعميل واحد على الأقل قبل البدء');
      return;
    }

    const startingTeam = Math.random() < 0.5 ? 'red' : 'blue';
    room.board = buildBoard(startingTeam);
    room.startingTeam = startingTeam;
    room.currentTeam = startingTeam;
    room.phase = 'clue';
    room.clue = null;
    room.winner = null;
    room.scores = { red: 0, blue: 0 };
    room.log = [`بدأت اللعبة! دور فريق ${startingTeam === 'red' ? 'الأحمر 🔴' : 'الأزرق 🔵'} أولاً`];

    broadcastState(roomCode);
  });

  socket.on('giveClue', ({ word, number }) => {
    const roomCode = socket.data.roomCode;
    const room = rooms[roomCode];
    if (!room || room.phase !== 'clue') return;
    const player = room.players[socket.id];
    if (!player || player.team !== room.currentTeam || player.role !== 'spymaster') return;

    word = (word || '').trim().slice(0, 30);
    const num = Math.max(0, Math.min(9, parseInt(number, 10) || 0));
    if (!word) return;

    room.clue = { word, number: num, guessesLeft: num + 1 };
    room.phase = 'guessing';
    addLog(room, `رئيس جواسيس ${player.team === 'red' ? 'الأحمر' : 'الأزرق'} أعطى تلميح: "${word}" (${num})`);
    broadcastState(roomCode);
  });

  socket.on('revealCard', ({ index }) => {
    const roomCode = socket.data.roomCode;
    const room = rooms[roomCode];
    if (!room || room.phase !== 'guessing' || room.winner) return;
    const player = room.players[socket.id];
    if (!player || player.team !== room.currentTeam || player.role !== 'agent') return;

    const cell = room.board[index];
    if (!cell || cell.revealed) return;

    cell.revealed = true;
    addLog(room, `${player.name} كشف كلمة "${cell.word}"`);

    if (cell.color === 'assassin') {
      room.winner = room.currentTeam === 'red' ? 'blue' : 'red';
      room.phase = 'ended';
      addLog(room, `💀 القاتل! فريق ${room.currentTeam === 'red' ? 'الأحمر' : 'الأزرق'} خسر فوراً`);
      broadcastState(roomCode);
      return;
    }

    if (cell.color === room.currentTeam) {
      room.scores[room.currentTeam]++;
      if (countRemaining(room.board, room.currentTeam) === 0) {
        room.winner = room.currentTeam;
        room.phase = 'ended';
        addLog(room, `🏆 فريق ${room.currentTeam === 'red' ? 'الأحمر' : 'الأزرق'} فاز باللعبة!`);
        broadcastState(roomCode);
        return;
      }
      room.clue.guessesLeft--;
      if (room.clue.guessesLeft <= 0) {
        switchTurn(room);
      }
    } else {
      // كلمة الفريق الآخر أو محايدة -> ينتهي الدور فوراً
      if (cell.color !== 'neutral') {
        room.scores[cell.color]++;
        if (countRemaining(room.board, cell.color) === 0) {
          room.winner = cell.color;
          room.phase = 'ended';
          addLog(room, `🏆 فريق ${cell.color === 'red' ? 'الأحمر' : 'الأزرق'} فاز باللعبة!`);
          broadcastState(roomCode);
          return;
        }
      }
      switchTurn(room);
    }

    broadcastState(roomCode);
  });

  socket.on('endTurn', () => {
    const roomCode = socket.data.roomCode;
    const room = rooms[roomCode];
    if (!room || room.phase !== 'guessing') return;
    const player = room.players[socket.id];
    if (!player || player.team !== room.currentTeam) return;
    switchTurn(room);
    broadcastState(roomCode);
  });

  socket.on('newGame', () => {
    const roomCode = socket.data.roomCode;
    const room = rooms[roomCode];
    if (!room) return;
    const startingTeam = Math.random() < 0.5 ? 'red' : 'blue';
    room.board = buildBoard(startingTeam);
    room.startingTeam = startingTeam;
    room.currentTeam = startingTeam;
    room.phase = 'clue';
    room.clue = null;
    room.winner = null;
    room.scores = { red: 0, blue: 0 };
    room.log = [`جولة جديدة! دور فريق ${startingTeam === 'red' ? 'الأحمر 🔴' : 'الأزرق 🔵'} أولاً`];
    broadcastState(roomCode);
  });

  socket.on('disconnect', () => {
    const roomCode = socket.data.roomCode;
    const room = rooms[roomCode];
    if (!room) return;
    const player = room.players[socket.id];
    if (player) {
      addLog(room, `${player.name} غادر الغرفة`);
      delete room.players[socket.id];
      broadcastState(roomCode);
    }
  });
});

function switchTurn(room) {
  room.currentTeam = room.currentTeam === 'red' ? 'blue' : 'red';
  room.phase = 'clue';
  room.clue = null;
  addLog(room, `الدور الآن لفريق ${room.currentTeam === 'red' ? 'الأحمر 🔴' : 'الأزرق 🔵'}`);
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`الخادم يعمل على المنفذ ${PORT}`);
});
