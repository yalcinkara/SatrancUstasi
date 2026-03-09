/**
 * Main application logic
 * Handles navigation and initialization
 */

// Navigation
// Cached Elements
let navLinks = null;
let sections = null;

function navigateTo(targetId) {
    if (!navLinks) navLinks = document.querySelectorAll('.nav-links li');
    if (!sections) sections = document.querySelectorAll('section');

    // Update active nav link
    navLinks.forEach(link => {
        link.classList.toggle('active', link.dataset.target === targetId);
    });

    // Update active section
    sections.forEach(section => {
        section.classList.toggle('active-section', section.id === targetId);
    });

    // Modal açıksa kapat
    if (typeof closeProfileModal === 'function') {
        closeProfileModal();
    }
}

// Event Listeners for Navigation
document.addEventListener('DOMContentLoaded', () => {
    // Nav Click Events
    document.querySelectorAll('.nav-links li').forEach(link => {
        link.addEventListener('click', (e) => {
            const target = link.dataset.target;
            if (target) {
                navigateTo(target);
            }
        });
    });

    // Initialize Modules
    initTutorials();
    if (typeof initGame === 'function') initGame();
    initLessonNavigation();

    // Initialize Lucide Icons
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
});

let currentLessonIndex = 0;

function initLessonNavigation() {
    const nextBtn = document.getElementById('next-step');
    const prevBtn = document.getElementById('prev-step');

    if (nextBtn) {
        nextBtn.onclick = () => {
            if (currentLessonIndex < chessLessons.length - 1) {
                currentLessonIndex++;
                openLesson(currentLessonIndex);
            }
        };
    }

    if (prevBtn) {
        prevBtn.onclick = () => {
            if (currentLessonIndex > 0) {
                currentLessonIndex--;
                openLesson(currentLessonIndex);
            }
        };
    }
}

/* Tutorial Module Initialization - Placeholder for now */
function initTutorials() {
    const container = document.getElementById('lessons-container');
    if (!container) return;

    // Load data from data.js (assumed to be global for this simple setup)
    if (typeof chessLessons !== 'undefined') {
        chessLessons.forEach((lesson, index) => {
            const card = document.createElement('div');
            card.className = 'lesson-card';
            card.innerHTML = `
                <div class="lesson-icon">${lesson.icon}</div>
                <h3>${lesson.title}</h3>
                <p>${lesson.description}</p>
            `;
            card.onclick = () => {
                currentLessonIndex = index;
                openLesson(index);
            };
            container.appendChild(card);
        });
    }
}

// Modal Logic
const modal = document.getElementById('lesson-modal');
const closeModal = document.querySelector('.close-modal');

if (closeModal) {
    closeModal.onclick = () => {
        modal.style.display = "none";
    }
}

function openLesson(index) {
    const lesson = chessLessons[index];
    const modalTitle = document.getElementById('lesson-title');
    const modalContent = document.getElementById('lesson-content');

    modalTitle.innerText = lesson.title;
    modalContent.innerHTML = `
        <div class="lesson-text">
            ${lesson.content.map(p => `<p>${p}</p>`).join('')}
        </div>
        <div class="lesson-board-wrapper">
            <h4>Örnek Hareketler:</h4>
            <div id="lesson-board" class="chess-board mini-board"></div>
            <p class="hint">Taşı hareket ettirerek deneyebilirsin!</p>
        </div>
    `;

    modal.style.display = "flex";

    // Initialize mini board for lesson
    setTimeout(() => initLessonBoard(lesson.fen), 100);
}

function initLessonBoard(fen) {
    const lessonGame = new Chess(fen);
    const boardContainer = document.getElementById('lesson-board');
    if (!boardContainer) return;

    renderMiniBoard(lessonGame, boardContainer);
}

function renderMiniBoard(lGame, container) {
    const boardState = lGame.board();
    container.innerHTML = '';

    // Add turn indicator at the top of the mini board
    const turnInfo = document.createElement('div');
    turnInfo.className = 'mini-board-status';
    turnInfo.style.textAlign = 'center';
    turnInfo.style.marginBottom = '10px';
    turnInfo.style.color = 'var(--primary-color)';
    turnInfo.style.fontWeight = 'bold';
    turnInfo.innerText = lGame.turn() === 'w' ? "Sıra: BEYAZ" : "Sıra: SİYAH";
    container.parentNode.insertBefore(turnInfo, container);

    // Remove old status if exists
    const oldStatus = container.parentNode.querySelectorAll('.mini-board-status');
    if (oldStatus.length > 1) oldStatus[0].remove();

    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const squareId = String.fromCharCode(97 + c) + (8 - r);
            const square = document.createElement('div');
            square.className = `square ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
            square.dataset.sq = squareId;

            const piece = boardState[r][c];
            if (piece) {
                const pDiv = document.createElement('div');
                const pieceClass = `${piece.color}${piece.type.toUpperCase()}`;
                pDiv.className = `piece ${pieceClass}`;

                // Use URLs for mini board as well
                if (typeof pieceUrls !== 'undefined' && pieceUrls[pieceClass]) {
                    pDiv.style.backgroundImage = `url('${pieceUrls[pieceClass]}')`;
                }

                pDiv.draggable = true;
                pDiv.addEventListener('dragstart', (e) => {
                    e.dataTransfer.setData('text/plain', squareId);
                });
                square.appendChild(pDiv);
            }

            square.addEventListener('dragover', (e) => e.preventDefault());
            square.addEventListener('drop', (e) => {
                e.preventDefault();
                const from = e.dataTransfer.getData('text/plain');
                const to = squareId;

                // Track move before executing for validation
                const tempGame = new Chess(lGame.fen());
                const move = tempGame.move({ from, to, promotion: 'q' });

                if (move) {
                    validateLessonMove(move, lGame, container);
                }
            });

            // Add Coordinates (Only for Learning)
            // Rank labels (1-8) on the first column
            if (c === 0) {
                const rankLabel = document.createElement('span');
                rankLabel.className = 'coordinate rank';
                rankLabel.innerText = 8 - r;
                square.appendChild(rankLabel);
            }
            // File labels (a-h) on the last row
            if (r === 7) {
                const fileLabel = document.createElement('span');
                fileLabel.className = 'coordinate file';
                fileLabel.innerText = String.fromCharCode(97 + c);
                square.appendChild(fileLabel);
            }

            // Click support for mobile or alternative input
            square.onclick = (e) => {
                e.stopPropagation();
                const selected = container.querySelector('.selected');

                if (selected && selected.dataset.sq !== squareId) {
                    const from = selected.dataset.sq;
                    const to = squareId;

                    const tempGame = new Chess(lGame.fen());
                    const move = tempGame.move({ from, to, promotion: 'q' });

                    if (move) {
                        validateLessonMove(move, lGame, container);
                        return;
                    }
                }

                // Select and show hints
                container.querySelectorAll('.square').forEach(s => s.classList.remove('highlight', 'selected'));
                const moves = lGame.moves({ square: squareId, verbose: true });
                if (moves.length > 0) {
                    square.classList.add('selected');
                    moves.forEach(m => {
                        const target = container.querySelector(`[data-sq="${m.to}"]`);
                        if (target) target.classList.add('highlight');
                    });
                }
            };

            container.appendChild(square);
        }
    }
}

function validateLessonMove(move, lGame, container) {
    const lesson = chessLessons[currentLessonIndex];
    const isCorrect = lesson.solution.some(s => {
        // Simple SAN check or exact move check
        return move.san === s || (move.from + move.to) === s;
    });

    if (isCorrect) {
        lGame.move(move);
        renderMiniBoard(lGame, container);
        showLessonFeedback(true, "Harika! Doğru hamleyi yaptın. 🏆");
    } else {
        // Convert SAN/Solutions to human readable squares
        const readableSolutions = lesson.solution.map(s => {
            if (s === "O-O") return "Şahı g1'e (Kısa Rok)";
            if (s === "O-O-O") return "Şahı c1'e (Uzun Rok)";

            // If it's a square like 'd4' or 'Qxf7#', try to make it simpler
            // We can use the move objects or just clean the strings
            return s.replace(/[+#x=QRBN]/g, '').toLowerCase();
        });

        showLessonFeedback(false, `Yanlış hamle! Doğrusunu dene: ${readableSolutions.join(" veya ")}`);

        const wrongSq = container.querySelector(`[data-sq="${move.to}"]`);
        if (wrongSq) {
            wrongSq.classList.add('wrong-move');
            setTimeout(() => wrongSq.classList.remove('wrong-move'), 1000);
        }
    }
}

function showLessonFeedback(isSuccess, message) {
    let feedbackEl = document.getElementById('lesson-feedback');
    if (!feedbackEl) {
        feedbackEl = document.createElement('div');
        feedbackEl.id = 'lesson-feedback';
        document.querySelector('.modal-content').appendChild(feedbackEl);
    }

    feedbackEl.className = `lesson-feedback ${isSuccess ? 'success' : 'error'} show`;
    feedbackEl.innerText = message;

    setTimeout(() => {
        feedbackEl.classList.remove('show');
    }, 4000);
}
