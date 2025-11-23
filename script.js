document.addEventListener('DOMContentLoaded', () => {
    const gameBoard = document.getElementById('game-board');
    const scoreDisplay = document.getElementById('score');
    const timerDisplay = document.getElementById('timer');

    // Lobby and Game screen elements
    const lobbyScreen = document.getElementById('lobby-screen');
    const gameScreen = document.getElementById('game-screen');
    const startButton = document.getElementById('start-button');
    const lastScoreContainer = document.getElementById('last-score-container');
    const lastScoreDisplay = document.getElementById('last-score');

    const GAME_TIME = 120; // 2 minutes in seconds
    const GRID_WIDTH = 10;
    const GRID_HEIGHT = 17;
    const MAX_BLOCKS = GRID_WIDTH * GRID_HEIGHT;
    
    // Get the audio element
    const scoreSound = document.getElementById('score-sound');
    
    let score = 0;
    let timeLeft = GAME_TIME;
    let timerId;

    // Create a single block element
    function createBlock() {
        const block = document.createElement('div');
        block.classList.add('block');
        // Generate a random number between 1 and 9
        const number = Math.floor(Math.random() * 9) + 1;
        block.textContent = number;
        block.dataset.value = number;
        return block;
    }

    // Render blocks on the game board
    function renderBlocks() {
        // Clear existing blocks
        gameBoard.innerHTML = '';
        // Create and append new blocks
        for (let i = 0; i < MAX_BLOCKS; i++) {
            const block = createBlock();
            gameBoard.appendChild(block);
        }
    }

    // Initialize the game
    function init() {
        console.log("Game Initializing...");
        score = 0;
        scoreDisplay.textContent = score;
        timeLeft = GAME_TIME;
        timerDisplay.textContent = timeLeft;
        
        // Clear any existing timers before starting a new one
        if (timerId) {
            clearInterval(timerId);
        }

        renderBlocks();
        setupDragSelection();
        startTimer();
    }

    // --- Timer Logic ---
    function startTimer() {
        timerId = setInterval(() => {
            timeLeft--;
            timerDisplay.textContent = timeLeft;

            if (timeLeft <= 0) {
                clearInterval(timerId);
                endGame();
            }
        }, 1000);
    }

    function endGame() {
        isDragging = false;

        // Update the last score display in the lobby
        lastScoreDisplay.textContent = score;
        lastScoreContainer.classList.remove('hidden');

        // Hide game screen and show lobby screen
        gameScreen.classList.add('hidden');
        lobbyScreen.classList.remove('hidden');
    }

    // --- Marquee (Box) Selection Logic ---
    const selectionBox = document.getElementById('selection-box');
    let isDragging = false;
    let selectedBlocks = [];
    let startX, startY;

    function setupDragSelection() {
        // We listen on the game container to avoid issues with starting a drag on an empty space
        const gameContainer = document.querySelector('.game-container');

        gameContainer.addEventListener('mousedown', (e) => {
            // Only start dragging if the click is inside the game board area
            const boardRect = gameBoard.getBoundingClientRect();
            if (e.clientX < boardRect.left || e.clientX > boardRect.right || e.clientY < boardRect.top || e.clientY > boardRect.bottom) {
                return;
            }
            
            e.preventDefault();
            isDragging = true;
            clearSelection();

            startX = e.clientX;
            startY = e.clientY;

            selectionBox.style.left = `${startX}px`;
            selectionBox.style.top = `${startY}px`;
            selectionBox.style.width = '0px';
            selectionBox.style.height = '0px';
            selectionBox.style.display = 'block';
        });

        window.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            
            const currentX = e.clientX;
            const currentY = e.clientY;

            const width = currentX - startX;
            const height = currentY - startY;

            // Handle dragging in all directions
            if (width < 0) {
                selectionBox.style.left = `${currentX}px`;
                selectionBox.style.width = `${-width}px`;
            } else {
                selectionBox.style.left = `${startX}px`;
                selectionBox.style.width = `${width}px`;
            }

            if (height < 0) {
                selectionBox.style.top = `${currentY}px`;
                selectionBox.style.height = `${-height}px`;
            } else {
                selectionBox.style.top = `${startY}px`;
                selectionBox.style.height = `${height}px`;
            }
            updateHighlights();
        });

        window.addEventListener('mouseup', () => {
            if (!isDragging) return;
            isDragging = false;

            // Clear real-time highlights before processing final selection
            clearHighlights(); 
            
            // First, determine which blocks are selected while the box is still visible
            selectBlocksInBox();

            // THEN, hide the box
            selectionBox.style.display = 'none';

            // Finally, process the result of the selection
            processSelection();
        });
    }

    // New function to update highlights in real-time
    function updateHighlights() {
        clearHighlights(); // Clear previous highlights

        if (!isDragging) return; // Only highlight while dragging

        const boxRect = selectionBox.getBoundingClientRect();
        const allBlocks = document.querySelectorAll('.block');

        allBlocks.forEach(block => {
            if (block.classList.contains('cleared')) {
                return;
            }

            const blockRect = block.getBoundingClientRect();
            // Check for intersection
            if (boxRect.left < blockRect.right &&
                boxRect.right > blockRect.left &&
                boxRect.top < blockRect.bottom &&
                boxRect.bottom > blockRect.top) {
                
                block.classList.add('highlighted');
            }
        });
    }

    // New function to clear all highlights
    function clearHighlights() {
        document.querySelectorAll('.block.highlighted').forEach(block => {
            block.classList.remove('highlighted');
        });
    }
    
    function selectBlocksInBox() {
        const boxRect = selectionBox.getBoundingClientRect();
        const allBlocks = document.querySelectorAll('.block');

        allBlocks.forEach(block => {
            // Ignore blocks that have already been cleared
            if (block.classList.contains('cleared')) {
                return;
            }

            const blockRect = block.getBoundingClientRect();
            // Check for intersection
            if (boxRect.left < blockRect.right &&
                boxRect.right > blockRect.left &&
                boxRect.top < blockRect.bottom &&
                boxRect.bottom > blockRect.top) {
                
                block.classList.add('selected');
                selectedBlocks.push(block);
            }
        });
    }

    function processSelection() {
        if (selectedBlocks.length === 0) {
            return;
        }

        const sum = selectedBlocks.reduce((total, block) => total + parseInt(block.dataset.value, 10), 0);

        if (sum === 10) {
            score += selectedBlocks.length * 10;
            scoreDisplay.textContent = score;
            
            // Play sound effect
            scoreSound.currentTime = 0; // Rewind to the start
            scoreSound.play();
            
            selectedBlocks.forEach(block => {
                block.classList.add('cleared');
                block.textContent = '';
                block.dataset.value = '0';
            });
        }
        
        // Clear the selection styling, whether the sum was 10 or not
        clearSelection();
    }


    function clearSelection() {
        selectedBlocks.forEach(block => block.classList.remove('selected'));
        selectedBlocks = [];
    }
    
    // Initial setup: show lobby, hide game
    lobbyScreen.classList.remove('hidden');
    gameScreen.classList.add('hidden');

    // Event listener for start button
    startButton.addEventListener('click', () => {
        // Hide score from previous game
        lastScoreContainer.classList.add('hidden');
        
        lobbyScreen.classList.add('hidden');
        gameScreen.classList.remove('hidden');
        init(); // Start the game
    });

    // Event listener for restart button (inside end game screen)
    // This button is dynamically created, so attach listener when it's created.
    // The current endGame function recreates this button, so the event listener needs to be attached dynamically
    // A better approach is to change endGame logic to reuse restart button or directly go to lobby.
    // For now, let's keep the existing restart button logic for simplicity, but point it to init.
    // We already removed the listener in endGame, so this is just for the first init.
    // No, we need to add the listener to the restart button inside the endGame function itself.
    // Actually, I already removed the event listener for the restart button and changed it to show the lobby screen.
    // The `endGame` function now shows the lobby. So the restart button on the end game screen is no longer needed.
    // I need to make sure the `restart-button` from the end game screen doesn't try to restart the game directly.
    // The `endGame` function now just hides the game screen and shows the lobby. So `document.getElementById('restart-button').addEventListener('click', init);` should be removed from `endGame`.
    // It was already removed in the previous change to `endGame`. Good.
});

