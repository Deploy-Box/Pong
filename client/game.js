let CANVAS_WIDTH = 800;
let CANVAS_HEIGHT = 600;

let socket;
let playerId;
let playerSide;
let currentRoom;
let playerName;
let gameState = null;
let playersInfo = new Map();
let keysPressed = {};

// DOM Elements
const menu = document.getElementById('menu');
const game = document.getElementById('game');
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const joinBtn = document.getElementById('joinBtn');
const leaveBtn = document.getElementById('leaveBtn');
const playerNameInput = document.getElementById('playerName');
const roomIdInput = document.getElementById('roomId');
const scoreDisplay = document.getElementById('score');
const roomInfo = document.getElementById('roomInfo');
const playersList = document.getElementById('playersList');

// Initialize socket connection
function initSocket() {
    // With nginx reverse proxy, always connect to the same origin
    // nginx will route /socket.io/ to the backend server
    // No need to specify port - browser will use the same origin
    
    console.log('Connecting to server via same origin');
    socket = io();

    socket.on('connect', () => {
        console.log('Connected to server');
    });

    socket.on('joined', (data) => {
        playerId = data.playerId;
        playerSide = data.side;
        CANVAS_WIDTH = data.canvasWidth;
        CANVAS_HEIGHT = data.canvasHeight;
        canvas.width = CANVAS_WIDTH;
        canvas.height = CANVAS_HEIGHT;
        console.log('Joined game as:', playerId, 'on side:', playerSide);
    });

    socket.on('gameState', (state) => {
        gameState = state;
        render();
        updateScore();
    });

    socket.on('playerJoined', (data) => {
        playersInfo.set(data.playerId, { name: data.playerName, side: data.side });
        updatePlayersList();
    });

    socket.on('playerLeft', (data) => {
        playersInfo.delete(data.playerId);
        updatePlayersList();
    });

    socket.on('roomFull', () => {
        alert('Room is full! Maximum 2 players per room.');
        leaveGame();
    });

    socket.on('disconnect', () => {
        console.log('Disconnected from server');
    });
}

// Join game
joinBtn.addEventListener('click', () => {
    const name = playerNameInput.value.trim();
    const room = roomIdInput.value.trim();

    if (!name || !room) {
        alert('Please enter both name and room ID');
        return;
    }

    playerName = name;
    currentRoom = room;
    playersInfo.set(playerId, playerName);

    if (!socket) {
        initSocket();
    }

    socket.emit('joinGame', {
        roomId: room,
        playerName: name
    });

    menu.classList.add('hidden');
    game.classList.remove('hidden');
    roomInfo.textContent = `Room: ${room}`;
});

// Leave game
leaveBtn.addEventListener('click', leaveGame);

function leaveGame() {
    if (socket) {
        socket.disconnect();
        socket = null;
    }

    game.classList.add('hidden');
    menu.classList.remove('hidden');
    gameState = null;
    playersInfo.clear();
    playerNameInput.value = '';
}

// Keyboard controls
document.addEventListener('keydown', (e) => {
    if (!socket || !gameState) return;

    keysPressed[e.key] = true;
    
    let direction = 0;

    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        direction = -1;
        e.preventDefault();
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        direction = 1;
        e.preventDefault();
    }

    if (direction !== 0) {
        socket.emit('paddleMove', direction);
    }
});

document.addEventListener('keyup', (e) => {
    if (!socket || !gameState) return;

    keysPressed[e.key] = false;

    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' ||
        e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        socket.emit('paddleMove', 0);
        e.preventDefault();
    }
});

// Render game
function render() {
    if (!gameState) return;

    // Clear canvas with dark background
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw center line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(CANVAS_WIDTH / 2, 0);
    ctx.lineTo(CANVAS_WIDTH / 2, CANVAS_HEIGHT);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw paddles
    for (const [id, paddle] of Object.entries(gameState.paddles)) {
        const isMe = id === playerId;
        ctx.fillStyle = isMe ? '#4ECDC4' : '#FF6B6B';
        ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
        
        // Add glow effect
        if (isMe) {
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#4ECDC4';
            ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
            ctx.shadowBlur = 0;
        }
    }

    // Draw ball
    if (gameState.ball) {
        ctx.fillStyle = '#FFD93D';
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#FFD93D';
        ctx.beginPath();
        ctx.arc(
            gameState.ball.x + gameState.ball.size / 2,
            gameState.ball.y + gameState.ball.size / 2,
            gameState.ball.size / 2,
            0,
            Math.PI * 2
        );
        ctx.fill();
        ctx.shadowBlur = 0;
    }
}

// Update score display
function updateScore() {
    if (!gameState || !gameState.paddles) return;
    
    const scores = [];
    for (const [id, paddle] of Object.entries(gameState.paddles)) {
        const playerInfo = playersInfo.get(id);
        const name = playerInfo ? playerInfo.name : 'Player';
        const side = paddle.side === 'left' ? 'Left' : 'Right';
        scores.push(`${name} (${side}): ${paddle.score}`);
    }
    
    scoreDisplay.textContent = scores.join(' | ');
}

// Update players list
function updatePlayersList() {
    playersList.innerHTML = '';
    
    if (!gameState || !gameState.players) return;

    gameState.players.forEach((player) => {
        const playerDiv = document.createElement('div');
        playerDiv.className = 'player-tag';
        
        const colorSpan = document.createElement('span');
        colorSpan.className = 'player-color';
        colorSpan.style.backgroundColor = player.id === playerId ? '#4ECDC4' : '#FF6B6B';
        
        const nameSpan = document.createElement('span');
        const paddle = gameState.paddles[player.id];
        const score = paddle ? paddle.score : 0;
        nameSpan.textContent = `${player.name} (${player.side}) - ${score}`;
        
        playerDiv.appendChild(colorSpan);
        playerDiv.appendChild(nameSpan);
        playersList.appendChild(playerDiv);
    });
}

// Start rendering loop
function gameLoop() {
    if (gameState) {
        render();
    }
    requestAnimationFrame(gameLoop);
}

gameLoop();
