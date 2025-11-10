// script.js
// Simple 4x4 Memory Match Game (8 pairs)

(() => {                                     // Immediately-Invoked Function Expression (IIFE) to avoid globals and run the code right away
  const boardEl = document.getElementById('board');       // Get the board container element where cards will be rendered
  const movesEl = document.getElementById('moves');       // Get the DOM element that displays the number of moves
  const restartBtn = document.getElementById('restartBtn'); // Get the restart button element

  const EMOJIS = [                                         // Define a list of possible emoji icons to use on the cards
    '🍎','🍊','🍋','🍉','🍇','🍓','🍒','🥝',
    '⭐','🌙','☀','⚡','🔥','❄️','💧','🌈',
    '🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼'
  ];

  let deck = [];                                           // Holds the current shuffled deck of card objects
  let flipped = [];                                        // Temporarily stores up to two currently flipped card buttons
  let lockBoard = false;                                   // Prevents input while checking a pair (avoids rapid clicks breaking logic)
  let moves = 0;                                           // Counts the number of pair attempts the player has made
  let matchedPairs = 0;                                    // Tracks how many pairs have been successfully matched
  const TOTAL_PAIRS = 6;                                   // Fixed number of pairs for a 4x4 board (16 cards)

  function randomSample(arr, count) {                      // Utility: get 'count' unique random items from 'arr'
    const copy = arr.slice();                              // Make a shallow copy of the array so we don't mutate the original
    for (let i = copy.length - 1; i > 0; i--) {            // Fisher–Yates shuffle loop: iterate from end to start
      const j = Math.floor(Math.random() * (i + 1));       // Pick a random index from 0..i
      [copy[i], copy[j]] = [copy[j], copy[i]];             // Swap the elements at i and j
    }
    return copy.slice(0, count);                           // Return the first 'count' items as our random sample
  }

  function buildDeck() {                                   // Create and shuffle the full set of card pairs for the game
    const icons = randomSample(EMOJIS, TOTAL_PAIRS);       // Choose 8 distinct emojis from the list
    const pairs = icons.flatMap((icon, idx) => ( [         // For each emoji, create two card objects (a pair)
      { id: `${icon}-${idx}-a`, icon, matchId: `${icon}-${idx}` },  // First card: unique id, the emoji, and a match group id
      { id: `${icon}-${idx}-b`, icon, matchId: `${icon}-${idx}` },  // Second card: unique id, same emoji, same match group id
    ] ));
    for (let i = pairs.length - 1; i > 0; i--) {           // Shuffle the full 16-card deck using Fisher–Yates
      const j = Math.floor(Math.random() * (i + 1));       // Random index from 0..i
      [pairs[i], pairs[j]] = [pairs[j], pairs[i]];         // Swap elements i and j
    }
    return pairs;                                          // Return the shuffled deck array
  }

  function renderBoard() {                                 // Render the current deck into the DOM as clickable cards
    boardEl.innerHTML = '';                                // Clear any previous cards from the board
    deck.forEach(card => {                                 // Loop over every card object in the deck
      const cardEl = document.createElement('div');        // Create a wrapper div for layout
      cardEl.className = 'card';                           // Assign CSS class for sizing and perspective
      cardEl.setAttribute('data-id', card.id);             // Store the card's unique id in a data attribute
      cardEl.setAttribute('data-match', card.matchId);     // Store the match group id to compare pairs later

      const inner = document.createElement('button');      // Create the interactive element (button for accessibility)
      inner.type = 'button';                               // Explicitly set type to button (so it doesn't submit forms)
      inner.className = 'card-inner';                      // CSS class that handles the flip animation via transforms
      inner.setAttribute('aria-label', 'Hidden card');     // Accessibility label for screen readers
      inner.addEventListener('click', () => onFlip(inner)); // When clicked, attempt to flip this card and run match logic
      inner.addEventListener('keydown', (e) => {           // Add keyboard support for Enter/Space to flip cards
        if (e.key === 'Enter' || e.key === ' ') {          // Check for Enter or Space key
          e.preventDefault();                              // Prevent default scrolling or button activation behavior
          onFlip(inner);                                   // Trigger the same flip logic as a click
        }
      });

      const back = document.createElement('div');          // Create the back face element (hidden side with a question mark)
      back.className = 'card-face card-back';              // Apply styles for the back face
      back.innerHTML = '<div class="card-content">❓<span class="card-tag">flip</span></div>'; // Add content and a small tag

      const front = document.createElement('div');         // Create the front face element (revealed side with the emoji)
      front.className = 'card-face card-front';            // Apply styles for the front face and flipped state
      front.innerHTML = `<div class="card-content">${card.icon}<span class="card-tag">pair</span></div>`; // Show the emoji

      inner.appendChild(back);                             // Place the back face inside the button (stacked)
      inner.appendChild(front);                            // Place the front face inside the button (stacked, flipped by CSS)
      cardEl.appendChild(inner);                           // Put the interactive button inside the card container
      boardEl.appendChild(cardEl);                         // Add the card to the board grid
    });
  }

  function updateMoves() {                                 // Update the move counter in the UI
    movesEl.textContent = moves.toString();                // Convert the moves number to a string and display it
  }

  function onFlip(innerButton) {                           // Core game logic for flipping and matching pairs
    if (lockBoard) return;                                 // If the board is locked (during pair check), ignore input
    const isAlreadyFlipped = innerButton.classList.contains('flipped') || innerButton.classList.contains('matched'); // Check if this card is already face-up or matched
    if (isAlreadyFlipped) return;                          // If so, do nothing

    innerButton.classList.add('flipped');                  // Visually flip the card by adding the 'flipped' class
    flipped.push(innerButton);                             // Track this flipped card in the temporary array

    if (flipped.length === 2) {                            // If two cards are now flipped, we should check for a match
      lockBoard = true;                                    // Lock the board to prevent extra clicks during comparison
      moves += 1;                                          // Increment the move counter (one attempt per two flips)
      updateMoves();                                       // Reflect the updated move count in the UI

      const [a, b] = flipped;                              // Get the two flipped card buttons
      const aMatch = a.parentElement.getAttribute('data-match'); // Read match id from the first card's container
      const bMatch = b.parentElement.getAttribute('data-match'); // Read match id from the second card's container
      const isMatch = aMatch === bMatch;                   // Determine if the two cards form a matching pair

      setTimeout(() => {                                   // Wait for the flip animation to play before resolving
        if (isMatch) {                                     // If they match:
          a.classList.add('matched');                      // Mark first card as permanently matched (stays face-up)
          b.classList.add('matched');                      // Mark second card as permanently matched (stays face-up)
          matchedPairs += 1;                               // Increase the count of matched pairs
          flipped = [];                                    // Reset temporary flipped storage
          lockBoard = false;                               // Unlock the board for the next moves

          if (matchedPairs === TOTAL_PAIRS) {              // If all pairs have been matched, the game is won
            setTimeout(() => {                             // Small delay to let the final flip finish cleanly
              alert(`You won! ${moves} moves.`);           // Show a simple alert with the move count
              setupGame();                                 // Automatically start a new game
            }, 200);
          }
        } else {                                           // If they do not match:
          a.classList.remove('flipped');                   // Turn the first card back face-down
          b.classList.remove('flipped');                   // Turn the second card back face-down
          flipped = [];                                    // Clear temporary flipped storage
          lockBoard = false;                               // Unlock the board for further moves
        }
      }, 650);                                             // 650ms roughly matches the CSS flip transition duration
    }
  }

  function setupGame() {                                   // Initialize or reset the game state and render a fresh board
    deck = buildDeck();                                    // Build a newly shuffled deck of 16 cards (8 pairs)
    matchedPairs = 0;                                      // Reset number of matched pairs
    moves = 0;                                             // Reset move counter
    flipped = [];                                          // Clear any flipped card tracking
    updateMoves();                                         // Show the reset move count in the UI
    renderBoard();                                         // Draw the new deck onto the board
  }

  restartBtn.addEventListener('click', setupGame);         // When the user clicks Restart, start a fresh game

  setupGame();                                             // Run once at load so the user sees a board immediately
})();                                                      // End of IIFE: executes the function right away
