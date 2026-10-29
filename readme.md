# AAROGYA DRISHTI (आरोग्य दृष्टि)
### AI-Assisted Oral Cancer Screening & Tele-Oncology Platform for Indigenous & Remote Villages

**Aarogya Drishti** is a comprehensive, client-side digital tele-oncology application engineered to bridge healthcare disparity in remote and tribal belts. It addresses high-risk oral potentially malignant disorders (OPMD) and oral squamous cell carcinomas (OSCC) by unifying frontline screening with rapid specialist tele-triage.

---

## 🚀 Key Features

### 1. 4-Stage Continuous Care Workflow
- **ASHA / Field Worker Portal**:
  - Offline-first indigenous patient intake with ABHA ID integration.
  - Multi-habit matrix tracking (Betel Quid, Khaini, Supari, Bidi, Gutkha, Mahua).
  - Anatomic site mapping & inter-incisal mouth opening measurement.
  - Interactive HTML5 canvas with simulated sample-case findings, illustrative lesion overlays, heatmap toggle, and measurement calipers. These are demonstrations, not diagnostic output.
  - Instant encrypted referral voucher generation (`REF-849102`).
  
- **PHC Medical Officer Triage**:
  - Sample-case triage queue with browser-only clinical-review checklist, notes, and optional auxiliary-test recording.
  - Demo review and kit-request statuses are held in memory only; no patient system, laboratory, inventory, or dispatch service is connected.
  - Kit requests are simulated references only and do not dispatch medical supplies.

- **Tertiary Tele-Oncology Hub**:
  - Simulated low-bandwidth WebRTC encrypted video consult room with live call timer.
  - Side-by-side digital histopathology review docket.
  - Fast-track surgical admission & Chief Minister's Relief Fund transit order.

- **Epidemiology & GIS Administrative Dashboard**:
  - Key Performance Indicator (KPI) metrics (12,840+ village screenings, 79.2% early-stage catch rate, 4.2-day turnaround down from 45 days).
  - Interactive SVG GIS hotspot map of endemic tribal belts (Koraput, Mayurbhanj, Dumka).
  - Mobile screening van logistics & punch biopsy kit inventory status.

### 2. Built-in Utilities
- **Offline Simulation Mode**: Toggle between Cloud Sync and Offline IndexedDB Caching mode to demonstrate intermittent rural connectivity.
- **Language Selector**: Offline interface translations for key screening and workflow controls in English, Hindi (हिन्दी), Odia (ଓଡ଼ିଆ), and Telugu (తెలుగు). Santhali (संथाली) remains listed as a planned language and currently displays the English interface with a notice. No external translation service is used.
- **Demo Entry Screen**: A responsive, multilingual welcome screen leads into the sample dashboard. It is not authentication: it has no sign-in, access control, or patient-data protection. Do not enter credentials or real patient information.
- **Custom Image Upload**: Preview a selected image locally in the browser. The app does not analyze uploaded images or detect cancer; a clinically validated diagnostic model is not connected. Sample-case scores and overlays are simulated demonstrations.

---

## 📁 File Structure

```text
aarogya-drishti/
├── index.html       # Clean HTML5 structure linking CSS and JS
├── styles.css       # Complete modern styling & CSS design system
├── app.js           # Interactive state, canvas rendering & triage logic
└── README.md        # Comprehensive platform documentation