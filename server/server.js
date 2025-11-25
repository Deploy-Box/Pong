const express = require('express');
const http = require('http');
const socketIO = require('socket.io');

const app = express();

// Add CORS middleware for Express
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Access-Control-Allow-Credentials', 'true');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true,
    allowedHeaders: ["Content-Type"]
  },
  allowEIO3: true,
  transports: ['websocket', 'polling']
});

const PORT = process.env.PORT || 8080;
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const PADDLE_WIDTH = 10;
const PADDLE_HEIGHT = 100;
const BALL_SIZE = 10;
const PADDLE_SPEED = 8;
const BALL_SPEED = 5;
const TICK_RATE = 16; // ~60 FPS

const games = new Map();
const players = new Map();

class Paddle {
  constructor(x, side) {
    this.x = x;
    this.y = CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2;
    this.width = PADDLE_WIDTH;
    this.height = PADDLE_HEIGHT;
    this.side = side; // 'left' or 'right'
    this.moving = 0; // -1 for up, 1 for down, 0 for stationary
    this.score = 0;
  }

  move() {
    if (this.moving !== 0) {
      this.y += this.moving * PADDLE_SPEED;
      // Clamp to canvas bounds
      this.y = Math.max(0, Math.min(CANVAS_HEIGHT - this.height, this.y));
    }
  }

  setMoving(direction) {
    this.moving = direction;
  }
}

class Ball {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = CANVAS_WIDTH / 2;
    this.y = CANVAS_HEIGHT / 2;
    // Random direction
    const angle = (Math.random() * Math.PI / 2 - Math.PI / 4) * (Math.random() < 0.5 ? 1 : -1);
    this.dx = BALL_SPEED * Math.cos(angle) * (Math.random() < 0.5 ? 1 : -1);
    this.dy = BALL_SPEED * Math.sin(angle);
  }

  move() {
    this.x += this.dx;
    this.y += this.dy;

    // Bounce off top and bottom
    if (this.y <= 0 || this.y >= CANVAS_HEIGHT - BALL_SIZE) {
      this.dy = -this.dy;
      this.y = Math.max(0, Math.min(CANVAS_HEIGHT - BALL_SIZE, this.y));
    }
  }

  checkPaddleCollision(paddle) {
    if (this.x <= paddle.x + paddle.width &&
        this.x + BALL_SIZE >= paddle.x &&
        this.y <= paddle.y + paddle.height &&
        this.y + BALL_SIZE >= paddle.y) {
      
      // Calculate relative intersection
      const relativeIntersectY = (paddle.y + paddle.height / 2) - (this.y + BALL_SIZE / 2);
      const normalizedIntersect = relativeIntersectY / (paddle.height / 2);
      const bounceAngle = normalizedIntersect * (Math.PI / 4);

      // Reverse direction and add spin
      const speed = Math.sqrt(this.dx * this.dx + this.dy * this.dy);
      this.dx = speed * Math.cos(bounceAngle) * (paddle.side === 'left' ? 1 : -1);
      this.dy = speed * -Math.sin(bounceAngle);

      // Move ball out of paddle
      if (paddle.side === 'left') {
        this.x = paddle.x + paddle.width;
      } else {
        this.x = paddle.x - BALL_SIZE;
      }

      return true;
    }
    return false;
  }
}

class Game {
  constructor(roomId) {
    this.roomId = roomId;
    this.paddles = new Map();
    this.ball = new Ball();
    this.gameLoop = null;
    this.playerOrder = [];
  }

  addPlayer(playerId, playerName) {
    // First player is left, second is right
    const side = this.playerOrder.length === 0 ? 'left' : 'right';
    const x = side === 'left' ? 20 : CANVAS_WIDTH - 20 - PADDLE_WIDTH;
    const paddle = new Paddle(x, side);
    
    this.paddles.set(playerId, paddle);
    this.playerOrder.push({ id: playerId, name: playerName, side: side });
    
    return { side, paddle };
  }

  removePlayer(playerId) {
    this.paddles.delete(playerId);
    this.playerOrder = this.playerOrder.filter(p => p.id !== playerId);
  }

  update() {
    // Move paddles
    for (const paddle of this.paddles.values()) {
      paddle.move();
    }

    // Move ball
    this.ball.move();

    // Check paddle collisions
    for (const paddle of this.paddles.values()) {
      this.ball.checkPaddleCollision(paddle);
    }

    // Check scoring (ball out of bounds)
    if (this.ball.x < 0) {
      // Right player scores
      const rightPaddle = Array.from(this.paddles.values()).find(p => p.side === 'right');
      if (rightPaddle) rightPaddle.score++;
      this.ball.reset();
    } else if (this.ball.x > CANVAS_WIDTH) {
      // Left player scores
      const leftPaddle = Array.from(this.paddles.values()).find(p => p.side === 'left');
      if (leftPaddle) leftPaddle.score++;
      this.ball.reset();
    }

    return this.getState();
  }

  getState() {
    const paddlesData = {};
    for (const [id, paddle] of this.paddles.entries()) {
      paddlesData[id] = {
        x: paddle.x,
        y: paddle.y,
        width: paddle.width,
        height: paddle.height,
        side: paddle.side,
        score: paddle.score
      };
    }

    return {
      paddles: paddlesData,
      ball: {
        x: this.ball.x,
        y: this.ball.y,
        size: BALL_SIZE
      },
      players: this.playerOrder
    };
  }

  start() {
    if (this.gameLoop) return;
    
    this.gameLoop = setInterval(() => {
      const state = this.update();
      io.to(this.roomId).emit('gameState', state);
    }, TICK_RATE);
  }

  stop() {
    if (this.gameLoop) {
      clearInterval(this.gameLoop);
      this.gameLoop = null;
    }
  }
}

io.on('connection', (socket) => {
  console.log('Player connected:', socket.id);

  socket.on('joinGame', (data) => {
    const { roomId, playerName } = data;
    
    let game = games.get(roomId);
    if (!game) {
      game = new Game(roomId);
      games.set(roomId, game);
    }

    // Check if room is full (max 2 players)
    if (game.paddles.size >= 2) {
      socket.emit('roomFull');
      return;
    }

    socket.join(roomId);
    
    const { side, paddle } = game.addPlayer(socket.id, playerName);
    players.set(socket.id, { roomId, playerName, side });

    socket.emit('joined', {
      playerId: socket.id,
      side: side,
      canvasWidth: CANVAS_WIDTH,
      canvasHeight: CANVAS_HEIGHT
    });

    io.to(roomId).emit('playerJoined', {
      playerId: socket.id,
      playerName: playerName,
      side: side
    });

    // Start game if we have 2 players
    if (game.paddles.size === 2) {
      game.start();
    }

    // Send initial state
    socket.emit('gameState', game.getState());
  });

  socket.on('paddleMove', (direction) => {
    const playerData = players.get(socket.id);
    if (!playerData) return;

    const game = games.get(playerData.roomId);
    if (!game) return;

    const paddle = game.paddles.get(socket.id);
    if (paddle) {
      paddle.setMoving(direction);
    }
  });

  socket.on('disconnect', () => {
    console.log('Player disconnected:', socket.id);
    
    const playerData = players.get(socket.id);
    if (!playerData) return;

    const game = games.get(playerData.roomId);
    if (game) {
      game.removePlayer(socket.id);
      
      io.to(playerData.roomId).emit('playerLeft', {
        playerId: socket.id
      });

      // Stop game if no players left
      if (game.paddles.size === 0) {
        game.stop();
        games.delete(playerData.roomId);
      }
    }

    players.delete(socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Pong server running on port ${PORT}`);
});
