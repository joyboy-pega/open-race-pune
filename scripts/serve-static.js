import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const root = resolve(process.cwd());
const contentTypes = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml'
};
const rooms = new Map();
const clients = new Set();

function frame(text) {
  const payload = Buffer.from(text);
  let header;
  if (payload.length < 126) { header = Buffer.from([0x81, payload.length]); }
  else if (payload.length < 65536) { header = Buffer.alloc(4); header[0] = 0x81; header[1] = 126; header.writeUInt16BE(payload.length, 2); }
  else { header = Buffer.alloc(10); header[0] = 0x81; header[1] = 127; header.writeBigUInt64BE(BigInt(payload.length), 2); }
  return Buffer.concat([header, payload]);
}

function send(client, value) {
  if (!client.closed) client.socket.write(frame(JSON.stringify(value)));
}

function snapshot(room) {
  return { type: 'room', room: room.code, hostId: room.hostId, startedAt: room.startedAt, players: [...room.players.values()].map(({ id, name, bus }) => ({ id, name, bus: bus || 'standard' })) };
}

function updateRoom(room) {
  const update = snapshot(room);
  for (const client of room.players.values()) send(client, update);
}

function leaveRoom(client) {
  if (!client.room) return;
  const room = rooms.get(client.room);
  if (!room) return;
  room.players.delete(client.id);
  if (!room.players.size) rooms.delete(room.code);
  else {
    if (room.hostId === client.id) room.hostId = room.players.keys().next().value;
    updateRoom(room);
  }
  client.room = '';
}

function handleMessage(client, message) {
  let data;
  try { data = JSON.parse(message); } catch { send(client, { type: 'error', message: 'Invalid room message.' }); return; }
  if (data.type === 'join') {
    const code = String(data.room || '').toUpperCase();
    if (!/^[A-Z0-9]{4,6}$/.test(code)) { send(client, { type: 'error', message: 'That room code is not valid.' }); return; }
    leaveRoom(client);
    client.id = String(data.playerId || client.id || '').slice(0, 64);
    client.name = String(data.name || 'Driver').slice(0, 24);
    let room = rooms.get(code);
    if (!room) {
      if (!data.host) { send(client, { type: 'error', message: 'Room not found. Ask the host to create it first.' }); return; }
      room = { code, hostId: client.id, startedAt: 0, players: new Map(), stopPickups: new Set() };
      rooms.set(code, room);
    }
    if (room.players.size >= 8) { send(client, { type: 'error', message: 'This room is full (8 drivers max).' }); return; }
    if (room.players.has(client.id)) { send(client, snapshot(room)); return; }
    client.room = code;
    room.players.set(client.id, client);
    updateRoom(room);
    for (const other of room.players.values()) {
      if (other !== client && other.latestState) send(client, { type: 'state', playerId: other.id, state: other.latestState });
    }
    return;
  }
  const room = rooms.get(client.room);
  if (!room) return;
  if (data.type === 'state' && data.playerId === client.id && data.state && Number.isFinite(data.state.x) && Number.isFinite(data.state.z)) {
    const state = data.state;
    client.latestState = {
      x: Math.max(-10000, Math.min(10000, state.x)), z: Math.max(-10000, Math.min(10000, state.z)),
      heading: Number.isFinite(state.heading) ? state.heading : 0,
      progress: Number.isFinite(state.progress) ? Math.max(0, Math.min(1, state.progress)) : 0,
      passengers: Number.isFinite(state.passengers) ? Math.max(0, Math.min(99, state.passengers)) : 0,
      finished: !!state.finished, time: Number.isFinite(state.time) ? Math.max(0, state.time) : 0
    };
    for (const other of room.players.values()) if (other !== client) send(other, { type: 'state', playerId: client.id, state: client.latestState });
  } else if (data.type === 'start' && client.id === room.hostId) {
    room.startedAt = Date.now() + 4500;
    for (const other of room.players.values()) send(other, { type: 'race-start', startedAt: room.startedAt });
    updateRoom(room);
  } else if (data.type === 'bus' && data.playerId === client.id && ['standard', 'ebus', 'brt'].includes(data.bus)) {
    client.bus = data.bus;
    updateRoom(room);
  } else if (data.type === 'pickup' && data.playerId === client.id && Number.isInteger(data.stop) && data.stop >= 0 && data.stop < 14) {
    for (const other of room.players.values()) send(other, { type: 'pickup', playerId: client.id, stop: data.stop });
  }
}

function acceptFrame(client, chunk) {
  client.buffer = Buffer.concat([client.buffer, chunk]);
  while (client.buffer.length >= 2) {
    const first = client.buffer[0], second = client.buffer[1];
    const opcode = first & 0x0f, masked = !!(second & 0x80);
    let length = second & 0x7f, offset = 2;
    if (length === 126) { if (client.buffer.length < 4) return; length = client.buffer.readUInt16BE(2); offset = 4; }
    else if (length === 127) { if (client.buffer.length < 10) return; const n = client.buffer.readBigUInt64BE(2); if (n > 65536n) { client.socket.destroy(); return; } length = Number(n); offset = 10; }
    if (!masked || length > 65536) { client.socket.destroy(); return; }
    if (client.buffer.length < offset + 4 + length) return;
    const mask = client.buffer.subarray(offset, offset + 4); offset += 4;
    const payload = Buffer.from(client.buffer.subarray(offset, offset + length));
    for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
    client.buffer = client.buffer.subarray(offset + length);
    if (opcode === 0x8) { client.socket.end(); return; }
    if (opcode === 0x9) { client.socket.write(Buffer.from([0x8a, 0])); continue; }
    if (opcode === 0x1) handleMessage(client, payload.toString('utf8'));
  }
}

const server = createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const filePath = resolve(root, pathname === '/' ? './index.html' : `.${pathname}`);
  if (filePath !== root && !filePath.startsWith(root + sep)) { response.writeHead(403).end('Forbidden'); return; }
  try {
    const body = await readFile(filePath);
    response.writeHead(200, { 'Content-Type': contentTypes[extname(filePath)] ?? 'application/octet-stream' });
    response.end(body);
  } catch { response.writeHead(404).end('Not found'); }
});

server.on('upgrade', (request, socket) => {
  if (new URL(request.url, 'http://localhost').pathname !== '/rooms' || request.headers['sec-websocket-version'] !== '13') { socket.destroy(); return; }
  const key = request.headers['sec-websocket-key'];
  if (!key) { socket.destroy(); return; }
  const accept = createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  const client = { socket, id: '', name: '', room: '', buffer: Buffer.alloc(0), closed: false };
  clients.add(client);
  socket.on('data', (chunk) => acceptFrame(client, chunk));
  socket.on('close', () => { client.closed = true; leaveRoom(client); clients.delete(client); });
  socket.on('error', () => { client.closed = true; leaveRoom(client); clients.delete(client); });
});

const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '0.0.0.0';
server.listen(port, host, () => console.log(`Open Race Pune listening at http://${host}:${port}`));
