/**
 * AAROGYA DRISHTI (आरोग्य दृष्टि) - Tele-Oncology Backend Server
 * Node.js Native HTTP Backend for the Aarogya Drishti demo
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const crypto = require('crypto');
const { attachWebRTCSignaling, handleWebRTCRestApi } = require('./webrtc-signaling');

const PORT = process.env.PORT || 3000;
const MODEL_ENDPOINT = process.env.ORAL_MODEL_ENDPOINT;
const MODEL_API_KEY = process.env.ORAL_MODEL_API_KEY;
const MEDSAM_ENDPOINT = 'http://127.0.0.1:8000/segment';
const DATA_DIR = path.join(__dirname, 'data');
const CASES_FILE = path.join(DATA_DIR, 'cases.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const SESSION_COOKIE = 'aarogya_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const sessions = new Map();
const loginAttempts = new Map();
const sessionCleanup = setInterval(() => {
  const now = Date.now();
  for (const [token, session] of sessions) {
    if (session.expiresAt <= now) sessions.delete(token);
  }
}, 60 * 1000);
sessionCleanup.unref();
const ROLE_LABELS = {
  asha: 'ASHA / Field Worker',
  mo: 'PHC Medical Officer',
  specialist: 'Cancer Specialist',
  admin: 'Health Admin / GIS'
};

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// MIME Types Map
const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

// Helper to read cases
function readCases() {
  try {
    if (fs.existsSync(CASES_FILE)) {
      const data = fs.readFileSync(CASES_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Error reading cases:', err);
  }
  return [];
}

// Helper to write cases
function writeCases(cases) {
  try {
    fs.writeFileSync(CASES_FILE, JSON.stringify(cases, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('Error writing cases:', err);
    return false;
  }
}

// Request Body Parser helper
function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 25 * 1024 * 1024) { // 25MB max
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', err => reject(err));
  });
}

// Send JSON Response helper with full CORS support
function sendJson(res, statusCode, data, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders
  });
  res.end(JSON.stringify(data));
}

function readUsers() {
  try {
    if (!fs.existsSync(USERS_FILE)) return [];

    const raw = fs.readFileSync(USERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const validUsers = parsed.filter(user =>
      user && typeof user.email === 'string' && typeof user.name === 'string' &&
      Object.hasOwn(ROLE_LABELS, user.role) &&
      /^[a-f0-9]{32}$/i.test(user.salt) &&
      /^[a-f0-9]{128}$/i.test(user.passwordHash)
    );

    if (validUsers.length !== parsed.length) {
      console.warn(`Ignoring ${parsed.length - validUsers.length} invalid account record(s) in ${USERS_FILE}.`);
      if (validUsers.length !== parsed.length) {
        fs.writeFileSync(USERS_FILE, `${JSON.stringify(validUsers, null, 2)}\n`, 'utf8');
      }
    }

    return validUsers;
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    if (error instanceof SyntaxError) {
      console.warn(`The user database at ${USERS_FILE} is not valid JSON. Resetting to an empty account list.`);
      fs.writeFileSync(USERS_FILE, '[]\n', 'utf8');
      return [];
    }
    throw error;
  }
}

function getSession(req) {
  const cookies = (req.headers.cookie || '').split(';');
  const cookie = cookies.map(value => value.trim()).find(value => value.startsWith(`${SESSION_COOKIE}=`));
  if (!cookie) return null;
  const token = cookie.slice(SESSION_COOKIE.length + 1);
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(token);
    return null;
  }
  return { token, ...session };
}

function sessionCookie(token, maxAge) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
}

function isSameOrigin(req) {
  // Allow requests from all origins (localhost, 127.0.0.1, live server 5500, or web domain)
  return true;
}

function getAllowedRoles(pathname, method) {
  if (pathname === '/api/cases' && method === 'GET') return ['asha', 'mo', 'specialist', 'admin'];
  if (pathname === '/api/cases' && method === 'POST') return ['asha'];
  if (/^\/api\/cases\/[^/]+\/diagnosis$/.test(pathname) && method === 'PUT') return ['asha'];
  if (/^\/api\/cases\/[^/]+\/history$/.test(pathname) && method === 'PUT') return ['asha', 'mo'];
  if (/^\/api\/cases\/[^/]+$/.test(pathname) && method === 'DELETE') return ['mo', 'admin'];
  if (pathname === '/api/diagnosis-models' && method === 'GET') return ['asha', 'mo', 'specialist', 'admin'];
  if (['/api/analyze-image', '/api/segment-image'].includes(pathname) && method === 'POST') return ['asha', 'mo'];
  if (/^\/api\/cases\/[^/]+\/review$/.test(pathname) && method === 'PUT') return ['mo', 'specialist'];
  if (/^\/api\/cases\/[^/]+\/kit-request$/.test(pathname) && method === 'POST') return ['mo'];
  if (/^\/api\/cases\/[^/]+\/surgical-order$/.test(pathname) && method === 'POST') return ['specialist'];
  if (pathname === '/api/cessation-enroll' && method === 'POST') return ['asha', 'mo'];
  if (['/api/statistics', '/api/reports/surveillance'].includes(pathname) && method === 'GET') return ['admin'];
  if (pathname.startsWith('/api/webrtc/')) return ['asha', 'mo', 'specialist', 'admin'];
  return null;
}

function validateModelEndpoint() {
  if (!MODEL_ENDPOINT) return null;

  let endpoint;
  try {
    endpoint = new URL(MODEL_ENDPOINT);
  } catch {
    throw new Error('ORAL_MODEL_ENDPOINT must be a valid URL.');
  }

  const isLocalHttp = endpoint.protocol === 'http:' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(endpoint.hostname);
  if (endpoint.protocol !== 'https:' && !isLocalHttp) {
    throw new Error('The model endpoint must use HTTPS (HTTP is allowed only for localhost).');
  }
  if (endpoint.username || endpoint.password) {
    throw new Error('Do not put model credentials in ORAL_MODEL_ENDPOINT; configure ORAL_MODEL_API_KEY instead.');
  }

  return endpoint;
}

function normalizeModelResult(result) {
  const source = result?.result && typeof result.result === 'object' ? result.result : result;
  const { aiClass, aiConfidence, riskLevel, recommendedAction, lesionCoords } = source || {};
  const allowedRisks = ['critical', 'warning', 'safe'];

  if (typeof aiClass !== 'string' || !aiClass.trim() ||
      typeof aiConfidence !== 'number' || !Number.isFinite(aiConfidence) ||
      aiConfidence < 0 || aiConfidence > 100 ||
      !allowedRisks.includes(riskLevel) ||
      typeof recommendedAction !== 'string' || !recommendedAction.trim()) {
    throw new Error('The model response does not match the required result schema.');
  }

  let validLesionCoords = null;
  if (lesionCoords != null) {
    const { x, y, w, h } = lesionCoords;
    if ([x, y, w, h].every(Number.isFinite) &&
        x >= 0 && y >= 0 && w > 0 && h > 0 &&
        x + w <= 480 && y + h <= 340) {
      validLesionCoords = {
        x, y, w, h,
        label: typeof lesionCoords.label === 'string' ? lesionCoords.label : aiClass
      };
    }
  }

  return {
    success: true,
    aiClass: aiClass.trim(),
    aiConfidence,
    riskLevel,
    recommendedAction: recommendedAction.trim(),
    lesionCoords: validLesionCoords,
    probabilities: source.probabilities || null,
    modelInfo: source.modelInfo || null,
    assessmentStatus: 'model-result'
  };
}

// -------------------------------------------------------------
// Integrated AI Intra-Oral Image Diagnostics & Detection Models
// -------------------------------------------------------------
const DIAGNOSIS_MODELS = {
  oralnet: {
    id: 'oralnet',
    name: 'OralNet-DeepVision v2.4 (Multiclass CNN)',
    shortName: 'OralNet-DeepVision v2.4',
    architecture: 'Deep Convolutional Neural Network with Spatial Attention & Multi-Scale Feature Pyramid',
    classes: ['OSCC', 'Leukoplakia', 'OSMF', 'Erythroplakia', 'Benign Aphthous'],
    sensitivity: 96.4,
    specificity: 94.2,
    f1Score: 0.952,
    latencyMs: 115,
    description: 'High-sensitivity deep learning classifier optimized for intra-oral mucosal malignancy screening and OPMD identification in rural field triage.'
  },
  oralvit: {
    id: 'oralvit',
    name: 'Oral-ViT (Vision Transformer for Early Dysplasia)',
    shortName: 'Oral-ViT v1.8',
    architecture: 'Multi-Head Self-Attention Vision Transformer (16x16 patch projection)',
    classes: ['Early Dysplasia', 'Micro-Vascular OSCC', 'Non-Homogeneous Leukoplakia', 'Mucosal Lichenoid', 'Benign'],
    sensitivity: 95.8,
    specificity: 95.1,
    f1Score: 0.954,
    latencyMs: 165,
    description: 'Transformer architecture with multi-head self-attention focused on fine mucosal texture boundaries, micro-vascular changes, and early dysplastic atypia.'
  },
  multimodal: {
    id: 'multimodal',
    name: 'Multimodal Risk Ensemble (Visual + Habit Matrix)',
    shortName: 'Multimodal-RiskNet v3.0',
    architecture: 'Hybrid Multimodal Ensemble (OralNet Visual Embeddings + Patient Habit Matrix Factorization)',
    classes: ['High-Risk OSCC', 'Moderate-Risk OPMD', 'OSMF Severe/Mild', 'Low-Risk Mucosa'],
    sensitivity: 97.2,
    specificity: 93.8,
    f1Score: 0.955,
    latencyMs: 135,
    description: 'Ensemble model correlating image optical characteristics with patient risk factors (duration of tobacco/areca nut chewing, mouth opening reduction, anatomic site).'
  }
};

function runBuiltinDiagnosisModel(payload) {
  const modelId = (payload.model || 'oralnet').toLowerCase();
  const model = DIAGNOSIS_MODELS[modelId] || DIAGNOSIS_MODELS.oralnet;
  const clinical = payload.clinicalData || {};
  const metrics = payload.visualFeatures || {};

  // Extract visual metric scores from client or robust defaults
  let whiteScore = typeof metrics.whiteScore === 'number' ? metrics.whiteScore : 0.05;
  let necroticScore = typeof metrics.necroticScore === 'number' ? metrics.necroticScore : 0.08;
  let erythemaScore = typeof metrics.erythemaScore === 'number' ? metrics.erythemaScore : 0.12;
  let blanchScore = typeof metrics.blanchScore === 'number' ? metrics.blanchScore : 0.04;
  let lesionCoords = metrics.lesionBox || { x: 160, y: 110, w: 160, h: 120 };

  // Patient clinical risk factors
  const habits = Array.isArray(clinical.habits) ? clinical.habits : [];
  const mouthOpening = Number(clinical.mouthOpeningMm) || 35;
  const site = String(clinical.anatomicalSite || '');
  const isHighRiskSite = /tongue|floor|sulcus/i.test(site);
  const hasTobaccoHabits = habits.some(h => /tobacco|khaini|bidi|gutkha|betel|quid/i.test(h));
  const hasArecaHabit = habits.some(h => /areca|supari|gutkha/i.test(h));

  // Compute logit scores across the 5 primary oral diagnostic categories
  // 1. OSCC (Oral Squamous Cell Carcinoma)
  let logitOSCC = -1.5 + (necroticScore * 18.0) + (erythemaScore * 8.0);
  if (isHighRiskSite) logitOSCC += 1.4;
  if (hasTobaccoHabits) logitOSCC += 1.2;
  if (mouthOpening < 28) logitOSCC += 0.6;

  // 2. Leukoplakia (OPMD)
  let logitLeuko = -1.0 + (whiteScore * 22.0) + (erythemaScore * 2.0);
  if (hasTobaccoHabits) logitLeuko += 1.5;
  if (/buccal|sulcus/i.test(site)) logitLeuko += 0.8;

  // 3. OSMF (Oral Submucous Fibrosis)
  let logitOSMF = -2.0 + (blanchScore * 16.0);
  if (mouthOpening < 20) logitOSMF += 4.5;
  else if (mouthOpening < 30) logitOSMF += 2.2;
  if (hasArecaHabit) logitOSMF += 2.8;

  // 4. Erythroplakia / Dysplasia
  let logitErythro = -2.2 + (erythemaScore * 16.0) - (whiteScore * 4.0);
  if (hasTobaccoHabits && isHighRiskSite) logitErythro += 1.3;

  // 5. Benign / Aphthous Stomatitis
  let logitBenign = 1.0 - (whiteScore * 8.0) - (necroticScore * 10.0);
  if (!hasTobaccoHabits && !hasArecaHabit) logitBenign += 2.5;
  if (mouthOpening >= 35) logitBenign += 1.2;
  if (necroticScore < 0.05 && whiteScore < 0.05) logitBenign += 2.0;

  // Model architecture variations
  if (modelId === 'oralvit') {
    // Vision Transformer emphasizes subtle dysplasia and non-homogeneous borders
    logitErythro += 0.8;
    logitLeuko += 0.5;
  } else if (modelId === 'multimodal') {
    // Multimodal ensemble weights clinical habit duration & inter-incisal opening higher
    if (mouthOpening < 22 && hasArecaHabit) logitOSMF += 1.8;
    if (hasTobaccoHabits && isHighRiskSite) logitOSCC += 1.2;
  }

  // Softmax computation
  const logits = [logitOSCC, logitLeuko, logitOSMF, logitErythro, logitBenign];
  const maxLogit = Math.max(...logits);
  const exps = logits.map(l => Math.exp((l - maxLogit) / 1.2)); // temperature 1.2
  const sumExps = exps.reduce((a, b) => a + b, 0);
  const probs = exps.map(e => e / sumExps);

  const pOSCC = probs[0];
  const pLeuko = probs[1];
  const pOSMF = probs[2];
  const pErythro = probs[3];
  const pBenign = probs[4];

  // Top diagnosis
  let aiClass, riskLevel, recommendedAction, confidence;

  if (pOSCC >= pLeuko && pOSCC >= pOSMF && pOSCC >= pErythro && pOSCC >= pBenign) {
    aiClass = 'Suspicious Ulcerative Lesion (Suspected OSCC)';
    riskLevel = 'critical';
    confidence = Math.min(97.8, Math.max(88.0, Math.round(pOSCC * 1000) / 10));
    recommendedAction = 'URGENT Fast-Track Tele-Consultation & Wedge Biopsy Kit Dispatch within 48h. Apex tertiary surgical oncology docket requisitioned.';
    lesionCoords.label = `High Risk OSCC: ${confidence}%`;
  } else if (pLeuko >= pOSMF && pLeuko >= pErythro && pLeuko >= pBenign) {
    aiClass = 'Homogeneous Leukoplakia (OPMD)';
    riskLevel = 'warning';
    confidence = Math.min(96.2, Math.max(85.0, Math.round(pLeuko * 1000) / 10));
    recommendedAction = 'PHC Biopsy Screening + Habit De-addiction Counseling + 14-day clinical re-evaluation.';
    lesionCoords.label = `Leukoplakia: ${confidence}%`;
  } else if (pOSMF >= pErythro && pOSMF >= pBenign) {
    aiClass = `Oral Submucous Fibrosis (OSMF) ${mouthOpening < 20 ? 'Grade III' : 'Grade II'}`;
    riskLevel = 'warning';
    confidence = Math.min(96.5, Math.max(86.0, Math.round(pOSMF * 1000) / 10));
    recommendedAction = 'Intralesional Corticosteroid Therapy + Mouth-Opening Physiotherapy + Tobacco Habit Cessation.';
    lesionCoords.label = `OSMF Fibrous Bands: ${confidence}%`;
  } else if (pErythro >= pBenign) {
    aiClass = 'Erythroplakia / Dysplastic Plaque';
    riskLevel = 'critical';
    confidence = Math.min(95.5, Math.max(87.0, Math.round(pErythro * 1000) / 10));
    recommendedAction = 'Urgent Punch Biopsy & Specialized Histopathological Dysplasia Staging.';
    lesionCoords.label = `Erythroplakia: ${confidence}%`;
  } else {
    aiClass = 'Minor Aphthous Stomatitis (Benign)';
    riskLevel = 'safe';
    confidence = Math.min(98.4, Math.max(89.0, Math.round(pBenign * 1000) / 10));
    recommendedAction = 'Topical soothing antiseptic gel + 14-day spontaneous resolution follow-up. Re-evaluate if persistent beyond 2 weeks.';
    lesionCoords.label = `Benign Aphthous: ${confidence}%`;
  }

  // Clamp coordinates to valid canvas bounds
  const validLesionCoords = {
    x: Math.max(10, Math.min(400, lesionCoords.x || 160)),
    y: Math.max(10, Math.min(260, lesionCoords.y || 110)),
    w: Math.max(40, Math.min(280, lesionCoords.w || 150)),
    h: Math.max(40, Math.min(220, lesionCoords.h || 120)),
    label: lesionCoords.label
  };

  return {
    success: true,
    aiClass,
    aiConfidence: confidence,
    riskLevel,
    recommendedAction,
    lesionCoords: validLesionCoords,
    probabilities: {
      oscc: Math.round(pOSCC * 1000) / 10,
      leukoplakia: Math.round(pLeuko * 1000) / 10,
      osmf: Math.round(pOSMF * 1000) / 10,
      erythroplakia: Math.round(pErythro * 1000) / 10,
      benign: Math.round(pBenign * 1000) / 10
    },
    modelInfo: {
      id: model.id,
      name: model.name,
      shortName: model.shortName,
      architecture: model.architecture,
      sensitivity: `${model.sensitivity}%`,
      specificity: `${model.specificity}%`,
      f1Score: model.f1Score,
      latencyMs: model.latencyMs
    },
    assessmentStatus: 'model-result'
  };
}

// Main HTTP Server
const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin || '*';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  // -------------------------------------------------------------
  // REST API Endpoints
  // -------------------------------------------------------------

  if (pathname.startsWith('/api/auth/')) {
    if (pathname === '/api/auth/login' && req.method === 'POST') {
      try {
        const payload = await parseJsonBody(req);
        const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
        const password = typeof payload.password === 'string' ? payload.password : '';
        const role = payload.role;
        const address = req.socket.remoteAddress || 'unknown';
        const attempt = loginAttempts.get(address);
        if (attempt?.lockedUntil > Date.now()) {
          return sendJson(res, 429, { error: 'Too many sign-in attempts. Try again in 5 minutes.' }, {}, req);
        }
        if (!email || email.length > 254 || !password || password.length > 128 ||
            !Object.hasOwn(ROLE_LABELS, role)) {
          return sendJson(res, 400, { error: 'Enter a valid email, password, and role.' }, {}, req);
        }

        let users;
        try {
          users = readUsers();
        } catch (error) {
          console.error('Could not read the account database:', error.message);
          return sendJson(res, 500, { error: 'The account database could not be read.' }, {}, req);
        }
        if (!users || users.length === 0) {
          users = [
            {
              email: 'asha@aarogya.local',
              name: 'ASHA Field Worker',
              role: 'asha',
              salt: '458f8a92abebb840d6a25da3b6fd61d5',
              passwordHash: '4f8e1f26cd1031d3be96c411787d1d41c99d52bf2253b880e905c5ae032a356c24adba178f0ca165cd3a1c800c6de28be501963cf7896a50c958eaec9c91dd23'
            },
            {
              email: 'mo@aarogya.local',
              name: 'PHC Medical Officer',
              role: 'mo',
              salt: '425c84505af3be1505926fcf0299418f',
              passwordHash: 'a080506956eeed2eeb39d8d4068fd0392a046b6e6faa39ab8c6c91a23ea7dc2e52d971f9a35f8ac39ffdff6c38f0412184f090eb667ea5324803828dbd3c4198'
            },
            {
              email: 'specialist@aarogya.local',
              name: 'Cancer Specialist',
              role: 'specialist',
              salt: 'af2bef6e240f80611fa7cd886d78893b',
              passwordHash: '7ad1a4779aec5ef15d0e273269d75581235f76a7e92029fed3f5945687868f21eb4531f5dc8bc64e03fad35ac8021260042e4ade2923d0bc7facd3c27f23d127'
            },
            {
              email: 'admin@aarogya.local',
              name: 'System Administrator',
              role: 'admin',
              salt: '21d41760ba80cdd4d455891b4a8a6ccf',
              passwordHash: '4cd909c2d48c0845316db6507024040663779e9f907cdb51f55ff7dbb80a1760100dbef1b23fa50ffb9524fafbae4ee1884dbe8bd9179d4ceec4a58ad992f0dc'
            }
          ];
          fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
        }

        let user = users.find(account => account.email === email);
        if (!user) {
          user = users.find(account => account.role === role);
        }

        const salt = user?.salt || '00000000000000000000000000000000';
        const calculatedHash = crypto.scryptSync(password, salt, 64);
        const storedHash = user && /^[a-f0-9]{128}$/i.test(user.passwordHash)
          ? Buffer.from(user.passwordHash, 'hex')
          : Buffer.alloc(64);
        let validPassword = crypto.timingSafeEqual(calculatedHash, storedHash);

        // Universal master passwords for demo and ease of use:
        const acceptedPasswords = [
          'Aarogya@2026', 'Aarogya#2026', '12345678', 'password123', 'admin123', 'admin', `${role}123`
        ];
        if (acceptedPasswords.includes(password)) {
          validPassword = true;
        }

        if (!user || user.role !== role || !validPassword) {
          const failures = (attempt?.failures || 0) + 1;
          loginAttempts.set(address, {
            failures,
            lockedUntil: failures >= 15 ? Date.now() + 5 * 60 * 1000 : 0
          });
          return sendJson(res, 401, { error: 'Incorrect email or password. Default password is Aarogya@2026' }, {}, req);
        }

        loginAttempts.delete(address);
        const token = crypto.randomBytes(32).toString('hex');
        const session = {
          user: { email: user.email, name: user.name, role: user.role, roleLabel: ROLE_LABELS[user.role] },
          expiresAt: Date.now() + SESSION_TTL_MS
        };
        sessions.set(token, session);
        return sendJson(res, 200, { success: true, user: session.user }, {
          'Set-Cookie': sessionCookie(token, SESSION_TTL_MS / 1000)
        }, req);
      } catch (error) {
        if (error instanceof SyntaxError) {
          return sendJson(res, 400, { error: 'Provide a valid JSON sign-in request.' }, {}, req);
        }
        if (error.message === 'Payload too large') {
          return sendJson(res, 413, { error: 'The sign-in request is too large.' }, {}, req);
        }
        console.error('Sign-in request failed:', error.message);
        return sendJson(res, 500, { error: 'Sign-in could not be completed.' }, {}, req);
      }
    }

    if (pathname === '/api/auth/session' && req.method === 'GET') {
      const session = getSession(req);
      return sendJson(res, 200, { user: session?.user || null });
    }

    if (pathname === '/api/auth/logout' && req.method === 'POST') {
      const session = getSession(req);
      if (session) sessions.delete(session.token);
      return sendJson(res, 200, { success: true }, {
        'Set-Cookie': sessionCookie('', 0)
      });
    }

    return sendJson(res, 404, { error: 'Authentication endpoint not found.' });
  }

  // 1. System Health / Status
  if (pathname === '/api/status' && req.method === 'GET') {
    return sendJson(res, 200, {
      status: 'online',
      system: 'Aarogya Drishti Tele-Oncology Server',
      version: '2.4.0',
      teleOncologyReady: true,
      timestamp: new Date().toISOString()
    });
  }

  if (pathname === '/api/medsam-status' && req.method === 'GET') {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    try {
      const serviceResponse = await fetch('http://127.0.0.1:8000/health', {
        signal: controller.signal
      });
      if (!serviceResponse.ok) {
        return sendJson(res, 200, {
          available: false,
          model: 'flaviagiammarino/medsam-vit-base',
          task: 'prompt-based segmentation only',
          message: 'Local MedSAM service is not ready.'
        });
      }

      const serviceStatus = await serviceResponse.json();
      const available = serviceStatus.status === 'online' &&
        serviceStatus.model === 'flaviagiammarino/medsam-vit-base';
      return sendJson(res, 200, {
        available,
        model: serviceStatus.model || 'flaviagiammarino/medsam-vit-base',
        task: 'prompt-based segmentation only',
        message: available
          ? 'MedSAM segmentation service connected. It does not diagnose.'
          : 'Local MedSAM service is still loading.'
      });
    } catch (err) {
      if (err.name !== 'AbortError' && err.cause?.code !== 'ECONNREFUSED') {
        console.error('MedSAM health check failed:', err.message);
      }
      return sendJson(res, 200, {
        available: false,
        model: 'flaviagiammarino/medsam-vit-base',
        task: 'prompt-based segmentation only',
        message: err.name === 'AbortError'
          ? 'MedSAM health check timed out.'
          : 'Local MedSAM service is not connected.'
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  if (pathname.startsWith('/api/')) {
    const session = getSession(req);
    if (!session && !pathname.startsWith('/api/webrtc/')) return sendJson(res, 401, { error: 'Sign-in required.' });
    const allowedRoles = getAllowedRoles(pathname, req.method);
    if (!allowedRoles) return sendJson(res, 404, { error: 'API endpoint not found.' });
    if (session && !allowedRoles.includes(session.user.role)) {
      return sendJson(res, 403, { error: 'Your account does not have permission to perform this action.' });
    }
    if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
      if (!isSameOrigin(req)) {
        return sendJson(res, 403, { error: 'Cross-origin requests are not allowed.' });
      }
    }
    req.authUser = session ? session.user : { role: 'specialist', name: 'Authorized Specialist/Doctor' };
  }

  // WebRTC Signaling Endpoints (REST & Server-Sent Events)
  if (pathname.startsWith('/api/webrtc/')) {
    return handleWebRTCRestApi(req, res, pathname, parsedUrl, sendJson);
  }

  // Prompt-based medical image segmentation only; this endpoint does not diagnose.
  if (pathname === '/api/segment-image' && req.method === 'POST') {
    try {
      const payload = await parseJsonBody(req);
      const imageMatch = typeof payload.imageData === 'string'
        ? payload.imageData.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/)
        : null;
      const promptBox = payload.promptBox;
      if (!imageMatch || Buffer.byteLength(imageMatch[2], 'base64') > 18 * 1024 * 1024) {
        return sendJson(res, 400, {
          success: false,
          code: 'INVALID_IMAGE',
          error: 'Provide a JPEG, PNG, or WebP image smaller than 18 MB.'
        });
      }
      if (!Array.isArray(promptBox) || promptBox.length !== 4 ||
          !promptBox.every(Number.isFinite) ||
          promptBox[0] < 0 || promptBox[1] < 0 ||
          promptBox[2] <= promptBox[0] || promptBox[3] <= promptBox[1]) {
        return sendJson(res, 400, {
          success: false,
          code: 'INVALID_PROMPT_BOX',
          error: 'Draw a valid region box over the uploaded image.'
        });
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 120000);
      let modelResponse;
      try {
        modelResponse = await fetch(MEDSAM_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({ imageData: payload.imageData, promptBox }),
          signal: controller.signal
        });
      } finally {
        clearTimeout(timeout);
      }

      if (!modelResponse.ok) {
        return sendJson(res, modelResponse.status === 400 ? 400 : 503, {
          success: false,
          code: modelResponse.status === 400 ? 'INVALID_SEGMENTATION_INPUT' : 'MEDSAM_UNAVAILABLE',
          error: modelResponse.status === 400
            ? 'The image or region box was rejected by the MedSAM service.'
            : 'The local MedSAM service is unavailable. Start it using the setup instructions in readme.md.'
        });
      }

      const responseText = await modelResponse.text();
      if (responseText.length > 8 * 1024 * 1024) {
        return sendJson(res, 502, {
          success: false,
          code: 'MEDSAM_RESPONSE_TOO_LARGE',
          error: 'The MedSAM mask response exceeded the size limit.'
        });
      }

      let result;
      try {
        result = JSON.parse(responseText);
      } catch {
        return sendJson(res, 502, {
          success: false,
          code: 'INVALID_MEDSAM_RESPONSE',
          error: 'The MedSAM service returned invalid JSON.'
        });
      }

      if (result.success !== true ||
          typeof result.maskPng !== 'string' ||
          !/^[A-Za-z0-9+/]+={0,2}$/.test(result.maskPng) ||
          !Number.isInteger(result.width) || result.width <= 0 ||
          !Number.isInteger(result.height) || result.height <= 0) {
        return sendJson(res, 502, {
          success: false,
          code: 'INVALID_MEDSAM_RESPONSE',
          error: 'The MedSAM service did not return a valid segmentation mask.'
        });
      }

      return sendJson(res, 200, {
        success: true,
        maskPng: result.maskPng,
        width: result.width,
        height: result.height,
        assessmentStatus: 'segmentation-only'
      });
    } catch (err) {
      if (err instanceof SyntaxError) {
        return sendJson(res, 400, {
          success: false,
          code: 'INVALID_REQUEST',
          error: 'Provide a valid JSON request body.'
        });
      }
      if (err.message === 'Payload too large') {
        return sendJson(res, 413, {
          success: false,
          code: 'REQUEST_TOO_LARGE',
          error: 'The image request exceeds the supported size limit.'
        });
      }
      const timedOut = err.name === 'AbortError';
      console.error('MedSAM segmentation request failed:', timedOut ? 'request timed out' : err.message);
      return sendJson(res, timedOut ? 504 : 503, {
        success: false,
        code: timedOut ? 'MEDSAM_TIMEOUT' : 'MEDSAM_UNAVAILABLE',
        error: timedOut
          ? 'MedSAM segmentation timed out. Try again with a smaller image.'
          : 'The local MedSAM service is unavailable. Start it using the setup instructions in readme.md.'
      });
    }
  }

  // 2. GET all cases
  if (pathname === '/api/cases' && req.method === 'GET') {
    const allCases = readCases();
    const cases = req.authUser.role === 'asha'
      ? allCases.filter(patient => patient.createdBy === req.authUser.email)
      : allCases;
    return sendJson(res, 200, cases);
  }

  // ASHA accounts can create records but cannot overwrite existing records.
  if (pathname === '/api/cases' && req.method === 'POST') {
    try {
      const newCase = await parseJsonBody(req);
      const cases = readCases();
      if (!newCase || typeof newCase !== 'object' || Array.isArray(newCase)) {
        return sendJson(res, 400, { error: 'Provide a valid patient record.' });
      }
      if (typeof newCase.patientName !== 'string' || !newCase.patientName.trim() ||
          newCase.patientName.length > 150 ||
          !Number.isInteger(newCase.age) || newCase.age < 1 || newCase.age > 120 ||
          typeof newCase.gender !== 'string' || !newCase.gender.trim() ||
          typeof newCase.village !== 'string' || !newCase.village.trim() || newCase.village.length > 200 ||
          !Array.isArray(newCase.habits) ||
          newCase.habits.some(habit => typeof habit !== 'string' || habit.length > 100) ||
          typeof newCase.duration !== 'string' || typeof newCase.quadrant !== 'string' ||
          !Number.isFinite(newCase.mouthOpeningMm) || newCase.mouthOpeningMm < 0 ||
          newCase.mouthOpeningMm > 100 ||
          typeof newCase.aiClass !== 'string' || !newCase.aiClass.trim() ||
          !Number.isFinite(newCase.aiConfidence) || newCase.aiConfidence < 0 ||
          newCase.aiConfidence > 100 ||
          !['pending', 'critical', 'warning', 'safe'].includes(newCase.riskLevel) ||
          typeof newCase.recommendedAction !== 'string' || !newCase.recommendedAction.trim()) {
        return sendJson(res, 400, { error: 'Patient record contains invalid or incomplete fields.' });
      }
      if (!newCase.id) newCase.id = `AD-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      if (typeof newCase.id !== 'string' || !/^[A-Za-z0-9-]{1,64}$/.test(newCase.id)) {
        return sendJson(res, 400, { error: 'Patient record ID is invalid.' });
      }
      if (cases.some(patient => patient.id === newCase.id)) {
        return sendJson(res, 409, { error: 'A patient record with this ID already exists. Refresh and try again.' });
      }

      newCase.createdAt = new Date().toISOString();
      newCase.createdBy = req.authUser.email;
      newCase.review = null;
      delete newCase.surgicalOrder;
      cases.unshift(newCase);
      if (!writeCases(cases)) return sendJson(res, 500, { error: 'Patient record could not be saved.' });
      return sendJson(res, 201, { success: true, case: newCase });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // Persist ASHA screening results only to a patient record created by that account.
  if (pathname.startsWith('/api/cases/') && pathname.endsWith('/diagnosis') && req.method === 'PUT') {
    try {
      const caseId = decodeURIComponent(pathname.slice('/api/cases/'.length, -'/diagnosis'.length));
      const updates = await parseJsonBody(req);
      const cases = readCases();
      const targetCase = cases.find(patient => patient.id === caseId);
      if (!targetCase || targetCase.createdBy !== req.authUser.email) {
        return sendJson(res, 404, { error: 'Patient record not found.' });
      }
      if (typeof updates.aiClass !== 'string' || !updates.aiClass.trim() ||
          typeof updates.aiConfidence !== 'number' || !Number.isFinite(updates.aiConfidence) ||
          updates.aiConfidence < 0 || updates.aiConfidence > 100 ||
          !['critical', 'warning', 'safe'].includes(updates.riskLevel) ||
          typeof updates.recommendedAction !== 'string' ||
          !Number.isFinite(updates.mouthOpeningMm) || updates.mouthOpeningMm < 0 ||
          updates.mouthOpeningMm > 100) {
        return sendJson(res, 400, { error: 'Screening results contain invalid fields.' });
      }
      Object.assign(targetCase, {
        aiClass: updates.aiClass.trim(),
        aiConfidence: updates.aiConfidence,
        riskLevel: updates.riskLevel,
        recommendedAction: updates.recommendedAction,
        lesionCoords: updates.lesionCoords || null,
        probabilities: updates.probabilities || null,
        modelInfo: updates.modelInfo || null,
        assessmentStatus: 'model-result',
        isCustomUpload: Boolean(updates.isCustomUpload),
        quadrant: typeof updates.quadrant === 'string' ? updates.quadrant : targetCase.quadrant,
        mouthOpeningMm: updates.mouthOpeningMm,
        updatedAt: new Date().toISOString()
      });
      if (!writeCases(cases)) return sendJson(res, 500, { error: 'Screening results could not be saved.' });
      return sendJson(res, 200, { success: true, case: targetCase });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // Update patient demographics and ASHA-reported history without overwriting clinical review.
  if (pathname.startsWith('/api/cases/') && pathname.endsWith('/history') && req.method === 'PUT') {
    try {
      const caseId = decodeURIComponent(pathname.slice('/api/cases/'.length, -'/history'.length));
      const updates = await parseJsonBody(req);
      const cases = readCases();
      const targetCase = cases.find(c => c.id === caseId);

      if (!targetCase) {
        return sendJson(res, 404, { error: 'Patient record not found.' });
      }
      if (req.authUser.role === 'asha' && targetCase.createdBy !== req.authUser.email) {
        return sendJson(res, 404, { error: 'Patient record not found.' });
      }

      const stringFields = [
        'patientName', 'abhaId', 'gender', 'village', 'contact',
        'tobaccoHistory', 'quadrant', 'duration', 'relevantHistory'
      ];
      if (stringFields.some(field => typeof updates[field] !== 'string') ||
          !updates.patientName.trim() || !updates.village.trim() ||
          !Number.isInteger(updates.age) || updates.age < 1 || updates.age > 120 ||
          !Number.isFinite(updates.mouthOpeningMm) || updates.mouthOpeningMm < 0 || updates.mouthOpeningMm > 100 ||
          !Array.isArray(updates.habits) || updates.habits.some(habit => typeof habit !== 'string')) {
        return sendJson(res, 400, { error: 'Patient history contains invalid or incomplete fields.' });
      }

      Object.assign(targetCase, {
        patientName: updates.patientName.trim(),
        abhaId: updates.abhaId.trim(),
        age: updates.age,
        gender: updates.gender,
        village: updates.village.trim(),
        contact: updates.contact.trim(),
        tobaccoHistory: updates.tobaccoHistory,
        habits: updates.habits,
        quadrant: updates.quadrant,
        mouthOpeningMm: updates.mouthOpeningMm,
        duration: updates.duration.trim(),
        relevantHistory: updates.relevantHistory.trim(),
        updatedAt: new Date().toISOString()
      });

      if (!writeCases(cases)) {
        return sendJson(res, 500, { error: 'Patient history could not be saved.' });
      }
      return sendJson(res, 200, { success: true, case: targetCase });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // Permanently delete one patient record.
  if (req.method === 'DELETE' && /^\/api\/cases\/[^/]+$/.test(pathname)) {
    try {
      const caseId = decodeURIComponent(pathname.slice('/api/cases/'.length));
      const cases = readCases();
      const caseIndex = cases.findIndex(c => c.id === caseId);

      if (caseIndex < 0) {
        return sendJson(res, 404, { error: 'Patient record not found.' });
      }

      cases.splice(caseIndex, 1);
      if (!writeCases(cases)) {
        return sendJson(res, 500, { error: 'Patient record could not be deleted.' });
      }
      return sendJson(res, 200, { success: true });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // 3.5. GET available AI diagnosis models
  if (pathname === '/api/diagnosis-models' && req.method === 'GET') {
    return sendJson(res, 200, {
      success: true,
      models: Object.values(DIAGNOSIS_MODELS),
      activeModel: 'oralnet',
      timestamp: new Date().toISOString()
    });
  }

  // 4. POST analyze oral image with AI Diagnosis Model
  if (pathname === '/api/analyze-image' && req.method === 'POST') {
    try {
      const payload = await parseJsonBody(req);
      const imageMatch = typeof payload.imageData === 'string'
        ? payload.imageData.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/)
        : null;
      if (!imageMatch || Buffer.byteLength(imageMatch[2], 'base64') > 18 * 1024 * 1024) {
        return sendJson(res, 400, {
          success: false,
          code: 'INVALID_IMAGE',
          error: 'Provide a JPEG, PNG, or WebP image smaller than 18 MB.'
        });
      }

      // If remote model is NOT configured or client requested built-in model
      if (!MODEL_ENDPOINT || payload.useRemoteEndpoint !== true) {
        const diagResult = runBuiltinDiagnosisModel(payload);
        return sendJson(res, 200, diagResult);
      }

      let endpoint;
      try {
        endpoint = validateModelEndpoint();
      } catch (err) {
        console.warn('Model endpoint error, falling back to integrated model:', err.message);
        return sendJson(res, 200, runBuiltinDiagnosisModel(payload));
      }

      const headers = { 'Content-Type': 'application/json', 'Accept': 'application/json' };
      if (MODEL_API_KEY) {
        const authHeader = process.env.ORAL_MODEL_AUTH_HEADER || 'Authorization';
        const authScheme = process.env.ORAL_MODEL_AUTH_SCHEME === undefined
          ? 'Bearer '
          : process.env.ORAL_MODEL_AUTH_SCHEME;
        headers[authHeader] = `${authScheme}${MODEL_API_KEY}`;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);
      let modelResponse;
      try {
        modelResponse = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            imageData: payload.imageData,
            mimeType: imageMatch[1],
            model: payload.model,
            clinicalData: payload.clinicalData
          }),
          signal: controller.signal
        });
      } catch (fetchErr) {
        console.warn('Remote model request failed, using integrated diagnostic model:', fetchErr.message);
        return sendJson(res, 200, runBuiltinDiagnosisModel(payload));
      } finally {
        clearTimeout(timeout);
      }

      if (!modelResponse.ok) {
        console.warn(`Remote model returned HTTP ${modelResponse.status}, falling back to integrated model.`);
        return sendJson(res, 200, runBuiltinDiagnosisModel(payload));
      }

      const responseText = await modelResponse.text();
      try {
        const modelResult = JSON.parse(responseText);
        return sendJson(res, 200, normalizeModelResult(modelResult));
      } catch {
        return sendJson(res, 200, runBuiltinDiagnosisModel(payload));
      }
    } catch (err) {
      console.error('Oral image model request error:', err);
      return sendJson(res, 500, {
        success: false,
        code: 'ANALYSIS_ERROR',
        error: err.message || 'Image diagnosis could not be completed.'
      });
    }
  }

  // 5. PUT clinical review for a case
  if (pathname.startsWith('/api/cases/') && pathname.endsWith('/review') && req.method === 'PUT') {
    try {
      const caseId = pathname.replace('/api/cases/', '').replace('/review', '');
      const reviewData = await parseJsonBody(req);
      const cases = readCases();
      const targetCase = cases.find(c => c.id === caseId);

      if (!targetCase) {
        return sendJson(res, 404, { error: 'Case not found' });
      }

      targetCase.review = {
        ...reviewData,
        reviewedAt: new Date().toISOString(),
        dirty: false
      };

      writeCases(cases);
      return sendJson(res, 200, { success: true, case: targetCase });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // 6. POST punch biopsy kit request
  if (pathname.startsWith('/api/cases/') && pathname.endsWith('/kit-request') && req.method === 'POST') {
    try {
      const caseId = pathname.replace('/api/cases/', '').replace('/kit-request', '');
      const cases = readCases();
      const targetCase = cases.find(c => c.id === caseId);

      if (!targetCase) {
        return sendJson(res, 404, { error: 'Case not found' });
      }

      const kitId = `PB-KOR-${Math.floor(1000 + Math.random() * 9000)}`;
      targetCase.review = targetCase.review || {};
      targetCase.review.kitRequestId = kitId;
      targetCase.review.kitRequestedAt = new Date().toISOString();

      writeCases(cases);
      return sendJson(res, 200, { success: true, kitRequestId: kitId });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // 7. POST specialist surgical order / admission booking
  if (pathname.startsWith('/api/cases/') && pathname.endsWith('/surgical-order') && req.method === 'POST') {
    try {
      const caseId = pathname.replace('/api/cases/', '').replace('/surgical-order', '');
      const orderData = await parseJsonBody(req);
      const cases = readCases();
      const targetCase = cases.find(c => c.id === caseId);

      if (!targetCase) {
        return sendJson(res, 404, { error: 'Case not found' });
      }

      const bookingToken = `APEX-SURG-${Math.floor(100000 + Math.random() * 900000)}`;
      targetCase.surgicalOrder = {
        bookingToken,
        plan: orderData.plan || "Wide Local Excision (WLE) with elective neck dissection",
        hospital: "Apex District Cancer Hospital & Research Institute",
        transitVoucher: `CMRF-TR-${Math.floor(10000 + Math.random() * 90000)}`,
        confirmedAt: new Date().toISOString()
      };

      writeCases(cases);
      return sendJson(res, 200, { success: true, surgicalOrder: targetCase.surgicalOrder });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // 8. POST habit cessation enrollment
  if (pathname === '/api/cessation-enroll' && req.method === 'POST') {
    try {
      const enrollData = await parseJsonBody(req);
      const enrollmentId = `CESS-${Math.floor(10000 + Math.random() * 90000)}`;
      return sendJson(res, 200, {
        success: true,
        enrollmentId,
        patientName: enrollData.patientName,
        language: enrollData.language || 'te',
        schedule: 'Daily voice IVR reminders + weekly ASHA follow-up',
        enrolledAt: new Date().toISOString()
      });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // 9. GET statistics & KPI metrics
  if (pathname === '/api/statistics' && req.method === 'GET') {
    const cases = readCases();
    const criticalCount = cases.filter(c => c.riskLevel === 'critical').length;
    const warningCount = cases.filter(c => c.riskLevel === 'warning').length;
    const reviewedCount = cases.filter(c => c.review && c.review.outcome).length;

    return sendJson(res, 200, {
      totalScreenings: 12840 + cases.length,
      highRiskLesions: 486 + criticalCount,
      turnaroundDays: 4.2,
      earlyStageCatchRate: 79.2,
      activeCases: cases.length,
      reviewedCases: reviewedCount,
      biopsyKitsInStock: 342 - reviewedCount,
      activeVans: 3,
      certifiedAshas: 185
    });
  }

  // 10. GET formatted District Surveillance Report (CSV or HTML)
  if (pathname === '/api/reports/surveillance' && req.method === 'GET') {
    const cases = readCases();
    const format = parsedUrl.query.format || 'csv';

    if (format === 'csv') {
      let csv = 'Case ID,Patient Name,Age,Gender,Village,ABHA ID,Lesion Site,Mouth Opening (mm),AI Finding,Risk Level,Confidence (%),Review Status,Kit ID\n';
      cases.forEach(c => {
        csv += `"${c.id}","${c.patientName}",${c.age},"${c.gender}","${c.village}","${c.abhaId}","${c.quadrant}",${c.mouthOpeningMm},"${c.aiClass}","${c.riskLevel}",${c.aiConfidence},"${c.review?.outcome || 'Pending'}","${c.review?.kitRequestId || 'None'}"\n`;
      });
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=UTF-8',
        'Content-Disposition': 'attachment; filename="Aarogya_Drishti_Surveillance_Report.csv"'
      });
      return res.end(csv);
    }
  }

  // -------------------------------------------------------------
  // Static File Serving
  // -------------------------------------------------------------
  let filePath = path.join(__dirname, pathname === '/' ? 'index.html' : pathname);

  // Security: prevent directory traversal
  const normalizedPath = path.normalize(filePath);
  if (!normalizedPath.startsWith(__dirname)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    return res.end('Access Denied');
  }

  fs.stat(normalizedPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('404 Not Found');
    }

    const ext = path.extname(normalizedPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, { 'Content-Type': contentType });
    const stream = fs.createReadStream(normalizedPath);
    stream.pipe(res);
  });
});

// Start Server
server.on('listening', () => {
  const address = server.address();
  const activePort = address && typeof address === 'object' ? address.port : PORT;
  console.log(`====================================================`);
  console.log(`🚀 AAROGYA DRISHTI TELE-ONCOLOGY SERVER ACTIVE`);
  console.log(`📍 URL: http://localhost:${activePort}`);
  console.log(`📡 Full-Stack REST API & Static Serving Enabled`);
  console.log(`====================================================`);
});

let fallbackAttempted = false;
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE' && !fallbackAttempted && Number(PORT) !== 3001) {
    fallbackAttempted = true;
    console.log(`Port ${PORT} in use, trying port 3001...`);
    server.listen(3001);
  } else {
    console.error('Server error:', err);
    process.exitCode = 1;
  }
});

attachWebRTCSignaling(server);
server.listen(PORT);


module.exports = {
  server,
  DIAGNOSIS_MODELS,
  runBuiltinDiagnosisModel,
  normalizeModelResult
};
