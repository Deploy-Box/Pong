# 🐍 Multiplayer Snake Game

A real-time multiplayer snake game built with Node.js, Socket.IO, and Docker.

## Features

- **Real-time Multiplayer**: Play with friends in the same room
- **WebSocket Communication**: Fast and responsive gameplay using Socket.IO
- **Room System**: Create or join different game rooms
- **Colorful Snakes**: Each player gets a unique color
- **Score Tracking**: Compete for the highest score
- **Responsive Design**: Play on desktop or mobile
- **Docker Support**: Easy deployment with Docker Compose

## Prerequisites

- [Docker](https://www.docker.com/get-started) and Docker Compose
- OR [Node.js](https://nodejs.org/) (v18 or higher) if running without Docker

## Quick Start with Docker

1. **Clone or navigate to the project directory**:
   ```bash
   cd c:\Users\KBishop\code\snake
   ```

2. **Start the game**:
   ```bash
   docker-compose up --build
   ```

3. **Open your browser**:
   - Go to `http://localhost:3000`
   - Enter your name and a room ID
   - Share the room ID with friends to play together!

4. **Stop the game**:
   ```bash
   docker-compose down
   ```

## Running Without Docker

### Server Setup

```bash
cd server
npm install
npm start
```

The server will run on `http://localhost:8080`

### Client Setup

```bash
cd client
npm install
npm start
```

The client will run on `http://localhost:3000`

## How to Play

1. **Join a Game**:
   - Enter your player name
   - Enter a room ID (e.g., "room1")
   - Click "Join Game"

2. **Controls**:
   - Use **Arrow Keys** or **WASD** to control your snake
   - ⬆️ Up: `W` or `↑`
   - ⬇️ Down: `S` or `↓`
   - ⬅️ Left: `A` or `←`
   - ➡️ Right: `D` or `→`

3. **Objective**:
   - Eat the yellow food to grow your snake and increase your score
   - Avoid colliding with other snakes or yourself
   - The snake wraps around the edges of the board

4. **Multiplayer**:
   - Share your room ID with friends
   - All players in the same room can see each other
   - Compete for the highest score!

## Project Structure

```
snake/
├── server/                 # Backend WebSocket server
│   ├── server.js          # Main server logic
│   ├── package.json       # Server dependencies
│   └── Dockerfile         # Server Docker configuration
├── client/                # Frontend game client
│   ├── index.html        # Main HTML file
│   ├── style.css         # Styling
│   ├── game.js           # Game logic and rendering
│   ├── package.json      # Client dependencies
│   └── Dockerfile        # Client Docker configuration
├── docker-compose.yml    # Docker Compose configuration
└── README.md            # This file
```

## Technology Stack

- **Backend**:
  - Node.js
  - Express.js
  - Socket.IO (WebSocket library)

- **Frontend**:
  - HTML5 Canvas
  - CSS3
  - Vanilla JavaScript
  - Socket.IO Client

- **DevOps**:
  - Docker
  - Docker Compose

## Configuration

The application is **environment-agnostic** and can be deployed anywhere without hardcoded localhost references.

### Environment Variables

Create a `.env` file (copy from `.env.example`):

```bash
# Server Configuration
SERVER_PORT=8080

# Client Configuration
CLIENT_PORT=3000

# Optional: Full socket server URL (for custom deployments)
# SOCKET_SERVER_URL=https://your-domain.com:8080
```

### Deployment Options

**Local Development**:
- No configuration needed! The app auto-detects `localhost`

**Docker Compose**:
```bash
docker-compose up --build
```

**Custom Ports**:
```bash
SERVER_PORT=9000 CLIENT_PORT=4000 docker-compose up
```

**Cloud Deployment** (Azure, AWS, etc.):
- Set `SOCKET_SERVER_URL` to your server's public URL
- Or use automatic detection (works with most hosting platforms)

**Dev Tunnels / ngrok**:
- The app automatically handles dev tunnel URLs
- No manual configuration required!

### Game Settings

Edit `server/server.js` to modify:
- `GRID_SIZE`: Size of the game grid (default: 20x20)
- `TICK_RATE`: Game update speed in milliseconds (default: 100ms)

## Troubleshooting

### Docker issues
- Make sure Docker is running
- Try `docker-compose down` and then `docker-compose up --build`

### Connection issues
- Ensure ports 3000 and 8080 are not being used by other applications
- Check your firewall settings

### Game not connecting
- Make sure the server is running before opening the client
- Clear your browser cache and refresh

## Development

To run in development mode with auto-reload:

**Server**:
```bash
cd server
npm install
npm run dev
```

**Client**:
- Just refresh your browser after making changes

## License

MIT License - feel free to use and modify!

## Contributing

Contributions are welcome! Feel free to submit issues or pull requests.

---

Enjoy playing! 🎮🐍
