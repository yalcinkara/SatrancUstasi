/**
 * Game Logic & Board Rendering
 */

const game = new Chess();
const ai = new AI(game);
const socket = io();

// Online State
let gameId = "default_room";
let playerColor = 'w';
let gameMode = 'ai';

// Game State
let whiteTime = 600;
let blackTime = 600;
let moveCount = 0;
let timerInterval = null;
let isGameRunning = false;
let isThinking = false;
let draggedPiece = null;
let selectedSquare = null;

// Incremental captured pieces tracking
let capturedByWhite = [];
let capturedByBlack = [];

const pieceImages = {};
const pieceUrls = {
    'wK': '/static/images/pieces/wk.png',
    'wQ': '/static/images/pieces/wq.png',
    'wR': '/static/images/pieces/wr.png',
    'wB': '/static/images/pieces/wb.png',
    'wN': '/static/images/pieces/wn.png',
    'wP': '/static/images/pieces/wp.png',
    'bK': '/static/images/pieces/bk.png',
    'bQ': '/static/images/pieces/bq.png',
    'bR': '/static/images/pieces/br.png',
    'bB': '/static/images/pieces/bb.png',
    'bN': '/static/images/pieces/bn.png',
    'bP': '/static/images/pieces/bp.png'
};

const squareCache = new Map();
let _gameInitialized = false;

function initGame() {
    if (_gameInitialized) return;
    _gameInitialized = true;

    renderBoard();
    updateStatus();

    // Start Game Button
    const startBtn = document.getElementById('start-game');
    if (startBtn) {
        startBtn.addEventListener('click', () => {
            if (isGameRunning) return;
            startCountdown();
        });
    }

    // Reset Game Button
    const resetBtn = document.getElementById('reset-game');
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            if (gameMode === 'online' && isGameRunning) return;
            game.reset();
            moveCount = 0;
            isGameRunning = false;
            resetCaptures();
            resetTimers();
            renderBoard();
            updateStatus();
            if (timerInterval) clearInterval(timerInterval);
            if (startBtn) startBtn.style.display = 'block';
            updateSettingsVisibility();
        });
    }

    // Undo Move Button
    const undoBtn = document.getElementById('undo-move');
    if (undoBtn) {
        undoBtn.addEventListener('click', () => {
            if (gameMode === 'online') return;
            game.undo();
            if (gameMode === 'ai') game.undo();
            rebuildCaptures();
            renderBoard();
            updateStatus();
        });
    }

    // Game Mode Selection
    const modeSelect = document.getElementById('game-mode');
    if (modeSelect) {
        modeSelect.addEventListener('change', (e) => {
            gameMode = e.target.value;
            if (gameMode === 'online') {
                if (!CURRENT_USER) {
                    alert("Online oynamak için giriş yapmalısınız!");
                    modeSelect.value = 'ai';
                    gameMode = 'ai';
                } else {
                    socket.emit('request_user_list');
                }
            } else {
                game.reset();
                moveCount = 0;
                isGameRunning = false;
                resetCaptures();
                resetTimers();
                renderBoard();
                updateStatus();
                const startBtn = document.getElementById('start-game');
                if (startBtn) startBtn.style.display = 'block';
                const onlineControls = document.getElementById('online-controls');
                const aiControls = document.getElementById('ai-controls');
                const chatPanel = document.getElementById('online-chat-panel');
                if (onlineControls) onlineControls.style.display = 'none';
                if (aiControls) aiControls.style.display = 'block';
                if (chatPanel) chatPanel.style.display = 'none';
            }
            updateSettingsVisibility();
        });
    }

    // Leave Game Button
    const leaveBtn = document.getElementById('leave-game');
    if (leaveBtn) {
        leaveBtn.addEventListener('click', () => {
            if (confirm("Maçı bırakmak istediğinize emin misiniz?")) {
                socket.emit('leave_game', { game_id: gameId });
                isGameRunning = false;
                game.reset();
                moveCount = 0;
                resetCaptures();
                resetTimers();
                renderBoard();
                updateStatus();
                const onlineControls = document.getElementById('online-controls');
                const aiControls = document.getElementById('ai-controls');
                const chatPanel = document.getElementById('online-chat-panel');
                if (onlineControls) onlineControls.style.display = 'none';
                if (aiControls) aiControls.style.display = 'block';
                if (chatPanel) chatPanel.style.display = 'none';
                const modeSelect = document.getElementById('game-mode');
                if (modeSelect) modeSelect.value = 'ai';
                gameMode = 'ai';
                updateSettingsVisibility();
            }
        });
    }

    // Chat Input
    const chatInput = document.getElementById('chat-input');
    const sendBtn = document.getElementById('send-chat');
    if (sendBtn && chatInput) {
        sendBtn.addEventListener('click', () => {
            const msg = chatInput.value.trim();
            if (msg) {
                socket.emit('send_chat', { game_id: gameId, message: msg });
                chatInput.value = '';
            }
        });
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendBtn.click();
        });
    }

    loadUserStats();
    updateSettingsVisibility();
}

// ==================== CAPTURED PIECES TRACKING ====================

function trackCapture(move) {
    if (move && move.captured) {
        const pieceClass = (move.color === 'w' ? 'b' : 'w') + move.captured.toUpperCase();
        if (move.color === 'w') capturedByWhite.push(pieceClass);
        else capturedByBlack.push(pieceClass);
    }
}

function resetCaptures() {
    capturedByWhite = [];
    capturedByBlack = [];
}

function rebuildCaptures() {
    resetCaptures();
    const history = game.history({ verbose: true });
    for (const move of history) {
        trackCapture(move);
    }
}

function updateCapturedPieces() {
    const whiteTray = document.getElementById('white-captured-pieces');
    const blackTray = document.getElementById('black-captured-pieces');
    if (!whiteTray || !blackTray) return;

    if (whiteTray.children.length !== capturedByWhite.length) {
        const frag = document.createDocumentFragment();
        for (const cls of capturedByWhite) {
            const d = document.createElement('div');
            d.className = `piece-mini ${cls}`;
            frag.appendChild(d);
        }
        whiteTray.replaceChildren(frag);
    }

    if (blackTray.children.length !== capturedByBlack.length) {
        const frag = document.createDocumentFragment();
        for (const cls of capturedByBlack) {
            const d = document.createElement('div');
            d.className = `piece-mini ${cls}`;
            frag.appendChild(d);
        }
        blackTray.replaceChildren(frag);
    }
}

// ==================== SOCKET EVENTS ====================

socket.on('update_user_list', (users) => {
    const listEl = document.getElementById('online-users-list');
    if (!listEl) return;
    listEl.innerHTML = '';

    const otherUsers = users.filter(u => u !== CURRENT_USER);

    if (otherUsers.length === 0) {
        listEl.innerHTML = `
            <div style="text-align: center; padding: 1.5rem; color: var(--text-muted); font-size: 0.85rem; background: rgba(0,0,0,0.2); border-radius: 12px; border: 1px dashed var(--glass-border);">
                <div style="font-size: 1.5rem; margin-bottom: 0.5rem;">🏜️</div>
                Şu an başka çevrimiçi oyuncu yok. Arkadaşlarını davet edebilirsin!
            </div>
        `;
        return;
    }

    otherUsers.forEach(username => {
        const userDiv = document.createElement('div');
        userDiv.className = 'online-user-item';
        userDiv.style.cssText = 'display: flex; justify-content: space-between; align-items: center; padding: 0.5rem; background: rgba(255,255,255,0.05); border-radius: 8px; border: 1px solid var(--glass-border); margin-bottom: 0.5rem;';

        const nameSpan = document.createElement('span');
        nameSpan.textContent = `@${username}`;
        nameSpan.style.cssText = 'color: #fff; font-weight: 500;';

        const btn = document.createElement('button');
        btn.className = 'btn btn-primary';
        btn.style.cssText = 'padding: 3px 10px; font-size: 0.75rem;';
        btn.textContent = 'Davet Et';
        btn.addEventListener('click', () => challengeUser(username));

        userDiv.appendChild(nameSpan);
        userDiv.appendChild(btn);
        listEl.appendChild(userDiv);
    });
});

socket.on('game_challenge', (data) => {
    const modal = document.getElementById('challenge-modal');
    const nameEl = document.getElementById('challenger-name');
    if (modal && nameEl) {
        nameEl.innerText = `@${data.from}`;
        modal.style.display = 'flex';

        const acceptBtn = document.getElementById('accept-btn');
        if (acceptBtn) {
            acceptBtn.onclick = () => {
                socket.emit('accept_challenge', { opponent: data.from, time_limit: data.time_limit || 10 });
                modal.style.display = 'none';
            };
        }
    }
});

socket.on('game_start', (data) => {
    gameId = data.game_id;
    playerColor = data.color;
    gameMode = 'online';
    game.reset();
    isGameRunning = true;
    moveCount = 0;
    resetCaptures();

    const timeLimit = data.time_limit || 10;
    whiteTime = blackTime = timeLimit * 60;

    const onlineControls = document.getElementById('online-controls');
    const aiControls = document.getElementById('ai-controls');
    const chatPanel = document.getElementById('online-chat-panel');
    if (onlineControls) onlineControls.style.display = 'block';
    if (aiControls) aiControls.style.display = 'none';
    if (chatPanel) chatPanel.style.display = 'flex';

    const boardContainer = document.querySelector('.board-container');
    if (boardContainer) {
        boardContainer.classList.toggle('flipped', playerColor === 'b');
    }

    renderBoard();
    updateStatus();
    setupTimer();
    updateSettingsVisibility();

    showInfoModal('⚔️', 'Maç Başladı!', `Renginiz: ${playerColor === 'w' ? 'Beyaz' : 'Siyah'}`);
});

socket.on('opponent_move', (move) => {
    const result = game.move(move);
    if (result) {
        trackCapture(result);
        moveCount++;
        animateMove(move.from, move.to).then(() => {
            renderBoard();
            updateStatus();
        });
    }
});

socket.on('opponent_left', (data) => {
    isGameRunning = false;
    if (timerInterval) clearInterval(timerInterval);
    showInfoModal('🏳️', 'Rakip Ayrıldı', `${data.user} ${data.reason}. Galip sensin!`);
    awardXP(50, 'online', 'win');
    updateStatus();
});

socket.on('receive_chat', (data) => {
    const chatMsgs = document.getElementById('chat-messages');
    if (chatMsgs) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `chat-msg ${CURRENT_USER && data.user === CURRENT_USER ? 'mine' : 'theirs'}`;
        msgDiv.textContent = `${data.user}: ${data.message}`;
        chatMsgs.appendChild(msgDiv);
        chatMsgs.scrollTop = chatMsgs.scrollHeight;
    }
});

function challengeUser(username) {
    socket.emit('challenge_user', { target: username, time_limit: 10 });
    showInfoModal('📨', 'Davet Gönderildi', `@${username} adlı oyuncuya maç daveti gönderildi. Kabul etmesini bekliyoruz...`);
}

function closeChallengeModal() {
    const modal = document.getElementById('challenge-modal');
    if (modal) modal.style.display = 'none';
}

// ==================== COUNTDOWN & TIMER ====================

function startCountdown() {
    const countdownEl = document.getElementById('game-countdown');
    const startBtn = document.getElementById('start-game');
    let count = 5;

    if (startBtn) startBtn.style.display = 'none';

    function tick() {
        if (count < 0) {
            countdownEl.classList.remove('animating');
            isGameRunning = true;
            setupTimer();
            updateStatus();
            updateSettingsVisibility();
            return;
        }

        countdownEl.innerText = count > 0 ? count : "BAŞLA!";

        // Animasyonu sıfırla ve yeniden başlat
        countdownEl.classList.remove('animating');
        void countdownEl.offsetWidth; // Reflow tetikle
        countdownEl.classList.add('animating');

        count--;
        setTimeout(tick, 1000);
    }

    tick();
}


function setupTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        if (!isGameRunning || game.game_over()) return;

        if (game.turn() === 'w') {
            if (whiteTime > 0) whiteTime--;
        } else {
            if (blackTime > 0) blackTime--;
        }
        updateTimerDisplay();

        if (whiteTime <= 0 || blackTime <= 0) {
            isGameRunning = false;
            const winner = whiteTime <= 0 ? 'Siyah' : 'Beyaz';
            showGameOverModal(`${winner} Kazandı!`, 'Süre bitti!', winner === 'Beyaz' ? '♔' : '♚');
        }
    }, 1000);
}

function resetTimers() {
    const mins = parseInt(document.getElementById('timer-setting').value || 10);
    whiteTime = blackTime = mins * 60;
    updateTimerDisplay();
}

function updateTimerDisplay() {
    const format = (t) => {
        const m = Math.floor(t / 60);
        const s = t % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };
    const wEl = document.getElementById('white-timer');
    const bEl = document.getElementById('black-timer');
    if (wEl) wEl.innerText = format(whiteTime);
    if (bEl) bEl.innerText = format(blackTime);
}

// ==================== BOARD RENDERING ====================

function renderBoard() {
    requestAnimationFrame(_renderBoardInternal);
}

function _renderBoardInternal() {
    const boardElement = document.getElementById('board');
    if (!boardElement) return;

    const boardState = game.board();

    if (boardElement.children.length === 0) {
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const squareId = String.fromCharCode(97 + c) + (8 - r);
                const square = document.createElement('div');
                square.className = `square ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
                square.dataset.square = squareId;

                square.addEventListener('dragover', onDragOver);
                square.addEventListener('drop', (e) => onDrop(e, squareId));
                square.addEventListener('click', () => handleSquareClick(squareId));
                boardElement.appendChild(square);
                squareCache.set(squareId, square);
            }
        }
    }

    const history = game.history({ verbose: true });
    const lastMove = history.length > 0 ? history[history.length - 1] : null;

    squareCache.forEach((square, squareId) => {
        const r = 8 - parseInt(squareId[1]);
        const c = squareId.charCodeAt(0) - 97;
        const piece = boardState[r][c];
        const existingPiece = square.querySelector('.piece');

        const isLastMove = lastMove && (squareId === lastMove.from || squareId === lastMove.to);
        if (square.classList.contains('last-move') !== isLastMove) {
            square.classList.toggle('last-move', isLastMove);
        }

        if (piece) {
            const pieceClass = `${piece.color}${piece.type.toUpperCase()}`;
            const currentTurn = game.turn();

            let canMove = false;
            if (isGameRunning && !isThinking) {
                if (gameMode === 'local') canMove = (piece.color === currentTurn);
                else if (gameMode === 'online') canMove = (piece.color === playerColor && currentTurn === playerColor);
                else canMove = (piece.color === 'w' && currentTurn === 'w');
            }

            if (!existingPiece || !existingPiece.classList.contains(pieceClass)) {
                const pieceDiv = document.createElement('div');
                pieceDiv.className = `piece ${pieceClass}`;
                if (canMove) pieceDiv.classList.add('can-move');
                pieceDiv.id = `piece-${squareId}`;
                if (pieceUrls[pieceClass]) pieceDiv.style.backgroundImage = `url('${pieceUrls[pieceClass]}')`;
                pieceDiv.draggable = true;
                pieceDiv.addEventListener('dragstart', (e) => onDragStart(e, squareId));
                square.replaceChildren(pieceDiv);
            } else {
                if (existingPiece.classList.contains('can-move') !== canMove) {
                    existingPiece.classList.toggle('can-move', canMove);
                }
            }
        } else if (existingPiece) {
            square.replaceChildren();
        }
    });
}

// ==================== ANIMATION ====================

async function animateMove(from, to) {
    const fromSquare = squareCache.get(from);
    const toSquare = squareCache.get(to);
    if (!fromSquare || !toSquare) return;

    const piece = fromSquare.querySelector('.piece');
    if (!piece) return;

    const fromRect = fromSquare.getBoundingClientRect();
    const toRect = toSquare.getBoundingClientRect();

    const ghost = piece.cloneNode(true);
    ghost.classList.add('moving-ghost');

    const boardContainer = document.querySelector('.board-container');
    const isFlipped = boardContainer && boardContainer.classList.contains('flipped');
    const baseRotate = isFlipped ? 'rotateZ(-180deg)' : 'rotateZ(0deg)';

    Object.assign(ghost.style, {
        position: 'fixed',
        left: `${fromRect.left + fromRect.width / 2}px`,
        top: `${fromRect.top + fromRect.height / 2}px`,
        width: `${fromRect.width * 0.9}px`,
        height: `${fromRect.height * 0.9}px`,
        margin: '0',
        zIndex: '5000',
        pointerEvents: 'none',
        transform: `translate(-50%, -50%) ${baseRotate} translateZ(0)`
    });

    piece.style.opacity = '0';
    document.body.appendChild(ghost);

    const deltaX = (toRect.left + toRect.width / 2) - (fromRect.left + fromRect.width / 2);
    const deltaY = (toRect.top + toRect.height / 2) - (fromRect.top + fromRect.height / 2);

    const animation = ghost.animate([
        { transform: `translate(-50%, -50%) ${baseRotate} translate(0,0) translateZ(0) scale(1)` },
        { transform: `translate(-50%, -50%) ${baseRotate} translate(${deltaX}px, ${deltaY}px) translateZ(0) scale(1)` }
    ], {
        duration: 250,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        fill: 'forwards'
    });

    await animation.finished;
    ghost.remove();
    piece.style.opacity = '1';
}

// ==================== SHARED MOVE EXECUTION ====================

async function executeMove(from, to) {
    game.undo();
    selectedSquare = null;
    clearHighlights();
    await animateMove(from, to);
    const result = game.move({ from, to, promotion: 'q' });
    trackCapture(result);
    moveCount++;
    renderBoard();
    updateStatus();

    if (gameMode === 'online') {
        socket.emit('move', { game_id: gameId, move: { from, to, promotion: 'q' } });
    } else if (gameMode === 'local') {
        updateLocalBoardOrientation();
    } else if (!game.game_over()) {
        setTimeout(makeAIMove, 400);
    }
}

// ==================== INPUT HANDLING ====================

async function handleSquareClick(squareId) {
    if (!isGameRunning || isThinking) return;

    const currentTurn = game.turn();
    if (gameMode === 'online' && currentTurn !== playerColor) return;
    if (gameMode === 'ai' && currentTurn !== 'w') return;

    const piece = game.get(squareId);
    const expectedColor = (gameMode === 'online') ? playerColor : (gameMode === 'local' ? currentTurn : 'w');

    if (selectedSquare === null) {
        if (piece && piece.color === expectedColor) {
            selectedSquare = squareId;
            highlightSquare(squareId);
            showLegalMoves(squareId);
        }
    } else {
        const from = selectedSquare;
        const move = game.move({ from, to: squareId, promotion: 'q' });

        if (move) {
            await executeMove(from, squareId);
        } else {
            selectedSquare = null;
            clearHighlights();
            if (piece && piece.color === expectedColor) {
                selectedSquare = squareId;
                highlightSquare(squareId);
                showLegalMoves(squareId);
            }
        }
    }
}

function onDragStart(e, squareId) {
    if (!isGameRunning || isThinking) {
        e.preventDefault();
        return;
    }
    const piece = game.get(squareId);
    const expectedColor = (gameMode === 'online') ? playerColor : (gameMode === 'local' ? game.turn() : 'w');
    if (!piece || piece.color !== expectedColor) {
        e.preventDefault();
        return;
    }
    draggedPiece = squareId;
    selectedSquare = squareId;
    highlightSquare(squareId);
    showLegalMoves(squareId);
}

function onDragOver(e) { e.preventDefault(); }

async function onDrop(e, targetSquareId) {
    e.preventDefault();
    if (!isGameRunning || isThinking) return;

    if (gameMode === 'online' && game.turn() !== playerColor) return;
    if (gameMode === 'ai' && game.turn() !== 'w') return;

    const source = draggedPiece;
    if (!source) return;

    const move = game.move({ from: source, to: targetSquareId, promotion: 'q' });
    if (move) {
        await executeMove(source, targetSquareId);
    }
    draggedPiece = null;
}

// ==================== AI ====================

async function makeAIMove() {
    if (isThinking || !isGameRunning || game.game_over() || game.turn() !== 'b') return;

    isThinking = true;

    const statusEl = document.getElementById('game-status');
    if (statusEl) {
        statusEl.innerHTML = '<span class="pulse-text">AI Düşünüyor...</span>';
    }

    const elo = document.getElementById('ai-level').value || 1000;

    await new Promise(resolve => setTimeout(resolve, 100));

    try {
        const move = await ai.getBestMove(elo);
        if (move) {
            await animateMove(move.from, move.to);
            const result = game.move(move);
            trackCapture(result);
            moveCount++;
            renderBoard();
            updateStatus();
        }
    } catch (e) {
        console.error("AI Error:", e);
    } finally {
        isThinking = false;
        if (isGameRunning) updateStatus();
    }
}

// ==================== STATUS & GAME OVER ====================

function updateStatus() {
    const statusEl = document.getElementById('game-status');
    if (!statusEl) return;

    if (isThinking) {
        statusEl.innerHTML = '<span class="pulse-text">AI Düşünüyor...</span>';
        return;
    }

    let status = '';
    const turn = game.turn() === 'w' ? 'Beyaz' : 'Siyah';

    if (game.in_checkmate()) {
        const winner = turn === 'Beyaz' ? 'Siyah' : 'Beyaz';
        status = `OYUN BİTTİ! ${winner} kazandı (Mat).`;
        isGameRunning = false;
        if (timerInterval) clearInterval(timerInterval);
        showGameOverModal(`${winner} Kazandı!`, 'Şah Mat!', winner === 'Beyaz' ? '♔' : '♚');

        if (gameMode === 'ai') {
            const aiElo = parseInt(document.getElementById('ai-level').value) || 200;
            let xpAmount;
            if (winner === 'Beyaz') {
                // Kazanma: ELO'ya göre ödül (200 Elo = 20 XP, 2000 Elo = 200 XP)
                xpAmount = (aiElo / 10);
            } else {
                // Kaybetme: Kolay rakibe yenilmek daha çok kaybettirir
                // 200 Elo = -64 XP, 1000 Elo = -40 XP, 2000 Elo = -10 XP
                xpAmount = -Math.ceil(71 - (aiElo / 33));
            }
            awardXP(xpAmount, 'ai', winner === 'Beyaz' ? 'win' : 'loss');
        } else if (gameMode === 'online') {
            const isMyWin = (playerColor === 'w' && winner === 'Beyaz') || (playerColor === 'b' && winner === 'Siyah');
            // Online galibiyet: 150 XP, Online mağlubiyet: -40 XP
            awardXP(isMyWin ? 150 : -40, 'online', isMyWin ? 'win' : 'loss');
        } else {
            awardXP(0, 'local', 'win');
        }
    } else if (game.in_draw()) {
        status = 'OYUN BİTTİ! Berabere.';
        isGameRunning = false;
        if (timerInterval) clearInterval(timerInterval);
        showGameOverModal('Berabere!', 'Oyun berabere bitti.', '🤝');
        const drawXp = (gameMode === 'online') ? 40 : 5;
        awardXP(drawXp, gameMode, 'draw');
    } else if (game.in_check()) {
        status = `${turn} Şah Altında!`;
        const checkAlert = document.getElementById('check-alert');
        if (checkAlert) {
            checkAlert.classList.add('show');
            setTimeout(() => checkAlert.classList.remove('show'), 1500);
        }
    } else {
        if (gameMode === 'online' && !isGameRunning) {
            status = 'Rakip Bekleniyor / Davet Gönder';
        } else {
            status = isGameRunning ? `Sıra: ${turn}` : 'Maç Başlatılmayı Bekliyor';
        }
    }

    statusEl.innerText = status;
    const moveCountEl = document.getElementById('move-count');
    if (moveCountEl) moveCountEl.innerText = moveCount;
    updateCapturedPieces();
    updateTimerDisplay();
}

function showGameOverModal(title, reason, icon) {
    const modal = document.getElementById('game-over-modal');
    if (!modal) return;
    const titleEl = document.getElementById('winner-text');
    const reasonEl = document.getElementById('game-over-reason');
    const iconEl = document.getElementById('game-over-icon');
    const movesEl = document.getElementById('final-moves');
    if (titleEl) titleEl.innerText = title;
    if (reasonEl) reasonEl.innerText = reason;
    if (iconEl) iconEl.innerText = icon;
    if (movesEl) movesEl.innerText = moveCount;
    modal.style.display = 'flex';
}

function closeGameOverModal() {
    const modal = document.getElementById('game-over-modal');
    if (modal) modal.style.display = 'none';
}

// ==================== XP & STATS ====================

function awardXP(gain, mode, result) {
    if (!CURRENT_USER) return;
    fetch('/update_xp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gain, mode, result })
    }).then(r => r.json()).then(data => {
        if (data.success) {
            updateNavProfile(data.xp, data.level, data.needed_xp);
            if (data.leveled_up) {
                showInfoModal('🎉', 'Seviye Atladın!', `Yeni Seviye: ${data.level}`);
            }
        }
    }).catch(err => console.error("XP Error:", err));
}

function updateNavProfile(xp, level, neededXp) {
    const titleEl = document.getElementById('nav-user-title');
    const levelEl = document.getElementById('nav-user-level');
    const xpFill = document.getElementById('nav-xp-fill');

    if (typeof IS_ADMIN !== 'undefined' && IS_ADMIN) {
        if (titleEl) titleEl.innerText = 'YÖNETİCİ';
        if (levelEl) levelEl.innerText = 'Lv. 100';
        if (xpFill) xpFill.style.width = '100%';
    } else {
        const titles = ['Gezgin', 'Çırak', 'Kalfa', 'Usta', 'Büyük Usta', 'Dünya Şampiyonu', 'Ölümsüz', 'Tahtanın Efendisi'];
        const titleIndex = Math.min(Math.floor(level / 7), titles.length - 1);
        if (titleEl) titleEl.innerText = titles[titleIndex];
        if (levelEl) levelEl.innerText = `Lv. ${level}`;
        if (xpFill && neededXp) {
            const percent = Math.min((xp / neededXp) * 100, 100);
            xpFill.style.width = `${percent}%`;
        }
    }
}

function loadUserStats() {
    if (!CURRENT_USER) return;
    fetch('/get_user_stats').then(r => r.json()).then(data => {
        updateNavProfile(data.xp, data.level, 100 * Math.pow(data.level, 2.1));

        const els = {
            'profile-username': data.username,
            'profile-level-badge': data.level,
            'stats-ai': data.ai_games,
            'stats-local': data.local_games,
            'stats-online': data.online_games,
            'stats-wins': data.wins,
            'stats-losses': data.losses
        };
        for (const [id, val] of Object.entries(els)) {
            const el = document.getElementById(id);
            if (el) el.innerText = val;
        }

        const totalGames = data.wins + data.losses;
        const winrate = totalGames > 0 ? Math.round((data.wins / totalGames) * 100) : 0;
        const winrateEl = document.getElementById('stats-winrate');
        if (winrateEl) winrateEl.innerText = `${winrate}%`;

        const xpNeeded = Math.round(100 * Math.pow(data.level, 2.1));
        const xpText = document.getElementById('profile-xp-text');
        const xpFill = document.getElementById('profile-xp-fill');
        if (xpText) xpText.innerText = `${data.xp} / ${xpNeeded}`;
        if (xpFill) xpFill.style.width = `${Math.min((data.xp / xpNeeded) * 100, 100)}%`;

        const rankEl = document.getElementById('profile-rank-name');
        if (typeof IS_ADMIN !== 'undefined' && IS_ADMIN) {
            if (rankEl) rankEl.innerText = '💀 YÖNETİCİ';
        } else {
            const titles = ['Gezgin', 'Çırak', 'Kalfa', 'Usta', 'Büyük Usta', 'Dünya Şampiyonu', 'Ölümsüz', 'Tahtanın Efendisi'];
            const titleIndex = Math.min(Math.floor(data.level / 7), titles.length - 1);
            if (rankEl) rankEl.innerText = titles[titleIndex].toUpperCase();
        }

    }).catch(err => console.error("Stats Error:", err));
}

function openProfileModal() {
    loadUserStats();
    const modal = document.getElementById('profile-modal');
    if (modal) modal.style.display = 'flex';
}

function closeProfileModal() {
    const modal = document.getElementById('profile-modal');
    if (modal) modal.style.display = 'none';
}

// ==================== UI HELPERS ====================

function highlightSquare(squareId) {
    const sq = squareCache.get(squareId);
    if (sq) sq.classList.add('selected');
}

function showLegalMoves(squareId) {
    const moves = game.moves({ square: squareId, verbose: true });
    for (const move of moves) {
        const sq = squareCache.get(move.to);
        if (sq) sq.classList.add('highlight');
    }
}

function clearHighlights() {
    squareCache.forEach(sq => {
        sq.classList.remove('selected', 'highlight');
    });
}

function showInfoModal(icon, title, message) {
    const modal = document.getElementById('info-modal');
    if (!modal) return;
    const iconEl = document.getElementById('info-icon');
    const titleEl = document.getElementById('info-title');
    const msgEl = document.getElementById('info-message');
    if (iconEl) iconEl.innerText = icon;
    if (titleEl) titleEl.innerText = title;
    if (msgEl) msgEl.innerText = message;
    modal.style.display = 'flex';
}

function closeInfoModal() {
    const modal = document.getElementById('info-modal');
    if (modal) modal.style.display = 'none';
}

function updateLocalBoardOrientation() {
    if (gameMode !== 'local' || !isGameRunning || game.game_over()) return;
    const boardContainer = document.querySelector('.board-container');
    if (boardContainer) {
        boardContainer.classList.toggle('flipped', game.turn() === 'b');
    }
}

function updateSettingsVisibility() {
    const aiSettings = document.getElementById('ai-settings');
    const timerSettingsWrapper = document.getElementById('timer-settings-wrapper');
    const aiControls = document.getElementById('ai-controls');
    const onlineControls = document.getElementById('online-controls');
    const chatPanel = document.getElementById('online-chat-panel');
    const startBtn = document.getElementById('start-game');
    const resetBtn = document.getElementById('reset-game');
    const undoBtn = document.getElementById('undo-move');

    const onlineUsersPanel = document.querySelector('.online-users-panel');

    if (gameMode === 'online') {
        // Online Mod
        if (aiSettings) aiSettings.style.display = 'none';
        if (timerSettingsWrapper) timerSettingsWrapper.style.display = 'none';
        if (aiControls) aiControls.style.display = 'none';
        if (onlineUsersPanel) onlineUsersPanel.style.display = 'flex';

        const leaveBtn = document.getElementById('leave-game');
        if (isGameRunning) {
            if (onlineControls) onlineControls.style.display = 'block';
            if (leaveBtn) leaveBtn.style.display = 'block';
            if (chatPanel) chatPanel.style.display = 'flex';
            // Talimat mesajını temizle
            const infoMsg = document.getElementById('online-instruction-msg');
            if (infoMsg) infoMsg.remove();
        } else {
            if (onlineControls) onlineControls.style.display = 'block';
            if (leaveBtn) leaveBtn.style.display = 'none';
            if (chatPanel) chatPanel.style.display = 'none';

            // Kullanıcıya ne yapacağını söyleyen mesaj ekle
            if (onlineControls && !document.getElementById('online-instruction-msg')) {
                const msg = document.createElement('div');
                msg.id = 'online-instruction-msg';
                msg.className = 'glass-panel';
                msg.style.cssText = 'padding: 1rem; border-color: var(--primary-color); font-size: 0.85rem; text-align: center; color: var(--primary-color); margin-bottom: 1rem; border-style: dashed;';
                msg.innerHTML = '⚔️ <b>Online Mod Aktif</b><br>Maça başlamak için aşağıdaki listeden bir oyuncuya davet gönderin.';
                onlineControls.prepend(msg);
            }
        }
    }
    else {
        // AI veya Local Mod
        if (onlineControls) onlineControls.style.display = 'none';
        if (chatPanel) chatPanel.style.display = 'none';
        if (onlineUsersPanel) onlineUsersPanel.style.display = 'none';
        if (aiControls) aiControls.style.display = 'block';

        if (isGameRunning) {
            if (aiSettings) aiSettings.style.display = 'none';
            if (timerSettingsWrapper) timerSettingsWrapper.style.display = 'none';
            if (startBtn) startBtn.style.display = 'none';
            if (resetBtn) resetBtn.style.display = 'block';
            if (undoBtn) undoBtn.style.display = 'block';
        } else {
            if (aiSettings) {
                aiSettings.style.display = (gameMode === 'ai' ? 'block' : 'none');
            }
            if (timerSettingsWrapper) timerSettingsWrapper.style.display = 'block';
            if (startBtn) startBtn.style.display = 'block';
            if (resetBtn) resetBtn.style.display = 'none'; // Başlamadan önce gizle
            if (undoBtn) undoBtn.style.display = 'none';    // Başlamadan önce gizle
        }

    }
}

