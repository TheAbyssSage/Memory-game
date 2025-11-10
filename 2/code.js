// script.js
// Simple 4x4 Memory Match Game (8 pairs)

(() => {
    const boardEl = document.getElementById('board');
    const movesEl = document.getElementById('moves');
    const restartBtn = document.getElementById('restartBtn');

    const EMOJIS = [
        '🍎', '🍊', '🍋', '🍉', '🍇', '🍓', '🍒', '🥝',
        '⭐', '🌙', '☀', '⚡', '🔥', '❄️', '💧', '🌈',
        '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼'
    ];

    let deck = [];
    let flipped = [];
    let lockBoard = false;
    let moves = 0;
    let matchedPairs = 0;
    const TOTAL_PAIRS = 8; // fixed for 4x4 board

    function randomSample(arr, count) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy.slice(0, count);
    }

    function buildDeck() {
        const icons = randomSample(EMOJIS, TOTAL_PAIRS);
        const pairs = icons.flatMap((icon, idx) => ([
            { id: `${icon}-${idx}-a`, icon, matchId: `${icon}-${idx}` },
            { id: `${icon}-${idx}-b`, icon, matchId: `${icon}-${idx}` },
        ]));
        // Shuffle
        for (let i = pairs.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
        }
        return pairs;
    }

    function renderBoard() {
        boardEl.innerHTML = '';
        deck.forEach(card => {
            const cardEl = document.createElement('div');
            cardEl.className = 'card';
            cardEl.setAttribute('data-id', card.id);
            cardEl.setAttribute('data-match', card.matchId);

            const inner = document.createElement('button');
            inner.type = 'button';
            inner.className = 'card-inner';
            inner.setAttribute('aria-label', 'Hidden card');
            inner.addEventListener('click', () => onFlip(inner));
            inner.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onFlip(inner);
                }
            });

            const back = document.createElement('div');
            back.className = 'card-face card-back';
            back.innerHTML = '<div class="card-content">❓<span class="card-tag">flip</span></div>';

            const front = document.createElement('div');
            front.className = 'card-face card-front';
            front.innerHTML = `<div class="card-content">${card.icon}<span class="card-tag">pair</span></div>`;

            inner.appendChild(back);
            inner.appendChild(front);
            cardEl.appendChild(inner);
            boardEl.appendChild(cardEl);
        });
    }

    function updateMoves() {
        movesEl.textContent = moves.toString();
    }

    function onFlip(innerButton) {
        if (lockBoard) return;
        const isAlreadyFlipped = innerButton.classList.contains('flipped') || innerButton.classList.contains('matched');
        if (isAlreadyFlipped) return;

        innerButton.classList.add('flipped');
        flipped.push(innerButton);

        if (flipped.length === 2) {
            lockBoard = true;
            moves += 1;
            updateMoves();

            const [a, b] = flipped;
            const aMatch = a.parentElement.getAttribute('data-match');
            const bMatch = b.parentElement.getAttribute('data-match');
            const isMatch = aMatch === bMatch;

            setTimeout(() => {
                if (isMatch) {
                    a.classList.add('matched');
                    b.classList.add('matched');
                    matchedPairs += 1;
                    flipped = [];
                    lockBoard = false;

                    if (matchedPairs === TOTAL_PAIRS) {
                        // Simple alert on win to keep it minimal
                        setTimeout(() => {
                            alert(`You won! ${moves} moves.`);
                            setupGame(); // auto-restart
                        }, 200);
                    }
                } else {
                    a.classList.remove('flipped');
                    b.classList.remove('flipped');
                    flipped = [];
                    lockBoard = false;
                }
            }, 650);
        }
    }

    function setupGame() {
        deck = buildDeck();
        matchedPairs = 0;
        moves = 0;
        flipped = [];
        updateMoves();
        renderBoard();
    }

    restartBtn.addEventListener('click', setupGame);

    // Initialize
    setupGame();
})();
