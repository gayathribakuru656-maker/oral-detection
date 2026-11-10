/**
 * AAROGYA DRISHTI (आरोग्य दृष्टि) - WebRTC Signaling Server
 * Pure Native Node.js RFC-6455 WebSocket & SSE/REST Signaling Engine
 */

const crypto = require('crypto');
const url = require('url');

// Room and Peer Registry
// Map<roomId, Map<peerId, PeerRecord>>
const rooms = new Map();

/**
 * PeerRecord:
 * {
 *   peerId: string,
 *   roomId: string,
 *   role: string,
 *   name: string,
 *   caseId: string,
 *   socket: net.Socket | null,
 *   sseRes: http.ServerResponse | null,
 *   lastSeen: number
 * }
 */

function getOrCreateRoom(roomId) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, new Map());
  }
  return rooms.get(roomId);
}

function broadcastToRoom(roomId, message, excludePeerId = null) {
  const room = rooms.get(roomId);
  if (!room) return;
  for (const [peerId, peer] of room) {
    if (excludePeerId && peerId === excludePeerId) continue;
    sendToPeer(peer, message);
  }
}

function sendToPeer(peer, message) {
  if (!peer) return;
  const jsonStr = typeof message === 'string' ? message : JSON.stringify(message);

  // 1. If connected via WebSocket
  if (peer.socket && !peer.socket.destroyed) {
    try {
      const frame = encodeWebSocketFrame(jsonStr);
      peer.socket.write(frame);
    } catch (err) {
      console.warn(`[WebRTC] Failed to send WS frame to peer ${peer.peerId}:`, err.message);
    }
  }

  // 2. If connected via SSE
  if (peer.sseRes && !peer.sseRes.writableEnded) {
    try {
      peer.sseRes.write(`data: ${jsonStr}\n\n`);
    } catch (err) {
      console.warn(`[WebRTC] Failed to send SSE to peer ${peer.peerId}:`, err.message);
    }
  }
}

function removePeer(roomId, peerId) {
  const room = rooms.get(roomId);
  if (!room) return;
  const peer = room.get(peerId);
  if (peer) {
    room.delete(peerId);
    console.log(`[WebRTC] Peer ${peerId} (${peer.role}) left room ${roomId}. Remaining peers: ${room.size}`);
    broadcastToRoom(roomId, {
      type: 'peer-left',
      roomId,
      peerId,
      role: peer.role,
      name: peer.name
    });
  }
  if (room.size === 0) {
    rooms.delete(roomId);
  }
}

// -------------------------------------------------------------
// RFC-6455 Native WebSocket Handshake & Frame Encoding/Decoding
// -------------------------------------------------------------

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

function encodeWebSocketFrame(text) {
  const payload = Buffer.from(text, 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x81; // FIN + text opcode 1
    header[1] = len;
  } else if (len <= 65535) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function parseWebSocketFrame(buffer) {
  if (buffer.length < 2) return null;
  const firstByte = buffer[0];
  const secondByte = buffer[1];
  const fin = (firstByte & 0x80) === 0x80;
  const opcode = firstByte & 0x0f;
  const masked = (secondByte & 0x80) === 0x80;
  let payloadLen = secondByte & 0x7f;
  let offset = 2;

  if (payloadLen === 126) {
    if (buffer.length < 4) return null;
    payloadLen = buffer.readUInt16BE(2);
    offset = 4;
  } else if (payloadLen === 127) {
    if (buffer.length < 10) return null;
    payloadLen = Number(buffer.readBigUInt64BE(2));
    offset = 10;
  }

  let maskKey = null;
  if (masked) {
    if (buffer.length < offset + 4) return null;
    maskKey = buffer.slice(offset, offset + 4);
    offset += 4;
  }

  if (buffer.length < offset + payloadLen) return null;

  const payload = Buffer.alloc(payloadLen);
  for (let i = 0; i < payloadLen; i++) {
    payload[i] = masked ? (buffer[offset + i] ^ maskKey[i % 4]) : buffer[offset + i];
  }

  return {
    fin,
    opcode,
    payload: payload.toString('utf8'),
    totalLength: offset + payloadLen
  };
}

function handleWebSocketUpgrade(req, socket, head) {
  const parsed = url.parse(req.url, true);
  if (parsed.pathname !== '/webrtc' && !parsed.pathname.startsWith('/webrtc/')) {
    socket.destroy();
    return;
  }

  const key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
    socket.destroy();
    return;
  }

  const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );

  let buffer = Buffer.alloc(0);
  let currentPeer = null;

  socket.on('data', chunk => {
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length >= 2) {
      const frame = parseWebSocketFrame(buffer);
      if (!frame) break;
      buffer = buffer.slice(frame.totalLength);

      // Handle Opcode
      if (frame.opcode === 0x8) { // Close
        if (currentPeer) removePeer(currentPeer.roomId, currentPeer.peerId);
        try {
          socket.write(Buffer.from([0x88, 0x00]));
          socket.end();
        } catch (e) {}
        return;
      }
      if (frame.opcode === 0x9) { // Ping -> send Pong
        try {
          socket.write(Buffer.from([0x8a, 0x00]));
        } catch (e) {}
        continue;
      }
      if (frame.opcode === 0x1) { // Text
        try {
          const msg = JSON.parse(frame.payload);
          currentPeer = handleSignalMessage(msg, socket, null, currentPeer);
        } catch (err) {
          console.warn('[WebRTC] Invalid JSON received via WS:', err.message);
        }
      }
    }
  });

  socket.on('close', () => {
    if (currentPeer) {
      removePeer(currentPeer.roomId, currentPeer.peerId);
    }
  });

  socket.on('error', err => {
    console.warn('[WebRTC] WS Socket error:', err.message);
    if (currentPeer) {
      removePeer(currentPeer.roomId, currentPeer.peerId);
    }
  });
}

/**
 * Handle incoming signal messages from either WebSocket or HTTP REST
 */
function handleSignalMessage(msg, socket = null, sseRes = null, existingPeer = null) {
  const roomId = msg.roomId || (msg.caseId ? `room-${msg.caseId}` : 'telecon-default');
  const type = msg.type;
  const peerId = msg.peerId || msg.fromPeerId || (existingPeer ? existingPeer.peerId : null);

  if (!type) return existingPeer;

  const room = getOrCreateRoom(roomId);

  if (type === 'join') {
    const pId = peerId || `peer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const role = msg.role || 'specialist';
    const name = msg.name || (role === 'specialist' ? 'Dr. Rajeshwar Rath (Apex Oncologist)' : 'PHC Medical Officer');
    const caseId = msg.caseId || 'AD-2026-0891';

    const peer = {
      peerId: pId,
      roomId,
      role,
      name,
      caseId,
      socket,
      sseRes,
      lastSeen: Date.now()
    };
    room.set(pId, peer);

    console.log(`[WebRTC] Peer joined room ${roomId}: ${pId} (${role} - ${name}). Total peers: ${room.size}`);

    // Send confirmation to joined peer with current existing peers
    const existingPeersList = [];
    for (const [otherId, otherPeer] of room) {
      if (otherId !== pId) {
        existingPeersList.push({
          peerId: otherPeer.peerId,
          role: otherPeer.role,
          name: otherPeer.name,
          caseId: otherPeer.caseId
        });
      }
    }

    sendToPeer(peer, {
      type: 'joined',
      roomId,
      peerId: pId,
      peers: existingPeersList
    });

    // Notify all other peers in room
    broadcastToRoom(roomId, {
      type: 'peer-joined',
      roomId,
      peer: {
        peerId: pId,
        role,
        name,
        caseId
      }
    }, pId);

    return peer;
  }

  const currentPeer = (peerId && room.get(peerId)) || existingPeer;
  if (currentPeer) {
    currentPeer.lastSeen = Date.now();
    if (socket && !currentPeer.socket) currentPeer.socket = socket;
    if (sseRes && !currentPeer.sseRes) currentPeer.sseRes = sseRes;
  }

  // Call Initiation / Ringing
  if (type === 'call-request') {
    console.log(`[WebRTC] Call request in room ${roomId} from ${peerId} (${msg.callerRole})`);
    broadcastToRoom(roomId, {
      type: 'call-request',
      roomId,
      fromPeerId: peerId,
      callerName: msg.callerName || currentPeer?.name || 'Oncologist',
      callerRole: msg.callerRole || currentPeer?.role || 'specialist',
      caseId: msg.caseId || currentPeer?.caseId || 'AD-2026-0891',
      patientName: msg.patientName || 'Sunita Soren'
    }, peerId);
    return currentPeer;
  }

  // Call Accepted
  if (type === 'call-accepted') {
    console.log(`[WebRTC] Call accepted in room ${roomId} by ${peerId}`);
    if (msg.toPeerId) {
      const targetPeer = room.get(msg.toPeerId);
      if (targetPeer) {
        sendToPeer(targetPeer, {
          type: 'call-accepted',
          roomId,
          fromPeerId: peerId,
          acceptorRole: msg.role || currentPeer?.role,
          acceptorName: msg.name || currentPeer?.name
        });
      }
    } else {
      broadcastToRoom(roomId, {
        type: 'call-accepted',
        roomId,
        fromPeerId: peerId,
        acceptorRole: msg.role || currentPeer?.role,
        acceptorName: msg.name || currentPeer?.name
      }, peerId);
    }
    return currentPeer;
  }

  // Call Declined
  if (type === 'call-declined') {
    if (msg.toPeerId) {
      const target = room.get(msg.toPeerId);
      if (target) sendToPeer(target, { type: 'call-declined', roomId, fromPeerId: peerId, reason: msg.reason || 'Busy' });
    } else {
      broadcastToRoom(roomId, { type: 'call-declined', roomId, fromPeerId: peerId, reason: msg.reason || 'Busy' }, peerId);
    }
    return currentPeer;
  }

  // WebRTC SDP Offer
  if (type === 'offer') {
    console.log(`[WebRTC] Relaying SDP Offer from ${peerId} to ${msg.toPeerId || 'room'}`);
    if (msg.toPeerId) {
      const target = room.get(msg.toPeerId);
      if (target) {
        sendToPeer(target, {
          type: 'offer',
          roomId,
          fromPeerId: peerId,
          sdp: msg.sdp,
          role: currentPeer?.role
        });
      }
    } else {
      broadcastToRoom(roomId, {
        type: 'offer',
        roomId,
        fromPeerId: peerId,
        sdp: msg.sdp,
        role: currentPeer?.role
      }, peerId);
    }
    return currentPeer;
  }

  // WebRTC SDP Answer
  if (type === 'answer') {
    console.log(`[WebRTC] Relaying SDP Answer from ${peerId} to ${msg.toPeerId || 'room'}`);
    if (msg.toPeerId) {
      const target = room.get(msg.toPeerId);
      if (target) {
        sendToPeer(target, {
          type: 'answer',
          roomId,
          fromPeerId: peerId,
          sdp: msg.sdp,
          role: currentPeer?.role
        });
      }
    } else {
      broadcastToRoom(roomId, {
        type: 'answer',
        roomId,
        fromPeerId: peerId,
        sdp: msg.sdp,
        role: currentPeer?.role
      }, peerId);
    }
    return currentPeer;
  }

  // WebRTC ICE Candidate
  if (type === 'candidate') {
    if (msg.toPeerId) {
      const target = room.get(msg.toPeerId);
      if (target) {
        sendToPeer(target, {
          type: 'candidate',
          roomId,
          fromPeerId: peerId,
          candidate: msg.candidate
        });
      }
    } else {
      broadcastToRoom(roomId, {
        type: 'candidate',
        roomId,
        fromPeerId: peerId,
        candidate: msg.candidate
      }, peerId);
    }
    return currentPeer;
  }

  // End the call without dropping the peer's room membership.
  if (type === 'call-ended') {
    console.log(`[WebRTC] Call ended by ${peerId}`);
    const message = { type: 'call-ended', roomId, fromPeerId: peerId };
    if (msg.toPeerId) {
      const target = room.get(msg.toPeerId);
      if (target) sendToPeer(target, message);
    } else {
      broadcastToRoom(roomId, message, peerId);
    }
    return currentPeer;
  }

  // Leave the signaling room entirely.
  if (type === 'leave') {
    console.log(`[WebRTC] Peer leaving room ${roomId}: ${peerId}`);
    removePeer(roomId, peerId);
    return null;
  }

  return currentPeer;
}

// -------------------------------------------------------------
// REST & SSE Endpoints for WebRTC Signaling Fallback
// -------------------------------------------------------------

function handleWebRTCRestApi(req, res, pathname, parsedUrl, sendJson) {
  const origin = req.headers.origin || '*';

  // 1. SSE Stream: GET /api/webrtc/events?peerId=...&roomId=...&role=...&name=...
  if (pathname === '/api/webrtc/events' && req.method === 'GET') {
    const peerId = parsedUrl.query.peerId;
    const roomId = parsedUrl.query.roomId || (parsedUrl.query.caseId ? `room-${parsedUrl.query.caseId}` : 'telecon-default');
    const role = parsedUrl.query.role || 'specialist';
    const name = parsedUrl.query.name || (role === 'specialist' ? 'Dr. Rajeshwar Rath' : 'PHC Medical Officer');
    const caseId = parsedUrl.query.caseId || 'AD-2026-0891';

    if (!peerId) {
      return sendJson(res, 400, { error: 'peerId parameter is required' });
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true',
      'X-Accel-Buffering': 'no'
    });

    res.write(`: sse-connected\n\n`);

    const peer = handleSignalMessage({
      type: 'join',
      roomId,
      peerId,
      role,
      name,
      caseId
    }, null, res);

    // Keep-alive heartbeat every 20s
    const heartbeat = setInterval(() => {
      try {
        if (!res.writableEnded) res.write(`: ping\n\n`);
      } catch (e) {
        clearInterval(heartbeat);
      }
    }, 20000);

    res.on('close', () => {
      clearInterval(heartbeat);
      if (peer && peer.sseRes === res) {
        peer.sseRes = null;
        if (rooms.get(roomId)?.get(peerId) === peer) {
          removePeer(roomId, peerId);
        }
      }
    });

    return;
  }

  // 2. Relay Signal Message: POST /api/webrtc/signal
  if (pathname === '/api/webrtc/signal' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const msg = JSON.parse(body || '{}');
        handleSignalMessage(msg);
        return sendJson(res, 200, { success: true });
      } catch (err) {
        return sendJson(res, 400, { error: 'Invalid JSON signaling payload' });
      }
    });
    return;
  }

  // 3. Join Room: POST /api/webrtc/join
  if (pathname === '/api/webrtc/join' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const roomId = payload.roomId || (payload.caseId ? `room-${payload.caseId}` : 'telecon-default');
        const peerId = payload.peerId || `peer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
        const role = payload.role || 'specialist';
        const name = payload.name || (role === 'specialist' ? 'Dr. Rajeshwar Rath' : 'PHC Medical Officer');
        const caseId = payload.caseId || 'AD-2026-0891';

        const room = getOrCreateRoom(roomId);
        const existingPeersList = [];
        for (const [otherId, otherPeer] of room) {
          if (otherId !== peerId) {
            existingPeersList.push({
              peerId: otherPeer.peerId,
              role: otherPeer.role,
              name: otherPeer.name,
              caseId: otherPeer.caseId
            });
          }
        }

        const peer = {
          peerId,
          roomId,
          role,
          name,
          caseId,
          socket: null,
          sseRes: null,
          lastSeen: Date.now()
        };
        room.set(peerId, peer);

        broadcastToRoom(roomId, {
          type: 'peer-joined',
          roomId,
          peer: { peerId, role, name, caseId }
        }, peerId);

        return sendJson(res, 200, {
          success: true,
          roomId,
          peerId,
          peers: existingPeersList
        });
      } catch (err) {
        return sendJson(res, 400, { error: 'Invalid join payload' });
      }
    });
    return;
  }

  // 4. Leave Room: POST /api/webrtc/leave
  if (pathname === '/api/webrtc/leave' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const roomId = payload.roomId || (payload.caseId ? `room-${payload.caseId}` : 'telecon-default');
        const peerId = payload.peerId;
        if (peerId) removePeer(roomId, peerId);
        return sendJson(res, 200, { success: true });
      } catch (err) {
        return sendJson(res, 400, { error: 'Invalid leave payload' });
      }
    });
    return;
  }

  // 5. Room Status: GET /api/webrtc/status
  if (pathname === '/api/webrtc/status' && req.method === 'GET') {
    const roomId = parsedUrl.query.roomId || (parsedUrl.query.caseId ? `room-${parsedUrl.query.caseId}` : 'telecon-default');
    const room = rooms.get(roomId);
    const peersList = [];
    if (room) {
      for (const [id, peer] of room) {
        peersList.push({
          peerId: id,
          role: peer.role,
          name: peer.name,
          caseId: peer.caseId,
          hasWs: !!(peer.socket && !peer.socket.destroyed),
          hasSse: !!(peer.sseRes && !peer.sseRes.writableEnded)
        });
      }
    }
    return sendJson(res, 200, {
      roomId,
      peerCount: peersList.length,
      peers: peersList,
      activeRooms: rooms.size
    });
  }

  return sendJson(res, 404, { error: 'WebRTC API endpoint not found' });
}

function attachWebRTCSignaling(server) {
  server.on('upgrade', (req, socket, head) => {
    handleWebSocketUpgrade(req, socket, head);
  });
  console.log('[WebRTC] Native RFC-6455 WebSocket signaling engine attached to server upgrade event.');
}

module.exports = {
  attachWebRTCSignaling,
  handleWebRTCRestApi,
  rooms
};
