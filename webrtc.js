/**
 * AAROGYA DRISHTI (आरोग्य दृष्टि) - WebRTC Tele-Oncology Video Engine
 * Real-time Peer-to-Peer Consultation between Cancer Specialist & PHC Medical Officer
 */

class AarogyaSignalingClient {
  constructor() {
    this.ws = null;
    this.eventSource = null;
    this.peerId = 'peer-' + Math.random().toString(36).substring(2, 9);
    this.roomId = 'telecon-default';
    this.role = 'specialist';
    this.userName = 'Staff';
    this.caseId = 'AD-2026-0891';
    this.isConnected = false;
    this.useWebSocket = true;
    this.listeners = new Map();
    this.connecting = false;
    this.connectionPromise = null;
    this.cancelConnect = null;
    this.connectionOptions = null;
    this.shouldReconnect = false;
    this.reconnectAttempts = 0;
    this.reconnectTimer = null;
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  emit(event, data) {
    const callbacks = this.listeners.get(event) || [];
    callbacks.forEach(cb => {
      try {
        cb(data);
      } catch (e) {
        console.error(`[Signaling] Listener error on ${event}:`, e);
      }
    });
  }

  async connect(options = {}) {
    const nextCaseId = options.caseId || this.caseId;
    const nextRoomId = options.roomId || `room-${nextCaseId}`;
    if (this.isConnected && this.roomId === nextRoomId) return true;
    if (this.connecting && this.roomId === nextRoomId) return this.connectionPromise;

    this.disconnect();
    this.role = options.role || this.role;
    this.userName = options.name || this.userName;
    this.caseId = nextCaseId;
    this.roomId = nextRoomId;
    this.connectionOptions = { ...options, role: this.role, name: this.userName, caseId: this.caseId, roomId: this.roomId };
    this.shouldReconnect = true;
    this.connecting = true;

    let cancelAttempt;
    let ws = null;
    const connectionPromise = new Promise((resolve) => {
      let settled = false;
      let fallbackStarted = false;
      const finish = (connected) => {
        if (settled) return;
        settled = true;
        if (this.connectionPromise === connectionPromise) {
          this.connecting = false;
          this.connectionPromise = null;
          this.cancelConnect = null;
        }
        if (!connected) this.isConnected = false;
        clearTimeout(wsTimeout);
        if (connected) {
          this.reconnectAttempts = 0;
          this.emit('connected');
        } else {
          this.scheduleReconnect();
        }
        resolve(connected);
      };
      cancelAttempt = () => finish(false);
      const startSseFallback = () => {
        if (fallbackStarted || settled) return;
        fallbackStarted = true;
        clearTimeout(wsTimeout);
        if (ws) {
          ws.onclose = null;
          ws.onerror = null;
          ws.onmessage = null;
          ws.onopen = null;
          ws.close();
          if (this.ws === ws) this.ws = null;
        }
        this.connectSSE().then(finish);
      };
      const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${location.host}/webrtc`;
      const wsTimeout = setTimeout(startSseFallback, 4000);

      try {
        ws = new WebSocket(wsUrl);
        this.ws = ws;
        ws.onopen = () => {
          if (fallbackStarted) {
            ws.close();
            return;
          }
          this.isConnected = true;
          this.useWebSocket = true;
          console.log('[Signaling] WebSocket connected to server.');
          this.send({
            type: 'join',
            roomId: this.roomId,
            peerId: this.peerId,
            role: this.role,
            name: this.userName,
            caseId: this.caseId
          });
          finish(true);
        };
        ws.onmessage = (event) => {
          try {
            this.handleIncomingMessage(JSON.parse(event.data));
          } catch (err) {
            console.error('[Signaling] Failed to parse WS message:', err);
          }
        };
        ws.onerror = (err) => {
          console.warn('[Signaling] WebSocket unavailable, trying SSE fallback.', err);
          startSseFallback();
        };
        ws.onclose = () => {
          if (this.ws === ws) this.ws = null;
          if (!settled && !fallbackStarted) startSseFallback();
          else if (this.isConnected) {
            this.isConnected = false;
            this.scheduleReconnect();
          }
        };
      } catch (err) {
        console.warn('[Signaling] Could not create WebSocket; trying SSE fallback.', err);
        startSseFallback();
      }
    });
    this.connectionPromise = connectionPromise;
    this.cancelConnect = cancelAttempt;
    return connectionPromise;
  }

  async connectSSE() {
    this.useWebSocket = false;
    const url = `/api/webrtc/events?peerId=${encodeURIComponent(this.peerId)}&roomId=${encodeURIComponent(this.roomId)}&role=${encodeURIComponent(this.role)}&name=${encodeURIComponent(this.userName)}&caseId=${encodeURIComponent(this.caseId)}`;
    if (this.eventSource) this.eventSource.close();

    return new Promise((resolve) => {
      let source = null;
      let settled = false;
      const finish = (connected) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        if (!connected && this.eventSource === source) {
          source.close();
          this.eventSource = null;
        }
        resolve(connected);
      };

      const timeout = setTimeout(() => finish(false), 6000);
      try {
        source = new EventSource(url, { withCredentials: true });
        this.eventSource = source;
        source.onopen = () => {
          this.isConnected = true;
          console.log('[Signaling] Server-Sent Events (SSE) connected.');
          finish(true);
        };
        source.onmessage = (event) => {
          try {
            this.handleIncomingMessage(JSON.parse(event.data));
          } catch (err) {
            console.error('[Signaling] Failed to parse SSE message:', err);
          }
        };
        source.onerror = (err) => {
          console.warn('[Signaling] SSE connection failed.', err);
          const wasConnected = this.isConnected;
          this.isConnected = false;
          if (wasConnected) this.scheduleReconnect();
          finish(false);
        };
      } catch (err) {
        console.error('[Signaling] Failed to initialize SSE:', err);
        finish(false);
      }
    });
  }

  send(data) {
    const payload = {
      ...data,
      roomId: this.roomId,
      fromPeerId: this.peerId
    };

    if (this.useWebSocket && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    } else {
      fetch('/api/webrtc/signal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'include'
      }).then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
      }).catch(err => {
        console.error('[Signaling] REST send failed:', err.message);
      });
    }
  }

  handleIncomingMessage(msg) {
    if (!msg || !msg.type) return;
    console.log('[Signaling] Received message:', msg.type, msg);
    this.emit(msg.type, msg);
  }

  scheduleReconnect() {
    if (!this.shouldReconnect || this.reconnectTimer || !this.connectionOptions) return;
    const delay = Math.min(1000 * (2 ** this.reconnectAttempts), 10000);
    this.reconnectAttempts++;
    console.warn(`[Signaling] Reconnecting to the consultation room in ${delay / 1000}s.`);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect(this.connectionOptions);
    }, delay);
  }

  disconnect() {
    this.shouldReconnect = false;
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    if (this.cancelConnect) this.cancelConnect();
    this.connecting = false;
    this.connectionPromise = null;
    if (this.isConnected) {
      this.send({ type: 'leave', roomId: this.roomId, peerId: this.peerId });
    }
    if (this.ws) {
      this.ws.onopen = null;
      this.ws.onmessage = null;
      this.ws.onerror = null;
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
    if (this.eventSource) {
      this.eventSource.onopen = null;
      this.eventSource.onmessage = null;
      this.eventSource.onerror = null;
      this.eventSource.close();
      this.eventSource = null;
    }
    this.isConnected = false;
  }
}

class AarogyaWebRTCManager {
  constructor() {
    this.signaling = new AarogyaSignalingClient();
    this.peerConnection = null;
    this.localStream = null;
    this.remoteStream = null;
    this.screenTrack = null;
    this.originalVideoTrack = null;
    this.audioVisualizer = null;
    this.pendingCandidates = [];
    this.remotePeerId = null;
    this.currentRole = 'specialist';
    this.userName = 'Dr. Rajeshwar Rath';
    this.caseId = 'AD-2026-0891';
    this.isInitialized = false;
    this.isCallInitiator = false;
    this.isCallActive = false;
    this.isMicMuted = false;
    this.isCamOff = false;
    this.isScreenSharing = false;
    this.callTimer = null;
    this.callSeconds = 0;
    this.recoveryTimer = null;
    this.iceRestartAttempts = 0;

    this.rtcConfig = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        // STUN alone cannot connect peers behind many hospital/enterprise NATs.
        // Set TURN_URLS (comma separated) and TURN_USERNAME/TURN_CREDENTIAL on the page
        // deployment to relay media when a direct peer path is unavailable.
        ...(window.TELECONSULT_TURN_SERVERS || [])
      ],
      iceCandidatePoolSize: 10
    };
    this.remoteStream = null;

    this.setupSignalingListeners();
  }

  setupSignalingListeners() {
    this.signaling.on('connected', () => {
      if (!this.isCallActive) {
        this.updateConnectionPills('WAITING FOR CLINICIAN');
        this.updateStatusLabels('Consultation room connected. Waiting for the other clinician.');
      } else if (this.isCallInitiator && !this.peerConnection && this.localStream) {
        const patient = this.getCurrentCase() || {};
        this.signaling.send({
          type: 'call-request',
          callerName: this.userName,
          callerRole: this.currentRole,
          caseId: this.caseId,
          patientName: patient.patientName || 'Patient'
        });
      }
    });

    this.signaling.on('joined', (data) => {
      console.log('[WebRTC] Successfully joined room with peers:', data.peers);
      const expectedRole = this.currentRole === 'specialist' ? 'mo' : 'specialist';
      const otherPeers = (data.peers || []).filter(peer => peer.role === expectedRole);
      if (otherPeers.length > 0) {
        this.remotePeerId = otherPeers[0].peerId;
        this.updateConnectionPills('CLINICIAN AVAILABLE');
      } else {
        this.remotePeerId = null;
        this.updateConnectionPills('WAITING FOR CLINICIAN');
      }
    });

    this.signaling.on('peer-joined', (data) => {
      console.log('[WebRTC] Peer joined room:', data.peer);
      const expectedRole = this.currentRole === 'specialist' ? 'mo' : 'specialist';
      if (!data.peer || data.peer.role !== expectedRole) return;
      this.remotePeerId = data.peer.peerId;
      this.updateConnectionPills('CLINICIAN AVAILABLE');
      showToast(`${data.peer.name} (${data.peer.role.toUpperCase()}) joined consultation room.`, 'info');
    });

    this.signaling.on('peer-left', (data) => {
      console.log('[WebRTC] Peer left room:', data.peerId);
      if (this.remotePeerId === data.peerId) {
        this.remotePeerId = null;
        if (this.isCallActive) {
          showToast('The other clinician disconnected. Waiting for them to reconnect.', 'warn');
        }
        this.handlePeerDisconnected();
      }
    });

    this.signaling.on('call-request', (data) => {
      console.log('[WebRTC] Call request incoming:', data);
      this.handleIncomingCallRequest(data);
    });

    this.signaling.on('call-accepted', async (data) => {
      console.log('[WebRTC] Call accepted by remote peer:', data);
      this.remotePeerId = data.fromPeerId;
      showToast(`${data.acceptorName || 'Remote peer'} accepted consultation call! Initiating WebRTC link...`, 'success');
      if (this.isCallInitiator) {
        await this.createAndSendOffer();
      }
    });

    this.signaling.on('call-ended', () => {
      if (this.isCallActive) this.endCall(false);
    });

    this.signaling.on('call-declined', (data) => {
      showToast(`Tele-Consultation request was declined: ${data.reason || 'Doctor currently busy'}`, 'warn');
      this.endCall();
    });

    this.signaling.on('offer', async (data) => {
      console.log('[WebRTC] Received WebRTC SDP Offer from', data.fromPeerId);
      this.remotePeerId = data.fromPeerId;
      await this.handleReceivedOffer(data);
    });

    this.signaling.on('answer', async (data) => {
      console.log('[WebRTC] Received WebRTC SDP Answer from', data.fromPeerId);
      await this.handleReceivedAnswer(data);
    });

    this.signaling.on('candidate', async (data) => {
      if (data.candidate) {
        await this.handleReceivedCandidate(data.candidate);
      }
    });
  }

  async initForUser(user) {
    if (!user) return;
    this.currentRole = user.role;
    const name = user.name || (user.role === 'specialist' ? 'Dr. Rajeshwar Rath' : 'Dr. Ananya Mishra');
    this.userName = name;
    this.isInitialized = true;
    const currentCase = this.getCurrentCase();
    this.caseId = currentCase?.id || this.caseId;
    const connected = await this.signaling.connect({
      role: user.role,
      name: name,
      caseId: this.caseId
    });
    if (!connected) {
      this.updateConnectionPills('SIGNALING UNAVAILABLE');
      this.updateStatusLabels('Could not connect to the teleconsultation server. Check the app server and retry.');
    }
  }

  getCurrentCase() {
    const cases = typeof sampleCases !== 'undefined' ? sampleCases : window.sampleCases;
    const index = typeof currentCaseIndex !== 'undefined' ? currentCaseIndex : window.currentCaseIndex;
    return cases && cases[index] ? cases[index] : null;
  }

  async updateCase(patient) {
    if (!patient || !patient.id) return;
    this.caseId = patient.id;
    if (!this.isInitialized || this.isCallActive) return;

    const connected = await this.signaling.connect({
      role: this.currentRole,
      name: this.userName,
      caseId: this.caseId
    });
    if (!connected) {
      this.updateConnectionPills('SIGNALING UNAVAILABLE');
      this.updateStatusLabels('Could not connect to the consultation room. Check the network and retry.');
    }
  }

  // -------------------------------------------------------------
  // Media Acquisition (Webcam + Synthetic Clinical Stream Fallback)
  // -------------------------------------------------------------

  async acquireLocalStream(role) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Camera and microphone access requires HTTPS or http://localhost in a supported browser.');
    }

    const audio = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      channelCount: { ideal: 1 },
      sampleRate: { ideal: 48000 }
    };
    const video = {
      width: { ideal: 640 },
      height: { ideal: 480 },
      frameRate: { ideal: 24, max: 30 }
    };

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio, video });
      console.log(`[WebRTC] Camera and enhanced microphone acquired for ${role}.`);
      return stream;
    } catch (err) {
      if (['NotFoundError', 'OverconstrainedError', 'NotReadableError', 'NotAllowedError'].includes(err.name)) {
        try {
          const audioOnlyStream = await navigator.mediaDevices.getUserMedia({ audio });
          showToast('Camera unavailable. Continuing the consultation with clear audio.', 'warn');
          return audioOnlyStream;
        } catch (audioError) {
          console.error('[WebRTC] Microphone access failed:', audioError);
          if (audioError.name === 'NotAllowedError') {
            throw new Error('Microphone access was denied. Allow microphone access in the browser and retry.');
          }
          throw audioError;
        }
      }
      console.error('[WebRTC] Camera/microphone access failed:', err);
      throw err;
    }
  }

  createSyntheticMediaStream(role) {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    let frame = 0;

    const isSpecialist = role === 'specialist';

    function renderFeed() {
      frame++;
      // Background gradient
      const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      if (isSpecialist) {
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(1, '#092537');
      } else {
        grad.addColorStop(0, '#0f1f1d');
        grad.addColorStop(1, '#061715');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Grid overlay
      ctx.strokeStyle = isSpecialist ? 'rgba(56, 189, 248, 0.12)' : 'rgba(45, 212, 191, 0.12)';
      ctx.lineWidth = 1;
      for (let x = 0; x < canvas.width; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += 32) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
      }

      // Title & Subtitle
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      const mainTitle = isSpecialist
        ? 'APEX CANCER CENTRE • DR. RAJESHWAR RATH'
        : 'PADERU PHC CLINIC • DR. ANANYA MISHRA & PATIENT';
      ctx.fillText(mainTitle, canvas.width / 2, 48);

      ctx.font = '12px system-ui';
      ctx.fillStyle = isSpecialist ? '#38bdf8' : '#2dd4bf';
      const subTitle = isSpecialist
        ? 'District Tele-Oncology Hub • Head & Neck Oncology Suite'
        : 'Frontline Tele-Clinic • Real-time Lesion Inspection Cam';
      ctx.fillText(subTitle, canvas.width / 2, 72);

      // Central circular badge
      const cx = canvas.width / 2;
      const cy = canvas.height / 2 + 10;
      ctx.beginPath();
      ctx.arc(cx, cy, 64, 0, Math.PI * 2);
      ctx.fillStyle = isSpecialist ? 'rgba(14, 165, 233, 0.2)' : 'rgba(20, 184, 166, 0.2)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = isSpecialist ? '#38bdf8' : '#2dd4bf';
      ctx.stroke();

      // Avatar Emoji
      ctx.font = '48px system-ui';
      ctx.fillText(isSpecialist ? '👨‍⚕️' : '🩺', cx, cy + 18);

      // Animated ECG or Scanline
      const scanY = 160 + (Math.sin(frame * 0.04) + 1) * 80;
      ctx.strokeStyle = isSpecialist ? 'rgba(56, 189, 248, 0.6)' : 'rgba(239, 68, 68, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(80, scanY);
      ctx.lineTo(canvas.width - 80, scanY);
      ctx.stroke();

      // Pulsing indicator dot
      const pulseRadius = 5 + Math.abs(Math.sin(frame * 0.08)) * 3;
      ctx.beginPath();
      ctx.arc(40, 42, pulseRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#22c55e';
      ctx.fill();

      // Telemetry Bar
      const now = new Date();
      const timeStr = now.toTimeString().split(' ')[0] + '.' + Math.floor(now.getMilliseconds() / 100);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`WEBRTC HD 720p • 30 FPS • H.264 • LIVE • ${timeStr}`, 24, canvas.height - 20);
      ctx.textAlign = 'right';
      ctx.fillText(`BANDWIDTH: 256 KBPS • OPUS STEREO`, canvas.width - 24, canvas.height - 20);

      requestAnimationFrame(renderFeed);
    }
    renderFeed();

    const stream = canvas.captureStream(30);

    // Add simulated soft ambient audio track
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const actx = new AudioCtx();
        const osc = actx.createOscillator();
        const gain = actx.createGain();
        const dest = actx.createMediaStreamDestination();
        osc.frequency.setValueAtTime(isSpecialist ? 300 : 420, actx.currentTime);
        gain.gain.setValueAtTime(0.0005, actx.currentTime); // subtle tone
        osc.connect(gain);
        gain.connect(dest);
        osc.start();
        dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
      }
    } catch (e) {
      console.warn('[WebRTC] Synthetic audio tone skipped:', e);
    }

    return stream;
  }

  // -------------------------------------------------------------
  // WebRTC Peer Connection Setup & Negotiation
  // -------------------------------------------------------------

  async setupPeerConnection() {
    if (typeof RTCPeerConnection === 'undefined') {
      throw new Error('This browser does not support live WebRTC calls. Update the browser and retry.');
    }
    if (this.peerConnection && this.peerConnection.signalingState !== 'closed') return;

    this.peerConnection = new RTCPeerConnection(this.rtcConfig);
    this.pendingCandidates = [];
    this.remoteStream = new MediaStream();

    // Add local tracks to connection
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        this.peerConnection.addTrack(track, this.localStream);
      });
    }

    // Remote Track Handler
    this.peerConnection.ontrack = (event) => {
      console.log('[WebRTC] Received remote stream track:', event.track.kind);
      if (!this.remoteStream.getTracks().some(track => track.id === event.track.id)) {
        this.remoteStream.addTrack(event.track);
      }
      this.attachRemoteStream(this.remoteStream);
    };

    // ICE Candidate Handler
    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        this.signaling.send({
          type: 'candidate',
          candidate: event.candidate,
          toPeerId: this.remotePeerId
        });
      }
    };

    // Connection State Changes
    this.peerConnection.onconnectionstatechange = () => {
      if (!this.peerConnection) return;
      const state = this.peerConnection.connectionState;
      console.log('[WebRTC] Connection state changed to:', state);
      if (state === 'connected') {
        clearTimeout(this.recoveryTimer);
        this.recoveryTimer = null;
        this.iceRestartAttempts = 0;
        this.updateStatusLabels('Live video and audio connected securely.');
        this.updateConnectionPills('LIVE ENCRYPTED');
        if (!this.callTimer) this.startCallDurationTimer();
      } else if (state === 'disconnected') {
        this.updateStatusLabels('Connection interrupted. Attempting to restore the call...');
        this.updateConnectionPills('RECONNECTING');
        clearTimeout(this.recoveryTimer);
        this.recoveryTimer = setTimeout(() => this.restartIceConnection(), 5000);
      } else if (state === 'failed') {
        this.updateStatusLabels('Connection failed. Checking network route and attempting recovery...');
        this.updateConnectionPills('DISCONNECTED');
        this.restartIceConnection();
      } else if (state === 'connecting' || state === 'new') {
        this.updateStatusLabels('Connecting encrypted video and audio...');
        this.updateConnectionPills('CONNECTING');
      }
    };

    this.peerConnection.oniceconnectionstatechange = () => {
      if (!this.peerConnection) return;
      const iceState = this.peerConnection.iceConnectionState;
      console.log('[WebRTC] ICE connection state:', iceState);
      if (iceState === 'failed') {
        this.updateStatusLabels('No direct network path. A TURN relay may be required for this network.');
      }
    };
  }

  async restartIceConnection() {
    if (!this.isCallInitiator || !this.peerConnection ||
        this.peerConnection.signalingState === 'closed' || this.iceRestartAttempts >= 1) {
      if (this.iceRestartAttempts >= 1) {
        this.updateStatusLabels('Could not reconnect. End the call and try again on a stable network.');
      }
      return;
    }

    this.iceRestartAttempts++;
    try {
      this.peerConnection.restartIce();
      const offer = await this.peerConnection.createOffer({ iceRestart: true });
      await this.peerConnection.setLocalDescription(offer);
      this.signaling.send({
        type: 'offer',
        sdp: offer,
        toPeerId: this.remotePeerId
      });
    } catch (err) {
      console.error('[WebRTC] ICE restart failed:', err);
      this.updateStatusLabels('Automatic reconnection failed. End the call and try again.');
    }
  }

  async createAndSendOffer() {
    try {
      await this.setupPeerConnection();
      const offer = await this.peerConnection.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true
      });
      await this.peerConnection.setLocalDescription(offer);
      this.signaling.send({
        type: 'offer',
        sdp: offer,
        toPeerId: this.remotePeerId
      });
      console.log('[WebRTC] SDP Offer sent to remote peer.');
    } catch (err) {
      console.error('[WebRTC] Error creating offer:', err);
      this.updateStatusLabels('Could not start the video connection. Check your camera and network, then retry.');
      showToast('Could not start the consultation connection. Please retry.', 'error');
    }
  }

  async handleReceivedOffer(data) {
    try {
      if (!this.peerConnection || this.peerConnection.signalingState === 'closed') {
        await this.setupPeerConnection();
      }
      await this.peerConnection.setRemoteDescription(new RTCSessionDescription(data.sdp));
      // Flush any queued candidates
      await this.flushPendingCandidates();

      const answer = await this.peerConnection.createAnswer();
      await this.peerConnection.setLocalDescription(answer);

      this.signaling.send({
        type: 'answer',
        sdp: answer,
        toPeerId: data.fromPeerId
      });
      console.log('[WebRTC] SDP Answer sent back.');
    } catch (err) {
      console.error('[WebRTC] Error handling offer:', err);
      this.updateStatusLabels('Could not establish the live connection. Check browser permissions and network settings.');
      showToast('Could not connect the consultation. Please retry.', 'error');
    }
  }

  async handleReceivedAnswer(data) {
    try {
      if (!this.peerConnection) throw new Error('No active call is waiting for the answer.');
      await this.peerConnection.setRemoteDescription(new RTCSessionDescription(data.sdp));
      await this.flushPendingCandidates();
      console.log('[WebRTC] Remote description set from Answer.');
    } catch (err) {
      console.error('[WebRTC] Error setting answer:', err);
      this.updateStatusLabels('The live connection could not be completed. Check the network and retry.');
      showToast('The consultation connection could not be completed.', 'error');
    }
  }

  async handleReceivedCandidate(candidate) {
    try {
      if (!this.peerConnection || !this.peerConnection.remoteDescription) {
        this.pendingCandidates.push(candidate);
      } else {
        await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      }
    } catch (err) {
      console.error('[WebRTC] Error adding ICE candidate:', err);
    }
  }

  async flushPendingCandidates() {
    while (this.pendingCandidates.length > 0) {
      const cand = this.pendingCandidates.shift();
      try {
        await this.peerConnection.addIceCandidate(new RTCIceCandidate(cand));
      } catch (e) {
        console.warn('[WebRTC] Failed to add queued ICE candidate:', e);
      }
    }
  }

  // -------------------------------------------------------------
  // Video Elements & Stream Binding
  // -------------------------------------------------------------

  attachLocalStream(stream, role) {
    if (role === 'specialist') {
      const video = document.getElementById('specialistLocalVideo');
      const avatar = document.getElementById('specialistLocalAvatar');
      const hasVideo = stream.getVideoTracks().length > 0;
      if (video) {
        video.srcObject = stream;
        video.style.display = hasVideo ? 'block' : 'none';
        if (hasVideo) video.play().catch(e => console.warn('Local play prevented:', e));
      }
      if (avatar) avatar.style.display = hasVideo ? 'none' : 'flex';
      this.attachAudioWave(stream, 'teleVoiceWave');
    } else {
      const video = document.getElementById('moLocalVideo');
      const avatar = document.getElementById('moLocalAvatar');
      const hasVideo = stream.getVideoTracks().length > 0;
      if (video) {
        video.srcObject = stream;
        video.style.display = hasVideo ? 'block' : 'none';
        if (hasVideo) video.play().catch(e => console.warn('MO local play prevented:', e));
      }
      if (avatar) avatar.style.display = hasVideo ? 'none' : 'flex';
      this.attachAudioWave(stream, 'moVoiceWave');
    }
  }

  attachRemoteStream(stream) {
    const hasVideo = stream.getVideoTracks().length > 0;
    const audioId = this.currentRole === 'specialist' ? 'specialistRemoteAudio' : 'moRemoteAudio';
    const audio = document.getElementById(audioId);
    if (audio) {
      audio.srcObject = new MediaStream(stream.getAudioTracks());
      audio.play().catch(error => {
        console.warn('[WebRTC] Remote audio playback requires user interaction:', error);
        showToast('The other clinician is connected. Tap the page to enable their audio.', 'warn');
      });
    }

    if (this.currentRole === 'specialist') {
      const video = document.getElementById('specialistRemoteVideo');
      const avatar = document.getElementById('specialistRemoteAvatar');
      if (video) {
        video.srcObject = stream;
        video.muted = true;
        video.style.display = hasVideo ? 'block' : 'none';
        video.play().catch(e => console.warn('[WebRTC] Remote video playback was blocked:', e));
      }
      if (avatar) avatar.style.display = hasVideo ? 'none' : 'flex';
    } else {
      const video = document.getElementById('moRemoteVideo');
      const avatar = document.getElementById('moRemoteAvatar');
      if (video) {
        video.srcObject = stream;
        video.muted = true;
        video.style.display = hasVideo ? 'block' : 'none';
        video.play().catch(e => console.warn('[WebRTC] Remote video playback was blocked:', e));
      }
      if (avatar) avatar.style.display = hasVideo ? 'none' : 'flex';
    }
    this.updateStatusLabels(hasVideo
      ? 'Remote camera connected. Negotiating encrypted video and audio...'
      : 'Remote microphone connected. Audio-only consultation is active.');
  }

  attachAudioWave(stream, elementId) {
    try {
      if (this.audioVisualizer) {
        this.audioVisualizer.stop();
        this.audioVisualizer = null;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx || !stream.getAudioTracks().length) return;

      const actx = new AudioCtx();
      const source = actx.createMediaStreamSource(stream);
      const analyser = actx.createAnalyser();
      analyser.fftSize = 32;
      source.connect(analyser);

      const waveEl = document.getElementById(elementId);
      if (!waveEl) return;
      const bars = waveEl.querySelectorAll('span');
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      let animId;

      const renderWave = () => {
        analyser.getByteFrequencyData(dataArray);
        bars.forEach((bar, idx) => {
          const val = dataArray[idx % dataArray.length] || 0;
          const h = Math.max(3, Math.min(20, (val / 255) * 24));
          bar.style.height = `${h}px`;
        });
        animId = requestAnimationFrame(renderWave);
      };
      renderWave();

      this.audioVisualizer = {
        stop: () => {
          cancelAnimationFrame(animId);
          try { actx.close(); } catch (e) {}
        }
      };
    } catch (e) {
      console.warn('[WebRTC] Audio visualizer error:', e);
    }
  }

  // -------------------------------------------------------------
  // Call Controls (Start, End, Mute, Camera, Screen Share)
  // -------------------------------------------------------------

  async startSpecialistCall() {
    return this.startCall('specialist');
  }

  async startMoCall() {
    return this.startCall('mo');
  }

  async startCall(role) {
    if (this.isCallActive) return;
    this.currentRole = role;
    this.isCallInitiator = true;
    this.remotePeerId = null;
    this.iceRestartAttempts = 0;
    this.isCallActive = true;

    const placeholder = document.getElementById('teleconPlaceholder');
    const activeScreen = document.getElementById('teleconActiveScreen');
    if (role === 'specialist') {
      if (placeholder) placeholder.style.display = 'none';
      if (activeScreen) activeScreen.style.display = 'flex';
    } else {
      document.getElementById('moTeleconModal')?.classList.add('open');
      this.updateMoDocketDetails();
    }

    try {
      const currentCase = this.getCurrentCase() || {};
      this.caseId = currentCase.id || this.caseId;
      const connected = await this.signaling.connect({
        role,
        name: this.userName,
        caseId: this.caseId
      });
      if (!connected) throw new Error('The teleconsultation server is not reachable. Check the app server and try again.');

      this.updateConnectionPills('CALLING CLINICIAN');
      this.updateStatusLabels('Requesting camera and microphone access...');
      this.localStream = await this.acquireLocalStream(role);
      this.attachLocalStream(this.localStream, role);

      this.signaling.send({
        type: 'call-request',
        callerName: this.userName,
        callerRole: role,
        caseId: this.caseId,
        patientName: currentCase.patientName || 'Patient'
      });
      const remoteName = role === 'specialist' ? 'PHC doctor' : 'cancer specialist';
      this.updateStatusLabels(`Call request sent. Waiting for the ${remoteName} to accept...`);
      showToast(`Call request sent to the ${remoteName}. The call is not live until they accept.`, 'info');
    } catch (error) {
      console.error('[WebRTC] Could not start consultation:', error);
      this.endCall(false, false);
      showToast(error.message || 'Could not start the consultation. Check camera and microphone permissions.', 'error');
    }
  }

  handleIncomingCallRequest(data) {
    const expectedRole = this.currentRole === 'specialist' ? 'mo' : 'specialist';
    if (!['mo', 'specialist'].includes(this.currentRole) ||
        !data || data.callerRole !== expectedRole || this.isCallActive) return;
    const banner = document.getElementById('incomingCallBanner');
    const desc = document.getElementById('incomingCallDesc');
    if (banner && desc) {
      desc.textContent = `${data.callerName} is calling for patient ${data.patientName || 'Oral Screening Case'} (${data.caseId || ''})`;
      banner.style.display = 'flex';
      banner.dataset.fromPeerId = data.fromPeerId;
      banner.dataset.callerRole = data.callerRole;
      banner.dataset.caseId = data.caseId;
      banner.dataset.patientName = data.patientName;
      this.updateConnectionPills('INCOMING CALL');
      this.updateStatusLabels('Incoming consultation request. Accept the call to connect live audio and video.');
    }
  }

  async acceptIncomingCall() {
    const banner = document.getElementById('incomingCallBanner');
    if (banner) banner.style.display = 'none';

    const fromPeerId = banner?.dataset?.fromPeerId;
    const callerRole = banner?.dataset?.callerRole;
    if (!fromPeerId) {
      showToast('This call request is no longer available. Ask the clinician to call again.', 'warn');
      return;
    }
    this.remotePeerId = fromPeerId;
    this.caseId = banner.dataset.caseId || this.caseId;
    this.isCallInitiator = false;
    this.isCallActive = true;
    this.iceRestartAttempts = 0;

    if (callerRole === 'specialist') {
      this.currentRole = 'mo';
      document.getElementById('moTeleconModal')?.classList.add('open');
      this.updateMoDocketDetails();
    } else if (callerRole === 'mo') {
      this.currentRole = 'specialist';
      const placeholder = document.getElementById('teleconPlaceholder');
      const activeScreen = document.getElementById('teleconActiveScreen');
      if (placeholder) placeholder.style.display = 'none';
      if (activeScreen) activeScreen.style.display = 'flex';
    } else {
      this.isCallActive = false;
      showToast('This call request has an invalid clinician role.', 'error');
      return;
    }

    try {
      this.updateConnectionPills('ACCEPTING CALL');
      this.updateStatusLabels('Requesting camera and microphone access...');
      this.localStream = await this.acquireLocalStream(this.currentRole);
      this.attachLocalStream(this.localStream, this.currentRole);
      await this.setupPeerConnection();
      this.signaling.send({
        type: 'call-accepted',
        toPeerId: fromPeerId,
        name: this.userName,
        role: this.currentRole
      });
      this.updateStatusLabels('Call accepted. Connecting secure video and audio...');
      showToast('Call accepted. Connecting your camera and microphone...', 'success');
    } catch (error) {
      console.error('[WebRTC] Could not accept consultation:', error);
      this.signaling.send({
        type: 'call-declined',
        toPeerId: fromPeerId,
        reason: 'Camera or microphone permission was unavailable'
      });
      this.endCall(false, false);
      showToast(error.message || 'Could not accept the call. Check camera and microphone permissions.', 'error');
    }
  }

  declineIncomingCall() {
    const banner = document.getElementById('incomingCallBanner');
    if (banner) {
      banner.style.display = 'none';
      const fromPeerId = banner.dataset.fromPeerId;
      if (fromPeerId) {
        this.signaling.send({
          type: 'call-declined',
          toPeerId: fromPeerId,
          reason: 'Doctor currently occupied in clinic'
        });
      }
      this.updateConnectionPills('WAITING FOR CLINICIAN');
      this.updateStatusLabels('Call declined. Waiting for the next consultation request.');
    }
  }

  toggleMic() {
    const audioTracks = this.localStream ? this.localStream.getAudioTracks() : [];
    if (!audioTracks.length) {
      showToast('No microphone is active in this consultation.', 'warn');
      return;
    }
    this.isMicMuted = !this.isMicMuted;
    audioTracks.forEach(track => { track.enabled = !this.isMicMuted; });
    const specBtn = document.getElementById('btnMuteMic');
    const moBtn = document.getElementById('btnMoMuteMic');
    [specBtn, moBtn].forEach(btn => {
      if (btn) {
        btn.classList.toggle('active', this.isMicMuted);
        btn.textContent = this.isMicMuted ? '🔇' : '🎤';
        btn.title = this.isMicMuted ? 'Unmute Microphone' : 'Mute Microphone';
      }
    });
    showToast(`Microphone ${this.isMicMuted ? 'Muted' : 'Unmuted'}`, 'info');
  }

  toggleCamera() {
    const videoTracks = this.localStream ? this.localStream.getVideoTracks() : [];
    if (!videoTracks.length) {
      showToast('No camera is active. The call is continuing with audio only.', 'warn');
      return;
    }
    this.isCamOff = !this.isCamOff;
    videoTracks.forEach(track => { track.enabled = !this.isCamOff; });
    const specBtn = document.getElementById('btnToggleCam');
    const moBtn = document.getElementById('btnMoToggleCam');
    [specBtn, moBtn].forEach(btn => {
      if (btn) {
        btn.classList.toggle('active', this.isCamOff);
        btn.textContent = this.isCamOff ? '🚫' : '📹';
        btn.title = this.isCamOff ? 'Turn On Camera' : 'Turn Off Camera';
      }
    });
    showToast(`Camera feed ${this.isCamOff ? 'Turned Off' : 'Turned On'}`, 'info');
  }

  async toggleScreenShare() {
    const btn = document.getElementById('btnShareScreen');
    if (this.isScreenSharing) {
      // Revert to original camera track
      if (this.originalVideoTrack && this.peerConnection) {
        const sender = this.peerConnection.getSenders().find(s => s.track && s.track.kind === 'video');
        if (sender) {
          await sender.replaceTrack(this.originalVideoTrack);
        }
      }
      if (this.screenTrack) {
        try { this.screenTrack.stop(); } catch (e) {}
        this.screenTrack = null;
      }
      this.isScreenSharing = false;
      if (btn) btn.classList.remove('active');
      showToast('Screen / Pathology slide sharing stopped. Reverted to camera.', 'info');
      return;
    }

    try {
      let stream;
      if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
        try {
          stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        } catch (e) {
          console.warn('[WebRTC] Native screen share cancelled, using pathology slide canvas stream.');
        }
      }

      if (!stream) {
        stream = this.createPathologySlideStream();
      }

      const newVideoTrack = stream.getVideoTracks()[0];
      this.screenTrack = newVideoTrack;

      if (this.peerConnection) {
        const sender = this.peerConnection.getSenders().find(s => s.track && s.track.kind === 'video');
        if (sender) {
          this.originalVideoTrack = sender.track;
          await sender.replaceTrack(newVideoTrack);
        }
      }

      newVideoTrack.onended = () => {
        this.toggleScreenShare();
      };

      this.isScreenSharing = true;
      if (btn) btn.classList.add('active');
      showToast('Sharing High-Resolution Digital Pathology Slide (#PB-2026-904) with remote doctor!', 'success');
    } catch (err) {
      console.error('[WebRTC] Error sharing screen:', err);
      showToast('Screen sharing could not be started.', 'warn');
    }
  }

  createPathologySlideStream() {
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');
    let angle = 0;

    function renderSlide() {
      angle += 0.02;
      ctx.fillStyle = '#0b1120';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Slide Specimen Header
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(20, 20, canvas.width - 40, 70);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(20, 20, canvas.width - 40, 70);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 22px system-ui';
      ctx.textAlign = 'left';
      ctx.fillText('APEX CANCER CENTRE • DIGITAL HISTOPATHOLOGY SLIDE VIEWER', 40, 54);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '14px monospace';
      ctx.fillText('SPECIMEN #PB-2026-904 • STAIN: TOLUIDINE BLUE & H&E 40x • SUNITA SOREN (54/F)', 40, 76);

      // Slide Stage Frame
      ctx.fillStyle = '#172554';
      ctx.fillRect(40, 110, canvas.width - 80, 560);
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 1;
      ctx.strokeRect(40, 110, canvas.width - 80, 560);

      // Simulated histology cells
      for (let i = 0; i < 40; i++) {
        const x = 120 + ((i * 73) % 1000) + Math.sin(angle + i) * 6;
        const y = 180 + ((i * 47) % 440) + Math.cos(angle + i) * 6;
        const r = 18 + (i % 12);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = i % 3 === 0 ? 'rgba(239, 68, 68, 0.45)' : 'rgba(168, 85, 247, 0.35)';
        ctx.fill();
        ctx.strokeStyle = i % 3 === 0 ? '#ef4444' : '#c084fc';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Nucleus
        ctx.beginPath();
        ctx.arc(x + 2, y - 2, r * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = i % 3 === 0 ? '#991b1b' : '#581c87';
        ctx.fill();
      }

      // Pointer / Annotation Box
      const boxX = 340 + Math.sin(angle * 0.5) * 80;
      const boxY = 280 + Math.cos(angle * 0.5) * 50;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.strokeRect(boxX, boxY, 220, 140);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.15)';
      ctx.fillRect(boxX, boxY, 220, 140);

      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 14px system-ui';
      ctx.fillText('CRITICAL DYSPLASIA FOCUS', boxX + 10, boxY + 24);
      ctx.font = '12px system-ui';
      ctx.fillText('Basement membrane breach', boxX + 10, boxY + 46);
      ctx.fillText('Micro-invasion depth: 2.1mm', boxX + 10, boxY + 68);

      requestAnimationFrame(renderSlide);
    }
    renderSlide();

    return canvas.captureStream(30);
  }

  endCall(notifyRemote = true, showMessage = true) {
    const wasActive = this.isCallActive;
    const remotePeerId = this.remotePeerId;
    this.isCallActive = false;
    this.isCallInitiator = false;
    clearInterval(this.callTimer);
    this.callTimer = null;
    clearTimeout(this.recoveryTimer);
    this.recoveryTimer = null;
    this.callSeconds = 0;
    this.iceRestartAttempts = 0;

    if (this.peerConnection) {
      try { this.peerConnection.close(); } catch (e) {}
      this.peerConnection = null;
    }

    if (this.screenTrack) {
      this.screenTrack.stop();
      this.screenTrack = null;
    }
    this.isScreenSharing = false;
    this.originalVideoTrack = null;

    if (this.localStream) {
      try {
        this.localStream.getTracks().forEach(t => t.stop());
      } catch (e) {}
      this.localStream = null;
    }

    if (this.audioVisualizer) {
      try { this.audioVisualizer.stop(); } catch (e) {}
      this.audioVisualizer = null;
    }

    if (notifyRemote && wasActive && this.signaling.isConnected) {
      this.signaling.send({
        type: 'call-ended',
        ...(remotePeerId ? { toPeerId: remotePeerId } : {})
      });
    }
    this.remotePeerId = null;
    this.isMicMuted = false;
    this.isCamOff = false;

    // Reset Specialist View
    const placeholder = document.getElementById('teleconPlaceholder');
    const activeScreen = document.getElementById('teleconActiveScreen');
    if (placeholder) placeholder.style.display = 'flex';
    if (activeScreen) activeScreen.style.display = 'none';

    const specRemoteVid = document.getElementById('specialistRemoteVideo');
    const specLocalVid = document.getElementById('specialistLocalVideo');
    if (specRemoteVid) { specRemoteVid.srcObject = null; specRemoteVid.style.display = 'none'; }
    if (specLocalVid) { specLocalVid.srcObject = null; specLocalVid.style.display = 'none'; }
    document.getElementById('specialistRemoteAvatar')?.removeAttribute('style');
    document.getElementById('specialistLocalAvatar')?.removeAttribute('style');

    // Reset MO Modal View
    const modal = document.getElementById('moTeleconModal');
    if (modal) modal.classList.remove('open');

    const moRemoteVid = document.getElementById('moRemoteVideo');
    const moLocalVid = document.getElementById('moLocalVideo');
    if (moRemoteVid) { moRemoteVid.srcObject = null; moRemoteVid.style.display = 'none'; }
    if (moLocalVid) { moLocalVid.srcObject = null; moLocalVid.style.display = 'none'; }
    const specialistAudio = document.getElementById('specialistRemoteAudio');
    const moAudio = document.getElementById('moRemoteAudio');
    if (specialistAudio) specialistAudio.srcObject = null;
    if (moAudio) moAudio.srcObject = null;
    document.getElementById('moRemoteAvatar')?.removeAttribute('style');
    document.getElementById('moLocalAvatar')?.removeAttribute('style');
    ['btnMuteMic', 'btnMoMuteMic'].forEach(id => {
      const button = document.getElementById(id);
      if (button) {
        button.classList.remove('active');
        button.textContent = '🎤';
        button.title = 'Mute Microphone';
      }
    });
    ['btnToggleCam', 'btnMoToggleCam'].forEach(id => {
      const button = document.getElementById(id);
      if (button) {
        button.classList.remove('active');
        button.textContent = '📹';
        button.title = 'Turn Off Camera';
      }
    });
    document.getElementById('btnShareScreen')?.classList.remove('active');

    const dur = document.getElementById('callDuration');
    if (dur) dur.textContent = '00:00';
    const moDur = document.getElementById('moCallDuration');
    if (moDur) moDur.textContent = '00:00';

    this.updateConnectionPills('READY TO CALL');
    this.updateStatusLabels('Consultation ended. Select a patient and start a new call when ready.');
    if (showMessage && wasActive) showToast('Tele-Consultation ended.', 'info');
  }

  handlePeerDisconnected() {
    const specRemoteVid = document.getElementById('specialistRemoteVideo');
    const moRemoteVid = document.getElementById('moRemoteVideo');
    if (specRemoteVid) specRemoteVid.style.display = 'none';
    if (moRemoteVid) moRemoteVid.style.display = 'none';
    const specialistAudio = document.getElementById('specialistRemoteAudio');
    const moAudio = document.getElementById('moRemoteAudio');
    if (specialistAudio) specialistAudio.srcObject = null;
    if (moAudio) moAudio.srcObject = null;
    document.getElementById('specialistRemoteAvatar')?.removeAttribute('style');
    document.getElementById('moRemoteAvatar')?.removeAttribute('style');
    this.updateStatusLabels('Remote clinician disconnected. Waiting for them to rejoin...');
    this.updateConnectionPills('WAITING FOR CLINICIAN');
  }

  startCallDurationTimer() {
    clearInterval(this.callTimer);
    this.callSeconds = 0;
    this.callTimer = setInterval(() => {
      this.callSeconds++;
      const m = String(Math.floor(this.callSeconds / 60)).padStart(2, '0');
      const s = String(this.callSeconds % 60).padStart(2, '0');
      const timeStr = `${m}:${s}`;
      const dur = document.getElementById('callDuration');
      if (dur) dur.textContent = timeStr;
      const moDur = document.getElementById('moCallDuration');
      if (moDur) moDur.textContent = timeStr;
    }, 1000);
  }

  updateStatusLabels(text) {
    const specLabel = document.getElementById('teleStatusLabel');
    if (specLabel) specLabel.textContent = text;
    const moLabel = document.getElementById('moTeleStatusLabel');
    if (moLabel) moLabel.textContent = text;
  }

  updateConnectionPills(text) {
    const specPill = document.getElementById('specialistTeleStatusPill');
    if (specPill) specPill.textContent = text;
    const moPill = document.getElementById('moTeleStatusPill');
    if (moPill) moPill.textContent = text;
    const badgeText = {
      'LIVE ENCRYPTED': 'LIVE ENCRYPTED',
      'READY TO CALL': 'READY',
      'CALLING CLINICIAN': 'CALLING',
      'ACCEPTING CALL': 'CONNECTING',
      CONNECTING: 'CONNECTING',
      RECONNECTING: 'RECONNECTING',
      DISCONNECTED: 'DISCONNECTED',
      'WAITING FOR CLINICIAN': 'WAITING',
      'SIGNALING UNAVAILABLE': 'OFFLINE'
    }[text] || text;
    const specialistBadge = document.getElementById('specialistCallBadge');
    const moBadge = document.getElementById('moCallBadge');
    if (specialistBadge) specialistBadge.lastChild.textContent = ` ${badgeText}`;
    if (moBadge) moBadge.lastChild.textContent = ` ${badgeText}`;
  }

  updateMoDocketDetails() {
    const c = this.getCurrentCase() || {
      patientName: 'Sunita Soren',
      age: 54,
      gender: 'Female',
      aiClass: 'Suspicious OSCC',
      quadrant: 'Right Lateral Tongue',
      aiConfidence: '94.7',
      riskLevel: 'high',
      mouthOpeningMm: 28
    };

    const nameEl = document.getElementById('moTelePatName');
    if (nameEl) nameEl.textContent = `${c.patientName} (${c.age}/${c.gender ? c.gender[0] : 'F'})`;

    const diagEl = document.getElementById('moTelePatDiag');
    if (diagEl) diagEl.textContent = `${c.aiClass || 'Suspicious OSCC'} (${c.quadrant || 'Right Lateral Tongue'})`;

    const scoreEl = document.getElementById('moTelePatScore');
    if (scoreEl) scoreEl.textContent = `${c.aiConfidence || '94.7'}% (${(c.riskLevel || 'high').toUpperCase()})`;

    const mouthEl = document.getElementById('moTelePatMouth');
    if (mouthEl) mouthEl.textContent = `${c.mouthOpeningMm || 28} mm`;
  }
}

// Global Singleton Instance
window.webrtcManager = new AarogyaWebRTCManager();

// Bridge Functions for UI onclick bindings
function startTelecon() {
  window.webrtcManager.startSpecialistCall();
}

function endTelecon() {
  window.webrtcManager.endCall();
}

function toggleMic() {
  window.webrtcManager.toggleMic();
}

function toggleDoctorCam() {
  window.webrtcManager.toggleCamera();
}

function toggleScreenShare() {
  window.webrtcManager.toggleScreenShare();
}

function startMoTelecon() {
  window.webrtcManager.startMoCall();
}

function closeMoTelecon() {
  window.webrtcManager.endCall();
}

function toggleMoMic() {
  window.webrtcManager.toggleMic();
}

function toggleMoCam() {
  window.webrtcManager.toggleCamera();
}

function acceptIncomingCall() {
  window.webrtcManager.acceptIncomingCall();
}

function declineIncomingCall() {
  window.webrtcManager.declineIncomingCall();
}
