# Gather Classic Ludo — 4-player online game

This project is a browser-based multiplayer Ludo starter built with Node.js, Express and Socket.IO. It supports private six-character room codes and up to four players.

## Game rules in this build
- Roll **1 or 6** to bring a token out of the yard.
- Roll a 6 to receive another turn.
- Capture an opponent on a non-safe square.
- Safe squares protect tokens from capture.
- An exact roll is required to reach home.
- First player to bring all four tokens home wins.

## Deploy on Render
Create a **Web Service** from this GitHub repository and use these settings:
- Runtime / Language: Node
- Branch: `main`
- Root Directory: leave blank
- Build Command: `npm install`
- Start Command: `npm start`
- Instance type: Free (if available)

The repository root must contain `package.json`, `server.js`, and the `public` folder. The `public` folder must contain `index.html`, `style.css`, and `game.js`. Do not upload only the files inside `public` without the folder itself.

After deployment, open the `onrender.com` URL shown by Render. One player creates a room and shares the room code; the other three join using that code.

## Run locally
Requires Node.js 18 or newer. From this folder run:

```bash
npm install
npm start
```

Then open `http://localhost:3000`.

## Current limitations
This is an initial playable version, not a production-certified Ludo implementation. Room state is stored in server memory, so rooms reset if the server restarts or sleeps, and a disconnected player is removed rather than automatically restored. For best results, all four players should join the same deployed service and avoid refreshing during a game.
