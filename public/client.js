// ============================================================
//  عميل اللعبة - Codenames Arabic Client
// ============================================================

const socket = io();

let myName = '';
let myRoom = '';
let myTeam = null;   // 'red' | 'blue' | null
let myRole = null;   // 'spymaster' | 'agent' | null
let lastState = null;

const $ = (id) => document.getElementById(id);

// ---------- شاشات ----------
const joinScreen = $('joinScreen');
const lobbyScreen = $('lobbyScreen');
const gameScreen = $('gameScreen');

// ---------- عناصر الدخول ----------
$('joinBtn').addEventListener('click', doJoin);
$('nameInput').addEventListener('keydown', e => { if (e.key === 'Enter') doJoin(); });
$('roomInput').addEventListener('keydown', e => { if (e.key === 'Enter') doJoin(); });

function doJoin() {
  const name = $('nameInput').value.trim() || 'لاعب مجهول';
  const room = $('roomInput').value.trim() || Math.random().toString(36).slice(2, 6).toUpperCase();
  myName = name;
  myRoom = room.toUpperCase();
  socket.emit('joinRoom', { roomCode: myRoom, name: myName });
  $('roomTag').textContent = `الغرفة: ${myRoom}`;
  joinScreen.classList.add('hidden');
  lobbyScreen.classList.remove('hidden');
}

// ---------- اختيار الفريق والدور ----------
document.querySelectorAll('.role-btns button').forEach(btn => {
  btn.addEventListener('click', () => {
    const team = btn.dataset.team;
    const role = btn.dataset.role;
    myTeam = team;
    myRole = role;
    socket.emit('chooseRole', { team, role });
  });
});

$('startBtn').addEventListener('click', () => socket.emit('startGame'));
$('newGameBtn').addEventListener('click', () => socket.emit('newGame'));
$('endTurnBtn').addEventListener('click', () => socket.emit('endTurn'));

$('sendClueBtn').addEventListener('click', sendClue);
$('clueWordInput').addEventListener('keydown', e => { if (e.key === 'Enter') sendClue(); });

function sendClue() {
  const word = $('clueWordInput').value.trim();
  const number = parseInt($('clueNumInput').value, 10);
  if (!word) return;
  socket.emit('giveClue', { word, number });
  $('clueWordInput').value = '';
}

// ---------- استقبال الأخطاء ----------
socket.on('errorMsg', (msg) => {
  const toast = document.createElement('div');
  toast.className = 'error-toast';
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
});

// ---------- استقبال حالة اللعبة ----------
socket.on('gameState', (state) => {
  lastState = state;
  renderLobby(state);
  if (state.phase !== 'lobby') {
    lobbyScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    renderGame(state);
  } else {
    lobbyScreen.classList.remove('hidden');
    gameScreen.classList.add('hidden');
  }
});

function renderLobby(state) {
  const redList = $('redPlayerList');
  const blueList = $('bluePlayerList');
  redList.innerHTML = '';
  blueList.innerHTML = '';

  state.players.forEach(p => {
    const li = document.createElement('li');
    const roleLabel = p.role === 'spymaster' ? 'رئيس الجواسيس' : (p.role === 'agent' ? 'عميل' : 'لم يختر بعد');
    li.innerHTML = `<span>${escapeHtml(p.name)}</span><span class="badge">${roleLabel}</span>`;
    if (p.team === 'red') redList.appendChild(li);
    else if (p.team === 'blue') blueList.appendChild(li);
  });

  // تمييز الأزرار النشطة بناءً على اختيار اللاعب محلياً
  document.querySelectorAll('.role-btns button').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.team === myTeam && btn.dataset.role === myRole);
  });

  const log = $('lobbyLog');
  log.innerHTML = state.log.map(l => `<div>${escapeHtml(l)}</div>`).join('');
  log.scrollTop = log.scrollHeight;
}

function renderGame(state) {
  // النقاط
  $('redScore').textContent = state.scores.red;
  $('blueScore').textContent = state.scores.blue;

  // الدور الحالي
  const turnEl = $('turnIndicator');
  turnEl.textContent = state.phase === 'ended'
    ? 'انتهت المهمة'
    : `دور فريق ${state.currentTeam === 'red' ? 'الأحمر 🔴' : 'الأزرق 🔵'}`;
  turnEl.className = `turn-indicator ${state.currentTeam}`;

  // بانر الفوز
  const banner = $('winnerBanner');
  if (state.winner) {
    banner.classList.remove('hidden');
    banner.className = `winner-banner ${state.winner}`;
    banner.textContent = `🏆 فريق ${state.winner === 'red' ? 'الأحمر' : 'الأزرق'} أنجز المهمة بنجاح!`;
  } else {
    banner.classList.add('hidden');
  }

  // التلميح
  const clueBox = $('clueBox');
  if (state.clue) {
    clueBox.classList.remove('hidden');
    $('clueWord').textContent = state.clue.word;
    $('clueNum').textContent = state.clue.number;
  } else {
    clueBox.classList.add('hidden');
  }

  const isMyTurn = myTeam === state.currentTeam;
  const canGiveClue = myRole === 'spymaster' && isMyTurn && state.phase === 'clue' && !state.winner;
  const canGuess = myRole === 'agent' && isMyTurn && state.phase === 'guessing' && !state.winner;

  $('spyForm').classList.toggle('hidden', !canGiveClue);
  $('endTurnBtn').classList.toggle('hidden', !canGuess);
  $('newGameBtn').classList.toggle('hidden', state.phase !== 'ended');

  const note = $('roleNote');
  if (state.winner) {
    note.textContent = '';
  } else if (myRole === 'spymaster') {
    note.textContent = 'أنت ترى كل الألوان المخفية. لا تنقر على البطاقات — انتظر دورك لإعطاء تلميح';
  } else if (myRole === 'agent') {
    note.textContent = isMyTurn
      ? (state.phase === 'clue' ? 'بانتظار تلميح رئيس جواسيسكم...' : 'انقر على الكلمة التي تعتقد أنها مقصودة بالتلميح')
      : 'بانتظار دور فريقكم...';
  } else {
    note.textContent = 'اختر فريقاً ودوراً من الشاشة السابقة للمشاركة';
  }

  renderBoard(state.board);

  const log = $('gameLog');
  log.innerHTML = state.log.map(l => `<div>${escapeHtml(l)}</div>`).join('');
  log.scrollTop = log.scrollHeight;
}

function renderBoard(board) {
  const boardEl = $('board');
  boardEl.innerHTML = '';
  board.forEach((cell, index) => {
    const div = document.createElement('div');
    div.className = 'card';
    div.textContent = cell.word;

    if (cell.revealed) {
      div.classList.add('revealed', `color-${cell.color}`);
    } else if (myRole === 'spymaster' && cell.color) {
      div.classList.add(`peek-${cell.color}`);
    }

    const canClick = !cell.revealed
      && myRole === 'agent'
      && lastState
      && myTeam === lastState.currentTeam
      && lastState.phase === 'guessing'
      && !lastState.winner;

    if (canClick) {
      div.tabIndex = 0;
      div.addEventListener('click', () => socket.emit('revealCard', { index }));
      div.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') socket.emit('revealCard', { index });
      });
    }

    boardEl.appendChild(div);
  });
}

function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}
