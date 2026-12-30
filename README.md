# Gather — Private Online Ludo

A private, browser-based four-player Ludo starter using Node.js, Express and Socket.IO.

## Run locally
1. Install Node.js 18 or newer.
2. In this folder run `npm install`
3. Run `npm start`
4. Open `http://localhost:3000` in your browser.

## Play with friends in other countries
Deploy this folder as a Node web service on a host that supports persistent WebSocket connections (for example Render).
- Build command: `npm install`
- Start command: `npm start`
- After deployment, share the public HTTPS URL with your friends.
- One player creates a room; the other three enter the six-character room code.

## Important
This is an initial playable multiplayer build, not a production-certified Ludo implementation. It uses in-memory rooms, so rooms reset when the server restarts and players should stay on the same deployed instance. Refreshing/disconnecting currently removes a player; reconnect/rejoin persistence and polished animation/audio can be added next. The move logic implements a simplified classic track, captures, safe squares, one-or-one-or-six-to-enter, exact home roll and extra turn on six/capture. The board UI is an initial premium-style layout and can be refined.


## Updated classic entry rule
A token can now leave its yard on either a roll of **1 or 6**. The server and browser both enforce this rule.
