const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Aarogya Drishti - Complete System & Clinical Workflow Architecture</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 14mm 12mm 14mm 12mm;
      @bottom-right {
        content: counter(page);
      }
    }
    
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #1e293b;
      background-color: #ffffff;
      line-height: 1.5;
      font-size: 9.5pt;
      margin: 0;
      padding: 0;
    }

    .cover {
      page-break-after: always;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      height: 94vh;
      padding: 20px 10px;
    }

    .cover-header {
      border-bottom: 3px solid #0f766e;
      padding-bottom: 20px;
    }

    .brand-tag {
      display: inline-block;
      background: #0f766e;
      color: #ffffff;
      font-weight: 700;
      font-size: 8.5pt;
      letter-spacing: 1.5px;
      padding: 4px 12px;
      border-radius: 4px;
      text-transform: uppercase;
      margin-bottom: 12px;
    }

    .cover-title {
      font-size: 26pt;
      font-weight: 800;
      color: #0f172a;
      line-height: 1.15;
      margin: 8px 0;
    }

    .cover-subtitle {
      font-size: 13pt;
      color: #0d9488;
      font-weight: 600;
      margin-top: 4px;
      margin-bottom: 16px;
    }

    .cover-desc {
      font-size: 10pt;
      color: #475569;
      max-width: 90%;
      line-height: 1.6;
    }

    .cover-meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 16px;
      margin-top: 24px;
    }

    .meta-item strong {
      display: block;
      color: #0f766e;
      font-size: 8.5pt;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .meta-item span {
      font-size: 10pt;
      color: #1e293b;
      font-weight: 500;
    }

    .cover-stats {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-top: 24px;
    }

    .stat-box {
      background: #f0fdfa;
      border: 1px solid #ccfbf1;
      border-radius: 6px;
      padding: 12px 10px;
      text-align: center;
    }

    .stat-val {
      font-size: 14pt;
      font-weight: 800;
      color: #0f766e;
    }

    .stat-lbl {
      font-size: 7.5pt;
      font-weight: 600;
      color: #64748b;
      text-transform: uppercase;
    }

    .cover-footer {
      border-top: 1px solid #e2e8f0;
      padding-top: 14px;
      display: flex;
      justify-content: space-between;
      color: #64748b;
      font-size: 8pt;
    }

    .section {
      page-break-before: always;
      padding-top: 8px;
    }

    .section:first-of-type {
      page-break-before: auto;
    }

    h2 {
      color: #0f172a;
      font-size: 14pt;
      font-weight: 700;
      border-left: 4px solid #0f766e;
      padding-left: 10px;
      margin-top: 0;
      margin-bottom: 12px;
    }

    h3 {
      color: #0f766e;
      font-size: 11pt;
      font-weight: 600;
      margin-top: 14px;
      margin-bottom: 6px;
    }

    p {
      margin: 0 0 8px 0;
      color: #334155;
      text-align: justify;
    }

    .card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 12px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.02);
    }

    .card-header {
      font-weight: 700;
      color: #0f766e;
      font-size: 10pt;
      margin-bottom: 6px;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    .grid-4 {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
    }

    .stage-card {
      border-top: 3px solid #0f766e;
      background: #f8fafc;
      padding: 10px;
      border-radius: 6px;
      font-size: 8.5pt;
    }

    .stage-num {
      font-weight: 800;
      font-size: 11pt;
      color: #0f766e;
      margin-bottom: 2px;
    }

    .stage-title {
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 4px;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      margin: 10px 0;
      font-size: 8.5pt;
    }

    th, td {
      border: 1px solid #cbd5e1;
      padding: 6px 8px;
      text-align: left;
    }

    th {
      background-color: #f1f5f9;
      color: #0f172a;
      font-weight: 600;
    }

    tr:nth-child(even) td {
      background-color: #f8fafc;
    }

    .badge {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 7pt;
      font-weight: 700;
      text-transform: uppercase;
    }

    .badge-critical { background: #fee2e2; color: #991b1b; }
    .badge-warning { background: #fef3c7; color: #92400e; }
    .badge-safe { background: #dcfce7; color: #166534; }
    .badge-info { background: #e0f2fe; color: #075985; }

    .diagram-container {
      margin: 12px 0;
      text-align: center;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px;
    }

    .diagram-title {
      font-weight: 700;
      color: #0f766e;
      font-size: 9pt;
      margin-bottom: 8px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    svg {
      max-width: 100%;
      height: auto;
    }

    .flow-box {
      fill: #ffffff;
      stroke: #cbd5e1;
      stroke-width: 1.5;
      rx: 6;
    }

    .flow-text-title {
      font-family: inherit;
      font-size: 11px;
      font-weight: 700;
      fill: #0f172a;
    }

    .flow-text-sub {
      font-family: inherit;
      font-size: 9px;
      fill: #64748b;
    }

    .flow-arrow {
      stroke: #0f766e;
      stroke-width: 1.75;
      marker-end: url(#arrow);
      fill: none;
    }

    .flow-arrow-dashed {
      stroke: #64748b;
      stroke-width: 1.5;
      stroke-dasharray: 4,3;
      marker-end: url(#arrow-gray);
      fill: none;
    }
  </style>
</head>
<body>

  <!-- COVER PAGE -->
  <div class="cover">
    <div class="cover-header">
      <div class="brand-tag">Ayushman Bharat Digital Health & NOHP Architecture</div>
      <div class="cover-title">AAROGYA DRISHTI<br><span style="font-size:18pt; font-weight:600; color:#0f766e;">(आरोग्य दृष्टि) — ITDA PADERU</span></div>
      <div class="cover-subtitle">Complete System & Clinical Workflow Architecture Specification</div>
      <div class="cover-desc">
        A connected care tele-oncology ecosystem engineered for early oral cancer detection, real-time AI lesion classification, digital biopsy requisitions, WebRTC tumor board consultations, and district GIS surveillance across remote tribal settlements.
      </div>
    </div>

    <div>
      <div class="cover-meta-grid">
        <div class="meta-item">
          <strong>Application Name</strong>
          <span>Aarogya Drishti Tele-Oncology Platform</span>
        </div>
        <div class="meta-item">
          <strong>Geographical Scope</strong>
          <span>ITDA Paderu, Araku Valley, Hukumpeta Tribal Blocks</span>
        </div>
        <div class="meta-item">
          <strong>Clinical Target</strong>
          <span>OSCC, OPMD (Leukoplakia/Erythroplakia), OSMF, Aphthous</span>
        </div>
        <div class="meta-item">
          <strong>Operational Paradigm</strong>
          <span>Offline-First Field Engine + Cloud REST Synchronization</span>
        </div>
      </div>

      <div class="cover-stats">
        <div class="stat-box">
          <div class="stat-val">4</div>
          <div class="stat-lbl">Care Continuum Stages</div>
        </div>
        <div class="stat-box">
          <div class="stat-val">3</div>
          <div class="stat-lbl">Diagnostic AI Ensembles</div>
        </div>
        <div class="stat-box">
          <div class="stat-val">96.4%</div>
          <div class="stat-lbl">Malignancy Sensitivity</div>
        </div>
        <div class="stat-box">
          <div class="stat-val">&lt; 48h</div>
          <div class="stat-lbl">Referral-to-Biopsy SLA</div>
        </div>
      </div>
    </div>

    <div class="cover-footer">
      <span>Official Architecture Specification Document • v2.4</span>
      <span>National Tribal Oncology Initiative • Confidential & Clinical Grade</span>
    </div>
  </div>

  <!-- SECTION 1: MASTER CLINICAL WORKFLOW DIAGRAM -->
  <div class="section">
    <h2>1. Master End-to-End Clinical Care Continuum</h2>
    <p>
      The Aarogya Drishti platform coordinates four distinct clinical tiers to compress the oral cancer screening-to-treatment cycle from the customary 4-6 months down to under 72 hours in rural India.
    </p>

    <div class="diagram-container">
      <div class="diagram-title">Figure 1.0: End-to-End 4-Stage Clinical Care Continuum Flowchart</div>
      <svg viewBox="0 0 800 520" width="100%" height="450" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#0f766e" />
          </marker>
          <marker id="arrow-gray" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#64748b" />
          </marker>
          <marker id="arrow-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#e11d48" />
          </marker>
          <linearGradient id="g-asha" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#f0fdfa"/>
            <stop offset="100%" stop-color="#ccfbf1"/>
          </linearGradient>
          <linearGradient id="g-mo" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fffbeb"/>
            <stop offset="100%" stop-color="#fef3c7"/>
          </linearGradient>
          <linearGradient id="g-spec" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fdf2f8"/>
            <stop offset="100%" stop-color="#fce7f3"/>
          </linearGradient>
          <linearGradient id="g-admin" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#f0fdf4"/>
            <stop offset="100%" stop-color="#dcfce7"/>
          </linearGradient>
        </defs>

        <!-- STAGE 1: FIELD AI SCREENING -->
        <rect x="20" y="20" width="170" height="470" rx="8" fill="url(#g-asha)" stroke="#0d9488" stroke-width="1.5"/>
        <text x="105" y="45" text-anchor="middle" font-size="11" font-weight="800" fill="#0f766e">STAGE 1: FIELD SCREENING</text>
        <text x="105" y="60" text-anchor="middle" font-size="8.5" font-weight="600" fill="#64748b">ASHA Worker in Tribal Hamlet</text>

        <!-- Nodes in Stage 1 -->
        <rect x="35" y="80" width="140" height="52" rx="5" class="flow-box"/>
        <text x="105" y="100" text-anchor="middle" class="flow-text-title">1. Patient Intake</text>
        <text x="105" y="116" text-anchor="middle" class="flow-text-sub">ABHA ID / Ration Card</text>

        <rect x="35" y="150" width="140" height="52" rx="5" class="flow-box"/>
        <text x="105" y="170" text-anchor="middle" class="flow-text-title">2. Habit & Calipers</text>
        <text x="105" y="186" text-anchor="middle" class="flow-text-sub">Gutkha, Supari, Opening mm</text>

        <rect x="35" y="220" width="140" height="52" rx="5" class="flow-box"/>
        <text x="105" y="240" text-anchor="middle" class="flow-text-title">3. Image & AI Inference</text>
        <text x="105" y="256" text-anchor="middle" class="flow-text-sub">OralNet / ViT / Multimodal</text>

        <rect x="35" y="290" width="140" height="52" rx="5" class="flow-box"/>
        <text x="105" y="310" text-anchor="middle" class="flow-text-title">4. Saliency Heatmap</text>
        <text x="105" y="326" text-anchor="middle" class="flow-text-sub">Grad-CAM + Calipers Box</text>

        <!-- Decision Box -->
        <polygon points="105,360 165,395 105,430 45,395" fill="#ffffff" stroke="#ef4444" stroke-width="1.5"/>
        <text x="105" y="392" text-anchor="middle" font-size="9" font-weight="700" fill="#991b1b">Risk Level?</text>
        <text x="105" y="404" text-anchor="middle" font-size="7.5" fill="#64748b">Critical/Warn/Safe</text>

        <rect x="35" y="445" width="140" height="35" rx="4" fill="#fee2e2" stroke="#ef4444" stroke-width="1"/>
        <text x="105" y="462" text-anchor="middle" font-size="8.5" font-weight="700" fill="#991b1b">Generate Voucher</text>
        <text x="105" y="473" text-anchor="middle" font-size="7.5" fill="#7f1d1d">Voucher REF-849102 + SMS</text>

        <!-- Stage 1 internal arrows -->
        <path d="M 105 132 L 105 150" class="flow-arrow"/>
        <path d="M 105 202 L 105 220" class="flow-arrow"/>
        <path d="M 105 272 L 105 290" class="flow-arrow"/>
        <path d="M 105 342 L 105 360" class="flow-arrow"/>
        <path d="M 105 430 L 105 445" class="flow-arrow"/>

        <!-- DUAL ENGINE SYNC CONNECTOR -->
        <path d="M 175 462 L 220 462 L 220 180 L 235 180" class="flow-arrow-dashed"/>
        <rect x="185" y="280" width="46" height="50" rx="4" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1"/>
        <text x="208" y="298" text-anchor="middle" font-size="7.5" font-weight="700" fill="#334155">OFFLINE</text>
        <text x="208" y="309" text-anchor="middle" font-size="7" fill="#64748b">Cache</text>
        <text x="208" y="320" text-anchor="middle" font-size="7" font-weight="600" fill="#0f766e">Auto-Sync</text>

        <!-- STAGE 2: PHC DOCTOR TRIAGE -->
        <rect x="235" y="20" width="165" height="470" rx="8" fill="url(#g-mo)" stroke="#f59e0b" stroke-width="1.5"/>
        <text x="317" y="45" text-anchor="middle" font-size="11" font-weight="800" fill="#b45309">STAGE 2: PHC TRIAGE</text>
        <text x="317" y="60" text-anchor="middle" font-size="8.5" font-weight="600" fill="#64748b">Primary Health Center MO</text>

        <rect x="248" y="80" width="140" height="55" rx="5" class="flow-box"/>
        <text x="318" y="100" text-anchor="middle" class="flow-text-title">Clinical Triage Queue</text>
        <text x="318" y="116" text-anchor="middle" class="flow-text-sub">Search & Risk Filters</text>

        <rect x="248" y="155" width="140" height="55" rx="5" class="flow-box"/>
        <text x="318" y="175" text-anchor="middle" class="flow-text-title">Physical Examination</text>
        <text x="318" y="191" text-anchor="middle" class="flow-text-sub">Induration & Lymph Nodes</text>

        <rect x="248" y="230" width="140" height="55" rx="5" class="flow-box"/>
        <text x="318" y="250" text-anchor="middle" class="flow-text-title">Auxiliary In-Vivo Stains</text>
        <text x="318" y="266" text-anchor="middle" class="flow-text-sub">Toluidine Blue / Lugol's</text>

        <rect x="248" y="305" width="140" height="55" rx="5" class="flow-box"/>
        <text x="318" y="325" text-anchor="middle" class="flow-text-title">Habit Cessation IVR</text>
        <text x="318" y="341" text-anchor="middle" class="flow-text-sub">Telugu/Odia/Hindi Calls</text>

        <rect x="248" y="380" width="140" height="55" rx="5" fill="#fef3c7" stroke="#d97706" stroke-width="1"/>
        <text x="318" y="400" text-anchor="middle" font-size="9.5" font-weight="700" fill="#92400e">Punch Biopsy Requisition</text>
        <text x="318" y="416" text-anchor="middle" font-size="8" fill="#78350f">PB-KOR-2026 Kit Order</text>

        <!-- Stage 2 internal arrows -->
        <path d="M 318 135 L 318 155" class="flow-arrow"/>
        <path d="M 318 210 L 318 230" class="flow-arrow"/>
        <path d="M 318 285 L 318 305" class="flow-arrow"/>
        <path d="M 318 360 L 318 380" class="flow-arrow"/>

        <!-- Stage 2 to Stage 3 connector -->
        <path d="M 388 407 L 440 407 L 440 107 L 452 107" class="flow-arrow"/>

        <!-- STAGE 3: TELE-ONCOLOGY HUB -->
        <rect x="452" y="20" width="165" height="470" rx="8" fill="url(#g-spec)" stroke="#db2777" stroke-width="1.5"/>
        <text x="534" y="45" text-anchor="middle" font-size="11" font-weight="800" fill="#be185d">STAGE 3: TELE-ONCOLOGY</text>
        <text x="534" y="60" text-anchor="middle" font-size="8.5" font-weight="600" fill="#64748b">Tertiary Cancer Specialist</text>

        <rect x="465" y="80" width="140" height="55" rx="5" class="flow-box"/>
        <text x="535" y="100" text-anchor="middle" class="flow-text-title">Digital Pathology Docket</text>
        <text x="535" y="116" text-anchor="middle" class="flow-text-sub">Biopsy Slide Review</text>

        <rect x="465" y="160" width="140" height="65" rx="5" class="flow-box"/>
        <text x="535" y="180" text-anchor="middle" class="flow-text-title">WebRTC Consultation</text>
        <text x="535" y="196" text-anchor="middle" class="flow-text-sub">Doctor Cam & Voice Wave</text>
        <text x="535" y="210" text-anchor="middle" font-size="7.5" fill="#be185d">Low-Bandwidth Tribal Link</text>

        <rect x="465" y="250" width="140" height="55" rx="5" class="flow-box"/>
        <text x="535" y="270" text-anchor="middle" class="flow-text-title">Tumor Board Triage</text>
        <text x="535" y="286" text-anchor="middle" class="flow-text-sub">Surgical Resection Plan</text>

        <rect x="465" y="330" width="140" height="60" rx="5" fill="#fdf2f8" stroke="#db2777" stroke-width="1"/>
        <text x="535" y="350" text-anchor="middle" font-size="9" font-weight="700" fill="#9d174d">Surgical Admission</text>
        <text x="535" y="366" text-anchor="middle" font-size="8" fill="#831843">APEX-SURG-90284 Slot</text>
        <text x="535" y="378" text-anchor="middle" font-size="7" fill="#64748b">District Hospital Hub</text>

        <rect x="465" y="415" width="140" height="50" rx="5" fill="#ecfdf5" stroke="#059669" stroke-width="1"/>
        <text x="535" y="433" text-anchor="middle" font-size="8.5" font-weight="700" fill="#065f46">CMRF Transit Order</text>
        <text x="535" y="447" text-anchor="middle" font-size="7.5" fill="#047857">Free Tribal Transit Pass</text>

        <!-- Stage 3 internal arrows -->
        <path d="M 535 135 L 535 160" class="flow-arrow"/>
        <path d="M 535 225 L 535 250" class="flow-arrow"/>
        <path d="M 535 305 L 535 330" class="flow-arrow"/>
        <path d="M 535 390 L 535 415" class="flow-arrow"/>

        <!-- STAGE 4: STATE SURVEILLANCE & GIS -->
        <rect x="635" y="20" width="145" height="470" rx="8" fill="url(#g-admin)" stroke="#16a34a" stroke-width="1.5"/>
        <text x="707" y="45" text-anchor="middle" font-size="11" font-weight="800" fill="#15803d">STAGE 4: GIS ADMIN</text>
        <text x="707" y="60" text-anchor="middle" font-size="8.5" font-weight="600" fill="#64748b">Health Admin & Policy</text>

        <rect x="645" y="80" width="125" height="55" rx="5" class="flow-box"/>
        <text x="707" y="100" text-anchor="middle" class="flow-text-title">Real-Time KPIs</text>
        <text x="707" y="116" text-anchor="middle" class="flow-text-sub">Reach, Catch Rate, Turnaround</text>

        <rect x="645" y="160" width="125" height="65" rx="5" class="flow-box"/>
        <text x="707" y="180" text-anchor="middle" class="flow-text-title">Interactive GIS Map</text>
        <text x="707" y="196" text-anchor="middle" class="flow-text-sub">Leaflet OSM Hotspots</text>
        <text x="707" y="210" text-anchor="middle" font-size="7.5" fill="#15803d">Paderu & Araku Cluster</text>

        <rect x="645" y="250" width="125" height="60" rx="5" class="flow-box"/>
        <text x="707" y="270" text-anchor="middle" class="flow-text-title">Van Logistics</text>
        <text x="707" y="286" text-anchor="middle" class="flow-text-sub">Mobile Van #03 Koraput</text>
        <text x="707" y="298" text-anchor="middle" font-size="7" fill="#64748b">Stock: Biopsy Kits</text>

        <rect x="645" y="340" width="125" height="65" rx="5" fill="#f0fdf4" stroke="#16a34a" stroke-width="1"/>
        <text x="707" y="360" text-anchor="middle" font-size="8.5" font-weight="700" fill="#166534">District Report Exporter</text>
        <text x="707" y="375" text-anchor="middle" font-size="7.5" fill="#15803d">Instant CSV Export</text>
        <text x="707" y="388" text-anchor="middle" font-size="7" fill="#64748b">State Directorate Feed</text>

        <!-- Stage 4 internal arrows -->
        <path d="M 707 135 L 707 160" class="flow-arrow"/>
        <path d="M 707 225 L 707 250" class="flow-arrow"/>
        <path d="M 707 310 L 707 340" class="flow-arrow"/>

        <!-- Feed from all stages to Admin (broad dashed line across top) -->
        <path d="M 190 60 L 635 60" class="flow-arrow-dashed"/>
      </svg>
    </div>
  </div>

  <!-- SECTION 2: TECHNICAL ARCHITECTURE & DATA FLOW -->
  <div class="section">
    <h2>2. Full-Stack Technical Architecture & Data Flow</h2>
    <p>
      The platform employs an ultra-lightweight, resilient Node.js native backend server paired with an offline-first dual-engine client and a hybrid computer vision inference pipeline.
    </p>

    <div class="diagram-container">
      <div class="diagram-title">Figure 2.0: Full-Stack System Architecture & API Dispatch Topology</div>
      <svg viewBox="0 0 800 480" width="100%" height="420" xmlns="http://www.w3.org/2000/svg">
        <!-- 3 Horizontal Architecture Tiers -->
        <!-- Tier 1: Client -->
        <rect x="20" y="20" width="760" height="120" rx="6" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5"/>
        <text x="35" y="42" font-size="10" font-weight="800" fill="#0f766e">TIER 1: CLIENT PRESENTATION & OFFLINE ENGINE (BROWSER / PWA)</text>

        <rect x="35" y="55" width="135" height="70" rx="4" class="flow-box"/>
        <text x="102" y="75" text-anchor="middle" class="flow-text-title">Interactive Canvas</text>
        <text x="102" y="90" text-anchor="middle" class="flow-text-sub">Grad-CAM Overlay</text>
        <text x="102" y="103" text-anchor="middle" class="flow-text-sub">Digital Calipers (mm)</text>
        <text x="102" y="116" text-anchor="middle" font-size="7.5" fill="#0d9488">HTML5 2D Context</text>

        <rect x="185" y="55" width="135" height="70" rx="4" class="flow-box"/>
        <text x="252" y="75" text-anchor="middle" class="flow-text-title">WebRTC Room</text>
        <text x="252" y="90" text-anchor="middle" class="flow-text-sub">Low-Bandwidth Video</text>
        <text x="252" y="103" text-anchor="middle" class="flow-text-sub">Doctor Cam & Mic Mute</text>
        <text x="252" y="116" text-anchor="middle" font-size="7.5" fill="#db2777">Live Waveform Visual</text>

        <rect x="335" y="55" width="135" height="70" rx="4" class="flow-box"/>
        <text x="402" y="75" text-anchor="middle" class="flow-text-title">GIS Spatial Engine</text>
        <text x="402" y="90" text-anchor="middle" class="flow-text-sub">Leaflet.js + OSM Tiles</text>
        <text x="402" y="103" text-anchor="middle" class="flow-text-sub">Tribal Hotspot Clusters</text>
        <text x="402" y="116" text-anchor="middle" font-size="7.5" fill="#16a34a">Paderu Apex Hub</text>

        <rect x="485" y="55" width="135" height="70" rx="4" class="flow-box"/>
        <text x="552" y="75" text-anchor="middle" class="flow-text-title">Dual-Engine Sync</text>
        <text x="552" y="90" text-anchor="middle" class="flow-text-sub">IndexedDB Local Cache</text>
        <text x="552" y="103" text-anchor="middle" class="flow-text-sub">Offline Mutation Queue</text>
        <text x="552" y="116" text-anchor="middle" font-size="7.5" fill="#d97706">Auto Conflict Resolver</text>

        <rect x="635" y="55" width="130" height="70" rx="4" class="flow-box"/>
        <text x="700" y="75" text-anchor="middle" class="flow-text-title">i18n Translation</text>
        <text x="700" y="90" text-anchor="middle" class="flow-text-sub">Telugu (తెలుగు)</text>
        <text x="700" y="103" text-anchor="middle" class="flow-text-sub">Hindi (हिन्दी) & Odia</text>
        <text x="700" y="116" text-anchor="middle" font-size="7.5" fill="#64748b">Persistent Lang Store</text>

        <!-- Vertical Connectors between Client and Backend -->
        <path d="M 400 140 L 400 170" class="flow-arrow"/>
        <path d="M 410 170 L 410 140" class="flow-arrow-dashed"/>

        <!-- Tier 2: Backend -->
        <rect x="20" y="170" width="760" height="135" rx="6" fill="#f0fdfa" stroke="#0f766e" stroke-width="1.5"/>
        <text x="35" y="192" font-size="10" font-weight="800" fill="#0f766e">TIER 2: BACKEND APPLICATION GATEWAY (NODE.JS HTTP SERVER — PORT 3000)</text>

        <rect x="35" y="205" width="165" height="85" rx="4" class="flow-box"/>
        <text x="117" y="225" text-anchor="middle" class="flow-text-title">Auth & RBAC Guard</text>
        <text x="117" y="240" text-anchor="middle" class="flow-text-sub">POST /api/auth/login</text>
        <text x="117" y="253" text-anchor="middle" class="flow-text-sub">HTTP-only SameSite Cookie</text>
        <text x="117" y="266" text-anchor="middle" class="flow-text-sub">Salted Scrypt 64B Hashes</text>
        <text x="117" y="280" text-anchor="middle" font-size="7.5" fill="#0f766e">ASHA / MO / Spec / Admin</text>

        <rect x="215" y="205" width="170" height="85" rx="4" class="flow-box"/>
        <text x="300" y="225" text-anchor="middle" class="flow-text-title">Clinical Case Engine</text>
        <text x="300" y="240" text-anchor="middle" class="flow-text-sub">CRUD /api/cases</text>
        <text x="300" y="253" text-anchor="middle" class="flow-text-sub">PUT /cases/:id/diagnosis</text>
        <text x="300" y="266" text-anchor="middle" class="flow-text-sub">PUT /cases/:id/review</text>
        <text x="300" y="280" text-anchor="middle" font-size="7.5" fill="#0f766e">POST /kit-request & /surgical</text>

        <rect x="400" y="205" width="180" height="85" rx="4" class="flow-box"/>
        <text x="490" y="225" text-anchor="middle" class="flow-text-title">AI Diagnostics Dispatcher</text>
        <text x="490" y="240" text-anchor="middle" class="flow-text-sub">POST /api/analyze-image</text>
        <text x="490" y="253" text-anchor="middle" class="flow-text-sub">POST /api/segment-image</text>
        <text x="490" y="266" text-anchor="middle" class="flow-text-sub">Schema & Coordinate Normalizer</text>
        <text x="490" y="280" text-anchor="middle" font-size="7.5" fill="#0f766e">Payload Guard (25MB Limit)</text>

        <rect x="595" y="205" width="170" height="85" rx="4" class="flow-box"/>
        <text x="680" y="225" text-anchor="middle" class="flow-text-title">Surveillance & Reporting</text>
        <text x="680" y="240" text-anchor="middle" class="flow-text-sub">GET /api/statistics</text>
        <text x="680" y="253" text-anchor="middle" class="flow-text-sub">GET /api/reports/surveillance</text>
        <text x="680" y="266" text-anchor="middle" class="flow-text-sub">Live CSV Stream Generator</text>
        <text x="680" y="280" text-anchor="middle" font-size="7.5" fill="#0f766e">District Rollup KPI Calc</text>

        <!-- Vertical Connectors between Backend and Tier 3 -->
        <path d="M 490 290 L 490 335" class="flow-arrow"/>
        <path d="M 200 290 L 200 335" class="flow-arrow"/>

        <!-- Tier 3: AI Microservices & Data Persistence -->
        <rect x="20" y="335" width="760" height="130" rx="6" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5"/>
        <text x="35" y="355" font-size="10" font-weight="800" fill="#0f172a">TIER 3: AI INFERENCE MICROSERVICES & PERSISTENCE STORES</text>

        <!-- Persistence Sub-cluster -->
        <rect x="35" y="370" width="165" height="80" rx="4" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
        <text x="117" y="390" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0f172a">Storage Subsystem</text>
        <text x="117" y="405" text-anchor="middle" font-size="8" fill="#475569">data/cases.json (Screenings)</text>
        <text x="117" y="420" text-anchor="middle" font-size="8" fill="#475569">data/users.json (Credentials)</text>
        <text x="117" y="435" text-anchor="middle" font-size="7.5" fill="#64748b">Atomic File Read/Write</text>

        <!-- Model 1 -->
        <rect x="215" y="370" width="125" height="80" rx="4" fill="#ffffff" stroke="#0d9488" stroke-width="1"/>
        <text x="277" y="390" text-anchor="middle" font-size="9" font-weight="700" fill="#0f766e">OralNet-DeepVision</text>
        <text x="277" y="405" text-anchor="middle" font-size="7.5" fill="#475569">Multiclass CNN Pyramid</text>
        <text x="277" y="420" text-anchor="middle" font-size="8" font-weight="600" fill="#0d9488">96.4% Sens / 94.2% Spec</text>
        <text x="277" y="435" text-anchor="middle" font-size="7.5" fill="#64748b">Latency: 115ms</text>

        <!-- Model 2 -->
        <rect x="350" y="370" width="125" height="80" rx="4" fill="#ffffff" stroke="#0d9488" stroke-width="1"/>
        <text x="412" y="390" text-anchor="middle" font-size="9" font-weight="700" fill="#0f766e">Oral-ViT v1.8</text>
        <text x="412" y="405" text-anchor="middle" font-size="7.5" fill="#475569">Vision Transformer</text>
        <text x="412" y="420" text-anchor="middle" font-size="8" font-weight="600" fill="#0d9488">Dysplasia Boundary Atpy</text>
        <text x="412" y="435" text-anchor="middle" font-size="7.5" fill="#64748b">Latency: 165ms</text>

        <!-- Model 3 -->
        <rect x="485" y="370" width="135" height="80" rx="4" fill="#ffffff" stroke="#0d9488" stroke-width="1"/>
        <text x="552" y="390" text-anchor="middle" font-size="9" font-weight="700" fill="#0f766e">Multimodal-RiskNet</text>
        <text x="552" y="405" text-anchor="middle" font-size="7.5" fill="#475569">Optics + Habit Matrix</text>
        <text x="552" y="420" text-anchor="middle" font-size="8" font-weight="600" fill="#0d9488">Areca / Opening Factors</text>
        <text x="552" y="435" text-anchor="middle" font-size="7.5" fill="#64748b">97.2% High-Risk Sens</text>

        <!-- MedSAM Microservice -->
        <rect x="630" y="370" width="135" height="80" rx="4" fill="#fdf2f8" stroke="#db2777" stroke-width="1"/>
        <text x="697" y="390" text-anchor="middle" font-size="9" font-weight="700" fill="#be185d">MedSAM ViT-Base</text>
        <text x="697" y="405" text-anchor="middle" font-size="7.5" fill="#475569">FastAPI Microservice (8000)</text>
        <text x="697" y="420" text-anchor="middle" font-size="8" font-weight="600" fill="#db2777">Prompt Box Segmentation</text>
        <text x="697" y="435" text-anchor="middle" font-size="7.5" fill="#64748b">CUDA / CPU Zero-Shot</text>
      </svg>
    </div>
  </div>

  <!-- SECTION 3: PATIENT LIFECYCLE STATE MACHINE -->
  <div class="section">
    <h2>3. Patient Case Lifecycle State Machine</h2>
    <p>
      Every patient record transitions through formal, auditable clinical states. Strict access controls ensure that only accredited roles can advance or discharge cases.
    </p>

    <div class="diagram-container">
      <div class="diagram-title">Figure 3.0: State Machine & Clinical Risk Triage Transitions</div>
      <svg viewBox="0 0 800 360" width="100%" height="320" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="state-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#0f766e" />
          </marker>
        </defs>

        <!-- Start State -->
        <circle cx="50" cy="180" r="14" fill="#0f766e" />
        <circle cx="50" cy="180" r="9" fill="#ffffff" />
        <circle cx="50" cy="180" r="5" fill="#0f766e" />
        <text x="50" y="210" text-anchor="middle" font-size="8" font-weight="700" fill="#0f766e">START</text>

        <path d="M 64 180 L 105 180" stroke="#0f766e" stroke-width="2" marker-end="url(#state-arrow)"/>

        <!-- State 1: Registered -->
        <rect x="105" y="150" width="110" height="60" rx="6" fill="#f0fdfa" stroke="#0d9488" stroke-width="1.5"/>
        <text x="160" y="174" text-anchor="middle" font-size="9" font-weight="700" fill="#0f766e">Draft Intake</text>
        <text x="160" y="188" text-anchor="middle" font-size="7.5" fill="#64748b">Demographics + ABHA</text>
        <text x="160" y="200" text-anchor="middle" font-size="7" font-weight="600" fill="#0d9488">Habit Matrix Profiling</text>

        <path d="M 215 180 L 260 180" stroke="#0f766e" stroke-width="2" marker-end="url(#state-arrow)"/>

        <!-- State 2: AI Analyzed -->
        <rect x="260" y="150" width="115" height="60" rx="6" fill="#f0fdfa" stroke="#0d9488" stroke-width="1.5"/>
        <text x="317" y="174" text-anchor="middle" font-size="9" font-weight="700" fill="#0f766e">AI Diagnosed</text>
        <text x="317" y="188" text-anchor="middle" font-size="7.5" fill="#64748b">Multi-Class Softmax</text>
        <text x="317" y="200" text-anchor="middle" font-size="7" font-weight="600" fill="#0d9488">Grad-CAM Overlay</text>

        <!-- Branches from AI Diagnosed -->
        <!-- Branch Up: Safe / Benign -->
        <path d="M 375 165 L 430 110 L 460 110" stroke="#16a34a" stroke-width="1.5" marker-end="url(#state-arrow)" fill="none"/>
        <text x="400" y="125" font-size="7.5" font-weight="700" fill="#16a34a">Safe (Benign)</text>

        <rect x="460" y="85" width="130" height="50" rx="6" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
        <text x="525" y="106" text-anchor="middle" font-size="8.5" font-weight="700" fill="#166534">Monitored Discharge</text>
        <text x="525" y="120" text-anchor="middle" font-size="7.5" fill="#15803d">14-Day Spontaneous Review</text>

        <!-- Branch Forward: Warning / Critical -> PHC Triage -->
        <path d="M 375 180 L 460 180" stroke="#ef4444" stroke-width="2" marker-end="url(#state-arrow)"/>
        <text x="400" y="174" font-size="7.5" font-weight="700" fill="#dc2626">Critical/Warn</text>

        <rect x="460" y="150" width="130" height="60" rx="6" fill="#fef3c7" stroke="#d97706" stroke-width="1.5"/>
        <text x="525" y="174" text-anchor="middle" font-size="9" font-weight="700" fill="#92400e">PHC Validated</text>
        <text x="525" y="188" text-anchor="middle" font-size="7.5" fill="#78350f">Physical Exam + Dye</text>
        <text x="525" y="200" text-anchor="middle" font-size="7" font-weight="600" fill="#b45309">Biopsy Kit PB-KOR Ordered</text>

        <!-- Branch to Specialist / Telecon -->
        <path d="M 590 180 L 640 180" stroke="#0f766e" stroke-width="2" marker-end="url(#state-arrow)"/>

        <rect x="640" y="150" width="130" height="60" rx="6" fill="#fdf2f8" stroke="#db2777" stroke-width="1.5"/>
        <text x="705" y="174" text-anchor="middle" font-size="9" font-weight="700" fill="#9d174d">Tertiary Consultation</text>
        <text x="705" y="188" text-anchor="middle" font-size="7.5" fill="#701a75">WebRTC Tumor Board</text>
        <text x="705" y="200" text-anchor="middle" font-size="7" font-weight="600" fill="#db2777">Surg Slot APEX-SURG</text>

        <!-- Termination Circle -->
        <path d="M 705 210 L 705 270 L 535 270" stroke="#0f766e" stroke-width="1.5" marker-end="url(#state-arrow)" fill="none"/>
        <path d="M 590 110 L 620 110 L 620 270 L 535 270" stroke="#16a34a" stroke-width="1.5" fill="none"/>

        <circle cx="520" cy="270" r="14" fill="#0f172a" />
        <circle cx="520" cy="270" r="9" fill="#ffffff" />
        <circle cx="520" cy="270" r="5" fill="#0f172a" />
        <text x="520" y="300" text-anchor="middle" font-size="8" font-weight="700" fill="#0f172a">CASE RESOLVED</text>
      </svg>
    </div>

    <h3>Clinical Triage Threshold Matrix</h3>
    <table>
      <thead>
        <tr>
          <th>Condition Classification</th>
          <th>AI Risk Tier</th>
          <th>Probability Cutoff</th>
          <th>Mandatory Clinical Action</th>
          <th>Escalation SLA</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Oral Squamous Cell Carcinoma (OSCC)</strong></td>
          <td><span class="badge badge-critical">Critical</span></td>
          <td>&ge; 70% or Necrotic Score &gt; 0.15</td>
          <td>Immediate wedge biopsy kit dispatch; Fast-track Apex tertiary surgical booking</td>
          <td>&lt; 48 Hours</td>
        </tr>
        <tr>
          <td><strong>Erythroplakia / Dysplastic Plaque</strong></td>
          <td><span class="badge badge-critical">Critical</span></td>
          <td>&ge; 65% with High-Risk Site</td>
          <td>Urgent Toluidine Blue confirmation + Incisional biopsy</td>
          <td>&lt; 72 Hours</td>
        </tr>
        <tr>
          <td><strong>Oral Submucous Fibrosis (OSMF)</strong></td>
          <td><span class="badge badge-warning">Warning</span></td>
          <td>Mouth Opening &lt; 30mm + Blanching</td>
          <td>Intralesional corticosteroid injection + habit de-addiction IVR</td>
          <td>7 Days</td>
        </tr>
        <tr>
          <td><strong>Homogeneous Leukoplakia (OPMD)</strong></td>
          <td><span class="badge badge-warning">Warning</span></td>
          <td>&ge; 60% White Hyperkeratotic Plaque</td>
          <td>PHC Medical Officer clinical re-evaluation + Brush biopsy</td>
          <td>14 Days</td>
        </tr>
        <tr>
          <td><strong>Minor Aphthous Stomatitis (Benign)</strong></td>
          <td><span class="badge badge-safe">Safe</span></td>
          <td>&ge; 85% Soft Border Ulceration</td>
          <td>Topical soothing antiseptic gel; spontaneous resolution monitoring</td>
          <td>14 Days</td>
        </tr>
      </tbody>
    </table>
  </div>

  <!-- SECTION 4: ROLE ACCESS CONTROL & SECURITY -->
  <div class="section">
    <h2>4. Role-Based Access Control (RBAC) & Compliance</h2>
    <p>
      The system maintains strict cryptographic data boundaries to protect patient health information (PHI) while enabling frontline field operability in connectivity-deprived environments.
    </p>

    <table>
      <thead>
        <tr>
          <th>System Capability / API Endpoint</th>
          <th>ASHA / Field Worker</th>
          <th>PHC Medical Officer</th>
          <th>Cancer Specialist</th>
          <th>Health Admin / GIS</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Register Patient (ABHA & Demographics)</strong></td>
          <td><span class="badge badge-safe">Full Access</span></td>
          <td><span class="badge badge-safe">Full Access</span></td>
          <td><span class="badge badge-info">View Only</span></td>
          <td><span class="badge badge-info">View Only</span></td>
        </tr>
        <tr>
          <td><strong>Execute AI Image Screening (/api/analyze-image)</strong></td>
          <td><span class="badge badge-safe">Full Access</span></td>
          <td><span class="badge badge-safe">Full Access</span></td>
          <td><span class="badge badge-info">View Results</span></td>
          <td><span class="badge badge-info">View Metrics</span></td>
        </tr>
        <tr>
          <td><strong>Clinical Physical Exam Review (/review)</strong></td>
          <td><span class="badge badge-critical">No Access</span></td>
          <td><span class="badge badge-safe">Full Access</span></td>
          <td><span class="badge badge-safe">Full Access</span></td>
          <td><span class="badge badge-critical">No Access</span></td>
        </tr>
        <tr>
          <td><strong>Punch Biopsy Kit Dispatch (/kit-request)</strong></td>
          <td><span class="badge badge-critical">No Access</span></td>
          <td><span class="badge badge-safe">Full Access</span></td>
          <td><span class="badge badge-safe">Full Access</span></td>
          <td><span class="badge badge-critical">No Access</span></td>
        </tr>
        <tr>
          <td><strong>WebRTC Tele-Consultation & Surgical Booking</strong></td>
          <td><span class="badge badge-info">Patient Side</span></td>
          <td><span class="badge badge-info">Assisting MO</span></td>
          <td><span class="badge badge-safe">Lead Specialist</span></td>
          <td><span class="badge badge-critical">No Access</span></td>
        </tr>
        <tr>
          <td><strong>State GIS Surveillance & Report Export</strong></td>
          <td><span class="badge badge-critical">No Access</span></td>
          <td><span class="badge badge-critical">No Access</span></td>
          <td><span class="badge badge-critical">No Access</span></td>
          <td><span class="badge badge-safe">Full Access</span></td>
        </tr>
      </tbody>
    </table>

    <div class="grid-2" style="margin-top:14px;">
      <div class="card">
        <div class="card-header">🔐 Cryptographic Session Integrity</div>
        <p style="font-size:8pt; margin-bottom:4px;">
          Staff accounts are authenticated using <strong>scrypt</strong> salted key derivation (N=16384, r=8, p=1). Active sessions are issued random 256-bit cryptographically secure tokens stored in <code>HttpOnly, SameSite=Lax</code> cookies with an 8-hour TTL.
        </p>
      </div>
      <div class="card">
        <div class="card-header">📡 Resilient Dual-Engine Offline Operation</div>
        <p style="font-size:8pt; margin-bottom:4px;">
          When an ASHA worker screens in deep valley hamlets with zero cellular connectivity, all registrations, habit assessments, and AI diagnostic coordinates are committed to client IndexedDB storage. Upon network handshake, mutations are synchronized automatically.
        </p>
      </div>
    </div>

    <div style="margin-top: 20px; border-top: 1px solid #cbd5e1; padding-top: 10px; font-size: 7.5pt; color: #64748b; display: flex; justify-content: space-between;">
      <span>Aarogya Drishti Integrated Architecture • ITDA Paderu Oral Oncology Care Delivery</span>
      <span>Page 4 of 4 • End of Specification</span>
    </div>
  </div>

</body>
</html>
`;

const htmlPath = path.join(__dirname, 'Aarogya_Drishti_Workflow_Specification.html');
const pdfPath = path.join(__dirname, 'Aarogya_Drishti_Workflow_Specification.pdf');

fs.writeFileSync(htmlPath, htmlContent, 'utf8');
console.log('Generated HTML specification at:', htmlPath);

const chromePath = 'C:\\\\Program Files\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe';
console.log('Rendering PDF via Chrome headless...');

try {
  execFileSync(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--no-pdf-header-footer',
    `--print-to-pdf=${pdfPath}`,
    htmlPath
  ], { stdio: 'inherit' });

  if (fs.existsSync(pdfPath)) {
    const stats = fs.statSync(pdfPath);
    console.log(`SUCCESS: PDF created at ${pdfPath} (${stats.size} bytes)`);
  } else {
    console.error('ERROR: PDF file was not created.');
    process.exit(1);
  }
} catch (err) {
  console.error('Execution error:', err.message);
  process.exit(1);
}
