class AI {
    constructor(game) {
        this.game = game;
        this.weights = { 'p': 100, 'n': 320, 'b': 330, 'r': 500, 'q': 900, 'k': 20000 };
        this.transpositionTable = new Map();
        this.maxTTSize = 100000;

        this.pst = {
            p: [
                [0, 0, 0, 0, 0, 0, 0, 0],
                [50, 50, 50, 50, 50, 50, 50, 50],
                [10, 10, 20, 30, 30, 20, 10, 10],
                [5, 5, 10, 25, 25, 10, 5, 5],
                [0, 0, 0, 20, 20, 0, 0, 0],
                [5, -5, -10, 0, 0, -10, -5, 5],
                [5, 10, 10, -20, -20, 10, 10, 5],
                [0, 0, 0, 0, 0, 0, 0, 0]
            ],
            n: [
                [-50, -40, -30, -30, -30, -30, -40, -50],
                [-40, -20, 0, 0, 0, 0, -20, -40],
                [-30, 0, 10, 15, 15, 10, 0, -30],
                [-30, 5, 15, 20, 20, 15, 5, -30],
                [-30, 0, 15, 20, 20, 15, 0, -30],
                [-30, 5, 10, 15, 15, 10, 5, -30],
                [-40, -20, 0, 5, 5, 0, -20, -40],
                [-50, -40, -30, -30, -30, -30, -40, -50]
            ],
            b: [
                [-20, -10, -10, -10, -10, -10, -10, -20],
                [-10, 0, 0, 0, 0, 0, 0, -10],
                [-10, 0, 5, 10, 10, 5, 0, -10],
                [-10, 5, 5, 10, 10, 5, 5, -10],
                [-10, 0, 10, 10, 10, 10, 0, -10],
                [-10, 10, 10, 10, 10, 10, 10, -10],
                [-10, 5, 0, 0, 0, 0, 5, -10],
                [-20, -10, -10, -10, -10, -10, -10, -20]
            ],
            r: [
                [0, 0, 0, 0, 0, 0, 0, 0],
                [5, 10, 10, 10, 10, 10, 10, 5],
                [-5, 0, 0, 0, 0, 0, 0, -5],
                [-5, 0, 0, 0, 0, 0, 0, -5],
                [-5, 0, 0, 0, 0, 0, 0, -5],
                [-5, 0, 0, 0, 0, 0, 0, -5],
                [-5, 0, 0, 0, 0, 0, 0, -5],
                [0, 0, 0, 5, 5, 0, 0, 0]
            ],
            q: [
                [-20, -10, -10, -5, -5, -10, -10, -20],
                [-10, 0, 0, 0, 0, 0, 0, -10],
                [-10, 0, 5, 5, 5, 5, 0, -10],
                [-5, 0, 5, 5, 5, 5, 0, -5],
                [0, 0, 5, 5, 5, 5, 0, -5],
                [-10, 5, 5, 5, 5, 5, 0, -10],
                [-10, 0, 5, 0, 0, 0, 0, -10],
                [-20, -10, -10, -5, -5, -10, -10, -20]
            ],
            k: [
                [-30, -40, -40, -50, -50, -40, -40, -30],
                [-30, -40, -40, -50, -50, -40, -40, -30],
                [-30, -40, -40, -50, -50, -40, -40, -30],
                [-30, -40, -40, -50, -50, -40, -40, -30],
                [-20, -30, -30, -40, -40, -30, -30, -20],
                [-10, -20, -20, -20, -20, -20, -20, -10],
                [20, 20, 0, 0, 0, 0, 20, 20],
                [20, 30, 10, 0, 0, 10, 30, 20]
            ]
        };
    }

    async getBestMove(elo = 500) {
        const eloVal = parseInt(elo);
        let depth = 2;
        let randomness = 0;

        if (eloVal <= 350) {
            depth = 1;
            randomness = (eloVal === 200) ? 0.6 : 0.4;
        } else if (eloVal <= 750) {
            depth = 2;
            randomness = (eloVal === 500) ? 0.2 : 0.1;
        } else if (eloVal <= 1000) {
            depth = 3;
            randomness = 0.05;
        } else if (eloVal >= 2000) {
            depth = 3;
            randomness = 0;
        }

        const moves = this.game.moves({ verbose: true });
        if (moves.length === 0) return null;

        if (Math.random() < randomness) {
            return moves[Math.floor(Math.random() * moves.length)];
        }

        // Yeni oyun başlangıcında TT'yi temizle
        if (this.transpositionTable.size > this.maxTTSize) {
            this.transpositionTable.clear();
        }

        let bestMove = null;
        let bestValue = -Infinity;
        let alpha = -Infinity;
        const beta = Infinity;

        this.scoreMoves(moves);
        moves.sort((a, b) => b._score - a._score);

        for (const move of moves) {
            if (depth >= 3) await new Promise(resolve => setTimeout(resolve, 0));

            this.game.move(move);
            const boardValue = -this.minimax(depth - 1, -beta, -alpha, false);
            this.game.undo();

            if (boardValue > bestValue) {
                bestValue = boardValue;
                bestMove = move;
            }
            alpha = Math.max(alpha, bestValue);
        }
        return bestMove;
    }

    scoreMoves(moves) {
        for (let i = 0; i < moves.length; i++) {
            const m = moves[i];
            let score = 0;
            if (m.captured) score += 10 * this.weights[m.captured] - this.weights[m.piece];
            if (m.promotion) score += 800;
            if (m.san.includes('+')) score += 50;
            m._score = score;
        }
    }

    minimax(depth, alpha, beta, isMaximizing) {
        // Transposition table lookup
        const key = this.game.fen();
        const cached = this.transpositionTable.get(key);
        if (cached && cached.depth >= depth) {
            if (cached.flag === 'exact') return cached.value;
            if (cached.flag === 'lower') alpha = Math.max(alpha, cached.value);
            if (cached.flag === 'upper') beta = Math.min(beta, cached.value);
            if (alpha >= beta) return cached.value;
        }

        if (depth === 0) return this.quiescence(alpha, beta);

        const moves = this.game.moves({ verbose: true });
        if (moves.length === 0) {
            if (this.game.in_checkmate()) return -50000 - depth;
            return 0;
        }

        this.scoreMoves(moves);
        moves.sort((a, b) => b._score - a._score);

        let bestValue = -Infinity;
        let flag = 'upper';

        for (const move of moves) {
            this.game.move(move);
            const val = -this.minimax(depth - 1, -beta, -alpha, !isMaximizing);
            this.game.undo();

            if (val > bestValue) {
                bestValue = val;
            }
            if (bestValue > alpha) {
                alpha = bestValue;
                flag = 'exact';
            }
            if (alpha >= beta) {
                flag = 'lower';
                break;
            }
        }

        // TT'ye kaydet
        this.transpositionTable.set(key, { depth, value: bestValue, flag });

        return bestValue;
    }

    quiescence(alpha, beta) {
        const standPat = this.evaluateBoard();
        if (standPat >= beta) return beta;
        if (alpha < standPat) alpha = standPat;

        const moves = this.game.moves({ verbose: true });
        const captures = [];
        for (let i = 0; i < moves.length; i++) {
            if (moves[i].captured) captures.push(moves[i]);
        }

        if (captures.length === 0) return alpha;

        this.scoreMoves(captures);
        captures.sort((a, b) => b._score - a._score);

        for (const move of captures) {
            this.game.move(move);
            const score = -this.quiescence(-beta, -alpha);
            this.game.undo();

            if (score >= beta) return beta;
            if (score > alpha) alpha = score;
        }
        return alpha;
    }

    evaluateBoard() {
        let total = 0;
        const board = this.game.board();
        const turn = this.game.turn();

        for (let r = 0; r < 8; r++) {
            const row = board[r];
            for (let c = 0; c < 8; c++) {
                const piece = row[c];
                if (piece) {
                    const val = this.weights[piece.type] +
                        this.pst[piece.type][piece.color === 'w' ? r : 7 - r][c];
                    total += piece.color === 'w' ? val : -val;
                }
            }
        }

        return turn === 'w' ? total : -total;
    }
}
