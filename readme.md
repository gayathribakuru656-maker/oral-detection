# AAROGYA DRISHTI (आरोग्य दृष्टि)
### AI-Assisted Oral Cancer Screening & Tele-Oncology Platform for Indigenous & Remote Villages

**Aarogya Drishti** is an advanced connected care tele-oncology platform designed for frontline oral lesion screening, primary health center triage, and specialist consultation in remote and tribal areas. It features integrated **AI Intra-Oral Image Diagnostics & Lesion Detection models** with multi-class differential classification across Oral Squamous Cell Carcinoma (OSCC), Oral Potential Malignant Disorders (OPMD Leukoplakia), Oral Submucous Fibrosis (OSMF), Erythroplakia, and Benign Aphthous lesions, coupled with Grad-CAM saliency heatmaps and calibrated digital calipers.

---

## 🌟 Key Capabilities & Full-Stack Architecture

### 1. Front-End Features
- **Field AI Screening (ASHA / Frontline Worker Portal)**:
  - Indigenous patient intake with ABHA ID (Ayushman Bharat Health Account) and ration card integration.
  - Multi-habit matrix tracking (Betel Quid, Khaini, Raw Areca Nut/Supari, Bidi, Gutkha, Mahua).
  - Anatomic site mapping & inter-incisal mouth opening measurement with OSMF risk correlation.
  - **AI Intra-Oral Image Diagnostics & Lesion Detection**:
    - **Multi-Model Selector**: Switch between `OralNet-DeepVision v2.4 (Multiclass CNN)`, `Oral-ViT (Vision Transformer for Early Dysplasia)`, and `Multimodal Risk Ensemble (Visual + Habit Matrix)`.
    - **Real-Time Image Pathology Inference**: Deep neural analysis of uploaded intra-oral photos (JPEG, PNG, WebP) and live device webcam snapshots.
    - **Saliency Grad-CAM Heatmaps & Digital Calipers**: Dynamic attention heatmap overlay highlighting high-risk lesion zones, plus mm caliper measurements.
    - **Multi-Class Differential Probabilities**: Real-time percentage distribution across OSCC, Leukoplakia, OSMF, Erythroplakia, and Benign lesions.
    - Instant referral voucher generation (`REF-849102`) with printable slip and SMS notification dispatch.

- **PHC Medical Officer Clinical Triage (Stage 2)**:
  - Real-time clinical triage queue with search bar and risk filter buttons (Critical OSCC, Warning OPMD/OSMF, Safe Benign).
  - Physical examination validation checklist (Oral visual inspection, Induration palpation, Cervical lymph nodes).
  - Auxiliary test result recording (Toluidine blue, Lugol's iodine, Brush cytology).
  - Save clinical validation and instant punch biopsy kit requisition generator (`PB-KOR-2026-XXXX`).
  - Community tobacco habit cessation de-addiction enrollment in mother tongue (Telugu, Odia, Hindi, English).

- **Tertiary Tele-Oncology Hub & Tumor Board (Stage 3)**:
  - Two-way WebRTC video and audio calls between the PHC doctor/patient and the cancer specialist, with explicit call requests and acceptance.
  - Real microphone mute and camera controls, live call timer, remote audio playback, and browser echo cancellation/noise suppression.
  - Signaling reconnection and ICE recovery; audio-only calls remain available when a camera is unavailable.
  - Interactive telecon controls: **Mute/Unmute Mic**, **Toggle Doctor Camera**, **Share Screen & Histopathology Slides**, and **End Call**.
  - Digital histopathology docket with punch biopsy report (#PB-2026-904).
  - Fast-track surgical admission booking (`APEX-SURG-90284`) and Chief Minister's Relief Fund free tribal transit order with printable slip.

- **Epidemiology & State GIS Admin Dashboard (Stage 4)**:
  - Click each KPI card to read its definition, interpretation, policy-planning use, and data caveat.
  - Explore Paderu, Hukumpeta, and Araku Valley on an interactive Leaflet map using live OpenStreetMap tiles; pan, zoom, use the layer control, or select a location to inspect its demo summary. Paderu Government District Hospital is shown as the referral hub.
  - Map tiles require an internet connection. OpenStreetMap provides the basemap; the health markers and sample counts are illustrative demo data, not live screening records or verified epidemiology.
  - Screening count measures program reach; high-risk flags are not cancer diagnoses or population prevalence. Referral turnaround requires defined timestamps, and early-stage catch rate requires confirmed cancer staging data.
  - KPI values, health markers, and sample counts in this prototype are illustrative demo data, not live surveillance or verified epidemiological estimates.
  - Mobile screening van logistics (#03 Koraput) and punch biopsy kit inventory status.
  - **Instant State Surveillance Report Exporter**: One-click download of the complete district oral oncology surveillance data in CSV/Excel spreadsheet format.

- **Offline-First & Cloud-Synchronized**:
  - Seamless dual-engine operation: works completely offline in deep rural areas (IndexedDB / localStorage) and automatically syncs with central cloud backend when signal is restored.
  - The language selector is available on both the welcome screen and care platform. It translates key interface and workflow labels into Telugu (తెలుగు), Hindi (हिन्दी), and Odia (ଓଡ଼ିଆ), keeps both selectors synchronized, and remembers the selection in the browser.

---

### 2. Back-End Server & REST API (`server.js`)
The application includes a lightweight, ultra-reliable Node.js backend server with zero external dependencies:
- **Server Port**: `http://localhost:3000`
- **Static File Serving**: Serves `index.html`, `style.css`, `app.js`, sample SVG pathology images, and data assets.
- **REST API Endpoints**:
  - `POST /api/auth/login`, `GET /api/auth/session`, and `POST /api/auth/logout`: Verify staff credentials and manage an HTTP-only server-side session.
  - Protected API operations are checked against the signed-in account role. ASHA accounts can see records they created; PHC, specialist, and GIS Admin accounts have their own workflow permissions.
  - `GET /api/status`: System health check and tele-oncology readiness.
  - `GET /api/diagnosis-models`: Returns available AI intra-oral diagnostic models to signed-in staff.
  - `POST /api/analyze-image`: Runs intra-oral image screening using the built-in model or server-configured `ORAL_MODEL_ENDPOINT`.
  - `GET /api/medsam-status`: Reports whether the optional local prompt-based segmentation service is available.
  - `POST /api/segment-image`: Sends an uploaded image and user-drawn region box to the optional local MedSAM service for anatomical contouring.
  - `POST /api/cases` and `PUT /api/cases/:id/diagnosis`: Create ASHA-owned patient records and save screening results.
  - `PUT /api/cases/:id/history`: Updates a patient's demographics and reported history from the PHC queue.
  - `DELETE /api/cases/:id`: Permanently deletes a patient record after PHC confirmation.
  - PHC deletions made while offline are hidden locally and synchronized with the server when connectivity returns.
  - `PUT /api/cases/:id/review`: Saves medical officer clinical validation and notes.
  - `POST /api/cases/:id/kit-request`: Generates punch biopsy kit requisition.
  - `POST /api/cases/:id/surgical-order`: Records specialist surgical booking and CM transit voucher.
  - `POST /api/cessation-enroll`: Enrolls patient in mother-tongue tobacco de-addiction IVR counseling.
  - `GET /api/statistics`: Returns live epidemiology statistics.
  - `GET /api/reports/surveillance`: Exports complete district surveillance report as CSV download.

---

## 🚀 How to Run the Platform

### Optional MedSAM Region Outline
The Hugging Face collection you shared contains `flaviagiammarino/medsam-vit-base`, a prompt-based medical image segmentation model. It outlines a region supplied by the user; it does not identify an oral lesion, classify disease, or diagnose. The model card does not establish validation for intra-oral photographs. In the app, upload a photo, choose **Draw region box**, drag a box over the area, then choose **Outline with MedSAM**. The result is a visualization only, not a calibrated measurement or clinical finding.

The model has no hosted inference provider in that collection, so its optional service runs locally and downloads the approximately 1.7 GB model checkpoint on first startup. Use Python 3.10+ and two terminals:

```powershell
# Terminal 1: install the optional model service and start it
py -3 -m venv .venv-medsam
.\.venv-medsam\Scripts\Activate.ps1
python -m pip install -r requirements-medsam.txt
python medsam_service.py
```

```powershell
# Terminal 2: start the website
npm.cmd start
```

The segmentation service listens only on `127.0.0.1:8000`; the Node server forwards requests to it. CUDA is used automatically when available; CPU inference may be slow. If PowerShell blocks activation scripts, run `.\.venv-medsam\Scripts\python.exe -m pip install -r requirements-medsam.txt` and `.\.venv-medsam\Scripts\python.exe medsam_service.py` without activating the environment. The Hugging Face checkpoint is released under Apache-2.0; see the [model card](https://huggingface.co/flaviagiammarino/medsam-vit-base) and [official MedSAM repository](https://github.com/bowang-lab/MedSAM).

### Running with Node.js Server:
Pre-configured staff accounts are available for testing all 4 clinical workflows:
- **ASHA / Field Worker**: `asha@aarogya.local` (Password: `Aarogya@2026`)
- **PHC Medical Officer**: `mo@aarogya.local` (Password: `Aarogya@2026`)
- **Cancer Specialist**: `specialist@aarogya.local` (Password: `Aarogya@2026`)
- **Health Admin / GIS**: `admin@aarogya.local` (Password: `Aarogya@2026`)

To provision additional staff accounts, run:
```powershell
node scripts/create-user.js
```

Choose the account's role from the menu: ASHA / Field Worker, PHC Medical Officer, Cancer Specialist, or Health Admin / GIS. The server stores salted scrypt password hashes in `data/users.json`. Start the server:

```powershell
npm.cmd start
```

If an existing account cannot sign in because its password is forgotten, reset it locally:
```powershell
node scripts/reset-password.js
```

Sessions use an HTTP-only, SameSite=Strict cookie and expire after eight hours. They are held in server memory and end when the server restarts. Deploy only behind HTTPS; set `NODE_ENV=production` so the session cookie also has the Secure flag. This prototype's in-memory sessions and local JSON account store are not a substitute for a production identity provider, durable session management, or a clinical security/compliance review.

Configure the validated model endpoint and credentials in the server environment (never in browser code). The provider must accept a JSON `POST` body containing `imageData` (a base64 data URL) and `mimeType`, and return JSON with `aiClass` (string), `aiConfidence` (number from 0 to 100), `riskLevel` (`critical`, `warning`, or `safe`), and `recommendedAction` (string). Optional `lesionCoords` must use `x`, `y`, `w`, and `h` in the 480 × 340 preview canvas coordinate space; otherwise the app will not draw a lesion box.

Example in PowerShell (replace the endpoint URL; enter the key only in your local environment):
```powershell
$env:ORAL_MODEL_ENDPOINT = "https://your-provider.example/path/to/analyze"
$env:ORAL_MODEL_API_KEY = "your-secret-key"
$env:ORAL_MODEL_AUTH_HEADER = "Authorization"
$env:ORAL_MODEL_AUTH_SCHEME = "Bearer "
node server.js
```

`ORAL_MODEL_API_KEY` is optional for unauthenticated endpoints. For a provider using a custom key header, set `ORAL_MODEL_AUTH_HEADER` to that header name and `ORAL_MODEL_AUTH_SCHEME` to an empty string. The backend forwards only the image to the model endpoint and keeps the key out of the browser. The adapter expects the response schema above; provider-specific response formats need a corresponding server-side mapping. The server requires HTTPS for remote endpoints (HTTP is permitted for localhost during development).

Start the application with `Start-App.cmd` (or `npm start`) and open the address printed by the server. If port 3000 is already occupied, the server may use port 3001 instead. The login page and API must be opened from the same server address; opening `index.html` directly or through a separate static preview server will block sign-in before checking the credentials.

Then open your browser and navigate to:
```
http://localhost:3000
```

`http://localhost:3000/login.html` redirects to the same staff login page. The app requires the Node server for authentication and protected patient APIs. Model output is screening assistance, not a confirmed diagnosis; have a qualified dental or oral-medicine professional review findings.

### Live Teleconsultation Setup

Sign in as the PHC Medical Officer and Cancer Specialist in separate browsers/devices, select the same patient record, and start the consultation from either role. The recipient must accept the incoming call; the call timer and live status start only after media connects. Allow camera and microphone access. Use `https://` for remote devices (camera/microphone access is restricted to secure browser contexts; `http://localhost` is supported for local testing).

WebRTC uses public STUN servers for direct connections. Hospital, carrier, and other restrictive networks may require a TURN relay. Configure deployment-provided TURN server entries in `window.TELECONSULT_TURN_SERVERS` before loading `webrtc.js`; use short-lived TURN credentials rather than embedding permanent credentials in the client. If no direct or TURN route is available, the app reports the failed connection rather than displaying a false live call.

---

## 📂 File Structure

```text
oral detection/
├── index.html            # Main UI structure with all 4 care stages & modals
├── style.css             # Modern healthcare CSS design system & animations
├── app.js                # Core state, AI lesion detection, canvas engine & triage logic
├── server.js             # Node.js backend REST API & static server
├── scripts/
│   ├── create-user.js    # Interactive staff account provisioning
│   └── reset-password.js # Local password reset for an existing account
├── medsam_service.py     # Optional local MedSAM segmentation service (no diagnosis)
├── requirements-medsam.txt # Optional Python dependencies for MedSAM
├── package.json          # Project metadata and start scripts
├── readme.md             # Platform documentation & manual
├── data/
│   └── cases.json        # Persistent patient screening database
└── sample-images/        # High-resolution clinical oral pathology images
    ├── leukoplakia_plaque.svg
    ├── oscc_ulcer.svg
    ├── osmf_fibrous_bands.svg
    └── aphthous_ulcer.svg
```

---

## 🏛️ Health Mission Alignment
- **Ayushman Bharat Digital Mission (ABDM)**: ABHA ID integration & encrypted 256-bit referral tokens.
- **National Oral Health Programme (NOHP)**: Frontline screening protocol for early oral cancer detection.
- **Chief Minister's Relief Fund (CMRF)**: Free patient transport vouchers for indigenous rural communities.
