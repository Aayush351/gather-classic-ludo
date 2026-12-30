const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static(path.join(__dirname, "public")));
app.get("/health", (_req, res) => res.status(200).send("ok"));

const COLORS = ["red", "green", "yellow", "blue"];
const START = { red: 0, green: 13, yellow: 26, blue: 39 };
const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const rooms = new Map();

function freshRoom(code) {
  return { code, players: [], turn: 0, dice: null, winner: null, lastMessage: "Room created. Waiting for players." };
}
function snapshot(room) {
  return { code: room.code, players: room.players, turn: room.turn, dice: room.dice, winner: room.winner, lastMessage: room.lastMessage };
}
function emitRoom(room) { io.to(room.code).emit("state", snapshot(room)); }
function roomFor(socket) {
  const code = socket.data.room;
  return code && rooms.get(code);
}
function currentPlayer(room) { return room.players[room.turn]; }
function canRoll(room, player) { return !room.winner && currentPlayer(room)?.id === player.id && room.dice === null; }

io.on("connection", socket => {
  socket.on("createRoom", ({ name }, cb) => {
    let code;
    do { code = crypto.randomBytes(3).toString("hex").toUpperCase(); } while (rooms.has(code));
    const room = freshRoom(code);
    const player = { id: socket.id, name: String(name || "Player 1").slice(0, 18), color: COLORS[0], tokens: [-1,-1,-1,-1] };
    room.players.push(player); rooms.set(code, room);
    socket.join(code); socket.data.room = code;
    room.lastMessage = `${player.name} created the room. Share code ${code}.`;
    cb({ ok: true, code }); emitRoom(room);
  });

  socket.on("joinRoom", ({ code, name }, cb) => {
    code = String(code || "").trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) return cb({ ok: false, error: "Room not found. Check the code." });
    if (room.players.length >= 4) return cb({ ok: false, error: "This room already has four players." });
    if (room.players.some(p => p.id === socket.id)) return cb({ ok: false, error: "You are already in this room." });
    const player = { id: socket.id, name: String(name || `Player ${room.players.length+1}`).slice(0,18), color: COLORS[room.players.length], tokens: [-1,-1,-1,-1] };
    room.players.push(player);
    socket.join(code); socket.data.room = code;
    room.lastMessage = `${player.name} joined the room.`;
    cb({ ok: true, code }); emitRoom(room);
  });

  socket.on("roll", cb => {
    const room = roomFor(socket);
    if (!room || room.players.length !== 4) return cb?.({ ok:false, error:"Four players are needed to start." });
    const p = room.players.find(x => x.id === socket.id);
    if (!canRoll(room,p)) return cb?.({ ok:false, error:"Wait for your turn." });
    room.dice = 1 + Math.floor(Math.random()*6);
    room.lastMessage = `${p.name} rolled ${room.dice}.`;
    emitRoom(room); cb?.({ ok:true });
  });

  socket.on("move", ({ token }, cb) => {
    const room = roomFor(socket);
    const p = room?.players.find(x => x.id === socket.id);
    if (!room || !p || room.dice === null || currentPlayer(room)?.id !== p.id) return cb?.({ok:false,error:"It is not your move."});
    const i = Number(token), roll = room.dice;
    if (!Number.isInteger(i) || i < 0 || i > 3) return cb?.({ok:false,error:"Invalid token."});
    const pos = p.tokens[i];
    if (pos === 57) return cb?.({ok:false,error:"That token has reached home."});
    if (pos === -1 && roll !== 1 && roll !== 6) return cb?.({ok:false,error:"You need a one or six to bring a token out."});
    if (pos >= 0 && pos + roll > 57) return cb?.({ok:false,error:"You need an exact roll to reach home."});
    const next = pos === -1 ? 0 : pos + roll;
    p.tokens[i] = next;
    let captured = [];
    if (next >= 0 && next < 52) {
      const global = (START[p.color] + next) % 52;
      if (!SAFE.has(global)) {
        for (const other of room.players) {
          if (other.id === p.id) continue;
          other.tokens = other.tokens.map((v, j) => {
            if (v >= 0 && v < 52 && (START[other.color] + v) % 52 === global) {
              captured.push(`${other.name}'s token`); return -1;
            }
            return v;
          });
        }
      }
    }
    const finished = p.tokens.every(v => v === 57);
    if (finished) room.winner = p.name;
    const extra = roll === 6 || captured.length > 0;
    room.lastMessage = `${p.name} moved token ${i+1}${captured.length ? " and captured " + captured.join(", ") : ""}.${finished ? " 🎉 Winner!" : ""}`;
    room.dice = null;
    if (!finished && !extra) room.turn = (room.turn + 1) % room.players.length;
    emitRoom(room); cb?.({ok:true});
  });

  socket.on("pass", cb => {
    const room = roomFor(socket), p = room?.players.find(x => x.id === socket.id);
    if (!room || !p || currentPlayer(room)?.id !== p.id || room.dice === null) return cb?.({ok:false,error:"Roll first."});
    room.dice = null; room.turn = (room.turn + 1) % room.players.length;
    room.lastMessage = `${p.name} passed their turn.`;
    emitRoom(room); cb?.({ok:true});
  });

  socket.on("disconnect", () => {
    const room = roomFor(socket);
    if (!room) return;
    room.players = room.players.filter(p => p.id !== socket.id);
    if (room.players.length === 0) rooms.delete(room.code);
    else {
      room.turn = Math.min(room.turn, room.players.length - 1);
      room.lastMessage = "A player disconnected. They can rejoin with the room code in a new session.";
      emitRoom(room);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Ludo server listening on ${PORT}`));
