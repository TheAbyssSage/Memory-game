// Super simple Memory Game for beginners (4x4 board = 8 pairs)

(function () {                                  // Wrap code so it doesn't leak variables into the global scope

  // Get important page elements we will use
  var board = document.getElementById('board');  // The place where we will put the cards
  var movesBox = document.getElementById('moves'); // The place where we show how many moves were made
  var restartButton = document.getElementById('restartBtn'); // Button to start a new game

  // A list of pictures for the cards (we use emojis so it's easy)
  var emojis = [                                 // This is an array (a list) of emoji strings
    '🍎','🍊','🍋','🍉','🍇','🍓','🍒','🥝',
    '⭐','🌙','☀️','⚡','🔥','❄️','💧','🌈',
    '🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼'
  ];

  // Game data we keep track of
  var deck = [];                                  // The full list of cards (each card has an emoji and match id)
  var flippedCards = [];                          // The two cards the player has flipped right now
  var checking = false;                           // True when we are checking a pair (so we block extra clicks)
  var moves = 0;                                  // How many tries the player did
  var matchedPairs = 0;                           // How many pairs are already matched
  var TOTAL_PAIRS = 6;                            // We want 6 pairs (so 14 cards)

  // This function picks 8 random emojis (no repeats)
  function pickRandomEmojis() {                   // Make a new list with 8 random emojis from the big list
    var copy = emojis.slice();                    // Make a copy of emojis so we can shuffle it
    for (var i = copy.length - 1; i > 0; i--) {   // Loop backwards to shuffle (Fisher–Yates shuffle)
      var j = Math.floor(Math.random() * (i + 1)); // Pick a random position in the array
      var temp = copy[i];                         // Save the item at i
      copy[i] = copy[j];                          // Move the random item to position i
      copy[j] = temp;                             // Put the saved item into position j
    }
    return copy.slice(0, TOTAL_PAIRS);            // Take the first 8 items from the shuffled list
  }

  // This makes the deck: 2 cards for each emoji, and then shuffles them
  function makeDeck() {                           // Create the 16 cards we will use
    var chosen = pickRandomEmojis();              // Get 8 random emojis
    var cards = [];                               // Start with an empty list of cards

    for (var i = 0; i < chosen.length; i++) {     // Loop over all 8 emojis
      var icon = chosen[i];                       // Pick the emoji
      var matchId = 'pair-' + i;                  // Make a simple id to know which two cards match

      cards.push({ id: matchId + '-a', icon: icon, matchId: matchId }); // Add first card of the pair
      cards.push({ id: matchId + '-b', icon: icon, matchId: matchId }); // Add second card of the pair
    }

    // Shuffle the 16 cards
    for (var k = cards.length - 1; k > 0; k--) {  // Loop backwards to shuffle the deck
      var r = Math.floor(Math.random() * (k + 1)); // Pick random index
      var hold = cards[k];                        // Save item at k
      cards[k] = cards[r];                        // Move random item to k
      cards[r] = hold;                            // Put saved item into r
    }

    return cards;                                 // Give back the shuffled deck
  }

  // Put the deck on the page so the player can see and click the cards
  function drawBoard() {                          // Create HTML for every card
    board.innerHTML = '';                         // Clear old cards from the board

    for (var i = 0; i < deck.length; i++) {       // Loop over every card in the deck
      var cardData = deck[i];                     // Get the card info (emoji, ids)

      var cardBox = document.createElement('div'); // Make a div to hold the card
      cardBox.className = 'card';                 // Give it the CSS class "card"
      cardBox.setAttribute('data-match', cardData.matchId); // Save the match group id on the card box

      var cardButton = document.createElement('button'); // Make a button (so keyboard can use it too)
      cardButton.type = 'button';                 // Say this is a button
      cardButton.className = 'card-inner';        // CSS class that will flip the card
      cardButton.setAttribute('aria-label', 'Hidden card'); // Helpful text for screen readers

      // When you click the card, we flip it and check for matches
      cardButton.addEventListener('click', function () { // Add a click event to the button
        flipCard(this);                        // Call flipCard with "this" button that was clicked
      });

      // Make the back of the card (the question mark)
      var back = document.createElement('div');  // Create the back side
      back.className = 'card-face card-back';    // Give it back-face classes
      back.innerHTML = '<div class="card-content">❓<span class="card-tag">flip</span></div>'; // Put a question mark on it

      // Make the front of the card (the emoji)
      var front = document.createElement('div'); // Create the front side
      front.className = 'card-face card-front';  // Give it front-face classes
      front.innerHTML = '<div class="card-content">' + cardData.icon + '<span class="card-tag">pair</span></div>'; // Put the emoji

      cardButton.appendChild(back);              // Put the back side inside the button
      cardButton.appendChild(front);             // Put the front side inside the button
      cardBox.appendChild(cardButton);           // Put the button inside the card box
      board.appendChild(cardBox);                // Put the card box on the board
    }
  }

  // Update the moves number on the page
  function showMoves() {                         // Write the number of moves to the screen
    movesBox.textContent = String(moves);        // Change the text to our moves number
  }

  // Main function when you click a card
  function flipCard(cardButton) {                // This runs when a card is clicked
    if (checking) {                              // If we are checking a pair, do nothing
      return;                                    // Stop here
    }

    var alreadyFlipped =                         // Check if the card is already face up or matched
      cardButton.classList.contains('flipped') ||
      cardButton.classList.contains('matched');

    if (alreadyFlipped) {                        // If it is already flipped/matched
      return;                                    // Stop here, don't flip again
    }

    cardButton.classList.add('flipped');         // Add "flipped" class so it turns face up
    flippedCards.push(cardButton);               // Save this card into the flippedCards list

    if (flippedCards.length === 2) {             // If we now have two cards flipped
      checking = true;                           // Block more clicking until we finish checking
      moves = moves + 1;                         // Add 1 to moves (this is one try)
      showMoves();                               // Show the new moves number

      var first = flippedCards[0];               // The first card button
      var second = flippedCards[1];              // The second card button

      var firstMatch = first.parentElement.getAttribute('data-match');  // Read the match id of first
      var secondMatch = second.parentElement.getAttribute('data-match'); // Read the match id of second

      var theyMatch = (firstMatch === secondMatch); // Check if the ids are the same (then it’s a pair)

      setTimeout(function () {                   // Wait a little so the player can see the second flip
        if (theyMatch) {                         // If the two cards are the same pair
          first.classList.add('matched');        // Mark first card as matched (stays face up)
          second.classList.add('matched');       // Mark second card as matched (stays face up)
          matchedPairs = matchedPairs + 1;       // We found one more pair
          flippedCards = [];                     // Clear the list of flipped cards
          checking = false;                      // Allow clicking again

          if (matchedPairs === TOTAL_PAIRS) {    // If we matched all 8 pairs
            alert('You won! Moves: ' + moves);   // Show a message with how many moves we used
            startGame();                         // Start a new game
          }
        } else {                                 // If the two cards are not a pair
          first.classList.remove('flipped');     // Turn the first card back face down
          second.classList.remove('flipped');    // Turn the second card back face down
          flippedCards = [];                     // Clear the list of flipped cards
          checking = false;                      // Allow clicking again
        }
      }, 650);                                   // 650 milliseconds (a little more than half a second)
    }
  }

  // Set up a new game
  function startGame() {                         // This resets the game and draws a fresh board
    deck = makeDeck();                           // Make a new shuffled deck
    matchedPairs = 0;                            // Set matched pairs back to 0
    moves = 0;                                   // Set moves back to 0
    flippedCards = [];                           // Clear flipped cards
    showMoves();                                 // Show moves number on the page
    drawBoard();                                 // Draw all the cards
  }

  // When the restart button is clicked, start a new game
  restartButton.addEventListener('click', function () { // Add a click action to the restart button
    startGame();                                // Start a new game when the button is clicked
  });

  startGame();                                   // Run the game once when the page loads so the board appears
})();                                            // End of the wrapper function so the code runs now
