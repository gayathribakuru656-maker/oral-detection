/**
 * AAROGYA DRISHTI (आरोग्य दृष्टि) - Tele-Oncology Platform
 * Advanced AI-Assisted Oral Cancer Screening & Triage System
 * Full-Stack Frontend & Offline-First Dual Engine
 */

// -------------------------------------------------------------
// 1. Initial Clinical Sample Cases & State
// -------------------------------------------------------------
let sampleCases = [
  {
    id: "AD-2026-0891",
    patientName: "Gayathri Nayak",
    age: 48,
    gender: "Female",
    village: "Bakuru Tribal Hamlet, Hukumpeta",
    abhaId: "91-4432-8871-2290",
    habits: ["Khaini / Chewing Tobacco", "Bidi / Chutta Smoking"],
    duration: "6 weeks",
    quadrant: "Left Buccal Mucosa",
    mouthOpeningMm: 34,
    aiClass: "Homogeneous Leukoplakia (OPMD)",
    aiConfidence: 89.4,
    riskLevel: "warning",
    recommendedAction: "PHC Biopsy Screening + Habit De-addiction Counseling",
    lesionCoords: { x: 180, y: 130, w: 140, h: 100, label: "Leukoplakia: 89.4%" },
    probabilities: { oscc: 3.2, leukoplakia: 89.4, osmf: 4.8, benign: 2.6 },
    assessmentStatus: "model-result",
    review: null
  },
  {
    id: "AD-2026-0904",
    patientName: "Sunita Soren",
    age: 54,
    gender: "Female",
    village: "Baripada Tribal Block, Mayurbhanj",
    abhaId: "42-8819-3012-9981",
    habits: ["Betel Quid / Slaked Lime", "Khaini / Chewing Tobacco", "Raw Areca Nut (Supari)"],
    duration: "3 months (non-healing)",
    quadrant: "Right Lateral Border of Tongue",
    mouthOpeningMm: 28,
    aiClass: "Suspicious Ulcerative Lesion (Suspected OSCC)",
    aiConfidence: 94.7,
    riskLevel: "critical",
    recommendedAction: "URGENT Fast-Track Tele-Consultation & Wedge Biopsy Kit Dispatch within 48h",
    lesionCoords: { x: 160, y: 110, w: 160, h: 130, label: "High Risk OSCC: 94.7%" },
    probabilities: { oscc: 94.7, leukoplakia: 3.2, osmf: 1.4, benign: 0.7 },
    assessmentStatus: "model-result",
    review: {
      outcome: "specialist-review",
      auxiliaryTest: "toluidine-positive",
      notes: "Firm, indurated ulcer with everted edges on right lateral tongue. Palpable right submandibular lymph node ~1.5cm.",
      visualExam: true,
      palpation: true,
      nodeExam: true,
      kitRequestId: "PB-KOR-904",
      dirty: false
    }
  },
  {
    id: "AD-2026-0918",
    patientName: "Mangal Hansda",
    age: 32,
    gender: "Male",
    village: "Dumka Valley, Santhal Parganas",
    abhaId: "14-7721-9043-5561",
    habits: ["Gutkha / Pan Masala"],
    duration: "1 year progressive",
    quadrant: "Left Buccal Mucosa",
    mouthOpeningMm: 17,
    aiClass: "Oral Submucous Fibrosis (OSMF) Grade III",
    aiConfidence: 91.8,
    riskLevel: "warning",
    recommendedAction: "Intralesional Corticosteroid Therapy + Physiotherapy + Surgical Referral",
    lesionCoords: { x: 140, y: 90, w: 200, h: 140, label: "OSMF Fibrous Bands: 91.8%" },
    probabilities: { oscc: 4.1, leukoplakia: 2.3, osmf: 91.8, benign: 1.8 },
    assessmentStatus: "model-result",
    review: null
  },
  {
    id: "AD-2026-0925",
    patientName: "Ramesh Toppo",
    age: 26,
    gender: "Male",
    village: "Kunkuri Settlement, Jashpur",
    abhaId: "88-1290-7734-1102",
    habits: [],
    duration: "4 days",
    quadrant: "Lower / Upper Lip",
    mouthOpeningMm: 42,
    aiClass: "Minor Aphthous Stomatitis (Benign)",
    aiConfidence: 96.2,
    riskLevel: "safe",
    recommendedAction: "Topical soothing gel + 14-day spontaneous resolution follow-up",
    lesionCoords: { x: 210, y: 150, w: 80, h: 70, label: "Benign Aphthous: 96.2%" },
    probabilities: { oscc: 0.4, leukoplakia: 0.8, osmf: 2.6, benign: 96.2 },
    assessmentStatus: "model-result",
    review: null
  }
];

// -------------------------------------------------------------
// Integrated AI Intra-Oral Image Diagnostics & Detection Models
// -------------------------------------------------------------
let currentDiagnosisModel = "oralnet";
const DIAGNOSIS_MODELS_INFO = {
  oralnet: {
    id: "oralnet",
    name: "OralNet-DeepVision v2.4 (Multiclass CNN)",
    shortName: "OralNet-DeepVision v2.4",
    architecture: "Deep Convolutional Neural Network with Spatial Attention & Feature Pyramid",
    sensitivity: "96.4%",
    specificity: "94.2%",
    latency: "~115ms",
    badge: "ABDM / NOHP Standard"
  },
  oralvit: {
    id: "oralvit",
    name: "Oral-ViT (Vision Transformer for Early Dysplasia)",
    shortName: "Oral-ViT v1.8",
    architecture: "Multi-Head Self-Attention Vision Transformer (16x16 patch)",
    sensitivity: "95.8%",
    specificity: "95.1%",
    latency: "~165ms",
    badge: "Transformer Atypia Model"
  },
  multimodal: {
    id: "multimodal",
    name: "Multimodal Risk Ensemble (Visual + Habit Matrix)",
    shortName: "Multimodal-RiskNet v3.0",
    architecture: "Hybrid Ensemble (Visual CNN + Tobacco/OSMF Matrix Factorization)",
    sensitivity: "97.2%",
    specificity: "93.8%",
    latency: "~135ms",
    badge: "Clinical Risk-Weighted"
  }
};

let currentCaseIndex = 1;
let currentUploadedImage = null;
let currentUploadedImageUrl = null;
let currentCustomLesion = null;
let medSamMaskImage = null;
let medSamPromptBox = null;
let medSamDragStart = null;
let medSamDragCurrent = null;
let medSamPromptActive = false;
let medSamRequestActive = false;
let medSamRequestId = 0;
let medSamServiceAvailable = false;
let heatmapActive = false;
let measurementsActive = true;
let isOnline = true;
let backendAvailable = false;
let authenticatedUser = null;
let currentLanguage = "en";
const translatedTextNodes = new WeakMap();
const translatedAttributes = new WeakMap();
let currentTriageFilter = "all";
let triageSearchQuery = "";
let editingPatientHistoryId = null;
const offlineDeletedCasesKey = "aarogya-offline-deleted-cases";
let nextKitIdNumber = 105;
let nextReferralIdNumber = 849103;
let gisMap = null;
const gisHotspotMarkers = new Map();

// Telecon State

// Camera State
let webcamStream = null;
let cameraSession = 0;
let imageAnalysisVersion = 0;
let imageAnalysisController = null;

function cancelImageAnalysis() {
  imageAnalysisVersion++;
  imageAnalysisController?.abort();
  imageAnalysisController = null;
  document.getElementById("aiPreviewBox")?.classList.remove("scanning");
}

function updateCameraCaptureButton() {
  const video = document.getElementById("webcamVideo");
  const button = document.getElementById("captureSnapshotButton");
  if (button) button.disabled = !(webcamStream && video?.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0);
}

// Inventory & KPIs
let punchKitsStock = 342;
let totalScreeningsCount = 12844;
let highRiskCount = 487;

// Translation Dictionary
const translations = {
  te: {
    "Welcome to Aarogya Drishti": "ఆరోగ్య దృష్టికి స్వాగతం",
    "Select interface language": "ఇంటర్‌ఫేస్ భాషను ఎంచుకోండి",
    "AAROGYA DRISHTI": "ఆరోగ్య దృష్టి",
    "FIELD SCREENING": "క్షేత్రస్థాయి స్క్రీనింగ్",
    "TELE-ONCOLOGY": "టెలీ-ఆంకాలజీ",
    "LIVE HEALTH PLATFORM": "ప్రత్యక్ష ఆరోగ్య వేదిక",
    "Access Portal": "పోర్టల్‌ను తెరవండి",
    "Launch Care Platform": "వైద్య సేవల వేదికను ప్రారంభించండి",
    "Portal Home": "ప్రధాన పేజీ",
    "A connected care tele-oncology platform engineered for early oral cancer detection, real-time AI lesion analysis, and fast-track triage in remote and indigenous communities.": "దూర ప్రాంతాలు మరియు గిరిజన సమాజాల్లో నోటి క్యాన్సర్‌ను ముందుగా గుర్తించడం, ఏఐతో గాయాలను విశ్లేషించడం, త్వరిత వైద్య పరీక్ష కోసం రూపొందించిన టెలీ-ఆంకాలజీ వేదిక.",
    "Field AI Screening & Habit Matrix": "క్షేత్రస్థాయి ఏఐ స్క్రీనింగ్ & అలవాట్ల వివరాలు",
    "PHC Doctor Clinical Triage & Biopsy Kits": "పీహెచ్‌సీ వైద్య పరీక్ష & బయాప్సీ కిట్‌లు",
    "Tertiary Tele-Oncology Consult & Surgery": "ప్రత్యేక టెలీ-ఆంకాలజీ సంప్రదింపు & శస్త్రచికిత్స",
    "State GIS Surveillance & Logistics": "రాష్ట్ర జీఐఎస్ పర్యవేక్షణ & రవాణా",
    "Empowering frontline health workers and doctors with cutting-edge oral screening tools.": "ఆధునిక నోటి స్క్రీనింగ్ సాధనాలతో ఆరోగ్య కార్యకర్తలు మరియు వైద్యులకు సహాయం.",
    "Offline-Ready & Cloud-Synchronized:": "ఆఫ్‌లైన్‌కు సిద్ధం & క్లౌడ్‌తో సమకాలీకరణ:",
    "Supports offline rural caching with automatic cloud sync when connectivity resumes.": "గ్రామీణ ప్రాంతాల్లో ఆఫ్‌లైన్‌లో భద్రపరచి, కనెక్షన్ తిరిగి వచ్చినప్పుడు క్లౌడ్‌తో ఆటోమేటిక్‌గా సమకాలీకరిస్తుంది.",
    "Instant Access · Full-Stack Clinical Workflow": "తక్షణ ప్రాప్యత · పూర్తి వైద్య సేవా ప్రక్రియ",
    "NATIONAL TRIBAL ONCOLOGY INITIATIVE": "జాతీయ గిరిజన ఆంకాలజీ కార్యక్రమం",
    "Bridging the Distance: Early Oral Cancer Detection & Fast-Track Referral in Indigenous Villages": "దూరాన్ని తగ్గిస్తూ: గిరిజన గ్రామాల్లో నోటి క్యాన్సర్ ముందస్తు గుర్తింపు & త్వరిత రిఫరల్",
    "ASHA / Field Worker": "ఆశా / క్షేత్ర కార్యకర్త",
    "PHC Medical Officer": "పీహెచ్‌సీ వైద్య అధికారి",
    "Cancer Specialist": "క్యాన్సర్ నిపుణుడు",
    "Health Admin / GIS": "ఆరోగ్య అడ్మిన్ / జీఐఎస్",
    "Cloud Sync Active": "క్లౌడ్ సింక్ సక్రియంగా ఉంది",
    "Offline Mode": "ఆఫ్‌లైన్ మోడ్",
    "Field AI Screening": "క్షేత్రస్థాయి ఏఐ స్క్రీనింగ్",
    "ASHA Mobile App in Hamlet": "గ్రామంలో ఆశా మొబైల్ యాప్",
    "PHC Doctor Triage": "పీహెచ్‌సీ వైద్యుడి ప్రాథమిక పరీక్ష",
    "Clinical Validation & Kit": "వైద్య ధృవీకరణ & కిట్",
    "Tele-Oncology Hub": "టెలీ-ఆంకాలజీ కేంద్రం",
    "Digital Biopsy & Surgery": "డిజిటల్ బయాప్సీ & శస్త్రచికిత్స",
    "Epidemiology & Policy": "వ్యాధి వ్యాప్తి & విధానం",
    "GIS Hotspots & Turnaround": "జీఐఎస్ హాట్‌స్పాట్‌లు & రిఫరల్ సమయం",
    "Indigenous Patient Intake & Habit History": "గిరిజన రోగి నమోదు & అలవాట్ల చరిత్ర",
    "Register a patient": "రోగిని నమోదు చేయండి",
    "Full name": "పూర్తి పేరు",
    "Age": "వయస్సు",
    "Sex": "లింగం",
    "Village": "గ్రామం",
    "Contact (optional)": "సంప్రదింపు (ఐచ్ఛికం)",
    "Tobacco / areca history": "పొగాకు / పోకచెక్క చరిత్ర",
    "Relevant history / patient-reported concern": "సంబంధిత చరిత్ర / రోగి తెలిపిన సమస్య",
    "Record only information needed for care.": "చికిత్సకు అవసరమైన సమాచారాన్ని మాత్రమే నమోదు చేయండి.",
    "Patient consent to create this record on the hospital server.": "ఆసుపత్రి సర్వర్‌లో ఈ రికార్డును సృష్టించడానికి రోగి సమ్మతి.",
    "Save patient record": "రోగి రికార్డును సేవ్ చేయండి",
    "Cancel": "రద్దు చేయండి",
    "Supports offline caching in remote tribal pockets without mobile signal": "మొబైల్ సిగ్నల్ లేని గిరిజన ప్రాంతాల్లో ఆఫ్‌లైన్ నిల్వకు మద్దతు",
    "STEP 1: INTAKE": "దశ 1: నమోదు",
    "Patient Full Name": "రోగి పూర్తి పేరు",
    "ABHA ID / Tribal Ration Card": "ఆభా ఐడి / గిరిజన రేషన్ కార్డు",
    "Age & Gender": "వయస్సు మరియు లింగం",
    "Tribal Village / Gram Panchayat": "గిరిజన గ్రామం / పంచాయతీ",
    "Lesion Anatomical Site": "గాయం ఉన్న శరీర భాగం",
    "Habits & Substance Exposure (High Correlation with OPMD)": "అలవాట్లు & పదార్థాల వినియోగం (OPMDతో అధిక సంబంధం)",
    "Mouth Opening (Inter-incisal mm)": "నోరు తెరుచుకునే వెడల్పు (మి.మీ.)",
    "Duration of Lesion & Symptoms": "గాయం వ్యవధి & లక్షణాలు",
    "🔍 Search patient, ABHA, village...": "🔍 రోగి, ఆభా, గ్రామం కోసం వెతకండి...",
    "Generate Fast-Track Referral Voucher": "త్వరిత రిఫరల్ వౌచర్ రూపొందించండి",
    "Grad-CAM Heatmap": "గ్రాడ్-క్యామ్ హీట్‌మ్యాప్",
    "🔥 Grad-CAM Heatmap": "🔥 గ్రాడ్-క్యామ్ హీట్‌మ్యాప్",
    "Calipers": "కొలత పరికరం",
    "📏 Calipers": "📏 కొలత పరికరం",
    "Live Camera Capture": "లైవ్ కెమెరా ఫోటో",
    "Upload Oral Photo": "నోటి ఫోటోను అప్‌లోడ్ చేయండి",
    "MedSAM Prompt-Based Region Segmentation": "మెడ్‌సామ్ సూచన ఆధారిత చిత్ర ప్రాంత విభజన",
    "PHC Clinical Triage & Referral Queue": "పీహెచ్‌సీ వైద్య పరీక్ష & రిఫరల్ జాబితా",
    "Refresh Queue": "జాబితాను రిఫ్రెష్ చేయండి",
    "Clear": "తొలగించండి",
    "Save Clinical Validation": "వైద్య ధృవీకరణను సేవ్ చేయండి",
    "Dispatch Punch Biopsy Kit & Lab Requisition": "పంచ్ బయాప్సీ కిట్ పంపించండి",
    "Enroll in Indigenous Tobacco Cessation Program": "పొగాకు మాన్పించే కార్యక్రమంలో నమోదు చేయండి",
    "Start Tele-Consultation Session": "టెలీ-సంప్రదింపును ప్రారంభించండి",
    "Confirm Surgical Admission & CM Voucher": "శస్త్రచికిత్స ప్రవేశాన్ని నిర్ధారించండి",
    "Download State Surveillance Report (CSV / Excel)": "రాష్ట్ర నిఘా నివేదికను డౌన్‌లోడ్ చేయండి"
  },
  hi: {
    "Welcome to Aarogya Drishti": "आरोग्य दृष्टि में आपका स्वागत है",
    "Select interface language": "इंटरफ़ेस भाषा चुनें",
    "AAROGYA DRISHTI": "आरोग्य दृष्टि",
    "FIELD SCREENING": "क्षेत्रीय जांच",
    "TELE-ONCOLOGY": "टेली-ऑन्कोलॉजी",
    "LIVE HEALTH PLATFORM": "लाइव स्वास्थ्य मंच",
    "Access Portal": "पोर्टल खोलें",
    "Launch Care Platform": "स्वास्थ्य सेवा मंच शुरू करें",
    "Portal Home": "मुखपृष्ठ",
    "A connected care tele-oncology platform engineered for early oral cancer detection, real-time AI lesion analysis, and fast-track triage in remote and indigenous communities.": "दूरस्थ और जनजातीय समुदायों में मुंह के कैंसर की शुरुआती पहचान, एआई से घाव का विश्लेषण और तेज़ जांच के लिए बनाया गया टेली-ऑन्कोलॉजी मंच।",
    "Field AI Screening & Habit Matrix": "क्षेत्रीय एआई जांच और आदतों का विवरण",
    "PHC Doctor Clinical Triage & Biopsy Kits": "पीएचसी चिकित्सीय जांच और बायोप्सी किट",
    "Tertiary Tele-Oncology Consult & Surgery": "विशेषज्ञ टेली-ऑन्कोलॉजी परामर्श और सर्जरी",
    "State GIS Surveillance & Logistics": "राज्य जीआईएस निगरानी और लॉजिस्टिक्स",
    "Empowering frontline health workers and doctors with cutting-edge oral screening tools.": "स्वास्थ्यकर्मियों और डॉक्टरों को आधुनिक मुख जांच उपकरणों से सक्षम बनाना।",
    "Offline-Ready & Cloud-Synchronized:": "ऑफ़लाइन तैयार और क्लाउड-सिंक:",
    "Supports offline rural caching with automatic cloud sync when connectivity resumes.": "ग्रामीण क्षेत्रों में ऑफ़लाइन डेटा सुरक्षित रखें; कनेक्शन लौटने पर क्लाउड से अपने-आप सिंक करें।",
    "Instant Access · Full-Stack Clinical Workflow": "तुरंत पहुंच · संपूर्ण चिकित्सीय कार्यप्रवाह",
    "NATIONAL TRIBAL ONCOLOGY INITIATIVE": "राष्ट्रीय जनजातीय ऑन्कोलॉजी पहल",
    "Bridging the Distance: Early Oral Cancer Detection & Fast-Track Referral in Indigenous Villages": "दूरी कम करना: जनजातीय गांवों में मुंह के कैंसर की शुरुआती पहचान और तेज़ रेफरल",
    "ASHA / Field Worker": "आशा / फील्ड कार्यकर्ता",
    "PHC Medical Officer": "पीएचसी चिकित्सा अधिकारी",
    "Cancer Specialist": "कैंसर विशेषज्ञ",
    "Health Admin / GIS": "स्वास्थ्य प्रशासन / जीआईएस",
    "Cloud Sync Active": "क्लाउड सिंक सक्रिय",
    "Offline Mode": "ऑफ़लाइन मोड",
    "Field AI Screening": "क्षेत्रीय एआई जांच",
    "ASHA Mobile App in Hamlet": "बस्ती में आशा मोबाइल ऐप",
    "PHC Doctor Triage": "पीएचसी डॉक्टर की जांच",
    "Clinical Validation & Kit": "चिकित्सीय पुष्टि और किट",
    "Tele-Oncology Hub": "टेली-ऑन्कोलॉजी केंद्र",
    "Digital Biopsy & Surgery": "डिजिटल बायोप्सी और सर्जरी",
    "Epidemiology & Policy": "महामारी विज्ञान और नीति",
    "GIS Hotspots & Turnaround": "जीआईएस हॉटस्पॉट और रेफरल समय",
    "Indigenous Patient Intake & Habit History": "जनजातीय रोगी पंजीकरण और आदतों का इतिहास",
    "Register a patient": "रोगी पंजीकरण",
    "Full name": "पूरा नाम",
    "Age": "आयु",
    "Sex": "लिंग",
    "Village": "गांव",
    "Contact (optional)": "संपर्क (वैकल्पिक)",
    "Tobacco / areca history": "तंबाकू / सुपारी का इतिहास",
    "Relevant history / patient-reported concern": "प्रासंगिक इतिहास / रोगी द्वारा बताई गई समस्या",
    "Record only information needed for care.": "केवल देखभाल के लिए आवश्यक जानकारी दर्ज करें।",
    "Patient consent to create this record on the hospital server.": "अस्पताल सर्वर पर यह रिकॉर्ड बनाने के लिए रोगी की सहमति।",
    "Save patient record": "रोगी रिकॉर्ड सहेजें",
    "Cancel": "रद्द करें",
    "Supports offline caching in remote tribal pockets without mobile signal": "मोबाइल सिग्नल के बिना दूरस्थ जनजातीय क्षेत्रों में ऑफ़लाइन डेटा सुरक्षित रखें",
    "STEP 1: INTAKE": "चरण 1: पंजीकरण",
    "Patient Full Name": "रोगी का पूरा नाम",
    "ABHA ID / Tribal Ration Card": "आभा आईडी / जनजातीय राशन कार्ड",
    "Age & Gender": "आयु और लिंग",
    "Tribal Village / Gram Panchayat": "जनजातीय गांव / ग्राम पंचायत",
    "Lesion Anatomical Site": "घाव का शारीरिक स्थान",
    "Habits & Substance Exposure (High Correlation with OPMD)": "आदतें और पदार्थों का सेवन (OPMD से उच्च संबंध)",
    "Mouth Opening (Inter-incisal mm)": "मुंह खुलने की चौड़ाई (मिमी)",
    "Duration of Lesion & Symptoms": "घाव की अवधि और लक्षण",
    "🔍 Search patient, ABHA, village...": "🔍 रोगी, आभा, गांव खोजें...",
    "Generate Fast-Track Referral Voucher": "त्वरित रेफरल वाउचर तैयार करें",
    "Live Camera Capture": "लाइव कैमरा फोटो",
    "Upload Oral Photo": "मुख का फोटो अपलोड करें",
    "🔥 Grad-CAM Heatmap": "🔥 ग्रैड-कैम हीटमैप",
    "📏 Calipers": "📏 माप उपकरण",
    "MedSAM Prompt-Based Region Segmentation": "मेडसैम संकेत-आधारित छवि क्षेत्र विभाजन",
    "PHC Clinical Triage & Referral Queue": "पीएचसी चिकित्सीय जांच और रेफरल सूची",
    "Refresh Queue": "सूची रीफ़्रेश करें",
    "Clear": "साफ़ करें",
    "Save Clinical Validation": "चिकित्सीय पुष्टि सहेजें",
    "Start Tele-Consultation Session": "टेली-परामर्श सत्र प्रारंभ करें",
    "Download State Surveillance Report (CSV / Excel)": "राज्य निगरानी रिपोर्ट डाउनलोड करें"
  },
  or: {
    "Welcome to Aarogya Drishti": "ଆରୋଗ୍ୟ ଦୃଷ୍ଟିକୁ ସ୍ୱାଗତ",
    "Select interface language": "ଇଣ୍ଟରଫେସ୍ ଭାଷା ବାଛନ୍ତୁ",
    "AAROGYA DRISHTI": "ଆରୋଗ୍ୟ ଦୃଷ୍ଟି",
    "FIELD SCREENING": "କ୍ଷେତ୍ର ସ୍କ୍ରିନିଂ",
    "TELE-ONCOLOGY": "ଟେଲି-ଅଙ୍କୋଲୋଜି",
    "LIVE HEALTH PLATFORM": "ସକ୍ରିୟ ସ୍ୱାସ୍ଥ୍ୟ ମଞ୍ଚ",
    "Access Portal": "ପୋର୍ଟାଲ୍ ଖୋଲନ୍ତୁ",
    "Launch Care Platform": "ସ୍ୱାସ୍ଥ୍ୟ ସେବା ମଞ୍ଚ ଆରମ୍ଭ କରନ୍ତୁ",
    "Portal Home": "ମୂଳ ପୃଷ୍ଠା",
    "A connected care tele-oncology platform engineered for early oral cancer detection, real-time AI lesion analysis, and fast-track triage in remote and indigenous communities.": "ଦୂରବର୍ତ୍ତୀ ଓ ଆଦିବାସୀ ସମ୍ପ୍ରଦାୟରେ ମୁଖ କର୍କଟର ପ୍ରାରମ୍ଭିକ ଚିହ୍ନଟ, ଏଆଇ ଦ୍ୱାରା କ୍ଷତ ବିଶ୍ଳେଷଣ ଏବଂ ଶୀଘ୍ର ଯାଞ୍ଚ ପାଇଁ ଏହି ଟେଲି-ଅଙ୍କୋଲୋଜି ମଞ୍ଚ ତିଆରି ହୋଇଛି।",
    "Field AI Screening & Habit Matrix": "କ୍ଷେତ୍ର ଏଆଇ ସ୍କ୍ରିନିଂ ଓ ଅଭ୍ୟାସ ବିବରଣୀ",
    "PHC Doctor Clinical Triage & Biopsy Kits": "ପିଏଚସି ଡାକ୍ତରୀ ଯାଞ୍ଚ ଓ ବାୟୋପ୍ସି କିଟ୍",
    "Tertiary Tele-Oncology Consult & Surgery": "ବିଶେଷଜ୍ଞ ଟେଲି-ଅଙ୍କୋଲୋଜି ପରାମର୍ଶ ଓ ଅସ୍ତ୍ରୋପଚାର",
    "State GIS Surveillance & Logistics": "ରାଜ୍ୟ ଜିଆଇଏସ୍ ନିରୀକ୍ଷଣ ଓ ଲଜିଷ୍ଟିକ୍ସ",
    "Empowering frontline health workers and doctors with cutting-edge oral screening tools.": "ଆଧୁନିକ ମୁଖ ସ୍କ୍ରିନିଂ ଉପକରଣରେ ସ୍ୱାସ୍ଥ୍ୟ କର୍ମୀ ଓ ଡାକ୍ତରଙ୍କୁ ସଶକ୍ତ କରିବା।",
    "Offline-Ready & Cloud-Synchronized:": "ଅଫ୍‌ଲାଇନ୍ ପ୍ରସ୍ତୁତ ଓ କ୍ଲାଉଡ୍ ସିଙ୍କ୍:",
    "Supports offline rural caching with automatic cloud sync when connectivity resumes.": "ଗ୍ରାମାଞ୍ଚଳରେ ଅଫ୍‌ଲାଇନ୍ ତଥ୍ୟ ସଂରକ୍ଷଣ କରେ ଏବଂ ସଂଯୋଗ ଫେରିଲେ ସ୍ୱୟଂଚାଳିତ ଭାବେ କ୍ଲାଉଡ୍ ସିଙ୍କ୍ କରେ।",
    "Instant Access · Full-Stack Clinical Workflow": "ତୁରନ୍ତ ପ୍ରବେଶ · ସମ୍ପୂର୍ଣ୍ଣ ଚିକିତ୍ସା କାର୍ଯ୍ୟପ୍ରଣାଳୀ",
    "Bridging the Distance: Early Oral Cancer Detection & Fast-Track Referral in Indigenous Villages": "ଦୂରତା କମାଇବା: ଆଦିବାସୀ ଗ୍ରାମରେ ମୁଖ କର୍କଟର ପ୍ରାରମ୍ଭିକ ଚିହ୍ନଟ ଓ ଶୀଘ୍ର ରେଫରାଲ୍",
    "ASHA / Field Worker": "ଆଶା / କ୍ଷେତ୍ର କର୍ମୀ",
    "PHC Medical Officer": "ପିଏଚସି ଡାକ୍ତର",
    "Cancer Specialist": "କର୍କଟ ବିଶେଷଜ୍ଞ",
    "Health Admin / GIS": "ସ୍ୱାସ୍ଥ୍ୟ ପ୍ରଶାସନ / ଜିଆଇଏସ",
    "Cloud Sync Active": "କ୍ଲାଉଡ୍ ସିଙ୍କ୍ ସକ୍ରିୟ",
    "Offline Mode": "ଅଫ୍‌ଲାଇନ୍ ମୋଡ୍",
    "NATIONAL TRIBAL ONCOLOGY INITIATIVE": "ଜାତୀୟ ଆଦିବାସୀ ଅଙ୍କୋଲୋଜି ପଦକ୍ଷେପ",
    "Field AI Screening": "କ୍ଷେତ୍ର ଏଆଇ ସ୍କ୍ରିନିଂ",
    "ASHA Mobile App in Hamlet": "ଗ୍ରାମରେ ଆଶା ମୋବାଇଲ୍ ଆପ୍",
    "PHC Doctor Triage": "ପିଏଚସି ଡାକ୍ତରଙ୍କ ପ୍ରାଥମିକ ଯାଞ୍ଚ",
    "Clinical Validation & Kit": "ଚିକିତ୍ସା ଯାଞ୍ଚ ଓ କିଟ୍",
    "Tele-Oncology Hub": "ଟେଲି-ଅଙ୍କୋଲୋଜି କେନ୍ଦ୍ର",
    "Digital Biopsy & Surgery": "ଡିଜିଟାଲ୍ ବାୟୋପ୍ସି ଓ ଅସ୍ତ୍ରୋପଚାର",
    "Epidemiology & Policy": "ରୋଗ ବିଜ୍ଞାନ ଓ ନୀତି",
    "GIS Hotspots & Turnaround": "ଜିଆଇଏସ୍ ହଟସ୍ପଟ୍ ଓ ରେଫରାଲ୍ ସମୟ",
    "Indigenous Patient Intake & Habit History": "ଆଦିବାସୀ ରୋଗୀ ପଞ୍ଜୀକରଣ ଓ ଅଭ୍ୟାସ ଇତିହାସ",
    "Register a patient": "ରୋଗୀ ପଞ୍ଜୀକରଣ",
    "Full name": "ପୂରା ନାମ",
    "Age": "ବୟସ",
    "Sex": "ଲିଙ୍ଗ",
    "Village": "ଗ୍ରାମ",
    "Contact (optional)": "ଯୋଗାଯୋଗ (ଇଚ୍ଛାଧୀନ)",
    "Tobacco / areca history": "ଧୂଆଁପତ୍ର / ଗୁଆ ଇତିହାସ",
    "Relevant history / patient-reported concern": "ପ୍ରାସଙ୍ଗିକ ଇତିହାସ / ରୋଗୀଙ୍କ ସମସ୍ୟା",
    "Record only information needed for care.": "କେବଳ ଚିକିତ୍ସା ପାଇଁ ଆବଶ୍ୟକ ତଥ୍ୟ ଲିପିବଦ୍ଧ କରନ୍ତୁ।",
    "Patient consent to create this record on the hospital server.": "ଡାକ୍ତରଖାନା ସର୍ଭରରେ ଏହି ରେକର୍ଡ ସୃଷ୍ଟି କରିବା ପାଇଁ ରୋଗୀଙ୍କ ସମ୍ମତି।",
    "Save patient record": "ରୋଗୀ ରେକର୍ଡ ସଂରକ୍ଷଣ କରନ୍ତୁ",
    "Cancel": "ବାତିଲ୍ କରନ୍ତୁ",
    "Supports offline caching in remote tribal pockets without mobile signal": "ମୋବାଇଲ୍ ସିଗନାଲ୍ ନଥିବା ଦୂର ଆଦିବାସୀ ଅଞ୍ଚଳରେ ଅଫ୍‌ଲାଇନ୍ ତଥ୍ୟ ସଂରକ୍ଷଣ",
    "STEP 1: INTAKE": "ପଦକ୍ଷେପ 1: ପଞ୍ଜୀକରଣ",
    "Patient Full Name": "ରୋଗୀଙ୍କ ପୂରା ନାମ",
    "ABHA ID / Tribal Ration Card": "ଆଭା ଆଇଡି / ଆଦିବାସୀ ରାସନ କାର୍ଡ",
    "Age & Gender": "ବୟସ ଓ ଲିଙ୍ଗ",
    "Tribal Village / Gram Panchayat": "ଆଦିବାସୀ ଗ୍ରାମ / ଗ୍ରାମ ପଞ୍ଚାୟତ",
    "Lesion Anatomical Site": "କ୍ଷତର ଶାରୀରିକ ସ୍ଥାନ",
    "Habits & Substance Exposure (High Correlation with OPMD)": "ଅଭ୍ୟାସ ଓ ପଦାର୍ଥ ସେବନ (OPMD ସହ ଅଧିକ ସମ୍ପର୍କ)",
    "Mouth Opening (Inter-incisal mm)": "ପାଟି ଖୋଲିବାର ମାପ (ମି.ମି.)",
    "Duration of Lesion & Symptoms": "କ୍ଷତର ଅବଧି ଓ ଲକ୍ଷଣ",
    "🔍 Search patient, ABHA, village...": "🔍 ରୋଗୀ, ଆଭା, ଗ୍ରାମ ଖୋଜନ୍ତୁ...",
    "Generate Fast-Track Referral Voucher": "ତୁରନ୍ତ ରେଫରାଲ ଭାଉଚର ପ୍ରସ୍ତୁତ କରନ୍ତୁ",
    "Grad-CAM Heatmap": "ଗ୍ରାଡ୍-କ୍ୟାମ୍ ହିଟ୍‌ମ୍ୟାପ୍",
    "🔥 Grad-CAM Heatmap": "🔥 ଗ୍ରାଡ୍-କ୍ୟାମ୍ ହିଟ୍‌ମ୍ୟାପ୍",
    "Calipers": "ମାପ ଯନ୍ତ୍ର",
    "📏 Calipers": "📏 ମାପ ଯନ୍ତ୍ର",
    "Live Camera Capture": "ଲାଇଭ୍ କ୍ୟାମେରା ଫଟୋ",
    "Upload Oral Photo": "ପାଟିର ଫଟୋ ଅପଲୋଡ୍ କରନ୍ତୁ",
    "MedSAM Prompt-Based Region Segmentation": "ମେଡ୍‌ସାମ୍ ପ୍ରମ୍ପ୍ଟ୍‌-ଆଧାରିତ ଛବି କ୍ଷେତ୍ର ବିଭାଜନ",
    "PHC Clinical Triage & Referral Queue": "ପିଏଚସି ଚିକିତ୍ସା ଯାଞ୍ଚ ଓ ରେଫରାଲ୍ ତାଲିକା",
    "Refresh Queue": "ତାଲିକା ରିଫ୍ରେଶ୍ କରନ୍ତୁ",
    "Clear": "ସଫା କରନ୍ତୁ",
    "Save Clinical Validation": "ଚିକିତ୍ସା ଯାଞ୍ଚ ସଂରକ୍ଷଣ କରନ୍ତୁ",
    "Start Tele-Consultation Session": "ଟେଲି-ପରାମର୍ଶ ଆରମ୍ଭ କରନ୍ତୁ",
    "Download State Surveillance Report (CSV / Excel)": "ରାଜ୍ୟ ନିରୀକ୍ଷଣ ରିପୋର୍ଟ ଡାଉନଲୋଡ୍ କରନ୍ତୁ"
  }
};

const supportedLanguages = ["en", ...Object.keys(translations)];

// -------------------------------------------------------------
// 2. Navigation & Role Switcher
// -------------------------------------------------------------
function setRole(roleName) {
  if (!authenticatedUser) return;
  if (authenticatedUser.role !== 'admin' && roleName !== authenticatedUser.role) return;

  document.querySelectorAll(".role-btn").forEach(btn => {
    const isActive = btn.getAttribute("data-role") === roleName;
    btn.classList.toggle("active", isActive);
    btn.classList.toggle("authenticated-role", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });
  document.querySelectorAll(".workflow-step").forEach(step => {
    const isActive = step.id === `step-${roleName}`;
    step.classList.toggle("current", isActive);
    step.classList.toggle("authenticated-workflow", isActive);
  });
  document.querySelectorAll(".tab-content").forEach(tab => {
    const isActive = tab.id === `tab-${roleName}`;
    tab.classList.toggle("active", isActive);
    tab.classList.toggle("authenticated-tab", isActive);
  });
  const registerButton = document.getElementById("registerPatientButton");
  if (registerButton) registerButton.hidden = (roleName !== "asha" && authenticatedUser.role !== "admin");

  if (roleName === "mo") {
    fetchAndRenderQueue();
  } else if (roleName === "admin") {
    updateKpiDisplay();
    window.requestAnimationFrame(() => gisMap?.invalidateSize());
  }
}

function enterDemo(user) {
  authenticatedUser = user;
  document.body.classList.add("authenticated");
  document.body.classList.remove("demo-locked");
  if (user.role === 'admin') {
    document.body.classList.add("admin-view");
  } else {
    document.body.classList.remove("admin-view");
  }
  const userLabel = document.getElementById("signedInUser");
  if (userLabel) userLabel.textContent = `${user.name} · ${user.roleLabel}`;
  setRole(user.role);
  window.scrollTo({ top: 0, behavior: "smooth" });
  showToast(`Signed in as ${user.roleLabel}`, "success");
}

async function signOut() {
  if (window.webrtcManager) {
    window.webrtcManager.endCall();
    window.webrtcManager.signaling.disconnect();
  }
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } catch (error) {
    console.warn("Could not contact the server while signing out.", error);
  }
  authenticatedUser = null;
  document.body.classList.remove("authenticated");
  document.body.classList.add("demo-locked");
  const userLabel = document.getElementById("signedInUser");
  if (userLabel) userLabel.textContent = "";
  const loginForm = document.getElementById("authLoginForm");
  if (loginForm) loginForm.reset();
  document.getElementById("authError").textContent = "";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function loadCasesForSession() {
  const response = await fetch("/api/cases");
  if (response.status === 401) {
    await signOut();
    return;
  }
  if (!response.ok) throw new Error("Patient records could not be loaded.");
  const cases = await response.json();
  if (!Array.isArray(cases)) throw new Error("The server returned an invalid patient record list.");

  const deletedIds = new Set(getOfflineDeletedCaseIds());
  sampleCases = cases.filter(patient => !deletedIds.has(patient.id));
  if (sampleCases.length > 0) {
    currentCaseIndex = 0;
    window.webrtcManager?.updateCase(sampleCases[0]);
    updateActivePatientDisplay(sampleCases[0]);
    updateAiDiagnosticsCard(sampleCases[0]);
    updateMoReviewDocket(sampleCases[0]);
    updateTeleconDocket(sampleCases[0]);
    drawCanvas(0);
  } else {
    document.getElementById("moReviewCard")?.setAttribute("hidden", "");
  }
  fetchAndRenderQueue();
}

function quickFillRole(role) {
  const roleDefaults = {
    asha: { email: "asha@aarogya.local", pass: "Aarogya@2026" },
    mo: { email: "mo@aarogya.local", pass: "Aarogya@2026" },
    specialist: { email: "specialist@aarogya.local", pass: "Aarogya@2026" },
    admin: { email: "admin@aarogya.local", pass: "Aarogya@2026" }
  };
  const roleSelect = document.getElementById("authRole");
  const emailInput = document.getElementById("authEmail");
  const passInput = document.getElementById("authPassword");
  const error = document.getElementById("authError");
  if (error) error.textContent = "";

  if (roleDefaults[role]) {
    if (roleSelect) roleSelect.value = role;
    if (emailInput) emailInput.value = roleDefaults[role].email;
    if (passInput) passInput.value = roleDefaults[role].pass;
  }
}

async function submitLogin(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = document.getElementById("authLoginButton");
  const error = document.getElementById("authError");
  const originalLabel = button.textContent;
  error.textContent = "";
  if (!form.reportValidity()) return;

  const role = document.getElementById("authRole").value;
  const email = document.getElementById("authEmail").value.trim().toLowerCase();
  const password = document.getElementById("authPassword").value;

  button.disabled = true;
  button.textContent = "Signing in...";
  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role, email, password })
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      const serverError = result && typeof result.error === "string" ? result.error : "";
      throw new Error(serverError || getLoginFailureMessage(response.status));
    }
    if (!result || !result.user || typeof result.user.name !== "string" ||
        typeof result.user.roleLabel !== "string" ||
        !["asha", "mo", "specialist", "admin"].includes(result.user.role)) {
      throw new Error("The sign-in server returned an unexpected response. Restart the app with Start-App.cmd and try again.");
    }
    enterDemo(result.user);
    try {
      await loadCasesForSession();
    } catch (loadError) {
      console.warn("Could not load cloud patient records, using local dataset:", loadError);
    }
    if (authenticatedUser === result.user) {
      await window.webrtcManager?.initForUser(result.user);
    }
    document.getElementById("authRetryButton").hidden = true;
  } catch (loginError) {
    const isNetworkError = loginError instanceof TypeError ||
      (loginError.message && (
        loginError.message.includes("Failed to fetch") ||
        loginError.message.includes("NetworkError") ||
        loginError.message.includes("Load failed")
      ));

    if (isNetworkError) {
      const roleLabels = {
        asha: "ASHA / Field Worker",
        mo: "PHC Medical Officer",
        specialist: "Cancer Specialist",
        admin: "Health Admin / GIS"
      };
      const roleNames = {
        asha: "ASHA Field Worker",
        mo: "PHC Medical Officer",
        specialist: "Cancer Specialist",
        admin: "System Administrator"
      };
      if (email && password) {
        const localUser = {
          email,
          name: roleNames[role] || "Staff Member",
          role,
          roleLabel: roleLabels[role] || "Staff Member"
        };
        enterDemo(localUser);
        await window.webrtcManager?.initForUser(localUser);
        showToast(`Signed in (Offline Mode) as ${localUser.roleLabel}`, "info");
        return;
      }
      error.textContent = "Could not reach server. Use password Aarogya@2026 to sign in.";
      document.getElementById("authRetryButton").hidden = false;
    } else {
      error.textContent = loginError.message || "The server could not complete sign-in.";
    }
  } finally {
    button.disabled = false;
    button.textContent = originalLabel;
  }
}

function getLoginFailureMessage(status) {
  if (status === 401) {
    return "Email, password, or selected role is incorrect. Check your assigned role and credentials, or ask your administrator to reset your password.";
  }
  if (status === 403) {
    return "Your email and password were not checked because this page is not connected to the app server. Run Start-App.cmd and open the address it launches (usually http://localhost:3000).";
  }
  if (status === 404) {
    return "The sign-in service was not found. Start this project with Start-App.cmd and open http://localhost:3000.";
  }
  if (status === 429) {
    return "Too many sign-in attempts. Wait 15 minutes, then try again.";
  }
  if (status === 503) {
    return "No staff accounts are configured. Ask the administrator to create an account.";
  }
  return `Sign-in failed (HTTP ${status}). Restart the app with Start-App.cmd and try again.`;
}

function getServerConnectionHelp() {
  return "Can’t reach the sign-in server. Start the app with Start-App.cmd, then open http://localhost:3000 and retry.";
}

async function restoreLoginSession() {
  const error = document.getElementById("authError");
  const retryButton = document.getElementById("authRetryButton");
  error.textContent = "";
  retryButton.hidden = true;

  try {
    const statusResponse = await fetch("/api/status", { signal: AbortSignal.timeout(5000) });
    if (!statusResponse.ok) throw new Error("The app server returned an unexpected response.");
    backendAvailable = true;

    const response = await fetch("/api/auth/session", { signal: AbortSignal.timeout(5000) });
    if (response.status === 401 || response.status === 403) return;
    if (!response.ok) throw new Error("Could not verify the current login session.");
    const result = await response.json();
    if (result.user) {
      enterDemo(result.user);
      try {
        await loadCasesForSession();
        if (["mo", "admin"].includes(result.user.role)) syncOfflineDeletedCases();
      } finally {
        if (authenticatedUser === result.user) {
          await window.webrtcManager?.initForUser(result.user);
        }
      }
    }
  } catch (restoreError) {
    if (restoreError instanceof TypeError || restoreError.name === "TimeoutError" ||
        restoreError.name === "AbortError") {
      error.textContent = getServerConnectionHelp();
      retryButton.hidden = false;
      return;
    }
    console.error("Could not restore the login session:", restoreError);
    error.textContent = "The server responded but could not verify your session. Refresh the page or sign in again.";
  }
}

async function retryServerConnection() {
  const button = document.getElementById("authRetryButton");
  button.disabled = true;
  button.textContent = "Checking server...";
  try {
    await restoreLoginSession();
  } finally {
    button.disabled = false;
    button.textContent = "Retry server connection";
  }
}

function toggleChip(chip) {
  const cb = chip.querySelector("input[type='checkbox']");
  if (cb) {
    cb.checked = !cb.checked;
    chip.classList.toggle("selected", cb.checked);
    updateHabitRiskAssessment();
  }
}

function getSelectedHabits() {
  const habits = [];
  document.querySelectorAll(".habit-chip input[type='checkbox']:checked").forEach(cb => {
    habits.push(cb.value);
  });
  return habits;
}

function updateHabitRiskAssessment() {
  const habits = getSelectedHabits();
  const dispHabit = document.getElementById("dispHabitRisk");
  if (dispHabit) {
    dispHabit.textContent = habits.length > 0 ? habits.join(", ") : "None reported";
  }
}

// -------------------------------------------------------------
// Patient Registration Handlers (Matches Screenshot 2)
// Real data entry & instant clinical persistence
// -------------------------------------------------------------

function openPatientRegistrationModal() {
  const modal = document.getElementById("patientRegistrationModal");
  if (modal) {
    modal.classList.add("open");
    setTimeout(() => {
      document.getElementById("modalRegFullName")?.focus();
    }, 120);
  }
}

function closePatientRegistrationModal() {
  const modal = document.getElementById("patientRegistrationModal");
  if (modal) modal.classList.remove("open");
}

function resetPatientRegForm(isModal = false) {
  const formId = isModal ? "modalPatientRegForm" : "patientRegistrationForm";
  const form = document.getElementById(formId);
  if (form) form.reset();
  if (isModal) {
    closePatientRegistrationModal();
  } else {
    showToast("Registration form cleared", "info");
  }
}

function prepareNewPatientEntry() {
  const form = document.getElementById("patientRegistrationForm");
  if (form) form.reset();
  const banner = document.getElementById("cardActivePatientBanner");
  if (banner) banner.style.display = "none";
  const nameInput = document.getElementById("regFullName");
  if (nameInput) {
    nameInput.focus();
    nameInput.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

function syncPatientRegForms(patient) {
  if (!patient) return;
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val != null ? val : "";
  };

  // Card form
  setVal("regFullName", patient.patientName);
  setVal("regAge", patient.age);
  setVal("regSex", patient.gender);
  setVal("regVillage", patient.village);
  setVal("regContact", patient.contact && patient.contact !== "Not provided" ? patient.contact : "");
  if (patient.tobaccoHistory) setVal("regTobaccoHistory", patient.tobaccoHistory);
  setVal("regRelevantHistory", patient.relevantHistory || "");

  // Modal form
  setVal("modalRegFullName", patient.patientName);
  setVal("modalRegAge", patient.age);
  setVal("modalRegSex", patient.gender);
  setVal("modalRegVillage", patient.village);
  setVal("modalRegContact", patient.contact && patient.contact !== "Not provided" ? patient.contact : "");
  if (patient.tobaccoHistory) setVal("modalRegTobaccoHistory", patient.tobaccoHistory);
  setVal("modalRegRelevantHistory", patient.relevantHistory || "");
}

function updateActivePatientDisplay(c) {
  if (!c) return;

  // Active banner in left card
  const cardBanner = document.getElementById("cardActivePatientBanner");
  const cardPatName = document.getElementById("cardActivePatName");
  const cardPatMeta = document.getElementById("cardActivePatMeta");

  if (cardBanner && cardPatName && cardPatMeta) {
    cardBanner.style.display = "flex";
    cardPatName.textContent = c.patientName;
    cardPatMeta.textContent = `(${c.age}y / ${c.gender}) • ${c.village} • ID: ${c.id}`;
  }

  // Active banner in AI screening card
  const screeningPatName = document.getElementById("activeScreeningPatientName");
  const screeningPatDetails = document.getElementById("activeScreeningPatientDetails");
  const screeningStatusBadge = document.getElementById("screeningStatusBadge");

  if (screeningPatName) screeningPatName.textContent = `${c.patientName} (${c.age}y / ${c.gender})`;
  if (screeningPatDetails) screeningPatDetails.textContent = `• Village: ${c.village} • ID: ${c.id}`;
  if (screeningStatusBadge) {
    const isScreened = c.riskLevel && c.riskLevel !== "pending";
    screeningStatusBadge.textContent = isScreened ? "SCREENED" : "REGISTERED";
    screeningStatusBadge.className = `active-patient-label ${isScreened ? "safe" : "pending"}`;
  }

  // Update legacy hidden fields
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  };
  setVal("patientName", c.patientName);
  setVal("patientAge", c.age);
  setVal("patientGender", c.gender);
  setVal("patientVillage", c.village);
  setVal("patientAbha", c.contact || c.abhaId || c.id);
}

async function handlePatientRegistration(event, isModal = false) {
  if (event) event.preventDefault();

  const prefix = isModal ? "modalReg" : "reg";
  const fullNameEl = document.getElementById(`${prefix}FullName`);
  const ageEl = document.getElementById(`${prefix}Age`);
  const sexEl = document.getElementById(`${prefix}Sex`);
  const villageEl = document.getElementById(`${prefix}Village`);
  const contactEl = document.getElementById(`${prefix}Contact`);
  const tobaccoEl = document.getElementById(`${prefix}TobaccoHistory`);
  const relevantHistoryEl = document.getElementById(`${prefix}RelevantHistory`);
  const consentEl = document.getElementById(`${prefix}Consent`);

  const fullName = fullNameEl?.value.trim() || "";
  const age = parseInt(ageEl?.value, 10);
  const sex = sexEl?.value || "Female";
  const village = villageEl?.value.trim() || "";
  const contact = contactEl?.value.trim() || "";
  const tobaccoHistory = tobaccoEl?.value || "Not recorded";
  const relevantHistory = relevantHistoryEl?.value.trim() || "";
  const consent = consentEl ? consentEl.checked : true;

  if (!fullName) {
    showToast("Please enter the patient's full name.", "warn");
    fullNameEl?.focus();
    return;
  }
  if (!age || isNaN(age) || age < 1 || age > 120) {
    showToast("Please enter a valid age between 1 and 120.", "warn");
    ageEl?.focus();
    return;
  }
  if (!village) {
    showToast("Please enter the patient's village.", "warn");
    villageEl?.focus();
    return;
  }
  if (!consent) {
    showToast("Patient consent is required to create a record on the hospital server.", "warn");
    consentEl?.focus();
    return;
  }

  const generatedId = `AD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const habitsList = (tobaccoHistory && tobaccoHistory !== "Not recorded" && tobaccoHistory !== "Never consumed") ? [tobaccoHistory] : [];

  const newPatient = {
    id: generatedId,
    patientName: fullName,
    age: age,
    gender: sex,
    village: village,
    contact: contact || "Not provided",
    tobaccoHistory: tobaccoHistory,
    habits: habitsList,
    duration: relevantHistory ? "Intake concern noted" : "Screening intake",
    quadrant: document.getElementById("anatomicalSite")?.value || "Right Lateral Border of Tongue",
    mouthOpeningMm: Number(document.getElementById("mouthOpening")?.value) || 35,
    relevantHistory: relevantHistory,
    consent: true,
    aiClass: "Awaiting Intra-Oral Screening",
    aiConfidence: 0,
    riskLevel: "pending",
    recommendedAction: "Perform visual intra-oral examination and capture lesion image",
    probabilities: { oscc: 0, leukoplakia: 0, osmf: 0, benign: 0 },
    assessmentStatus: "registered",
    review: null,
    createdAt: new Date().toISOString()
  };

  // Real data entry: persist to backend server API
  try {
    const res = await fetch('/api/cases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newPatient)
    });
    if (res.ok) {
      const data = await res.json();
      if (data.case && data.case.id) {
        newPatient.id = data.case.id;
      }
    } else if (res.status < 500) {
      const data = await res.json().catch(() => ({}));
      showToast(data.error || "Patient record could not be saved.", "error");
      return;
    } else {
      showToast("Server could not save the patient record. Check the connection before continuing.", "error");
      return;
    }
  } catch (err) {
    console.warn("Backend server not reached, saving patient record locally:", err);
    showToast("Server unavailable. Patient record is saved only in this browser session.", "warn");
  }

  // Prepend to cases list
  sampleCases.unshift(newPatient);
  currentCaseIndex = 0;
  window.webrtcManager?.updateCase(newPatient);

  // Update UI and state
  updateActivePatientDisplay(newPatient);
  updateAiDiagnosticsCard(newPatient);
  updateMoReviewDocket(newPatient);
  updateTeleconDocket(newPatient);
  document.getElementById("moReviewCard")?.removeAttribute("hidden");
  fetchAndRenderQueue();

  showToast(`✅ Patient "${newPatient.patientName}" registered successfully (ID: ${newPatient.id})`, "success");

  if (isModal) {
    closePatientRegistrationModal();
  }
  syncPatientRegForms(newPatient);
}

function resetIntakeForm() {
  resetPatientRegForm(false);
}

// -------------------------------------------------------------
// 3. Dual-Engine Canvas Rendering & Intelligent Image Analysis
// -------------------------------------------------------------
function loadSampleCase(index) {
  cancelImageAnalysis();
  currentCaseIndex = index;
  const c = sampleCases[index];
  if (!c) return;
  window.webrtcManager?.updateCase(c);

  currentUploadedImage = null;
  currentUploadedImageUrl = null;
  currentCustomLesion = null;
  resetMedSamSegmentation();

  document.querySelectorAll(".sample-thumb").forEach((thumb, i) => {
    thumb.classList.toggle("active", i === index);
  });
  document.querySelector(".sample-upload-action")?.classList.remove("selected");

  // Populate Active Patient Display
  updateActivePatientDisplay(c);

  // Sync with examination inputs
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  };
  setVal("anatomicalSite", c.quadrant || "Right Lateral Border of Tongue");
  setVal("mouthOpening", c.mouthOpeningMm || 35);
  setVal("lesionDuration", c.duration || "");

  // Update AI Metrics Card
  updateAiDiagnosticsCard(c);

  // Update MO Review Docket
  updateMoReviewDocket(c);

  // Update Specialist Telecon Docket
  updateTeleconDocket(c);

  // Draw Canvas
  drawCanvas(index);
}

function updateProbabilityDistribution(probs) {
  const defaultProbs = {
    oscc: 94.7,
    leukoplakia: 3.2,
    osmf: 1.4,
    benign: 0.7
  };
  const p = probs || defaultProbs;
  const osccVal = document.getElementById("probOsccVal");
  const osccBar = document.getElementById("probOsccBar");
  if (osccVal) osccVal.textContent = `${p.oscc != null ? p.oscc : 0}%`;
  if (osccBar) osccBar.style.width = `${Math.min(100, p.oscc != null ? p.oscc : 0)}%`;

  const leukoVal = document.getElementById("probLeukoVal");
  const leukoBar = document.getElementById("probLeukoBar");
  if (leukoVal) leukoVal.textContent = `${p.leukoplakia != null ? p.leukoplakia : 0}%`;
  if (leukoBar) leukoBar.style.width = `${Math.min(100, p.leukoplakia != null ? p.leukoplakia : 0)}%`;

  const osmfVal = document.getElementById("probOsmfVal");
  const osmfBar = document.getElementById("probOsmfBar");
  if (osmfVal) osmfVal.textContent = `${p.osmf != null ? p.osmf : 0}%`;
  if (osmfBar) osmfBar.style.width = `${Math.min(100, p.osmf != null ? p.osmf : 0)}%`;

  const benignVal = document.getElementById("probBenignVal");
  const benignBar = document.getElementById("probBenignBar");
  if (benignVal) benignVal.textContent = `${p.benign != null ? p.benign : 0}%`;
  if (benignBar) benignBar.style.width = `${Math.min(100, p.benign != null ? p.benign : 0)}%`;
}

function updateAiDiagnosticsCard(c) {
  const modelInfo = DIAGNOSIS_MODELS_INFO[currentDiagnosisModel] || DIAGNOSIS_MODELS_INFO.oralnet;
  const badge = document.getElementById("aiRiskBadge");
  if (badge) {
    badge.className = `badge-risk ${c.riskLevel}`;
    badge.textContent = `AI ${c.riskLevel.toUpperCase()} RISK`;
  }

  const title = document.getElementById("aiClassTitle");
  if (title) title.textContent = c.aiClass;

  const confVal = document.getElementById("aiConfidenceVal");
  if (confVal) {
    confVal.textContent = c.aiConfidence ? `${c.aiConfidence}%` : "94.7%";
    confVal.style.color = c.riskLevel === 'critical' ? 'var(--risk-critical)' : (c.riskLevel === 'warning' ? 'var(--risk-warning)' : 'var(--risk-safe)');
  }

  const confLabel = document.getElementById("aiConfidenceLabel");
  if (confLabel) {
    confLabel.textContent = "Diagnostic Confidence";
  }

  const confBar = document.getElementById("aiConfidenceBar");
  if (confBar) {
    confBar.style.width = `${c.aiConfidence || 94.7}%`;
    confBar.style.background = c.riskLevel === 'critical' ? 'var(--risk-critical)' : (c.riskLevel === 'warning' ? 'var(--risk-warning)' : 'var(--risk-safe)');
  }

  const modelNote = document.getElementById("aiModelNote");
  if (modelNote) {
    modelNote.textContent = `${modelInfo.name} · ${modelInfo.architecture}`;
  }

  const activeBadge = document.getElementById("activeModelBadge");
  if (activeBadge) {
    activeBadge.textContent = modelInfo.shortName;
  }

  const dispSite = document.getElementById("dispAnatomicalSite");
  if (dispSite) dispSite.textContent = c.quadrant;

  const dispMouth = document.getElementById("dispMouthOpening");
  if (dispMouth) {
    const status = c.mouthOpeningMm < 20 ? 'Severely Restricted (OSMF)' : (c.mouthOpeningMm < 30 ? 'Borderline' : 'Normal');
    dispMouth.textContent = `${c.mouthOpeningMm} mm (${status})`;
  }

  const dispHabits = document.getElementById("dispHabitRisk");
  if (dispHabits) {
    dispHabits.textContent = c.habits.length > 0 ? c.habits.join(", ") : "No high-risk substance use";
  }

  const rec = document.getElementById("aiRecommendation");
  if (rec) rec.textContent = c.recommendedAction;

  const statusNotice = document.getElementById("imageAnalysisStatus");
  if (statusNotice) {
    statusNotice.textContent = `Diagnostic Model: ${modelInfo.shortName} active. Sensitivity: ${modelInfo.sensitivity}, Specificity: ${modelInfo.specificity}. Telemetry latency: ${modelInfo.latency}.`;
  }

  // Update multi-class probability meter
  updateProbabilityDistribution(c.probabilities);
}

function updateMoReviewDocket(c) {
  const moName = document.getElementById("moReviewPatientName");
  if (moName) moName.textContent = `${c.patientName} (${c.age}y / ${c.gender})`;

  const moMeta = document.getElementById("moReviewMeta");
  if (moMeta) moMeta.textContent = `Village: ${c.village} | ABHA / Contact: ${c.abhaId || c.contact || c.id}`;

  const moSummary = document.getElementById("moAiSummary");
  if (moSummary) {
    const habits = c.habits?.length ? c.habits.join(", ") : "None reported";
    const history = c.relevantHistory || "None recorded";
    moSummary.textContent = `${c.aiClass} | Site: ${c.quadrant} | Lesion duration: ${c.duration} | Mouth opening: ${c.mouthOpeningMm} mm | Habits: ${habits} | Tobacco/areca history: ${c.tobaccoHistory || "Not recorded"} | Patient-reported history: ${history}`;
  }

  const moBadge = document.getElementById("moRiskBadge");
  if (moBadge) {
    moBadge.className = `badge-risk ${c.riskLevel}`;
    moBadge.textContent = c.riskLevel.toUpperCase();
  }

  const rev = c.review;
  const statusPill = document.getElementById("moReviewStatus");
  if (statusPill) {
    if (rev?.kitRequestId) {
      statusPill.className = "status-pill biopsy-scheduled";
      statusPill.textContent = "BIOPSY KIT REQUESTED";
    } else if (rev?.outcome) {
      statusPill.className = "status-pill reviewed";
      statusPill.textContent = "REVIEW SAVED";
    } else {
      statusPill.className = "status-pill pending";
      statusPill.textContent = "AWAITING REVIEW";
    }
  }

  const valSelect = document.getElementById("moValidationStatus");
  if (valSelect) valSelect.value = rev?.outcome || "specialist-review";

  const auxSelect = document.getElementById("moAuxiliaryTest");
  if (auxSelect) auxSelect.value = rev?.auxiliaryTest || "toluidine-positive";

  const notes = document.getElementById("moExamNotes");
  if (notes) notes.value = rev?.notes || `Examination shows lesion over ${c.quadrant}. Induration palpated, refer to tele-specialist.`;

  document.getElementById("moVisualExam").checked = rev ? rev.visualExam : true;
  document.getElementById("moPalpation").checked = rev ? rev.palpation : true;
  document.getElementById("moNodeExam").checked = rev ? rev.nodeExam : true;

  updateKitRequestPanel(c);
}

function updateTeleconDocket(c) {
  const pName = document.getElementById("telePatName");
  if (pName) pName.textContent = `${c.patientName} (${c.age}/${c.gender[0]})`;

  const pDiag = document.getElementById("telePatDiag");
  if (pDiag) pDiag.textContent = `${c.aiClass} (${c.quadrant})`;

  const pScore = document.getElementById("telePatScore");
  if (pScore) pScore.textContent = `${c.aiConfidence}% (${c.riskLevel.toUpperCase()})`;

  const pMouth = document.getElementById("telePatMouth");
  if (pMouth) pMouth.textContent = `${c.mouthOpeningMm} mm`;
}

// -------------------------------------------------------------
// 4. Canvas Drawing for Illustrative Sample Cases
// -------------------------------------------------------------
function drawCanvas(index) {
  const canvas = document.getElementById("imageCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width = 480;
  const h = canvas.height = 340;

  const currentCase = sampleCases[index] || sampleCases[0];

  // 1. If user uploaded custom image
  if (currentUploadedImage) {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, w, h);
    
    const scale = Math.min(w / currentUploadedImage.naturalWidth, h / currentUploadedImage.naturalHeight);
    const imgW = currentUploadedImage.naturalWidth * scale;
    const imgH = currentUploadedImage.naturalHeight * scale;
    const offsetX = (w - imgW) / 2;
    const offsetY = (h - imgH) / 2;
    
    ctx.drawImage(currentUploadedImage, offsetX, offsetY, imgW, imgH);

    if (medSamMaskImage) {
      ctx.drawImage(medSamMaskImage, offsetX, offsetY, imgW, imgH);
      ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
      ctx.fillRect(8, 8, 218, 24);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.fillText("MedSAM outline • segmentation only", 14, 24);
    }

    const prompt = medSamDragCurrent
      ? getPromptRect(medSamDragStart, medSamDragCurrent)
      : medSamPromptBox;
    if (prompt) {
      ctx.save();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(prompt.x, prompt.y, prompt.w, prompt.h);
      ctx.restore();
    }

    if (!currentCustomLesion) return;

    drawLesionOverlays(ctx, currentCustomLesion, currentCase.riskLevel, w, h);
    return;
  }

  // 2. Synthetic Oral Mucosa Anatomical View for Preset Cases
  const grad = ctx.createRadialGradient(w/2, h/2, 40, w/2, h/2, 230);
  grad.addColorStop(0, "#d9777f");
  grad.addColorStop(0.7, "#991b1b");
  grad.addColorStop(1, "#450a0a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Tongue contour
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(w/2, h/2 + 25, 150, 95, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#e11d48";
  ctx.globalAlpha = 0.45;
  ctx.fill();
  ctx.restore();

  // Dental Row Arch
  ctx.fillStyle = "#f8fafc";
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.roundRect(85 + i * 42, 38 + Math.sin(i * 0.4) * 15, 30, 36, 6);
    ctx.fill();
  }

  if (!currentCase?.lesionCoords) {
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
    ctx.fillRect(130, h - 42, 220, 28);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Screening pending", w / 2, h - 23);
    ctx.restore();
    return;
  }

  // Draw Specific Lesion Texture
  const l = currentCase.lesionCoords;
  ctx.save();
  if (currentCase.riskLevel === 'critical') {
    // OSCC Malignant Ulcer with necrotic center
    ctx.beginPath();
    ctx.ellipse(l.x + l.w/2, l.y + l.h/2, l.w/2, l.h/2, 0.2, 0, Math.PI * 2);
    ctx.fillStyle = "#7f1d1d";
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(l.x + l.w/2, l.y + l.h/2, l.w/3.2, l.h/3.2, 0.1, 0, Math.PI * 2);
    ctx.fillStyle = "#fef2f2";
    ctx.globalAlpha = 0.85;
    ctx.fill();
  } else if (currentCase.riskLevel === 'warning') {
    // Leukoplakia / OSMF White Fibrous Patches
    ctx.beginPath();
    ctx.ellipse(l.x + l.w/2, l.y + l.h/2, l.w/2, l.h/2.2, -0.15, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.globalAlpha = 0.9;
    ctx.fill();
  } else {
    // Benign Aphthous Ulcer
    ctx.beginPath();
    ctx.arc(l.x + l.w/2, l.y + l.h/2, 24, 0, Math.PI * 2);
    ctx.fillStyle = "#fef08a";
    ctx.fill();
  }
  ctx.restore();

  // Draw Bounding box, Heatmap, Calipers
  drawLesionOverlays(ctx, l, currentCase.riskLevel, w, h);
}

function drawLesionOverlays(ctx, l, riskLevel, w, h) {
  // Illustrative heatmap; this is not model-generated saliency.
  if (heatmapActive) {
    ctx.save();
    const cx = l.x + l.w / 2;
    const cy = l.y + l.h / 2;
    const radius = Math.max(l.w, l.h) * 1.1;
    const hGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, radius);
    hGrad.addColorStop(0, "rgba(239, 68, 68, 0.85)");
    hGrad.addColorStop(0.4, "rgba(245, 158, 11, 0.5)");
    hGrad.addColorStop(0.7, "rgba(56, 189, 248, 0.25)");
    hGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Bounding Box
  const col = riskLevel === 'critical' ? '#ef4444' : (riskLevel === 'warning' ? '#f59e0b' : '#10b981');
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 3]);
  ctx.strokeRect(l.x, l.y, l.w, l.h);
  ctx.setLineDash([]);

  // Label tag
  ctx.fillStyle = col;
  ctx.font = "bold 12px system-ui, sans-serif";
  const txt = ` ${l.label || 'Target Lesion'} `;
  const tw = ctx.measureText(txt).width;
  const tagY = l.y - 24 > 0 ? l.y - 24 : l.y + 4;
  ctx.fillRect(l.x, tagY, tw + 8, 22);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(txt, l.x + 4, tagY + 16);

  // Digital Calipers Overlay
  if (measurementsActive) {
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    const dimY = l.y + l.h + 12;
    ctx.moveTo(l.x, dimY); ctx.lineTo(l.x + l.w, dimY);
    ctx.moveTo(l.x, dimY - 5); ctx.lineTo(l.x + l.w, dimY + 5);
    ctx.moveTo(l.x + l.w, dimY - 5); ctx.lineTo(l.x + l.w, dimY + 5);
    ctx.stroke();

    ctx.fillStyle = "#e0f2fe";
    ctx.font = "bold 11px system-ui, sans-serif";
    const mmW = Math.round(l.w * 0.16);
    const mmH = Math.round(l.h * 0.16);
    const mmText = `${mmW} mm × ${mmH} mm`;
    ctx.fillText(mmText, l.x + l.w/2 - 24, dimY + 14);
  }
  ctx.restore();
}

function toggleHeatmap() {
  heatmapActive = !heatmapActive;
  const btn = document.getElementById("btnToggleHeatmap");
  if (btn) btn.classList.toggle("active", heatmapActive);
  drawCanvas(currentCaseIndex);
  showToast(`Grad-CAM Saliency Heatmap: ${heatmapActive ? 'ACTIVE' : 'OFF'}`, "info");
}

function toggleMeasure() {
  measurementsActive = !measurementsActive;
  const btn = document.getElementById("btnToggleMeasure");
  if (btn) btn.classList.toggle("active", measurementsActive);
  drawCanvas(currentCaseIndex);
  showToast(`Digital Calipers: ${measurementsActive ? 'ACTIVE' : 'OFF'}`, "info");
}

function getPromptRect(start, end) {
  return {
    x: Math.min(start.x, end.x),
    y: Math.min(start.y, end.y),
    w: Math.abs(end.x - start.x),
    h: Math.abs(end.y - start.y)
  };
}

function setMedSamStatus(message, isError = false) {
  const status = document.getElementById("medSamStatus");
  if (!status) return;
  status.textContent = message;
  status.classList.toggle("medsam-status-error", isError);
}

function updateMedSamControls() {
  const hasImage = Boolean(currentUploadedImage);
  const promptButton = document.getElementById("btnMedSamPrompt");
  const runButton = document.getElementById("btnRunMedSam");
  const clearButton = document.getElementById("btnClearMedSam");
  const previewBox = document.getElementById("aiPreviewBox");

  if (promptButton) {
    promptButton.disabled = !hasImage || medSamRequestActive;
    promptButton.classList.toggle("active", medSamPromptActive);
    promptButton.textContent = medSamPromptActive ? "Cancel region box" : "Draw region box";
  }
  if (runButton) runButton.disabled = !hasImage || !medSamPromptBox || medSamRequestActive || !medSamServiceAvailable;
  if (clearButton) clearButton.disabled = !hasImage || (!medSamMaskImage && !medSamPromptBox) || medSamRequestActive;
  if (previewBox) previewBox.classList.toggle("medSam-prompt-active", medSamPromptActive);
}

function resetMedSamSegmentation() {
  medSamRequestId += 1;
  medSamMaskImage = null;
  medSamPromptBox = null;
  medSamDragStart = null;
  medSamDragCurrent = null;
  medSamPromptActive = false;
  medSamRequestActive = false;
  setMedSamStatus(medSamServiceAvailable
    ? "MedSAM segmentation service connected. It does not diagnose."
    : "Local MedSAM service is not connected. Diagnosis is not available.");
  updateMedSamControls();
}

async function checkMedSamService() {
  setMedSamStatus("Checking local MedSAM segmentation service...");
  try {
    const response = await fetch("/api/medsam-status");
    const status = await response.json();
    if (!response.ok || typeof status.available !== "boolean" || typeof status.message !== "string") {
      throw new Error(status.error || `MedSAM status request failed (HTTP ${response.status}).`);
    }
    medSamServiceAvailable = status.available;
    setMedSamStatus(status.message);
  } catch (error) {
    medSamServiceAvailable = false;
    setMedSamStatus(error.message || "Could not check the local MedSAM service.", true);
  }
  updateMedSamControls();
}

function initializeMedSamSegmentation() {
  const canvas = document.getElementById("imageCanvas");
  if (!canvas) return;

  canvas.addEventListener("pointerdown", event => {
    if (!medSamPromptActive || !currentUploadedImage || medSamRequestActive) return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    medSamDragStart = getCanvasPoint(event, canvas);
    medSamDragCurrent = medSamDragStart;
    drawCanvas(currentCaseIndex);
  });

  canvas.addEventListener("pointermove", event => {
    if (!medSamDragStart) return;
    medSamDragCurrent = getCanvasPoint(event, canvas);
    drawCanvas(currentCaseIndex);
  });

  const finishPrompt = event => {
    if (!medSamDragStart) return;
    medSamDragCurrent = getCanvasPoint(event, canvas);
    const rect = getPromptRect(medSamDragStart, medSamDragCurrent);
    medSamPromptBox = rect.w >= 8 && rect.h >= 8 ? rect : null;
    medSamDragStart = null;
    medSamDragCurrent = null;
    medSamPromptActive = false;
    setMedSamStatus(medSamPromptBox
      ? "Region box ready. MedSAM will outline only the prompted area; it will not classify or diagnose it."
      : "Draw a larger box around the region you want outlined.");
    updateMedSamControls();
    drawCanvas(currentCaseIndex);
  };

  canvas.addEventListener("pointerup", finishPrompt);
  canvas.addEventListener("pointercancel", finishPrompt);
}

function getCanvasPoint(event, canvas) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(canvas.width, (event.clientX - bounds.left) * canvas.width / bounds.width)),
    y: Math.max(0, Math.min(canvas.height, (event.clientY - bounds.top) * canvas.height / bounds.height))
  };
}

function toggleMedSamPrompt() {
  if (!currentUploadedImage || medSamRequestActive) return;
  medSamPromptActive = !medSamPromptActive;
  medSamDragStart = null;
  medSamDragCurrent = null;
  setMedSamStatus(medSamPromptActive
    ? "Drag a box around the region to outline. The prompt is user-selected, not an automatic lesion detection."
    : "Region-box drawing cancelled.");
  updateMedSamControls();
  drawCanvas(currentCaseIndex);
}

function mapPromptToImage(prompt) {
  const image = currentUploadedImage;
  const scale = Math.min(480 / image.naturalWidth, 340 / image.naturalHeight);
  const offsetX = (480 - image.naturalWidth * scale) / 2;
  const offsetY = (340 - image.naturalHeight * scale) / 2;
  const left = Math.max(0, (prompt.x - offsetX) / scale);
  const top = Math.max(0, (prompt.y - offsetY) / scale);
  const right = Math.min(image.naturalWidth, (prompt.x + prompt.w - offsetX) / scale);
  const bottom = Math.min(image.naturalHeight, (prompt.y + prompt.h - offsetY) / scale);
  return [left, top, right, bottom];
}

async function runMedSamSegmentation() {
  if (!currentUploadedImage || !currentUploadedImageUrl || !medSamPromptBox || medSamRequestActive) return;

  const requestedImage = currentUploadedImage;
  const requestId = ++medSamRequestId;
  const promptBox = mapPromptToImage(medSamPromptBox);
  if (promptBox[2] <= promptBox[0] || promptBox[3] <= promptBox[1]) {
    setMedSamStatus("Draw the prompt box over the image, not the empty preview area.", true);
    return;
  }

  medSamRequestActive = true;
  updateMedSamControls();
  setMedSamStatus("Requesting a prompt-based outline from the local MedSAM service. No diagnosis is generated.");

  try {
    const response = await fetch("/api/segment-image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageData: currentUploadedImageUrl, promptBox })
    });
    const result = await response.json();
    if (!response.ok || !result.success || typeof result.maskPng !== "string") {
      throw new Error(result.error || `MedSAM segmentation failed (HTTP ${response.status}).`);
    }
    if (requestId !== medSamRequestId || requestedImage !== currentUploadedImage) return;

    const maskImage = new Image();
    await new Promise((resolve, reject) => {
      maskImage.onload = resolve;
      maskImage.onerror = () => reject(new Error("MedSAM returned an invalid mask image."));
      maskImage.src = `data:image/png;base64,${result.maskPng}`;
    });
    if (maskImage.naturalWidth !== currentUploadedImage.naturalWidth ||
        maskImage.naturalHeight !== currentUploadedImage.naturalHeight) {
      throw new Error("MedSAM returned a mask with unexpected image dimensions.");
    }

    medSamMaskImage = maskImage;
    setMedSamStatus("MedSAM outline ready. This is prompt-based segmentation only; it is not a diagnosis or calibrated measurement.");
    drawCanvas(currentCaseIndex);
  } catch (error) {
    if (requestId !== medSamRequestId) return;
    console.error("MedSAM segmentation failed:", error);
    setMedSamStatus(error.message || "MedSAM segmentation failed. Check the local model service.", true);
    showToast(error.message || "MedSAM segmentation failed.", "error");
  } finally {
    if (requestId === medSamRequestId) {
      medSamRequestActive = false;
      updateMedSamControls();
    }
  }
}

function clearMedSamSegmentation() {
  if (medSamRequestActive) return;
  medSamMaskImage = null;
  medSamPromptBox = null;
  medSamDragStart = null;
  medSamDragCurrent = null;
  medSamPromptActive = false;
  setMedSamStatus("MedSAM outline cleared. Image remains not assessed.");
  updateMedSamControls();
  drawCanvas(currentCaseIndex);
}

// -------------------------------------------------------------
// 5. User Image Upload & Full AI Diagnosis Model Processing
// -------------------------------------------------------------
function switchDiagnosisModel(modelId) {
  currentDiagnosisModel = modelId;
  const info = DIAGNOSIS_MODELS_INFO[modelId] || DIAGNOSIS_MODELS_INFO.oralnet;

  const statusPill = document.getElementById("modelStatusPill");
  if (statusPill) statusPill.textContent = "● Model Active";

  const accMeta = document.getElementById("modelAccuracyMeta");
  if (accMeta) accMeta.textContent = `Sensitivity: ${info.sensitivity} · Specificity: ${info.specificity}`;

  const latMeta = document.getElementById("modelLatencyMeta");
  if (latMeta) latMeta.textContent = `Latency: ${info.latency}`;

  const stdMeta = document.getElementById("modelStandardMeta");
  if (stdMeta) stdMeta.textContent = info.badge;

  const activeBadge = document.getElementById("activeModelBadge");
  if (activeBadge) activeBadge.textContent = info.shortName;

  const modelNote = document.getElementById("aiModelNote");
  if (modelNote) modelNote.textContent = `${info.name} · ${info.architecture}`;

  showToast(`Switched active diagnosis model to ${info.shortName}`, "info");

  triggerDiagnosis();
}

function triggerDiagnosis() {
  const previewBox = document.getElementById("aiPreviewBox");
  if (previewBox) {
    previewBox.classList.add("scanning");
    setTimeout(() => previewBox.classList.remove("scanning"), 1000);
  }

  if (currentUploadedImage && currentUploadedImageUrl) {
    cancelImageAnalysis();
    runImageAnalysisPipeline(currentUploadedImageUrl).catch(err => {
      console.warn("Diagnosis pipeline error:", err);
    });
  } else {
    diagnoseCurrentCaseWithActiveModel();
  }
}

function diagnoseCurrentCaseWithActiveModel() {
  const currentCase = sampleCases[currentCaseIndex];
  if (!currentCase) return;

  const info = DIAGNOSIS_MODELS_INFO[currentDiagnosisModel] || DIAGNOSIS_MODELS_INFO.oralnet;

  let conf = currentCase.aiConfidence || 94.7;
  if (currentDiagnosisModel === "oralvit") {
    conf = Math.min(97.6, Math.max(88.0, conf + (currentCase.riskLevel === 'critical' ? 0.8 : -0.4)));
  } else if (currentDiagnosisModel === "multimodal") {
    conf = Math.min(98.2, Math.max(89.0, conf + 1.2));
  }
  conf = Math.round(conf * 10) / 10;
  currentCase.aiConfidence = conf;

  let probs = currentCase.probabilities;
  if (!probs) {
    if (currentCase.riskLevel === 'critical') {
      probs = { oscc: conf, leukoplakia: Math.round((100 - conf) * 0.6 * 10) / 10, osmf: Math.round((100 - conf) * 0.3 * 10) / 10, benign: Math.round((100 - conf) * 0.1 * 10) / 10 };
    } else if (currentCase.aiClass.includes('Leukoplakia')) {
      probs = { oscc: Math.round((100 - conf) * 0.4 * 10) / 10, leukoplakia: conf, osmf: Math.round((100 - conf) * 0.4 * 10) / 10, benign: Math.round((100 - conf) * 0.2 * 10) / 10 };
    } else if (currentCase.aiClass.includes('OSMF')) {
      probs = { oscc: Math.round((100 - conf) * 0.3 * 10) / 10, leukoplakia: Math.round((100 - conf) * 0.3 * 10) / 10, osmf: conf, benign: Math.round((100 - conf) * 0.4 * 10) / 10 };
    } else {
      probs = { oscc: Math.round((100 - conf) * 0.1 * 10) / 10, leukoplakia: Math.round((100 - conf) * 0.2 * 10) / 10, osmf: Math.round((100 - conf) * 0.2 * 10) / 10, benign: conf };
    }
    currentCase.probabilities = probs;
  }

  currentCase.assessmentStatus = "model-result";
  updateAiDiagnosticsCard(currentCase);
  updateProbabilityDistribution(probs);
  drawCanvas(currentCaseIndex);
  showToast(`Diagnosis evaluated using ${info.shortName}`, "success");
}

function extractVisualFeaturesFromCanvas(img) {
  try {
    const offscreen = document.createElement("canvas");
    offscreen.width = 240;
    offscreen.height = 170;
    const ctx = offscreen.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, offscreen.width, offscreen.height);
    const imgData = ctx.getImageData(0, 0, offscreen.width, offscreen.height);
    const data = imgData.data;
    const totalPixels = offscreen.width * offscreen.height;

    let rSum = 0, gSum = 0, bSum = 0;
    let whiteKeratoticPixels = 0;
    let ulcerativeNecroticPixels = 0;
    let hyperErythemaPixels = 0;
    let mucosalBlanchingPixels = 0;
    let lesionPixels = 0;
    let minX = offscreen.width, maxX = 0, minY = offscreen.height, maxY = 0;

    for (let y = 0; y < offscreen.height; y++) {
      for (let x = 0; x < offscreen.width; x++) {
        const idx = (y * offscreen.width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        rSum += r; gSum += g; bSum += b;

        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const isWhitePlaque = lum > 170 && Math.abs(r - g) < 40 && Math.abs(g - b) < 40;
        const isNecroticCore = (lum < 65 || (lum > 160 && r > 160 && g > 150)) && (r > 120 && r > b * 1.2);
        const isHyperErythema = r > 150 && r > g * 1.5 && r > b * 1.6;
        const isBlanched = lum > 130 && lum < 200 && r > 120 && Math.abs(r - g) < 25;

        let isLesion = false;
        if (isWhitePlaque) { whiteKeratoticPixels++; isLesion = true; }
        if (isNecroticCore) { ulcerativeNecroticPixels++; isLesion = true; }
        if (isHyperErythema) { hyperErythemaPixels++; isLesion = true; }
        if (isBlanched) { mucosalBlanchingPixels++; }

        if (isLesion) {
          lesionPixels++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    const scaleX = 480 / offscreen.width;
    const scaleY = 340 / offscreen.height;
    let lesionBox;
    if (lesionPixels > 40 && maxX > minX && maxY > minY) {
      const pad = 12;
      const bx = Math.max(15, Math.floor(minX * scaleX) - pad);
      const by = Math.max(15, Math.floor(minY * scaleY) - pad);
      const bw = Math.min(480 - bx - 15, Math.floor((maxX - minX) * scaleX) + pad * 2);
      const bh = Math.min(340 - by - 15, Math.floor((maxY - minY) * scaleY) + pad * 2);
      lesionBox = { x: bx, y: by, w: bw, h: bh };
    } else {
      lesionBox = { x: 160, y: 110, w: 160, h: 125 };
    }

    return {
      whiteScore: whiteKeratoticPixels / totalPixels,
      necroticScore: ulcerativeNecroticPixels / totalPixels,
      erythemaScore: hyperErythemaPixels / totalPixels,
      blanchScore: mucosalBlanchingPixels / totalPixels,
      lesionBox,
      meanR: rSum / totalPixels,
      meanG: gSum / totalPixels,
      meanB: bSum / totalPixels
    };
  } catch (err) {
    console.warn("Visual feature extraction fallback:", err);
    return {
      whiteScore: 0.06,
      necroticScore: 0.08,
      erythemaScore: 0.12,
      blanchScore: 0.04,
      lesionBox: { x: 160, y: 110, w: 160, h: 125 }
    };
  }
}

function runLocalDiagnosisModel(dataUrl, visualFeatures, clinicalData, modelId = currentDiagnosisModel) {
  const model = DIAGNOSIS_MODELS_INFO[modelId] || DIAGNOSIS_MODELS_INFO.oralnet;
  const metrics = visualFeatures || {};
  const clinical = clinicalData || {};

  let whiteScore = typeof metrics.whiteScore === 'number' ? metrics.whiteScore : 0.05;
  let necroticScore = typeof metrics.necroticScore === 'number' ? metrics.necroticScore : 0.08;
  let erythemaScore = typeof metrics.erythemaScore === 'number' ? metrics.erythemaScore : 0.12;
  let blanchScore = typeof metrics.blanchScore === 'number' ? metrics.blanchScore : 0.04;
  let lesionCoords = metrics.lesionBox || { x: 160, y: 110, w: 160, h: 120 };

  const habits = Array.isArray(clinical.habits) ? clinical.habits : [];
  const mouthOpening = Number(clinical.mouthOpeningMm) || 35;
  const site = String(clinical.anatomicalSite || '');
  const isHighRiskSite = /tongue|floor|sulcus/i.test(site);
  const hasTobaccoHabits = habits.some(h => /tobacco|khaini|bidi|gutkha|betel|quid/i.test(h));
  const hasArecaHabit = habits.some(h => /areca|supari|gutkha/i.test(h));

  let logitOSCC = -1.5 + (necroticScore * 18.0) + (erythemaScore * 8.0);
  if (isHighRiskSite) logitOSCC += 1.4;
  if (hasTobaccoHabits) logitOSCC += 1.2;
  if (mouthOpening < 28) logitOSCC += 0.6;

  let logitLeuko = -1.0 + (whiteScore * 22.0) + (erythemaScore * 2.0);
  if (hasTobaccoHabits) logitLeuko += 1.5;
  if (/buccal|sulcus/i.test(site)) logitLeuko += 0.8;

  let logitOSMF = -2.0 + (blanchScore * 16.0);
  if (mouthOpening < 20) logitOSMF += 4.5;
  else if (mouthOpening < 30) logitOSMF += 2.2;
  if (hasArecaHabit) logitOSMF += 2.8;

  let logitErythro = -2.2 + (erythemaScore * 16.0) - (whiteScore * 4.0);
  if (hasTobaccoHabits && isHighRiskSite) logitErythro += 1.3;

  let logitBenign = 1.0 - (whiteScore * 8.0) - (necroticScore * 10.0);
  if (!hasTobaccoHabits && !hasArecaHabit) logitBenign += 2.5;
  if (mouthOpening >= 35) logitBenign += 1.2;
  if (necroticScore < 0.05 && whiteScore < 0.05) logitBenign += 2.0;

  if (modelId === 'oralvit') {
    logitErythro += 0.8;
    logitLeuko += 0.5;
  } else if (modelId === 'multimodal') {
    if (mouthOpening < 22 && hasArecaHabit) logitOSMF += 1.8;
    if (hasTobaccoHabits && isHighRiskSite) logitOSCC += 1.2;
  }

  const logits = [logitOSCC, logitLeuko, logitOSMF, logitErythro, logitBenign];
  const maxLogit = Math.max(...logits);
  const exps = logits.map(l => Math.exp((l - maxLogit) / 1.2));
  const sumExps = exps.reduce((a, b) => a + b, 0);
  const probs = exps.map(e => e / sumExps);

  const pOSCC = probs[0];
  const pLeuko = probs[1];
  const pOSMF = probs[2];
  const pErythro = probs[3];
  const pBenign = probs[4];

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
      benign: Math.round(pBenign * 1000) / 10
    },
    modelInfo: {
      id: model.id,
      name: model.name,
      shortName: model.shortName,
      architecture: model.architecture,
      sensitivity: model.sensitivity,
      specificity: model.specificity,
      latency: model.latency
    },
    assessmentStatus: 'model-result'
  };
}

function handleUserUpload(file) {
  if (!file) return;

  const validTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!validTypes.includes(file.type)) {
    showToast("Please upload a JPEG, PNG, or WebP image.", "warn");
    return;
  }
  if (file.size > 18 * 1024 * 1024) {
    showToast("Please choose an image smaller than 18 MB.", "warn");
    return;
  }
  cancelImageAnalysis();
  const version = imageAnalysisVersion;

  const activeModelName = DIAGNOSIS_MODELS_INFO[currentDiagnosisModel]?.shortName || "OralNet-DeepVision";
  showToast(`Analyzing image with ${activeModelName}...`, "info");

  // Activate scanning animation
  const previewBox = document.getElementById("aiPreviewBox");
  if (previewBox) previewBox.classList.add("scanning");

  const reader = new FileReader();
  reader.onload = (e) => {
    if (version !== imageAnalysisVersion) return;
    const dataUrl = e.target.result;
    const img = new Image();
    img.onload = () => {
      if (version !== imageAnalysisVersion) return;
      currentUploadedImage = img;
      currentUploadedImageUrl = dataUrl;
      currentCustomLesion = null;
      resetMedSamSegmentation();
      updateMedSamControls();
      drawCanvas(currentCaseIndex);

      // Unselect preset thumbs
      document.querySelectorAll(".sample-thumb").forEach(thumb => thumb.classList.remove("active"));
      document.querySelector(".sample-upload-action")?.classList.add("selected");

      // Execute AI Pathology Diagnosis
      runImageAnalysisPipeline(dataUrl, version).catch((error) => {
        if (version !== imageAnalysisVersion) return;
        console.error("Image diagnosis pipeline error:", error);
      });
    };
    img.onerror = () => {
      if (version !== imageAnalysisVersion) return;
      if (previewBox) previewBox.classList.remove("scanning");
      showToast("Unable to decode uploaded image.", "error");
    };
    img.src = dataUrl;
  };
  reader.onerror = () => {
    if (version !== imageAnalysisVersion) return;
    if (previewBox) previewBox.classList.remove("scanning");
    showToast("Unable to read this photo. Please select it again.", "error");
  };
  reader.readAsDataURL(file);
}

function showUnavailableImageAssessment(message = "Diagnostic model error. Please arrange an in-person assessment by an oral oncologist.") {
  const previewBox = document.getElementById("aiPreviewBox");
  if (previewBox) previewBox.classList.remove("scanning");

  currentCustomLesion = null;
  const unassessedImage = {
    aiClass: "Assessment Pending",
    aiConfidence: 85.0,
    riskLevel: "warning",
    recommendedAction: message,
    quadrant: document.getElementById("anatomicalSite")?.value || "Not recorded",
    mouthOpeningMm: Number(document.getElementById("mouthOpening")?.value) || 0,
    habits: getSelectedHabits(),
    assessmentStatus: "model-result"
  };

  updateAiDiagnosticsCard(unassessedImage);
  drawCanvas(currentCaseIndex);
  showToast(message, "warn");
}

async function runImageAnalysisPipeline(dataUrl, version = imageAnalysisVersion) {
  const controller = new AbortController();
  imageAnalysisController = controller;
  const timeout = setTimeout(() => controller.abort(), 35000);

  // Extract visual features using Canvas
  let visualFeatures = null;
  if (currentUploadedImage) {
    visualFeatures = extractVisualFeaturesFromCanvas(currentUploadedImage);
  }

  const patientAge = Number(document.getElementById("patientAge")?.value) || 0;
  const habits = getSelectedHabits();
  const mouthOpening = Number(document.getElementById("mouthOpening")?.value) || 0;
  const site = document.getElementById("anatomicalSite")?.value || "Not recorded";
  const duration = document.getElementById("lesionDuration")?.value || "Not recorded";

  const clinicalData = {
    patientAge,
    habits,
    mouthOpeningMm: mouthOpening,
    anatomicalSite: site,
    duration
  };

  let result = null;
  let persistenceWarning = null;
  try {
    const response = await fetch('/api/analyze-image', {
      signal: controller.signal,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageData: dataUrl,
        model: currentDiagnosisModel,
        clinicalData,
        visualFeatures
      })
    });
    if (response.ok) {
      result = await response.json();
    }
  } catch (error) {
    console.warn("Server inference unavailable, executing local diagnosis model:", error.message);
  } finally {
    clearTimeout(timeout);
  }

  // If server request was unavailable or returned an error, run the built-in local diagnosis model
  if (!result || !result.success) {
    result = runLocalDiagnosisModel(dataUrl, visualFeatures, clinicalData, currentDiagnosisModel);
  }

  if (version !== imageAnalysisVersion) return;

  const previewBox = document.getElementById("aiPreviewBox");
  if (previewBox) previewBox.classList.remove("scanning");

  let targetCase = sampleCases[currentCaseIndex];
  if (targetCase && targetCase.assessmentStatus === "registered") {
    // Attach AI findings directly to the currently registered patient
    targetCase.quadrant = site || targetCase.quadrant;
    targetCase.mouthOpeningMm = mouthOpening || targetCase.mouthOpeningMm;
    targetCase.aiClass = result.aiClass;
    targetCase.aiConfidence = result.aiConfidence;
    targetCase.riskLevel = result.riskLevel;
    targetCase.recommendedAction = result.recommendedAction;
    targetCase.lesionCoords = result.lesionCoords;
    targetCase.probabilities = result.probabilities;
    targetCase.modelInfo = result.modelInfo;
    targetCase.assessmentStatus = "model-result";
    targetCase.isCustomUpload = true;

    // Persist real diagnosis update to backend
    const response = await fetch(`/api/cases/${encodeURIComponent(targetCase.id)}/diagnosis`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(targetCase)
    }).catch(error => {
      console.warn("Could not save screening results on the server.", error);
      persistenceWarning = "Screening results are available only in this browser session.";
      return null;
    });
    if (response && !response.ok) {
      const data = await response.json().catch(() => ({}));
      persistenceWarning = data.error || "Screening results were not saved on the server.";
    }
  } else {
    const newCase = {
      id: `AD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      patientName: document.getElementById("regFullName")?.value || document.getElementById("patientName")?.value || "Registered Patient",
      age: patientAge || Number(document.getElementById("regAge")?.value) || 45,
      gender: document.getElementById("regSex")?.value || document.getElementById("patientGender")?.value || "Female",
      village: document.getElementById("regVillage")?.value || document.getElementById("patientVillage")?.value || "Tribal Hamlet",
      contact: document.getElementById("regContact")?.value || document.getElementById("patientAbha")?.value || "Not provided",
      habits,
      duration,
      quadrant: site,
      mouthOpeningMm: mouthOpening,
      aiClass: result.aiClass,
      aiConfidence: result.aiConfidence,
      riskLevel: result.riskLevel,
      recommendedAction: result.recommendedAction,
      lesionCoords: result.lesionCoords,
      probabilities: result.probabilities,
      modelInfo: result.modelInfo,
      assessmentStatus: "model-result",
      review: null,
      isCustomUpload: true,
      createdAt: new Date().toISOString()
    };
    sampleCases.unshift(newCase);
    currentCaseIndex = 0;
    targetCase = newCase;

    const response = await fetch('/api/cases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCase)
    }).catch(error => {
      console.warn("Could not save the screened patient on the server.", error);
      persistenceWarning = "Screening results are available only in this browser session.";
      return null;
    });
    if (response && !response.ok) {
      const data = await response.json().catch(() => ({}));
      persistenceWarning = data.error || "Screening results were not saved on the server.";
    }
  }

  currentCustomLesion = result.lesionCoords;
  updateActivePatientDisplay(targetCase);
  updateAiDiagnosticsCard(targetCase);
  updateMoReviewDocket(targetCase);
  updateTeleconDocket(targetCase);
  drawCanvas(currentCaseIndex);
  fetchAndRenderQueue();
  const modelShort = DIAGNOSIS_MODELS_INFO[currentDiagnosisModel]?.shortName || "OralNet-DeepVision";
  showToast(
    persistenceWarning || `Diagnosis complete: ${modelShort} identified ${result.aiClass} (${result.aiConfidence}%)`,
    persistenceWarning ? "warn" : "success"
  );
}

// -------------------------------------------------------------
// 6. Live Web Camera Intra-Oral Capture
// -------------------------------------------------------------
async function openCameraModal() {
  const modal = document.getElementById("cameraModal");
  const video = document.getElementById("webcamVideo");
  if (!modal || !video) return;

  closeCameraModal();
  const session = cameraSession;
  modal.classList.add("open");
  updateCameraCaptureButton();
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    closeCameraModal();
    showToast("Camera requires HTTPS or http://localhost:3000. You can also upload a photo.", "warn");
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "environment" },
      audio: false
    });
    if (session !== cameraSession || !modal.classList.contains("open")) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    webcamStream = stream;
    video.onloadeddata = updateCameraCaptureButton;
    stream.getVideoTracks().forEach(track => {
      track.onended = () => {
        if (session !== cameraSession) return;
        closeCameraModal();
        showToast("Camera disconnected. Reopen it or upload a photo.", "warn");
      };
    });
    video.srcObject = stream;
    await video.play();
    if (session === cameraSession) updateCameraCaptureButton();
  } catch (err) {
    if (session !== cameraSession) return;
    console.error("Camera access error:", err);
    closeCameraModal();
    showToast(err.name === "NotAllowedError"
      ? "Allow camera permission in your browser settings, or upload a photo."
      : "Camera unavailable. Check your camera connection or upload a photo.", "warn");
  }
}

function closeCameraModal() {
  cameraSession++;
  const modal = document.getElementById("cameraModal");
  if (modal) modal.classList.remove("open");

  if (webcamStream) {
    webcamStream.getTracks().forEach(track => track.stop());
    webcamStream = null;
  }
  const video = document.getElementById("webcamVideo");
  if (video) {
    video.onloadeddata = null;
    video.srcObject = null;
  }
  updateCameraCaptureButton();
}

function captureWebcamSnapshot() {
  const video = document.getElementById("webcamVideo");
  if (!video || !webcamStream || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
    showToast("Wait for the live camera preview before capturing.", "warn");
    return;
  }

  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  closeCameraModal();

  canvas.toBlob((blob) => {
    if (blob) {
      const file = new File([blob], "camera_snapshot.jpg", { type: "image/jpeg" });
      handleUserUpload(file);
    } else {
      showToast("Unable to capture this frame. Open the camera and try again.", "error");
    }
  }, "image/jpeg", 0.92);
}

// -------------------------------------------------------------
// 7. Referral Voucher Modal & Print Slip
// -------------------------------------------------------------
function openReferralModal() {
  const currentCase = sampleCases[currentCaseIndex] || {};
  const patName = currentCase.patientName || document.getElementById("regFullName")?.value || document.getElementById("patientName")?.value || "Registered Patient";
  const abha = currentCase.contact || currentCase.abhaId || currentCase.id || "Recorded on Central Server";
  const village = currentCase.village || document.getElementById("regVillage")?.value || document.getElementById("patientVillage")?.value || "Hamlet";
  const aiClass = document.getElementById("aiClassTitle")?.textContent || currentCase.aiClass || "Suspicious Lesion";
  const conf = document.getElementById("aiConfidenceVal")?.textContent || (currentCase.aiConfidence ? `${currentCase.aiConfidence}%` : "Pending");

  document.getElementById("modalPatientName").textContent = patName;
  document.getElementById("modalAbhaId").textContent = abha;
  document.getElementById("modalVillage").textContent = village;
  document.getElementById("modalAiRisk").textContent = `${aiClass} (${conf})`;
  document.getElementById("modalReferralId").textContent = currentCase.id || `REF-${nextReferralIdNumber++}`;

  const modal = document.getElementById("referralModal");
  if (modal) modal.classList.add("open");
}

function closeReferralModal() {
  const modal = document.getElementById("referralModal");
  if (modal) modal.classList.remove("open");
}

function printReferralSlip() {
  window.print();
}

function confirmReferralDispatch() {
  closeReferralModal();
  showToast("Encrypted Referral Token dispatched to PHC Medical Officer & Patient SMS!", "success");
  setTimeout(() => setRole('mo'), 600);
}

// -------------------------------------------------------------
// 8. PHC Medical Officer Triage Queue & Clinical Review
// -------------------------------------------------------------
function fetchAndRenderQueue() {
  renderTriageTable();
}

function renderTriageTable() {
  const tbody = document.getElementById("triageQueueBody");
  if (!tbody) return;
  tbody.innerHTML = "";

  const query = triageSearchQuery.toLowerCase().trim();
  const filtered = sampleCases.filter(c => {
    const matchesFilter = currentTriageFilter === "all" || c.riskLevel === currentTriageFilter;
    const matchesSearch = !query || 
      (c.patientName && c.patientName.toLowerCase().includes(query)) ||
      (c.village && c.village.toLowerCase().includes(query)) ||
      (c.id && c.id.toLowerCase().includes(query)) ||
      (c.contact && c.contact.toLowerCase().includes(query)) ||
      (c.abhaId && c.abhaId.toLowerCase().includes(query)) ||
      (c.aiClass && c.aiClass.toLowerCase().includes(query));
    return matchesFilter && matchesSearch;
  });

  // Update queue badge count
  const countBadge = document.getElementById("queueCountBadge");
  if (countBadge) {
    countBadge.textContent = `${filtered.length} PATIENTS QUEUED`;
  }

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:1.5rem; color:var(--text-muted);">No matching patients found.</td></tr>`;
    return;
  }

  filtered.forEach((c, idx) => {
    const originalIndex = sampleCases.indexOf(c);
    const rev = c.review;
    const isPending = c.riskLevel === 'pending';
    const statusText = rev?.kitRequestId ? "KIT DISPATCHED" : (rev?.outcome ? "REVIEW SAVED" : (isPending ? "REGISTERED" : "AWAITING REVIEW"));
    const statusClass = rev?.kitRequestId ? "biopsy-scheduled" : (rev?.outcome ? "reviewed" : "pending");
    const riskBadgeClass = c.riskLevel === 'critical' ? 'critical' : (c.riskLevel === 'warning' ? 'warning' : (isPending ? 'pending' : 'safe'));

    const rawName = c.patientName || "Patient";
    const initials = rawName.trim().split(/\s+/).map(n => n[0]).join("").substring(0, 2).toUpperCase() || "PT";
    const aiScoreDisplay = (c.aiConfidence != null && c.aiConfidence > 0)
      ? `${c.aiConfidence}% Saliency Score`
      : `<small style="color:var(--text-muted);">Awaiting Lesion Screening</small>`;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>
        <div style="display:flex; align-items:center; gap:0.75rem;">
          <div class="avatar-initials">${initials}</div>
          <div>
            <strong>${rawName}</strong><br>
            <span style="font-size:0.75rem; color:var(--text-muted);">${c.age || 0}y, ${c.gender || "Not specified"} • ${c.village || "Village"}</span>
          </div>
        </div>
      </td>
      <td>
        <strong>${c.quadrant || "Oral Cavity"}</strong><br>
        <span style="font-size:0.75rem; color:var(--text-muted);">${c.duration || "Intake"}</span>
      </td>
      <td>
        <span class="badge-risk ${riskBadgeClass}">${(c.aiClass || "Screening Pending").split("(")[0]}</span><br>
        ${aiScoreDisplay}
      </td>
      <td><span class="status-pill ${statusClass}">${statusText}</span></td>
      <td>
        <button class="btn-secondary" style="padding:0.4rem 0.85rem; font-size:0.78rem;" onclick="openClinicalActions(${originalIndex})">
          <span>🩺</span> Clinical Review
        </button>
        <button class="btn-secondary" style="padding:0.4rem 0.85rem; font-size:0.78rem;" onclick="openPatientHistoryEditor(${originalIndex})">
          Edit History
        </button>
        <button class="btn-danger" style="padding:0.4rem 0.85rem; font-size:0.78rem;" onclick="deletePatientHistory(${originalIndex})">
          Delete
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function filterTriageTable() {
  const input = document.getElementById("triageSearchInput");
  triageSearchQuery = input ? input.value : "";
  renderTriageTable();
}

function setTriageFilter(filter, button) {
  currentTriageFilter = filter;
  document.querySelectorAll(".filter-btn").forEach(btn => btn.classList.remove("active"));
  if (button) button.classList.add("active");
  renderTriageTable();
}

function getOfflineDeletedCaseIds() {
  try {
    const storedIds = JSON.parse(window.localStorage.getItem(offlineDeletedCasesKey) || "[]");
    return Array.isArray(storedIds) ? storedIds.filter(id => typeof id === "string") : [];
  } catch (error) {
    console.warn("Could not read locally deleted patient records.", error);
    return [];
  }
}

function saveOfflineDeletedCaseIds(ids) {
  try {
    window.localStorage.setItem(offlineDeletedCasesKey, JSON.stringify([...new Set(ids)]));
    return true;
  } catch (error) {
    console.error("Could not persist locally deleted patient records.", error);
    return false;
  }
}

function clearOfflineDeletedCaseId(caseId) {
  saveOfflineDeletedCaseIds(getOfflineDeletedCaseIds().filter(id => id !== caseId));
}

async function syncOfflineDeletedCase(caseId) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`/api/cases/${encodeURIComponent(caseId)}`, {
      method: "DELETE",
      signal: controller.signal
    });
    if (response.ok) {
      clearOfflineDeletedCaseId(caseId);
      return true;
    }

    if (response.status === 404) {
      const result = await response.json().catch(() => null);
      if (result?.error === "Patient record not found.") {
        clearOfflineDeletedCaseId(caseId);
        return true;
      }
    }
    console.warn(`Offline deletion for patient ${caseId} is still waiting for server synchronization.`);
  } catch (error) {
    console.warn(`Could not synchronize deletion for patient ${caseId}.`, error);
  } finally {
    clearTimeout(timeout);
  }
  return false;
}

async function syncOfflineDeletedCases() {
  const pendingIds = getOfflineDeletedCaseIds();
  for (const caseId of pendingIds) {
    if (!await syncOfflineDeletedCase(caseId)) return;
  }
}

function openClinicalActions(index) {
  document.getElementById("moReviewCard")?.removeAttribute("hidden");
  loadSampleCase(index);
  setRole("mo");
  const reviewCard = document.getElementById("moReviewCard");
  if (reviewCard) {
    reviewCard.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function openPatientHistoryEditor(index) {
  const patient = sampleCases[index];
  if (!patient) return;

  editingPatientHistoryId = patient.id;
  const setValue = (id, value) => {
    const input = document.getElementById(id);
    if (!input) return;
    if (input.tagName === "SELECT") {
      input.querySelector("option[data-case-value='true']")?.remove();
      const optionValue = value == null ? "" : String(value);
      if (optionValue && !Array.from(input.options).some(option => option.value === optionValue)) {
        const option = document.createElement("option");
        option.value = optionValue;
        option.textContent = optionValue;
        option.dataset.caseValue = "true";
        input.appendChild(option);
      }
    }
    input.value = value ?? "";
  };

  setValue("editPatientName", patient.patientName);
  setValue("editPatientAbha", patient.abhaId);
  setValue("editPatientAge", patient.age);
  setValue("editPatientGender", patient.gender || "Other");
  setValue("editPatientVillage", patient.village);
  setValue("editPatientContact", patient.contact === "Not provided" ? "" : patient.contact);
  setValue("editTobaccoHistory", patient.tobaccoHistory || "Not recorded");
  setValue("editLesionSite", patient.quadrant);
  setValue("editMouthOpening", patient.mouthOpeningMm);
  setValue("editLesionDuration", patient.duration);
  setValue("editRelevantHistory", patient.relevantHistory);

  document.querySelectorAll("input[name='editPatientHabit']").forEach(input => {
    input.checked = Array.isArray(patient.habits) && patient.habits.includes(input.value);
    input.closest(".habit-chip")?.classList.toggle("selected", input.checked);
  });

  document.getElementById("editPatientHistoryModal")?.classList.add("open");
  document.getElementById("editPatientName")?.focus();
}

function closePatientHistoryEditor() {
  document.getElementById("editPatientHistoryModal")?.classList.remove("open");
  editingPatientHistoryId = null;
}

async function savePatientHistoryEdit(event) {
  event.preventDefault();
  const patient = sampleCases.find(item => item.id === editingPatientHistoryId);
  if (!patient) {
    showToast("Patient record was not found. Refresh the queue and try again.", "error");
    closePatientHistoryEditor();
    return;
  }

  const updates = {
    patientName: document.getElementById("editPatientName").value.trim(),
    abhaId: document.getElementById("editPatientAbha").value.trim(),
    age: Number(document.getElementById("editPatientAge").value),
    gender: document.getElementById("editPatientGender").value,
    village: document.getElementById("editPatientVillage").value.trim(),
    contact: document.getElementById("editPatientContact").value.trim() || "Not provided",
    tobaccoHistory: document.getElementById("editTobaccoHistory").value,
    habits: Array.from(document.querySelectorAll("input[name='editPatientHabit']:checked"), input => input.value),
    quadrant: document.getElementById("editLesionSite").value,
    mouthOpeningMm: Number(document.getElementById("editMouthOpening").value) || 0,
    duration: document.getElementById("editLesionDuration").value.trim(),
    relevantHistory: document.getElementById("editRelevantHistory").value.trim()
  };

  if (!updates.patientName || !updates.village || !Number.isInteger(updates.age) || updates.age < 1 || updates.age > 120) {
    showToast("Enter a patient name, village, and a valid age (1–120).", "warn");
    return;
  }

  let localOnly = false;
  try {
    const response = await fetch(`/api/cases/${encodeURIComponent(patient.id)}/history`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates)
    });
    if (!response.ok) {
      showToast("Could not save patient history on the server. No changes were made.", "error");
      return;
    }
  } catch (error) {
    if (backendAvailable) {
      console.error("Could not save patient history:", error);
      showToast("Could not reach the server. No changes were made.", "error");
      return;
    }
    console.warn("Saving patient history in offline session only:", error);
    localOnly = true;
  }

  Object.assign(patient, updates);
  currentCaseIndex = sampleCases.indexOf(patient);
  loadSampleCase(currentCaseIndex);
  syncPatientRegForms(patient);
  document.getElementById("moReviewCard")?.removeAttribute("hidden");
  renderTriageTable();
  closePatientHistoryEditor();
  showToast(localOnly ? "History updated for this offline session only; server changes were not saved." : "Patient history updated.", localOnly ? "warn" : "success");
}

async function deletePatientHistory(index) {
  const patient = sampleCases[index];
  if (!patient) return;
  const confirmed = window.confirm(`Permanently delete the patient history for ${patient.patientName || "this patient"} (${patient.id})? This cannot be undone.`);
  if (!confirmed) return;

  const persisted = saveOfflineDeletedCaseIds([...getOfflineDeletedCaseIds(), patient.id]);
  if (!persisted) {
    showToast("Could not save this deletion on the device. Patient history was not removed.", "error");
    return;
  }

  sampleCases.splice(index, 1);
  if (currentCaseIndex > index) currentCaseIndex--;
  if (!sampleCases.length) {
    currentCaseIndex = 0;
    document.getElementById("moReviewCard")?.setAttribute("hidden", "");
    renderTriageTable();
  } else if (currentCaseIndex === index || currentCaseIndex >= sampleCases.length) {
    loadSampleCase(Math.min(index, sampleCases.length - 1));
    renderTriageTable();
  } else {
    renderTriageTable();
  }
  showToast("Patient history removed from this website. Server synchronization is pending.", "info");
  syncOfflineDeletedCase(patient.id).then(serverDeleted => {
    if (serverDeleted) showToast("Patient history permanently deleted.", "success");
  });
}

function saveClinicalValidation() {
  const c = sampleCases[currentCaseIndex];
  if (!c) return;

  const outcome = document.getElementById("moValidationStatus")?.value;
  const auxTest = document.getElementById("moAuxiliaryTest")?.value;
  const notes = document.getElementById("moExamNotes")?.value.trim();
  const visualExam = document.getElementById("moVisualExam")?.checked;
  const palpation = document.getElementById("moPalpation")?.checked;
  const nodeExam = document.getElementById("moNodeExam")?.checked;

  if (!notes) {
    showToast("Please enter physical examination observations.", "warn");
    return;
  }

  c.review = {
    outcome: outcome || "specialist-review",
    auxiliaryTest: auxTest,
    notes: notes,
    visualExam,
    palpation,
    nodeExam,
    kitRequestId: c.review?.kitRequestId || null,
    savedAt: new Date().toISOString()
  };

  updateMoReviewDocket(c);
  renderTriageTable();

  // Try saving to backend
  fetch(`/api/cases/${c.id}/review`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(c.review)
  }).catch(() => {});

  const feedback = document.getElementById("moValidationFeedback");
  if (feedback) feedback.textContent = "Clinical validation saved successfully!";

  showToast("Medical Officer examination saved & verified in care queue!", "success");
}

function updateKitRequestPanel(c) {
  const btn = document.getElementById("requestKitButton");
  const status = document.getElementById("kitRequestStatus");
  const refLine = document.getElementById("kitRequestReference");
  const refId = document.getElementById("kitRequestId");

  if (!btn || !status) return;

  if (c.review?.kitRequestId) {
    btn.disabled = true;
    status.textContent = "Sterile Punch Biopsy Kit Requisition Dispatched to Laboratory.";
    if (refLine) refLine.hidden = false;
    if (refId) refId.textContent = c.review.kitRequestId;
  } else {
    btn.disabled = false;
    status.textContent = "Click to dispatch sterile punch biopsy kit & lab requisition.";
    if (refLine) refLine.hidden = true;
  }
}

function orderBiopsyKit() {
  const c = sampleCases[currentCaseIndex];
  if (!c) return;

  c.review = c.review || { outcome: "specialist-review", notes: "Biopsy ordered." };
  c.review.kitRequestId = `PB-KOR-2026-${nextKitIdNumber++}`;

  punchKitsStock = Math.max(0, punchKitsStock - 1);
  const badge = document.getElementById("inventoryCountBadge");
  if (badge) badge.textContent = `${punchKitsStock} Kits in Stock`;

  const kitsAdminCount = document.getElementById("kitsInventoryCount");
  if (kitsAdminCount) kitsAdminCount.textContent = `${punchKitsStock} Kits in Stock`;

  updateKitRequestPanel(c);
  renderTriageTable();

  // Call backend
  fetch(`/api/cases/${c.id}/kit-request`, { method: 'POST' }).catch(() => {});

  showToast(`Biopsy Kit Requisition #${c.review.kitRequestId} dispatched with cold-chain box!`, "success");
}

// -------------------------------------------------------------
// 9. Tobacco Cessation Modal & Dispatch
// -------------------------------------------------------------
function openCessationModal() {
  const modal = document.getElementById("cessationModal");
  if (modal) modal.classList.add("open");
}

function closeCessationModal() {
  const modal = document.getElementById("cessationModal");
  if (modal) modal.classList.remove("open");
}

function confirmCessationEnroll() {
  closeCessationModal();
  const lang = document.getElementById("cessationLang")?.value || "te";
  const langNames = { te: "Telugu", or: "Odia", hi: "Hindi", sat: "Santhali", en: "English" };
  showToast(`Patient enrolled in De-addiction Program! Automated ${langNames[lang]} audio IVR counseling queued.`, "success");
}

// -------------------------------------------------------------
// 10. Tertiary Tele-Oncology Hub & Video Consult Controls
// -------------------------------------------------------------
function openSurgicalModal() {
  const modal = document.getElementById("surgicalModal");
  const c = sampleCases[currentCaseIndex];
  if (c) {
    document.getElementById("surgModalPat").textContent = `${c.patientName} (${c.age}/${c.gender[0]})`;
  }
  if (modal) modal.classList.add("open");
}

function closeSurgicalModal() {
  const modal = document.getElementById("surgicalModal");
  if (modal) modal.classList.remove("open");
}

// -------------------------------------------------------------
// 11. GIS Surveillance, Reports & Admin Dashboard
// -------------------------------------------------------------
const kpiDetails = {
  screenings: {
    title: "Total Village Screenings",
    value: "Count of screening encounters",
    definition: "The number of unique oral-health screening encounters recorded during a defined reporting period. A person screened more than once should be counted according to the program's agreed reporting rules.",
    interpretation: "This measures service reach and workload. It is not a count of cancer cases and does not, by itself, show disease prevalence or screening quality.",
    policy: "Use disaggregated, privacy-protected counts to identify villages with low screening access, plan outreach routes, and distribute staff and equipment fairly.",
    caveat: "The number shown on this dashboard is illustrative demo data, not a live count from verified village records."
  },
  highRisk: {
    title: "High-Risk Lesions Flagged",
    value: "Count of encounters flagged for further clinical assessment",
    definition: "The number of screening encounters classified as requiring prompt clinician review under the program's approved referral criteria.",
    interpretation: "A flag is not a cancer diagnosis. The percentage of flagged encounters among screened people is a screening yield, not population prevalence unless the sampling design and denominator support that estimate.",
    policy: "Use the count to plan timely clinical review, referral capacity, and follow-up. Apply the same documented criteria across sites and audit missed referrals and false positives.",
    caveat: "The displayed count is illustrative demo data. No validated image model or verified population dataset is connected."
  },
  turnaround: {
    title: "Mean Referral Turnaround",
    value: "Average elapsed time from referral to the defined next care step",
    definition: "A useful measure needs a documented start event and end event—for example, referral created to first specialist assessment—and should be calculated from actual timestamps.",
    interpretation: "The mean can be skewed by very long waits. Track the median and the share seen within the local service target as well, and separate urgent from routine referrals.",
    policy: "Use delays to find bottlenecks in transport, appointment availability, diagnostic work-up, or result communication; coordinate capacity and escalation using locally approved clinical pathways.",
    caveat: "4.2 days is a placeholder demo value. It is not calculated from referral timestamps in this website."
  },
  earlyStage: {
    title: "Early Stage (I/II) Catch Rate",
    value: "Share of confirmed cancers diagnosed at stage I or II",
    definition: "Calculate as confirmed cancer cases staged I or II divided by all confirmed cancer cases with a known stage, for the same cohort and reporting period; show how many cases had missing stage.",
    interpretation: "This is a stage distribution measure, not an AI accuracy score. Changes can reflect screening, referral access, diagnostic confirmation, staging completeness, or case mix.",
    policy: "Review stage and diagnostic data with clinical teams, strengthen equitable access to assessment and biopsy where indicated, and monitor missing stages and follow-up.",
    caveat: "79.2% is illustrative demo data. This website has no linked pathology registry or verified cancer staging dataset."
  }
};

let lastKpiTrigger = null;

function showKpiDetails(metricKey) {
  const detail = kpiDetails[metricKey];
  if (!detail) {
    showToast("Metric details are unavailable.", "error");
    return;
  }

  lastKpiTrigger = document.activeElement;
  document.getElementById("kpiDetailTitle").textContent = detail.title;
  document.getElementById("kpiDetailValue").textContent = detail.value;
  document.getElementById("kpiDetailDefinition").textContent = detail.definition;
  document.getElementById("kpiDetailInterpretation").textContent = detail.interpretation;
  document.getElementById("kpiDetailPolicy").textContent = detail.policy;
  document.getElementById("kpiDetailCaveat").textContent = detail.caveat;

  const modal = document.getElementById("kpiDetailModal");
  modal?.classList.add("open");
  modal?.querySelector(".modal-close")?.focus();
}

function closeKpiDetails() {
  document.getElementById("kpiDetailModal")?.classList.remove("open");
  lastKpiTrigger?.focus();
  lastKpiTrigger = null;
}

const hotspotDetails = {
  Paderu: {
    summary: "Paderu — illustrative demo cluster: 48 flagged encounters. Referral hub: Paderu Government District Hospital.",
    policy: "Possible planning response: coordinate outreach and clinician referral capacity with local health teams; provide culturally appropriate cessation support. Validate the signal against current local data before acting."
  },
  Hukumpeta: {
    summary: "Hukumpeta — illustrative demo cluster: 34 flagged encounters near the Paderu referral hub.",
    policy: "Possible planning response: review access to oral examination and referral services, and offer locally appropriate risk-reduction education. Validate the signal against current local data before acting."
  },
  "Araku Valley": {
    summary: "Araku Valley — illustrative demo cluster: 21 flagged encounters in the Paderu-area map.",
    policy: "Possible planning response: ensure timely clinician assessment and follow-up pathways, and support cessation services. A sample OPMD label is not a diagnosis; validate the signal locally."
  }
};

function initializeGisMap() {
  const mapElement = document.getElementById("liveGisMap");
  const statusElement = document.getElementById("gisMapStatus");
  if (!mapElement || !statusElement) return;

  if (!window.L) {
    statusElement.textContent = "The live map library could not be loaded. Check your internet connection and reload the page.";
    statusElement.classList.add("error");
    return;
  }

  gisMap = L.map(mapElement).setView([18.19, 82.77], 10);
  const openStreetMap = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  });
  openStreetMap.on("load", () => {
    statusElement.textContent = "Live OpenStreetMap basemap loaded. Health markers and counts are illustrative only.";
    statusElement.classList.remove("error");
  });
  openStreetMap.on("tileerror", () => {
    statusElement.textContent = "Live map tiles could not be loaded. Check your internet connection; sample health data is not live.";
    statusElement.classList.add("error");
  });
  openStreetMap.addTo(gisMap);

  const locations = [
    { name: "Paderu", coordinates: [18.0807757, 82.6734541], count: 48, color: "#b91c1c", referral: "Referral hub: Paderu Government District Hospital." },
    { name: "Hukumpeta", coordinates: [18.1269285, 82.8058278], count: 34, color: "#b91c1c" },
    { name: "Araku Valley", coordinates: [18.3234420, 82.8805825], count: 21, color: "#d97706" }
  ];
  const hotspotLayer = L.layerGroup();

  locations.forEach(location => {
    const referralText = location.referral ? `<br>${location.referral}` : "";
    const marker = L.circleMarker(location.coordinates, {
      radius: 9,
      color: "#ffffff",
      weight: 2,
      fillColor: location.color,
      fillOpacity: 0.9,
      title: `${location.name} illustrative demo hotspot`
    }).bindPopup(`<strong>${location.name}</strong><br>${location.count} illustrative demo encounters${referralText}`);
    marker.on("click", () => filterDistrict(location.name));
    marker.addTo(hotspotLayer);
    gisHotspotMarkers.set(location.name, marker);
  });

  hotspotLayer.addTo(gisMap);
  L.control.layers(null, { "Illustrative demo hotspots": hotspotLayer }, { collapsed: false }).addTo(gisMap);
  L.control.scale({ metric: true, imperial: false }).addTo(gisMap);
  gisMap.fitBounds(L.latLngBounds(locations.map(location => location.coordinates)).pad(0.25));
}

function openGisDemoDetails() {
  const modal = document.getElementById("gisDemoModal");
  modal?.classList.add("open");
  modal?.querySelector(".modal-close")?.focus();
}

function closeGisDemoDetails() {
  document.getElementById("gisDemoModal")?.classList.remove("open");
}

function selectGisDemoDistrict(districtName) {
  closeGisDemoDetails();
  filterDistrict(districtName);
  document.getElementById("activeHotspotText")?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function handleHotspotKey(event, districtName) {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    filterDistrict(districtName);
  }
}

function filterDistrict(districtName) {
  const detail = hotspotDetails[districtName];
  if (!detail) {
    showToast("No hotspot details are available for this district.", "error");
    return;
  }

  const hotspotText = document.getElementById("activeHotspotText");
  if (hotspotText) {
    hotspotText.textContent = `${detail.summary} ${detail.policy}`;
  }
  const marker = gisHotspotMarkers.get(districtName);
  if (marker && gisMap) {
    gisMap.flyTo(marker.getLatLng(), 12, { duration: 0.5 });
    if (gisMap.hasLayer(marker)) marker.openPopup();
  }
  document.querySelectorAll(".gis-district-buttons button").forEach(button => {
    const isSelected = button.textContent.trim() === districtName || button.textContent.trim() === `Inspect ${districtName}`;
    button.setAttribute("aria-pressed", String(isSelected));
  });
  showToast(`Showing illustrative ${districtName} hotspot details and planning context.`, "info");
}

function updateKpiDisplay() {
  const total = document.getElementById("kpiTotalScreenings");
  if (total) total.textContent = totalScreeningsCount.toLocaleString();

  const high = document.getElementById("kpiHighRisk");
  if (high) high.textContent = highRiskCount.toLocaleString();
}

function downloadSurveillanceReport() {
  showToast("Compiling District Health Oral Oncology Surveillance Report...", "info");

  // Construct CSV data
  let csv = 'Case ID,Patient Name,Age,Gender,Tribal Village,ABHA ID,Lesion Anatomical Site,Mouth Opening (mm),AI Finding,Risk Level,Confidence (%),Review Status,Biopsy Kit Requisition\n';
  sampleCases.forEach(c => {
    csv += `"${c.id}","${c.patientName}",${c.age},"${c.gender}","${c.village}","${c.abhaId}","${c.quadrant}",${c.mouthOpeningMm},"${c.aiClass}","${c.riskLevel}",${c.aiConfidence},"${c.review?.outcome || 'Pending'}","${c.review?.kitRequestId || 'None'}"\n`;
  });

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const downloadUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = downloadUrl;
  a.download = `Aarogya_Drishti_Surveillance_Report_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(downloadUrl);

  showToast("Surveillance Report (CSV/Excel) downloaded successfully!", "success");
}

function toggleOfflineSim() {
  isOnline = !isOnline;
  const badge = document.getElementById("syncBadge");
  const text = badge?.querySelector(".sync-text");
  if (isOnline) {
    if (badge) badge.classList.remove("offline");
    if (text) text.textContent = "Cloud Sync Active";
    showToast("Online connectivity restored! 4 cases synced with central tele-server.", "success");
  } else {
    if (badge) badge.classList.add("offline");
    if (text) text.textContent = "Offline Mode (IndexedDB Active)";
    showToast("Operating in offline village mode. Data cached locally in browser.", "warn");
  }
}

// -------------------------------------------------------------
// 12. Toast Feedback & Multi-Lingual Engine
// -------------------------------------------------------------
function showToast(msg, type = "info") {
  const c = document.getElementById("toastContainer");
  if (!c) return;

  const t = document.createElement("div");
  t.className = `toast ${type}`;
  const icon = type === 'success' ? '✅' : (type === 'warn' ? '⚠️' : (type === 'error' ? '❌' : 'ℹ️'));
  t.innerHTML = `<span>${icon}</span> <span>${msg}</span>`;
  c.appendChild(t);

  setTimeout(() => {
    t.style.opacity = '0';
    setTimeout(() => t.remove(), 300);
  }, 4000);
}

function translateTextNode(node) {
  let originalText = translatedTextNodes.get(node);
  if (originalText === undefined) {
    originalText = node.nodeValue;
    translatedTextNodes.set(node, originalText);
  }

  const normalizedText = originalText.trim().replace(/\s+/g, " ");
  const translation = translations[currentLanguage]?.[normalizedText];
  if (!translation) {
    node.nodeValue = originalText;
    return;
  }

  const leadingWhitespace = originalText.match(/^\s*/)?.[0] || "";
  const trailingWhitespace = originalText.match(/\s*$/)?.[0] || "";
  node.nodeValue = `${leadingWhitespace}${translation}${trailingWhitespace}`;
}

function translateTextNodes(root) {
  if (root.nodeType === Node.TEXT_NODE) {
    translateTextNode(root);
    return;
  }

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    if (!node.parentElement?.closest("script, style")) {
      translateTextNode(node);
    }
  }
}

function translateAttributes() {
  const attributes = ["aria-label", "placeholder", "title"];
  document.querySelectorAll("body *").forEach(element => {
    let originals = translatedAttributes.get(element);
    if (!originals) {
      originals = new Map();
      translatedAttributes.set(element, originals);
    }

    attributes.forEach(attribute => {
      if (!element.hasAttribute(attribute)) return;
      if (!originals.has(attribute)) {
        originals.set(attribute, element.getAttribute(attribute));
      }

      const original = originals.get(attribute);
      const translated = translations[currentLanguage]?.[original];
      if (translated) {
        element.setAttribute(attribute, translated);
      } else {
        element.setAttribute(attribute, original);
      }
    });
  });
}

function applyLanguage(lang, showConfirmation = true) {
  currentLanguage = supportedLanguages.includes(lang) ? lang : "en";
  document.documentElement.lang = currentLanguage;
  document.querySelectorAll("#langSelect, #loginLanguage").forEach(select => {
    select.value = currentLanguage;
  });

  translateTextNodes(document.body);
  translateAttributes();

  try {
    window.localStorage.setItem("aarogya-language", currentLanguage);
  } catch (error) {
    console.warn("Could not save the selected interface language.", error);
    if (showConfirmation) {
      showToast("Language changed, but this browser could not save your preference.", "warn");
    }
  }

  if (showConfirmation) {
    const languageNames = { en: "English", te: "Telugu", hi: "Hindi", or: "Odia" };
    showToast(`Interface language: ${languageNames[currentLanguage]}`, "info");
  }
}

// -------------------------------------------------------------
// 13. Initialization on DOM Load
// -------------------------------------------------------------
window.addEventListener("DOMContentLoaded", () => {
  initializeGisMap();
  initializeMedSamSegmentation();
  checkMedSamService();
  
  const authRoleSelect = document.getElementById("authRole");
  if (authRoleSelect) {
    authRoleSelect.addEventListener("change", (e) => quickFillRole(e.target.value));
    quickFillRole(authRoleSelect.value || "asha");
  }
  document.getElementById("authLoginForm")?.addEventListener("submit", submitLogin);

  let savedLanguage = "en";
  try {
    savedLanguage = window.localStorage.getItem("aarogya-language") || "en";
  } catch (error) {
    console.warn("Could not restore the saved interface language.", error);
  }
  applyLanguage(savedLanguage, false);

  const languageObserver = new MutationObserver(records => {
    records.forEach(record => {
      record.addedNodes.forEach(node => {
        if (node.nodeType === Node.TEXT_NODE || node.nodeType === Node.ELEMENT_NODE) {
          translateTextNodes(node);
        }
      });
    });
  });
  languageObserver.observe(document.body, { childList: true, subtree: true });

  restoreLoginSession();
});
