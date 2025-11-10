// script.js
// Memory Match Game
// - Difficulty sets rows/cols and pair count
// - Keyboard accessible: focus card, press Enter/Space to flip
// - Tracks moves and time; saves best time per difficulty in localStorage

(() => {
    const boardEl = document.getElementById('board');
    const movesEl = document.getElementById('moves');
    const timeEl = document.getElementById('time');
    const bestEl = document.getElementById('best');
    const restartBtn = document.getElementById('restartBtn');
    const difficultySelect = document.getElementById('difficulty');

    const winModal = document.getElementById('winModal');
    const winSummary = document.getElementById('winSummary');
    const closeModal = document.getElementById('closeModal');

    // Emoji set (distinct visuals)
    const EMOJIS = [
        '🍎', '🍊', '🍋', '🍉', '🍇', '🍓', '🍒', '🥝', '🥑', '🍍', '🥥', '🍌',
        '⭐', '🌙', '☀', '⚡', '🔥', '❄️', '💧', '🌈',
        '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼',
        '🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑',
        '🎲', '🎯', '🎮', '🧩', '🃏', '♟', '🎹', '🎻',
        '⚽', '🏀', '🏈', '⚾', '🎾', '🏐', '🏉', '🥏'
    ];

    const DIFFICULTIES = {
        easy: { cols: 4, rows: 3 },  // 12 cards => 6 pairs
        medium: { cols: 4, rows: 4 },  // 16 cards => 8 pairs
        hard: { cols: 6, rows: 4 },  // 24 cards => 12 pairs
    };

    let deck = [];
    let flipped = [];
    let lockBoard = false;
    let moves = 0;
    let matchedCount = 0;
    let totalPairs = 0;
    let timerId = null;
    let seconds = 0;

    function pad(n) { return n.toString().padStart(2, '0'); }
    function formatTime(s) {
        const m = Math.floor(s / 60);
        const sec = s % 60;
        return `${pad(m)}:${pad(sec)}`;
    }

    function startTimer() {
        stopTimer();
        seconds = 0;
        timeEl.textContent = formatTime(seconds);
        timerId = setInterval(() => {
            seconds += 1;
            timeEl.textContent = formatTime(seconds);
        }, 1000);
    }
    function stopTimer() {
        if (timerId) clearInterval(timerId);
        timerId = null;
    }

    function randomSample(arr, count) {
        // Fisher–Yates partial shuffle
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy.slice(0, count);
    }

    function buildDeck(pairCount) {
        const icons = randomSample(EMOJIS, pairCount);
        const pairs = icons.flatMap((icon, idx) => ([
            { id: `${icon}-${idx}-a`, icon, matchId: `${icon}-${idx}` },
            { id: `${icon}-${idx}-b`, icon, matchId: `${icon}-${idx}` },
        ]));
        // Shuffle full deck
        for (let i = pairs.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
        }
        return pairs;
    }

    function renderBoard(cols, rows) {
        boardEl.style.setProperty('--cols', cols);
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

    function updateStats() {
        movesEl.textContent = moves.toString();
    }

    function setBestLabel(diffKey) {
        const best = JSON.parse(localStorage.getItem(`memory-best-${diffKey}`) || 'null');
        bestEl.textContent = best ? `${best.moves} moves • ${formatTime(best.seconds)}` : '—';
    }

    function saveBestIfImproved(diffKey) {
        const current = { moves, seconds };
        const best = JSON.parse(localStorage.getItem(`memory-best-${diffKey}`) || 'null');
        if (!best || current.seconds < best.seconds || (current.seconds === best.seconds && current.moves < best.moves)) {
            localStorage.setItem(`memory-best-${diffKey}`, JSON.stringify(current));
            return true;
        }
        return false;
    }

    function showWin(diffKey) {
        stopTimer();
        const improved = saveBestIfImproved(diffKey);
        setBestLabel(diffKey);
        const pairs = totalPairs;
        winSummary.textContent = `Matched ${pairs} pairs in ${moves} moves and ${formatTime(seconds)}.${improved ? ' New best!' : ''}`;
        winModal.classList.add('show');
        winModal.setAttribute('aria-hidden', 'false');
    }

    function hideWin() {
        winModal.classList.remove('show');
        winModal.setAttribute('aria-hidden', 'true');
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
            updateStats();

            const [a, b] = flipped;
            const aMatch = a.parentElement.getAttribute('data-match');
            const bMatch = b.parentElement.getAttribute('data-match');

            const isMatch = aMatch === bMatch;

            setTimeout(() => {
                if (isMatch) {
                    a.classList.add('matched');
                    b.classList.add('matched');
                    matchedCount += 1;
                    flipped = [];
                    lockBoard = false;

                    if (matchedCount === totalPairs) {
                        showWin(difficultySelect.value);
                    }
                } else {
                    a.classList.remove('flipped');
                    b.classList.remove('flipped');
                    flipped = [];
                    lockBoard = false;
                }
            }, 650); // wait for flip animation
        }
    }

    function setupGame(diffKey) {
        hideWin();
        const { cols, rows } = DIFFICULTIES[diffKey];
        const cardCount = cols * rows;
        totalPairs = Math.floor(cardCount / 2);
        deck = buildDeck(totalPairs);
        matchedCount = 0;
        moves = 0;
        flipped = [];
        updateStats();
        setBestLabel(diffKey);
        renderBoard(cols, rows);
        startTimer();
    }

    // Event bindings
    restartBtn.addEventListener('click', () => setupGame(difficultySelect.value));
    difficultySelect.addEventListener('change', (e) => setupGame(e.target.value));
    closeModal.addEventListener('click', () => {
        hideWin();
        setupGame(difficultySelect.value);
    });

    // Click outside modal to close
    winModal.addEventListener('click', (e) => {
        if (e.target === winModal) {
            hideWin();
            setupGame(difficultySelect.value);
        }
    });

    // Initialize
    setupGame(difficultySelect.value);
})();
