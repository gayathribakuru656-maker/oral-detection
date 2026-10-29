const sampleCases = [
  {
    id: "AD-2026-0891",
    patientName: "Gayathri",
    age: 48,
    gender: "Female",
    village: "BakuruTribal Hamlet, hukumpeta",
    abhaId: "91-4432-8871-2290",
    habits: ["Khaini", "Bidi"],
    duration: "6 weeks",
    quadrant: "Left Buccal Mucosa",
    mouthOpeningMm: 34,
    aiClass: "Homogeneous Leukoplakia (OPMD)",
    aiConfidence: 89.4,
    riskLevel: "warning",
    recommendedAction: "PHC Biopsy Screening + Habit De-addiction Counseling",
    lesionCoords: { x: 180, y: 130, w: 140, h: 100, label: "Leukoplakia: 89.4%" }
  },
  {
    id: "AD-2026-0904",
    patientName: "Sunita Soren",
    age: 54,
    gender: "Female",
    village: "Baripada Tribal Block, Mayurbhanj",
    abhaId: "42-8819-3012-9981",
    habits: ["Betel Quid", "Khaini", "Areca Nut"],
    duration: "3 months (non-healing)",
    quadrant: "Right Lateral Border of Tongue",
    mouthOpeningMm: 28,
    aiClass: "Suspicious Ulcerative Lesion (Suspected OSCC)",
    aiConfidence: 94.7,
    riskLevel: "critical",
    recommendedAction: "URGENT Fast-Track Tele-Consultation & Wedge Biopsy Kit Dispatch",
    lesionCoords: { x: 160, y: 110, w: 160, h: 130, label: "High Risk OSCC: 94.7%" }
  },
  {
    id: "AD-2026-0918",
    patientName: "Mangal Hansda",
    age: 32,
    gender: "Male",
    village: "Dumka Valley, Santhal Parganas",
    abhaId: "14-7721-9043-5561",
    habits: ["Gutkha"],
    duration: "1 year progressive",
    quadrant: "Bilateral Buccal Mucosa & Soft Palate",
    mouthOpeningMm: 17,
    aiClass: "Oral Submucous Fibrosis (OSMF) Grade III",
    aiConfidence: 91.8,
    riskLevel: "warning",
    recommendedAction: "Intralesional Steroid Therapy + Physiotherapy + Surgical Referral",
    lesionCoords: { x: 140, y: 90, w: 200, h: 140, label: "OSMF Fibrous Bands: 91.8%" }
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
    quadrant: "Lower Labial Mucosa",
    mouthOpeningMm: 42,
    aiClass: "Minor Aphthous Stomatitis (Benign)",
    aiConfidence: 96.2,
    riskLevel: "safe",
    recommendedAction: "Topical soothing gel + 14-day spontaneous resolution follow-up",
    lesionCoords: { x: 210, y: 150, w: 80, h: 70, label: "Benign Aphthous: 96.2%" }
  }
];

let currentCaseIndex = 1;
let heatmapActive = false;
let measurementsActive = true;
let isOnline = true;
let teleTimer = null;
let callSecs = 0;
let currentLanguage = "en";
let currentUploadedImage = null;
let currentUploadedImageUrl = null;
const maxUploadSizeBytes = 10 * 1024 * 1024;
const clinicalReviews = new Map();
let nextDemoKitRequest = 903;

const translations = {
  hi: {
    "Demo workflow only — sample cases are illustrative. Reviews and kit requests are temporary in this browser and are not sent to a clinic.": "केवल डेमो प्रक्रिया — नमूना केस उदाहरण के लिए हैं। समीक्षा और किट अनुरोध केवल इस ब्राउज़र में अस्थायी हैं और क्लिनिक को नहीं भेजे जाते।",
    "Sample Finding (Simulated)": "नमूना निष्कर्ष (सिम्युलेटेड)",
    "SAMPLE CASE": "नमूना केस",
    "AWAITING REVIEW": "समीक्षा की प्रतीक्षा",
    "REVIEW SAVED (DEMO)": "समीक्षा सहेजी गई (डेमो)",
    "REVIEW NEEDS SAVE": "समीक्षा सहेजना बाकी",
    "DEMO KIT REQUESTED": "डेमो किट अनुरोध",
    "ASHA Screening Summary (Demo Only):": "आशा जांच सारांश (केवल डेमो):",
    "Simulated sample finding — not a diagnosis.": "सिम्युलेटेड नमूना निष्कर्ष — निदान नहीं।",
    "Clinical validation outcome": "चिकित्सीय पुष्टि का परिणाम",
    "Select an outcome": "परिणाम चुनें",
    "Examination completed — document findings": "जांच पूरी — निष्कर्ष दर्ज करें",
    "Refer for specialist review": "विशेषज्ञ समीक्षा के लिए रेफ़र करें",
    "Arrange follow-up assessment": "अनुवर्ती जांच की व्यवस्था करें",
    "Auxiliary test recorded (if performed)": "सहायक जांच दर्ज करें (यदि की गई हो)",
    "Not performed / not recorded": "नहीं की गई / दर्ज नहीं",
    "Toluidine blue — positive recorded": "टोल्यूडीन ब्लू — सकारात्मक दर्ज",
    "Toluidine blue — negative recorded": "टोल्यूडीन ब्लू — नकारात्मक दर्ज",
    "Lugol's iodine — observation recorded": "लुगोल आयोडीन — अवलोकन दर्ज",
    "Brush cytology — result recorded": "ब्रश साइटोलॉजी — परिणाम दर्ज",
    "Medical officer examination notes": "चिकित्सा अधिकारी की जांच टिप्पणियां",
    "Enter findings from your examination. Do not enter real patient information in this demo.": "अपनी जांच के निष्कर्ष दर्ज करें। इस डेमो में वास्तविक रोगी की जानकारी न डालें।",
    "Validation checklist": "पुष्टि जांच सूची",
    "Oral visual examination performed": "मुंह की दृश्य जांच की गई",
    "Lesion palpation assessed": "घाव को छूकर जांचा गया",
    "Regional lymph nodes assessed": "क्षेत्रीय लिम्फ नोड्स की जांच की गई",
    "Save clinical validation": "चिकित्सीय पुष्टि सहेजें",
    "No clinical review recorded.": "कोई चिकित्सीय समीक्षा दर्ज नहीं।",
    "Review saved in this demo.": "इस डेमो में समीक्षा सहेजी गई।",
    "Unsaved changes. Save the review again.": "बिना सहेजे बदलाव। समीक्षा फिर से सहेजें।",
    "Review saved in this browser demo only.": "समीक्षा केवल इस ब्राउज़र डेमो में सहेजी गई।",
    "Select an outcome, enter notes, and complete each checklist item before saving.": "सहेजने से पहले परिणाम चुनें, टिप्पणियां दर्ज करें और सभी जांच सूची बिंदु पूरे करें।",
    "Save a clinical review before creating a demo kit request.": "डेमो किट अनुरोध बनाने से पहले चिकित्सीय समीक्षा सहेजें।",
    "A demo kit request already exists for this sample case.": "इस नमूना केस के लिए डेमो किट अनुरोध पहले से मौजूद है।",
    "PB-DEMO-": "PB-DEMO-",
    "Choose an outcome, enter notes, and complete each checklist item before saving.": "सहेजने से पहले परिणाम चुनें, टिप्पणियां दर्ज करें और सभी जांच सूची बिंदु पूरे करें।",
    "Select a sample case before saving a review.": "समीक्षा सहेजने से पहले नमूना केस चुनें।",
    "Uploaded images are previews only. Select a sample case to use this demo review form.": "अपलोड की गई छवियां केवल पूर्वावलोकन हैं। इस डेमो समीक्षा फ़ॉर्म के लिए नमूना केस चुनें।",
    "Order Next Step in Continuous Care:": "निरंतर देखभाल में अगला कदम चुनें:",
    "Review the documented case with the care team. A kit request below is simulated and does not dispatch supplies.": "दर्ज केस की देखभाल टीम के साथ समीक्षा करें। नीचे किट अनुरोध केवल डेमो है और सामग्री नहीं भेजता।",
    "Punch biopsy kit request": "पंच बायोप्सी किट अनुरोध",
    "Demo stock only": "केवल डेमो स्टॉक",
    "Kit and laboratory requisition requests are examples only. Follow local clinical protocol and confirm availability outside this demo.": "किट और प्रयोगशाला अनुरोध केवल उदाहरण हैं। स्थानीय चिकित्सीय प्रक्रिया का पालन करें और डेमो के बाहर उपलब्धता की पुष्टि करें।",
    "Create demo kit request": "डेमो किट अनुरोध बनाएं",
    "Save a clinical review to enable this demo request.": "यह डेमो अनुरोध सक्षम करने के लिए चिकित्सीय समीक्षा सहेजें।",
    "Review saved. You may create a demo kit request.": "समीक्षा सहेजी गई। अब डेमो किट अनुरोध बना सकते हैं।",
    "Demo kit request recorded. No physical kit was dispatched.": "डेमो किट अनुरोध दर्ज हुआ। कोई वास्तविक किट नहीं भेजी गई।",
    "Demo request ID:": "डेमो अनुरोध आईडी:",
    "Demo only — not connected to a patient record system, laboratory, inventory, or dispatch service.": "केवल डेमो — रोगी रिकॉर्ड प्रणाली, प्रयोगशाला, भंडार या प्रेषण सेवा से जुड़ा नहीं है।",
    "Simulated sample — not diagnostic": "सिम्युलेटेड नमूना — निदान नहीं",
    "Review Case": "केस की समीक्षा करें",
    "FIELD SCREENING": "फील्ड स्क्रीनिंग",
    "TELE-ONCOLOGY": "टेली-ऑन्कोलॉजी",
    "Welcome to Aarogya Drishti": "आरोग्य दृष्टि में आपका स्वागत है",
    "A connected care demonstration for early oral health screening and referral workflows in remote communities.": "दूरस्थ समुदायों में मुंह की शुरुआती जांच और रेफ़रल प्रक्रिया के लिए एक समन्वित देखभाल डेमो।",
    "Field screening": "फील्ड जांच",
    "Clinical triage": "चिकित्सीय जांच",
    "Specialist care": "विशेषज्ञ देखभाल",
    "DEMO ENVIRONMENT": "डेमो वातावरण",
    "Demo access": "डेमो प्रवेश",
    "This page is a visual demo entry screen. Authentication is not connected.": "यह केवल डेमो प्रवेश स्क्रीन है। प्रमाणीकरण सुविधा जुड़ी नहीं है।",
    "Do not enter passwords or real patient information.": "पासवर्ड या वास्तविक रोगी की जानकारी दर्ज न करें।",
    "This demo does not sign you in or protect patient records.": "यह डेमो आपको साइन इन नहीं करता और रोगी रिकॉर्ड की सुरक्षा नहीं करता।",
    "Continue to demo": "डेमो जारी रखें",
    "Sample data only · No account or password required": "केवल नमूना डेटा · खाते या पासवर्ड की आवश्यकता नहीं",
    "Screening workflow demonstration": "जांच प्रक्रिया का प्रदर्शन",
    "Demo Home": "डेमो होम",
    "Oral Image Preview & Sample Cases": "मुंह की छवि का पूर्वावलोकन और नमूना केस",
    "Sample findings are simulated; no diagnostic model is connected": "नमूना निष्कर्ष सिम्युलेटेड हैं; कोई जांच मॉडल जुड़ा नहीं है",
    "Use your image": "अपनी छवि चुनें",
    "Sample case only. These findings are simulated; no diagnostic model is connected.": "केवल नमूना केस। ये निष्कर्ष सिम्युलेटेड हैं; कोई जांच मॉडल जुड़ा नहीं है।",
    "Uploaded image preview only. It has not been analyzed because no clinically validated diagnostic model is connected.": "अपलोड की गई छवि का केवल पूर्वावलोकन। किसी चिकित्सकीय रूप से मान्य जांच मॉडल के न होने के कारण इसका विश्लेषण नहीं हुआ है।",
    "Image preview — not analyzed": "छवि पूर्वावलोकन — विश्लेषण नहीं हुआ",
    "NOT ANALYZED": "विश्लेषण नहीं हुआ",
    "No result": "कोई परिणाम नहीं",
    "Uploaded image (not analyzed)": "अपलोड की गई छवि (विश्लेषण नहीं हुआ)",
    "Clinical review is required. This tool cannot diagnose oral cancer.": "चिकित्सकीय जांच आवश्यक है। यह टूल मुंह के कैंसर का निदान नहीं कर सकता।",
    "Select an image file to preview.": "पूर्वावलोकन के लिए छवि फ़ाइल चुनें।",
    "Please choose an image file.": "कृपया छवि फ़ाइल चुनें।",
    "Image is too large. Choose a file smaller than 10 MB.": "छवि फ़ाइल बहुत बड़ी है। 10 MB से छोटी फ़ाइल चुनें।",
    "Could not read this image. Try another image file.": "यह छवि पढ़ी नहीं जा सकी। दूसरी छवि फ़ाइल आज़माएं।",
    "Uploaded image is ready for preview. It has not been analyzed.": "अपलोड की गई छवि पूर्वावलोकन के लिए तैयार है। इसका विश्लेषण नहीं हुआ है।",
    "Simulated sample score": "सिम्युलेटेड नमूना स्कोर",
    "DEMO • SIMULATED": "डेमो • सिम्युलेटेड",
    "Select interface language": "इंटरफ़ेस की भाषा चुनें",
    "AAROGYA DRISHTI | AI-Assisted Oral Cancer Screening & Tele-Oncology Platform": "आरोग्य दृष्टि | एआई-सहायता प्राप्त मुंह के कैंसर की जांच और टेली-ऑन्कोलॉजी मंच",
    "आरोग्य दृष्टि • Tribal Tele-Oncology": "आरोग्य दृष्टि • जनजातीय टेली-ऑन्कोलॉजी",
    "ASHA / Field Worker": "आशा / फील्ड वर्कर",
    "PHC Medical Officer": "पीएचसी चिकित्सा अधिकारी",
    "Cancer Specialist": "कैंसर विशेषज्ञ",
    "Health Admin / GIS": "स्वास्थ्य प्रशासन / जीआईएस",
    "Cloud Sync Active": "क्लाउड सिंक सक्रिय",
    "Offline Mode (3 Cached)": "ऑफ़लाइन मोड (3 सुरक्षित)",
    "NATIONAL TRIBAL ONCOLOGY INITIATIVE": "राष्ट्रीय जनजातीय ऑन्कोलॉजी पहल",
    "Bridging the Distance: Early Oral Cancer Detection & Fast-Track Referral in Indigenous Villages": "दूरी कम करना: आदिवासी गांवों में मुंह के कैंसर की शीघ्र पहचान और त्वरित रेफ़रल",
    "Field AI Screening": "फील्ड एआई स्क्रीनिंग",
    "ASHA Mobile App in Hamlet": "बस्ती में आशा मोबाइल ऐप",
    "PHC Doctor Triage": "पीएचसी डॉक्टर की जांच",
    "Clinical Validation & Kit": "चिकित्सीय पुष्टि और किट",
    "Tele-Oncology Hub": "टेली-ऑन्कोलॉजी केंद्र",
    "Digital Biopsy & Surgery": "डिजिटल बायोप्सी और सर्जरी",
    "Epidemiology & Policy": "महामारी विज्ञान और नीति",
    "GIS Hotspots & Turnaround": "जीआईएस हॉटस्पॉट और समय-सीमा",
    "Indigenous Patient Intake & Habit History": "आदिवासी रोगी पंजीकरण और आदतों का इतिहास",
    "Supports offline caching in remote tribal pockets without mobile signal": "मोबाइल नेटवर्क के बिना दूरस्थ आदिवासी क्षेत्रों में ऑफ़लाइन डेटा सुरक्षित रखें",
    "STEP 1: INTAKE": "चरण 1: पंजीकरण",
    "Patient Full Name": "रोगी का पूरा नाम",
    "ABHA ID / Tribal Ration Card": "आभा आईडी / जनजातीय राशन कार्ड",
    "Age & Gender": "आयु और लिंग",
    "Female": "महिला",
    "Male": "पुरुष",
    "Other": "अन्य",
    "Tribal Village / Gram Panchayat": "आदिवासी गांव / ग्राम पंचायत",
    "Habits & Substance Exposure (High Correlation with OPMD)": "आदतें और नशीले पदार्थों का सेवन",
    "Betel Quid / Slaked Lime": "पान / बुझा हुआ चूना",
    "Khaini / Chewing Tobacco": "खैनी / चबाने वाला तंबाकू",
    "Raw Areca Nut (Supari)": "कच्ची सुपारी",
    "Bidi / Chutta Smoking": "बीड़ी / चुट्टा धूम्रपान",
    "Gutkha / Pan Masala": "गुटखा / पान मसाला",
    "Mahua / Handia Brew": "महुआ / हड़िया पेय",
    "Lesion Anatomical Site": "घाव का शारीरिक स्थान",
    "Right Lateral Border of Tongue": "जीभ का दाहिना किनारा",
    "Left Buccal Mucosa (Inner Cheek)": "बायां गाल (भीतरी हिस्सा)",
    "Right Buccal Mucosa": "दायां गाल (भीतरी हिस्सा)",
    "Gingivobuccal Sulcus (Tobacco pouch)": "मसूड़े और गाल के बीच की जगह",
    "Hard & Soft Palate": "कठोर और नरम तालु",
    "Floor of Mouth / Ventral Tongue": "मुंह का तल / जीभ का निचला भाग",
    "Lower / Upper Lip": "निचला / ऊपरी होंठ",
    "Mouth Opening (Inter-incisal mm)": "मुंह खुलने की दूरी (मिमी)",
    "Duration of Lesion & Symptoms": "घाव और लक्षणों की अवधि",
    "Generate Fast-Track Referral Voucher": "त्वरित रेफ़रल वाउचर बनाएं",
    "AI Intra-Oral Image Diagnostics": "एआई मुंह की छवि जांच",
    "Guided illumination, focus check & MobileNetV4 lesion bounding": "रोशनी और फोकस जांच तथा घाव की एआई पहचान",
    "🔥 Grad-CAM Heatmap": "🔥 ग्रैड-कैम हीटमैप",
    "📏 Calipers": "📏 माप उपकरण",
    "Switch Clinical Case Demonstration:": "नमूना चिकित्सीय मामला चुनें:",
    "Capture Intra-Oral Image or Upload Photo": "मुंह की तस्वीर लें या अपलोड करें",
    "Illumination guide active: Clean lens, illuminate tongue/buccal borders": "रोशनी निर्देश सक्रिय: लेंस साफ करें और जीभ/गाल पर रोशनी डालें",
    "AI Confidence": "एआई विश्वास स्तर",
    "Site:": "स्थान:",
    "Mouth Opening:": "मुंह खुलने की दूरी:",
    "Reported Habits:": "बताई गई आदतें:",
    "Action Directive:": "आवश्यक कार्रवाई:",
    "PHC Clinical Triage & Referral Queue": "पीएचसी चिकित्सीय जांच और रेफ़रल सूची",
    "Refresh Queue": "सूची रीफ़्रेश करें",
    "Patient & Village": "रोगी और गांव",
    "Lesion Site & Duration": "घाव का स्थान और अवधि",
    "AI Detection & Risk": "एआई पहचान और जोखिम",
    "Clinical Actions": "चिकित्सीय कार्रवाई",
    "Clinical Review:": "चिकित्सीय समीक्षा:",
    "Medical Officer Physical Examination Notes:": "चिकित्सा अधिकारी की जांच टिप्पणियां:",
    "Diagnostic Auxiliary Test Result:": "सहायक जांच का परिणाम:",
    "Order Next Step in Continuous Care:": "अगली देखभाल प्रक्रिया चुनें:",
    "Launch Tele-Oncology Video Consultation": "टेली-ऑन्कोलॉजी वीडियो परामर्श शुरू करें",
    "Dispatch Punch Biopsy Kit & Lab Requisition": "पंच बायोप्सी किट और प्रयोगशाला अनुरोध भेजें",
    "Enroll in Indigenous Tobacco Cessation Program": "तंबाकू छोड़ने के कार्यक्रम में नाम दर्ज करें",
    "District Tele-Oncology Hub & Tumor Board": "जिला टेली-ऑन्कोलॉजी केंद्र और ट्यूमर बोर्ड",
    "Epidemiology & GIS Administrative Dashboard": "महामारी विज्ञान और जीआईएस प्रशासन डैशबोर्ड",
    "Key Performance Indicators": "प्रमुख प्रदर्शन संकेतक",
    "LIVE TELE-LINK READY": "लाइव टेली-लिंक तैयार",
    "Encrypted Tele-Oncology Video Hub": "एन्क्रिप्टेड टेली-ऑन्कोलॉजी वीडियो केंद्र",
    "Logistics tracking for frontline diagnostic equipment": "अग्रिम पंक्ति के जांच उपकरणों की आपूर्ति निगरानी",
    "Cancel": "रद्द करें",
    "Transmit Referral & SMS Notification": "रेफ़रल और एसएमएस सूचना भेजें",
    "Language updated": "भाषा अपडेट हो गई",
    "Santhali translations are not available yet. The interface is shown in English.": "संथाली अनुवाद अभी उपलब्ध नहीं है। इंटरफ़ेस अंग्रेज़ी में दिखाया गया है।"
  },
  or: {
    "Demo workflow only — sample cases are illustrative. Reviews and kit requests are temporary in this browser and are not sent to a clinic.": "କେବଳ ଡେମୋ ପ୍ରକ୍ରିୟା — ନମୁନା ମାମଲାଗୁଡ଼ିକ ଉଦାହରଣ ମାତ୍ର। ସମୀକ୍ଷା ଓ କିଟ୍ ଅନୁରୋଧ ଏହି ବ୍ରାଉଜରରେ ଅସ୍ଥାୟୀ ଏବଂ କ୍ଲିନିକ୍‌କୁ ପଠାଯାଏ ନାହିଁ।",
    "Sample Finding (Simulated)": "ନମୁନା ଫଳାଫଳ (ଅନୁକରଣ)",
    "SAMPLE CASE": "ନମୁନା ମାମଲା",
    "AWAITING REVIEW": "ସମୀକ୍ଷା ଅପେକ୍ଷାରେ",
    "REVIEW SAVED (DEMO)": "ସମୀକ୍ଷା ସଞ୍ଚିତ (ଡେମୋ)",
    "REVIEW NEEDS SAVE": "ସମୀକ୍ଷା ସଞ୍ଚୟ ବାକି",
    "DEMO KIT REQUESTED": "ଡେମୋ କିଟ୍ ଅନୁରୋଧ",
    "ASHA Screening Summary (Demo Only):": "ଆଶା ସ୍କ୍ରିନିଂ ସାରାଂଶ (କେବଳ ଡେମୋ):",
    "Simulated sample finding — not a diagnosis.": "ଅନୁକରଣ ନମୁନା ଫଳାଫଳ — ଏହା ରୋଗ ନିର୍ଣ୍ଣୟ ନୁହେଁ।",
    "Clinical validation outcome": "ଡାକ୍ତରୀ ଯାଞ୍ଚ ଫଳାଫଳ",
    "Select an outcome": "ଏକ ଫଳାଫଳ ବାଛନ୍ତୁ",
    "Examination completed — document findings": "ପରୀକ୍ଷା ସମାପ୍ତ — ଫଳାଫଳ ଲେଖନ୍ତୁ",
    "Refer for specialist review": "ବିଶେଷଜ୍ଞ ସମୀକ୍ଷା ପାଇଁ ପଠାନ୍ତୁ",
    "Arrange follow-up assessment": "ପରବର୍ତ୍ତୀ ଯାଞ୍ଚର ବ୍ୟବସ୍ଥା କରନ୍ତୁ",
    "Auxiliary test recorded (if performed)": "ସହାୟକ ପରୀକ୍ଷା ଲେଖନ୍ତୁ (କରାଯାଇଥିଲେ)",
    "Not performed / not recorded": "କରାଯାଇନାହିଁ / ଲେଖାଯାଇନାହିଁ",
    "Toluidine blue — positive recorded": "ଟୋଲୁଇଡିନ୍ ବ୍ଲୁ — ପଜିଟିଭ୍ ଲେଖାଯାଇଛି",
    "Toluidine blue — negative recorded": "ଟୋଲୁଇଡିନ୍ ବ୍ଲୁ — ନେଗେଟିଭ୍ ଲେଖାଯାଇଛି",
    "Lugol's iodine — observation recorded": "ଲୁଗୋଲ୍ ଆୟୋଡିନ୍ — ପର୍ଯ୍ୟବେକ୍ଷଣ ଲେଖାଯାଇଛି",
    "Brush cytology — result recorded": "ବ୍ରଶ୍ ସାଇଟୋଲୋଜି — ଫଳାଫଳ ଲେଖାଯାଇଛି",
    "Medical officer examination notes": "ଡାକ୍ତରୀ ଅଧିକାରୀଙ୍କ ପରୀକ୍ଷା ଟିପ୍ପଣୀ",
    "Enter findings from your examination. Do not enter real patient information in this demo.": "ଆପଣଙ୍କ ପରୀକ୍ଷାର ଫଳାଫଳ ଲେଖନ୍ତୁ। ଏହି ଡେମୋରେ ପ୍ରକୃତ ରୋଗୀଙ୍କ ତଥ୍ୟ ଦିଅନ୍ତୁ ନାହିଁ।",
    "Validation checklist": "ଯାଞ୍ଚ ତାଲିକା",
    "Oral visual examination performed": "ମୁଖର ଦୃଶ୍ୟ ପରୀକ୍ଷା କରାଯାଇଛି",
    "Lesion palpation assessed": "କ୍ଷତକୁ ଛୁଇଁ ପରୀକ୍ଷା କରାଯାଇଛି",
    "Regional lymph nodes assessed": "ଆଞ୍ଚଳିକ ଲିମ୍ଫ ନୋଡ୍ ଯାଞ୍ଚ କରାଯାଇଛି",
    "Save clinical validation": "ଡାକ୍ତରୀ ଯାଞ୍ଚ ସଞ୍ଚୟ କରନ୍ତୁ",
    "No clinical review recorded.": "କୌଣସି ଡାକ୍ତରୀ ସମୀକ୍ଷା ଲେଖାଯାଇନାହିଁ।",
    "Review saved in this demo.": "ଏହି ଡେମୋରେ ସମୀକ୍ଷା ସଞ୍ଚୟ ହୋଇଛି।",
    "Unsaved changes. Save the review again.": "ଅସଞ୍ଚିତ ପରିବର୍ତ୍ତନ। ସମୀକ୍ଷାକୁ ପୁଣି ସଞ୍ଚୟ କରନ୍ତୁ।",
    "Review saved in this browser demo only.": "ସମୀକ୍ଷା କେବଳ ଏହି ବ୍ରାଉଜର୍ ଡେମୋରେ ସଞ୍ଚୟ ହୋଇଛି।",
    "Clinical review saved in this browser demo only.": "ଡାକ୍ତରୀ ସମୀକ୍ଷା କେବଳ ଏହି ବ୍ରାଉଜର୍ ଡେମୋରେ ସଞ୍ଚୟ ହୋଇଛି।",
    "Choose an outcome, enter notes, and complete each checklist item before saving.": "ସଞ୍ଚୟ ପୂର୍ବରୁ ଫଳାଫଳ ବାଛନ୍ତୁ, ଟିପ୍ପଣୀ ଲେଖନ୍ତୁ ଏବଂ ସମସ୍ତ ଯାଞ୍ଚ ତାଲିକା ପୂରଣ କରନ୍ତୁ।",
    "Select an outcome, enter notes, and complete each checklist item before saving.": "ସଞ୍ଚୟ ପୂର୍ବରୁ ଫଳାଫଳ ବାଛନ୍ତୁ, ଟିପ୍ପଣୀ ଲେଖନ୍ତୁ ଏବଂ ସମସ୍ତ ଯାଞ୍ଚ ତାଲିକା ପୂରଣ କରନ୍ତୁ।",
    "Save a clinical review before creating a demo kit request.": "ଡେମୋ କିଟ୍ ଅନୁରୋଧ ପୂର୍ବରୁ ଡାକ୍ତରୀ ସମୀକ୍ଷା ସଞ୍ଚୟ କରନ୍ତୁ।",
    "A demo kit request already exists for this sample case.": "ଏହି ନମୁନା ମାମଲା ପାଇଁ ଏକ ଡେମୋ କିଟ୍ ଅନୁରୋଧ ପୂର୍ବରୁ ଅଛି।",
    "Select a sample case before saving a review.": "ସମୀକ୍ଷା ସଞ୍ଚୟ ପୂର୍ବରୁ ନମୁନା ମାମଲା ବାଛନ୍ତୁ।",
    "Uploaded images are previews only. Select a sample case to use this demo review form.": "ଅପଲୋଡ୍ ଛବିଗୁଡ଼ିକ କେବଳ ପୂର୍ବଦର୍ଶନ। ଏହି ଡେମୋ ସମୀକ୍ଷା ଫର୍ମ ପାଇଁ ନମୁନା ମାମଲା ବାଛନ୍ତୁ।",
    "Punch biopsy kit request": "ପଞ୍ଚ ବାୟୋପ୍ସି କିଟ୍ ଅନୁରୋଧ",
    "Demo stock only": "କେବଳ ଡେମୋ ଷ୍ଟକ୍",
    "Kit and laboratory requisition requests are examples only. Follow local clinical protocol and confirm availability outside this demo.": "କିଟ୍ ଓ ଲାବରେଟୋରୀ ଅନୁରୋଧ କେବଳ ଉଦାହରଣ। ସ୍ଥାନୀୟ ଡାକ୍ତରୀ ପ୍ରକ୍ରିୟା ମାନନ୍ତୁ ଏବଂ ଏହି ଡେମୋ ବାହାରେ ଉପଲବ୍ଧତା ନିଶ୍ଚିତ କରନ୍ତୁ।",
    "Create demo kit request": "ଡେମୋ କିଟ୍ ଅନୁରୋଧ ତିଆରି କରନ୍ତୁ",
    "Save a clinical review to enable this demo request.": "ଏହି ଡେମୋ ଅନୁରୋଧ ପାଇଁ ଡାକ୍ତରୀ ସମୀକ୍ଷା ସଞ୍ଚୟ କରନ୍ତୁ।",
    "Review saved. You may create a demo kit request.": "ସମୀକ୍ଷା ସଞ୍ଚୟ ହୋଇଛି। ଏବେ ଡେମୋ କିଟ୍ ଅନୁରୋଧ କରିପାରିବେ।",
    "Demo kit request recorded. No physical kit was dispatched.": "ଡେମୋ କିଟ୍ ଅନୁରୋଧ ଲେଖାଯାଇଛି। କୌଣସି ପ୍ରକୃତ କିଟ୍ ପଠାଯାଇନାହିଁ।",
    "Demo request ID:": "ଡେମୋ ଅନୁରୋଧ ଆଇଡି:",
    "Demo only — not connected to a patient record system, laboratory, inventory, or dispatch service.": "କେବଳ ଡେମୋ — ରୋଗୀ ରେକର୍ଡ୍ ବ୍ୟବସ୍ଥା, ଲାବରେଟୋରୀ, ଷ୍ଟକ୍ କିମ୍ବା ପଠାଣ ସେବା ସହ ସଂଯୁକ୍ତ ନୁହେଁ।",
    "Simulated sample — not diagnostic": "ଅନୁକରଣ ନମୁନା — ରୋଗ ନିର୍ଣ୍ଣୟ ନୁହେଁ",
    "Review Case": "ମାମଲା ସମୀକ୍ଷା",
    "Use your image": "ଆପଣଙ୍କ ଛବି ବ୍ୟବହାର କରନ୍ତୁ",
    "Sample case only. These findings are simulated; no diagnostic model is connected.": "କେବଳ ନମୁନା ମାମଲା। ଏହି ଫଳାଫଳଗୁଡ଼ିକ ଅନୁକରଣ; କୌଣସି ରୋଗ ନିର୍ଣ୍ଣୟ ମଡେଲ୍ ସଂଯୁକ୍ତ ନୁହେଁ।",
    "Uploaded image preview only. It has not been analyzed because no clinically validated diagnostic model is connected.": "ଅପଲୋଡ୍ ହୋଇଥିବା ଛବିର କେବଳ ପୂର୍ବଦର୍ଶନ। ଚିକିତ୍ସା ଦୃଷ୍ଟିରୁ ମାନ୍ୟ ରୋଗ ନିର୍ଣ୍ଣୟ ମଡେଲ୍ ନଥିବାରୁ ଏହାର ବିଶ୍ଳେଷଣ ହୋଇନାହିଁ।",
    "Image preview — not analyzed": "ଛବି ପୂର୍ବଦର୍ଶନ — ବିଶ୍ଳେଷଣ ହୋଇନାହିଁ",
    "NOT ANALYZED": "ବିଶ୍ଳେଷଣ ହୋଇନାହିଁ",
    "No result": "କୌଣସି ଫଳାଫଳ ନାହିଁ",
    "Uploaded image (not analyzed)": "ଅପଲୋଡ୍ ଛବି (ବିଶ୍ଳେଷଣ ହୋଇନାହିଁ)",
    "Clinical review is required. This tool cannot diagnose oral cancer.": "ଡାକ୍ତରୀ ପରୀକ୍ଷା ଆବଶ୍ୟକ। ଏହି ଉପକରଣ ମୁଖ କର୍କଟ ନିର୍ଣ୍ଣୟ କରିପାରିବ ନାହିଁ।",
    "Select an image file to preview.": "ପୂର୍ବଦର୍ଶନ ପାଇଁ ଏକ ଛବି ଫାଇଲ୍ ବାଛନ୍ତୁ।",
    "Please choose an image file.": "ଦୟାକରି ଏକ ଛବି ଫାଇଲ୍ ବାଛନ୍ତୁ।",
    "Image is too large. Choose a file smaller than 10 MB.": "ଛବି ଫାଇଲ୍ ବହୁତ ବଡ଼। 10 MB ଠାରୁ ଛୋଟ ଫାଇଲ୍ ବାଛନ୍ତୁ।",
    "Could not read this image. Try another image file.": "ଏହି ଛବି ପଢ଼ିହେଲା ନାହିଁ। ଅନ୍ୟ ଏକ ଛବି ଫାଇଲ୍ ଚେଷ୍ଟା କରନ୍ତୁ।",
    "Uploaded image is ready for preview. It has not been analyzed.": "ଅପଲୋଡ୍ ହୋଇଥିବା ଛବି ପୂର୍ବଦର୍ଶନ ପାଇଁ ପ୍ରସ୍ତୁତ। ଏହାର ବିଶ୍ଳେଷଣ ହୋଇନାହିଁ।",
    "Simulated sample score": "ଅନୁକରଣ ନମୁନା ସ୍କୋର",
    "DEMO • SIMULATED": "ଡେମୋ • ଅନୁକରଣ",
    "Oral Image Preview & Sample Cases": "ମୁଖ ଛବି ପୂର୍ବଦର୍ଶନ ଓ ନମୁନା ମାମଲା",
    "Sample findings are simulated; no diagnostic model is connected": "ନମୁନା ଫଳାଫଳ ଅନୁକରଣ; କୌଣସି ରୋଗ ନିର୍ଣ୍ଣୟ ମଡେଲ୍ ସଂଯୁକ୍ତ ନୁହେଁ",
    "FIELD SCREENING": "କ୍ଷେତ୍ର ସ୍କ୍ରିନିଂ",
    "TELE-ONCOLOGY": "ଟେଲି-ଅଙ୍କୋଲୋଜି",
    "Welcome to Aarogya Drishti": "ଆରୋଗ୍ୟ ଦୃଷ୍ଟିକୁ ସ୍ୱାଗତ",
    "A connected care demonstration for early oral health screening and referral workflows in remote communities.": "ଦୁର୍ଗମ ଅଞ୍ଚଳରେ ମୁଖ ସ୍ୱାସ୍ଥ୍ୟର ପ୍ରାରମ୍ଭିକ ଯାଞ୍ଚ ଓ ରେଫରାଲ୍ ପାଇଁ ସମନ୍ୱିତ ଚିକିତ୍ସା ପ୍ରଦର୍ଶନୀ।",
    "Field screening": "କ୍ଷେତ୍ର ସ୍କ୍ରିନିଂ",
    "Clinical triage": "ଡାକ୍ତରୀ ଯାଞ୍ଚ",
    "Specialist care": "ବିଶେଷଜ୍ଞ ଚିକିତ୍ସା",
    "DEMO ENVIRONMENT": "ଡେମୋ ପରିବେଶ",
    "Demo access": "ଡେମୋ ପ୍ରବେଶ",
    "This page is a visual demo entry screen. Authentication is not connected.": "ଏହା କେବଳ ଏକ ଡେମୋ ପ୍ରବେଶ ପୃଷ୍ଠା। ପ୍ରମାଣୀକରଣ ବ୍ୟବସ୍ଥା ସଂଯୁକ୍ତ ନୁହେଁ।",
    "Do not enter passwords or real patient information.": "ପାସୱାର୍ଡ କିମ୍ବା ପ୍ରକୃତ ରୋଗୀଙ୍କ ତଥ୍ୟ ଦିଅନ୍ତୁ ନାହିଁ।",
    "This demo does not sign you in or protect patient records.": "ଏହି ଡେମୋ ଆପଣଙ୍କୁ ସାଇନ୍ ଇନ୍ କରେ ନାହିଁ କିମ୍ବା ରୋଗୀଙ୍କ ରେକର୍ଡ ସୁରକ୍ଷିତ ରଖେ ନାହିଁ।",
    "Continue to demo": "ଡେମୋ ଜାରି ରଖନ୍ତୁ",
    "Sample data only · No account or password required": "କେବଳ ନମୁନା ତଥ୍ୟ · ଖାତା କିମ୍ବା ପାସୱାର୍ଡ ଆବଶ୍ୟକ ନାହିଁ",
    "Screening workflow demonstration": "ଯାଞ୍ଚ ପ୍ରକ୍ରିୟା ପ୍ରଦର୍ଶନ",
    "Demo Home": "ଡେମୋ ମୂଳପୃଷ୍ଠା",
    "Select interface language": "ଇଣ୍ଟରଫେସ୍ ଭାଷା ବାଛନ୍ତୁ",
    "AAROGYA DRISHTI | AI-Assisted Oral Cancer Screening & Tele-Oncology Platform": "ଆରୋଗ୍ୟ ଦୃଷ୍ଟି | ଏଆଇ ସହାୟତାପ୍ରାପ୍ତ ମୁଖ କର୍କଟ ଯାଞ୍ଚ ଓ ଟେଲି-ଅଙ୍କୋଲୋଜି ମଞ୍ଚ",
    "आरोग्य दृष्टि • Tribal Tele-Oncology": "ଆରୋଗ୍ୟ ଦୃଷ୍ଟି • ଆଦିବାସୀ ଟେଲି-ଅଙ୍କୋଲୋଜି",
    "ASHA / Field Worker": "ଆଶା / କ୍ଷେତ୍ର କର୍ମୀ",
    "PHC Medical Officer": "ପିଏଚସି ଡାକ୍ତରୀ ଅଧିକାରୀ",
    "Cancer Specialist": "କର୍କଟ ବିଶେଷଜ୍ଞ",
    "Health Admin / GIS": "ସ୍ୱାସ୍ଥ୍ୟ ପ୍ରଶାସନ / ଜିଆଇଏସ",
    "Cloud Sync Active": "କ୍ଲାଉଡ୍ ସିଙ୍କ୍ ସକ୍ରିୟ",
    "Offline Mode (3 Cached)": "ଅଫ୍‌ଲାଇନ୍ ମୋଡ୍ (3 ସଞ୍ଚିତ)",
    "NATIONAL TRIBAL ONCOLOGY INITIATIVE": "ଜାତୀୟ ଆଦିବାସୀ ଅଙ୍କୋଲୋଜି ପଦକ୍ଷେପ",
    "Bridging the Distance: Early Oral Cancer Detection & Fast-Track Referral in Indigenous Villages": "ଦୂରତା ହ୍ରାସ: ଆଦିବାସୀ ଗ୍ରାମରେ ମୁଖ କର୍କଟର ପ୍ରାରମ୍ଭିକ ଚିହ୍ନଟ ଓ ତ୍ୱରିତ ରେଫରାଲ୍",
    "Field AI Screening": "କ୍ଷେତ୍ର ଏଆଇ ସ୍କ୍ରିନିଂ",
    "ASHA Mobile App in Hamlet": "ପଡ଼ାରେ ଆଶା ମୋବାଇଲ୍ ଆପ୍",
    "PHC Doctor Triage": "ପିଏଚସି ଡାକ୍ତରୀ ଯାଞ୍ଚ",
    "Clinical Validation & Kit": "ଡାକ୍ତରୀ ଯାଞ୍ଚ ଓ କିଟ୍",
    "Tele-Oncology Hub": "ଟେଲି-ଅଙ୍କୋଲୋଜି କେନ୍ଦ୍ର",
    "Digital Biopsy & Surgery": "ଡିଜିଟାଲ୍ ବାୟୋପ୍ସି ଓ ଅସ୍ତ୍ରୋପଚାର",
    "Epidemiology & Policy": "ମହାମାରୀ ବିଜ୍ଞାନ ଓ ନୀତି",
    "GIS Hotspots & Turnaround": "ଜିଆଇଏସ୍ ହଟସ୍ପଟ୍ ଓ ସମୟସୀମା",
    "Indigenous Patient Intake & Habit History": "ଆଦିବାସୀ ରୋଗୀ ପଞ୍ଜୀକରଣ ଓ ଅଭ୍ୟାସ ଇତିହାସ",
    "Supports offline caching in remote tribal pockets without mobile signal": "ମୋବାଇଲ୍ ନେଟୱର୍କ ନଥିବା ଦୁର୍ଗମ ଆଦିବାସୀ ଅଞ୍ଚଳରେ ଅଫ୍‌ଲାଇନ୍ ତଥ୍ୟ ସଞ୍ଚୟ",
    "STEP 1: INTAKE": "ପଦକ୍ଷେପ 1: ପଞ୍ଜୀକରଣ",
    "Patient Full Name": "ରୋଗୀଙ୍କ ପୂରା ନାମ",
    "ABHA ID / Tribal Ration Card": "ଆଭା ଆଇଡି / ଆଦିବାସୀ ରାସନ କାର୍ଡ",
    "Age & Gender": "ବୟସ ଓ ଲିଙ୍ଗ",
    "Female": "ମହିଳା",
    "Male": "ପୁରୁଷ",
    "Other": "ଅନ୍ୟାନ୍ୟ",
    "Tribal Village / Gram Panchayat": "ଆଦିବାସୀ ଗ୍ରାମ / ଗ୍ରାମ ପଞ୍ଚାୟତ",
    "Habits & Substance Exposure (High Correlation with OPMD)": "ଅଭ୍ୟାସ ଓ ନିଶାଦ୍ରବ୍ୟ ସେବନ",
    "Betel Quid / Slaked Lime": "ପାନ / ଚୂନ",
    "Khaini / Chewing Tobacco": "ଖଇନି / ଚୋବାଇବା ତମାଖୁ",
    "Raw Areca Nut (Supari)": "କଞ୍ଚା ଗୁଆ",
    "Bidi / Chutta Smoking": "ବିଡ଼ି / ଚୁଟା ଧୂମପାନ",
    "Gutkha / Pan Masala": "ଗୁଟଖା / ପାନ ମସଲା",
    "Mahua / Handia Brew": "ମହୁଲ / ହାଣ୍ଡିଆ ପାନୀୟ",
    "Lesion Anatomical Site": "କ୍ଷତର ଶାରୀରିକ ସ୍ଥାନ",
    "Right Lateral Border of Tongue": "ଜିଭର ଡାହାଣ ପାର୍ଶ୍ୱ",
    "Left Buccal Mucosa (Inner Cheek)": "ବାମ ଗାଲର ଭିତର ପାର୍ଶ୍ୱ",
    "Right Buccal Mucosa": "ଡାହାଣ ଗାଲର ଭିତର ପାର୍ଶ୍ୱ",
    "Gingivobuccal Sulcus (Tobacco pouch)": "ମାଢ଼ି ଓ ଗାଲ ମଧ୍ୟବର୍ତ୍ତୀ ସ୍ଥାନ",
    "Hard & Soft Palate": "କଠିନ ଓ କୋମଳ ତାଳୁ",
    "Floor of Mouth / Ventral Tongue": "ପାଟିର ତଳ / ଜିଭର ତଳ ପାର୍ଶ୍ୱ",
    "Lower / Upper Lip": "ତଳ / ଉପର ଓଠ",
    "Mouth Opening (Inter-incisal mm)": "ପାଟି ଖୋଲିବା ଦୂରତା (ମିମି)",
    "Duration of Lesion & Symptoms": "କ୍ଷତ ଓ ଲକ୍ଷଣର ଅବଧି",
    "Generate Fast-Track Referral Voucher": "ତ୍ୱରିତ ରେଫରାଲ୍ ଭାଉଚର୍ ତିଆରି କରନ୍ତୁ",
    "AI Intra-Oral Image Diagnostics": "ଏଆଇ ମୁଖ ଚିତ୍ର ଯାଞ୍ଚ",
    "Guided illumination, focus check & MobileNetV4 lesion bounding": "ଆଲୋକ ଓ ଫୋକସ୍ ଯାଞ୍ଚ ଏବଂ କ୍ଷତର ଏଆଇ ଚିହ୍ନଟ",
    "🔥 Grad-CAM Heatmap": "🔥 ଗ୍ରାଡ୍-କ୍ୟାମ୍ ହିଟ୍‌ମ୍ୟାପ୍",
    "📏 Calipers": "📏 ମାପ ଯନ୍ତ୍ର",
    "Switch Clinical Case Demonstration:": "ନମୁନା ଡାକ୍ତରୀ ମାମଲା ବାଛନ୍ତୁ:",
    "Capture Intra-Oral Image or Upload Photo": "ମୁଖର ଫଟୋ ନିଅନ୍ତୁ କିମ୍ବା ଅପଲୋଡ୍ କରନ୍ତୁ",
    "Illumination guide active: Clean lens, illuminate tongue/buccal borders": "ଆଲୋକ ନିର୍ଦ୍ଦେଶ: ଲେନ୍ସ ସଫା କରନ୍ତୁ ଏବଂ ଜିଭ/ଗାଲକୁ ଆଲୋକିତ କରନ୍ତୁ",
    "AI Confidence": "ଏଆଇ ନିଶ୍ଚିତତା",
    "Site:": "ସ୍ଥାନ:",
    "Mouth Opening:": "ପାଟି ଖୋଲିବା ଦୂରତା:",
    "Reported Habits:": "ଜଣାଇଥିବା ଅଭ୍ୟାସ:",
    "Action Directive:": "କରଣୀୟ କାର୍ଯ୍ୟ:",
    "PHC Clinical Triage & Referral Queue": "ପିଏଚସି ଡାକ୍ତରୀ ଯାଞ୍ଚ ଓ ରେଫରାଲ୍ ତାଲିକା",
    "Refresh Queue": "ତାଲିକା ପୁନଃସତେଜ କରନ୍ତୁ",
    "Patient & Village": "ରୋଗୀ ଓ ଗ୍ରାମ",
    "Lesion Site & Duration": "କ୍ଷତର ସ୍ଥାନ ଓ ଅବଧି",
    "AI Detection & Risk": "ଏଆଇ ଚିହ୍ନଟ ଓ ବିପଦ",
    "Clinical Actions": "ଡାକ୍ତରୀ କାର୍ଯ୍ୟ",
    "Clinical Review:": "ଡାକ୍ତରୀ ସମୀକ୍ଷା:",
    "Medical Officer Physical Examination Notes:": "ଡାକ୍ତରୀ ଅଧିକାରୀଙ୍କ ପରୀକ୍ଷା ଟିପ୍ପଣୀ:",
    "Diagnostic Auxiliary Test Result:": "ସହାୟକ ପରୀକ୍ଷା ଫଳାଫଳ:",
    "Order Next Step in Continuous Care:": "ପରବର୍ତ୍ତୀ ଚିକିତ୍ସା ପଦକ୍ଷେପ ବାଛନ୍ତୁ:",
    "Launch Tele-Oncology Video Consultation": "ଟେଲି-ଅଙ୍କୋଲୋଜି ଭିଡିଓ ପରାମର୍ଶ ଆରମ୍ଭ କରନ୍ତୁ",
    "Dispatch Punch Biopsy Kit & Lab Requisition": "ପଞ୍ଚ ବାୟୋପ୍ସି କିଟ୍ ଓ ଲାବ୍ ଅନୁରୋଧ ପଠାନ୍ତୁ",
    "Enroll in Indigenous Tobacco Cessation Program": "ତମାଖୁ ଛାଡ଼ିବା କାର୍ଯ୍ୟକ୍ରମରେ ନାମ ଲେଖାନ୍ତୁ",
    "District Tele-Oncology Hub & Tumor Board": "ଜିଲ୍ଲା ଟେଲି-ଅଙ୍କୋଲୋଜି କେନ୍ଦ୍ର ଓ ଟ୍ୟୁମର୍ ବୋର୍ଡ",
    "Epidemiology & GIS Administrative Dashboard": "ମହାମାରୀ ବିଜ୍ଞାନ ଓ ଜିଆଇଏସ୍ ପ୍ରଶାସନିକ ଡ୍ୟାସବୋର୍ଡ",
    "Key Performance Indicators": "ମୁଖ୍ୟ କାର୍ଯ୍ୟଦକ୍ଷତା ସୂଚକ",
    "LIVE TELE-LINK READY": "ଲାଇଭ୍ ଟେଲି-ଲିଙ୍କ୍ ପ୍ରସ୍ତୁତ",
    "Encrypted Tele-Oncology Video Hub": "ଏନ୍‌କ୍ରିପ୍ଟେଡ୍ ଟେଲି-ଅଙ୍କୋଲୋଜି ଭିଡିଓ କେନ୍ଦ୍ର",
    "Logistics tracking for frontline diagnostic equipment": "ସମ୍ମୁଖସ୍ତରର ରୋଗ ନିର୍ଣ୍ଣୟ ଉପକରଣର ଯୋଗାଣ ନିରୀକ୍ଷଣ",
    "Start Tele-Consultation Session": "ଟେଲି-ପରାମର୍ଶ ଆରମ୍ଭ କରନ୍ତୁ",
    "Clinical Summary": "ଡାକ୍ତରୀ ସାରାଂଶ",
    "Digital Histopathology": "ଡିଜିଟାଲ୍ ହିଷ୍ଟୋପାଥୋଲୋଜି",
    "Mobile Screening Vans & Biopsy Kit Supply": "ମୋବାଇଲ୍ ସ୍କ୍ରିନିଂ ଭ୍ୟାନ୍ ଓ ବାୟୋପ୍ସି କିଟ୍ ଯୋଗାଣ",
    "Download State Surveillance Report": "ରାଜ୍ୟ ନିରୀକ୍ଷଣ ରିପୋର୍ଟ ଡାଉନଲୋଡ୍ କରନ୍ତୁ",
    "Cancel": "ବାତିଲ୍ କରନ୍ତୁ",
    "Transmit Referral & SMS Notification": "ରେଫରାଲ୍ ଓ ଏସଏମଏସ୍ ସୂଚନା ପଠାନ୍ତୁ",
    "Language updated": "ଭାଷା ଅଦ୍ୟତନ ହୋଇଛି",
    "Santhali translations are not available yet. The interface is shown in English.": "ସାନ୍ତାଳୀ ଅନୁବାଦ ଏପର୍ଯ୍ୟନ୍ତ ଉପଲବ୍ଧ ନାହିଁ। ଇଣ୍ଟରଫେସ୍ ଇଂରାଜୀରେ ଦେଖାଯାଉଛି।"
  },
  te: {
    "Demo workflow only — sample cases are illustrative. Reviews and kit requests are temporary in this browser and are not sent to a clinic.": "డెమో ప్రక్రియ మాత్రమే — నమూనా కేసులు ఉదాహరణ కోసం. సమీక్షలు, కిట్ అభ్యర్థనలు ఈ బ్రౌజర్‌లో తాత్కాలికం; క్లినిక్‌కు పంపబడవు.",
    "Sample Finding (Simulated)": "నమూనా ఫలితం (అనుకరణ)",
    "SAMPLE CASE": "నమూనా కేసు",
    "AWAITING REVIEW": "సమీక్ష కోసం వేచి ఉంది",
    "REVIEW SAVED (DEMO)": "సమీక్ష సేవ్ చేయబడింది (డెమో)",
    "REVIEW NEEDS SAVE": "సమీక్షను సేవ్ చేయాలి",
    "DEMO KIT REQUESTED": "డెమో కిట్ అభ్యర్థించబడింది",
    "ASHA Screening Summary (Demo Only):": "ఆశా స్క్రీనింగ్ సారాంశం (డెమో మాత్రమే):",
    "Simulated sample finding — not a diagnosis.": "అనుకరణ నమూనా ఫలితం — నిర్ధారణ కాదు.",
    "Clinical validation outcome": "వైద్య ధృవీకరణ ఫలితం",
    "Select an outcome": "ఫలితాన్ని ఎంచుకోండి",
    "Examination completed — document findings": "పరీక్ష పూర్తయింది — వివరాలను నమోదు చేయండి",
    "Refer for specialist review": "నిపుణుల సమీక్షకు పంపండి",
    "Arrange follow-up assessment": "తదుపరి పరీక్షను ఏర్పాటు చేయండి",
    "Auxiliary test recorded (if performed)": "సహాయక పరీక్షను నమోదు చేయండి (చేసినట్లయితే)",
    "Not performed / not recorded": "చేయలేదు / నమోదు చేయలేదు",
    "Toluidine blue — positive recorded": "టోలుయిడిన్ బ్లూ — పాజిటివ్‌గా నమోదు",
    "Toluidine blue — negative recorded": "టోలుయిడిన్ బ్లూ — నెగటివ్‌గా నమోదు",
    "Lugol's iodine — observation recorded": "లుగోల్ అయోడిన్ — పరిశీలన నమోదు",
    "Brush cytology — result recorded": "బ్రష్ సైటాలజీ — ఫలితం నమోదు",
    "Medical officer examination notes": "వైద్య అధికారి పరీక్ష గమనికలు",
    "Enter findings from your examination. Do not enter real patient information in this demo.": "మీ పరీక్షలోని వివరాలను నమోదు చేయండి. ఈ డెమోలో నిజమైన రోగి సమాచారాన్ని నమోదు చేయవద్దు.",
    "Validation checklist": "ధృవీకరణ తనిఖీ జాబితా",
    "Oral visual examination performed": "నోటి దృశ్య పరీక్ష నిర్వహించారు",
    "Lesion palpation assessed": "గాయాన్ని స్పర్శించి పరీక్షించారు",
    "Regional lymph nodes assessed": "ప్రాంతీయ లింఫ్ నోడ్లను పరీక్షించారు",
    "Save clinical validation": "వైద్య ధృవీకరణను సేవ్ చేయండి",
    "No clinical review recorded.": "వైద్య సమీక్ష నమోదు కాలేదు.",
    "Review saved in this demo.": "ఈ డెమోలో సమీక్ష సేవ్ చేయబడింది.",
    "Unsaved changes. Save the review again.": "సేవ్ చేయని మార్పులు ఉన్నాయి. సమీక్షను మళ్లీ సేవ్ చేయండి.",
    "Review saved in this browser demo only.": "సమీక్ష ఈ బ్రౌజర్ డెమోలో మాత్రమే సేవ్ చేయబడింది.",
    "Clinical review saved in this browser demo only.": "వైద్య సమీక్ష ఈ బ్రౌజర్ డెమోలో మాత్రమే సేవ్ చేయబడింది.",
    "Save a clinical review before creating a demo kit request.": "డెమో కిట్ అభ్యర్థనను సృష్టించే ముందు వైద్య సమీక్షను సేవ్ చేయండి.",
    "A demo kit request already exists for this sample case.": "ఈ నమూనా కేసుకు డెమో కిట్ అభ్యర్థన ఇప్పటికే ఉంది.",
    "Choose an outcome, enter notes, and complete each checklist item before saving.": "సేవ్ చేయడానికి ముందు ఫలితాన్ని ఎంచుకొని, గమనికలు నమోదు చేసి, తనిఖీ జాబితాలోని అన్ని అంశాలను పూర్తి చేయండి.",
    "Select a sample case before saving a review.": "సమీక్షను సేవ్ చేయడానికి ముందు నమూనా కేసును ఎంచుకోండి.",
    "Uploaded images are previews only. Select a sample case to use this demo review form.": "అప్‌లోడ్ చేసిన చిత్రాలు ప్రివ్యూ మాత్రమే. ఈ డెమో సమీక్ష ఫారమ్ కోసం నమూనా కేసును ఎంచుకోండి.",
    "Punch biopsy kit request": "పంచ్ బయాప్సీ కిట్ అభ్యర్థన",
    "Demo stock only": "డెమో నిల్వ మాత్రమే",
    "Kit and laboratory requisition requests are examples only. Follow local clinical protocol and confirm availability outside this demo.": "కిట్ మరియు ప్రయోగశాల అభ్యర్థనలు ఉదాహరణలు మాత్రమే. స్థానిక వైద్య విధానాన్ని అనుసరించి, ఈ డెమో వెలుపల లభ్యతను నిర్ధారించండి.",
    "Create demo kit request": "డెమో కిట్ అభ్యర్థనను సృష్టించండి",
    "Save a clinical review to enable this demo request.": "ఈ డెమో అభ్యర్థనను ప్రారంభించడానికి వైద్య సమీక్షను సేవ్ చేయండి.",
    "Review saved. You may create a demo kit request.": "సమీక్ష సేవ్ అయింది. ఇప్పుడు డెమో కిట్ అభ్యర్థనను సృష్టించవచ్చు.",
    "Demo kit request recorded. No physical kit was dispatched.": "డెమో కిట్ అభ్యర్థన నమోదు అయింది. నిజమైన కిట్ పంపబడలేదు.",
    "Demo request ID:": "డెమో అభ్యర్థన ఐడి:",
    "Demo only — not connected to a patient record system, laboratory, inventory, or dispatch service.": "డెమో మాత్రమే — రోగి రికార్డు వ్యవస్థ, ప్రయోగశాల, నిల్వ లేదా పంపిణీ సేవకు అనుసంధానించబడలేదు.",
    "Simulated sample — not diagnostic": "అనుకరణ నమూనా — నిర్ధారణ కాదు",
    "Review Case": "కేసును సమీక్షించండి",
    "FIELD SCREENING": "క్షేత్రస్థాయి స్క్రీనింగ్",
    "TELE-ONCOLOGY": "టెలీ-ఆంకాలజీ",
    "Welcome to Aarogya Drishti": "ఆరోగ్య దృష్టికి స్వాగతం",
    "A connected care demonstration for early oral health screening and referral workflows in remote communities.": "మారుమూల ప్రాంతాల్లో నోటి ఆరోగ్య పరీక్ష మరియు రిఫరల్ ప్రక్రియల కోసం సమగ్ర సంరక్షణ ప్రదర్శన.",
    "Field screening": "క్షేత్రస్థాయి స్క్రీనింగ్",
    "Clinical triage": "వైద్య ప్రాథమిక పరీక్ష",
    "Specialist care": "నిపుణుల సంరక్షణ",
    "DEMO ENVIRONMENT": "డెమో వాతావరణం",
    "Demo access": "డెమో ప్రవేశం",
    "This page is a visual demo entry screen. Authentication is not connected.": "ఇది ప్రదర్శన కోసం మాత్రమే ఉన్న ప్రవేశ పేజీ. ధృవీకరణ వ్యవస్థ అనుసంధానించబడలేదు.",
    "Do not enter passwords or real patient information.": "పాస్‌వర్డ్‌లు లేదా నిజమైన రోగి సమాచారాన్ని నమోదు చేయవద్దు.",
    "This demo does not sign you in or protect patient records.": "ఈ డెమో మిమ్మల్ని సైన్ ఇన్ చేయదు లేదా రోగి రికార్డులను రక్షించదు.",
    "Continue to demo": "డెమోకు కొనసాగండి",
    "Sample data only · No account or password required": "నమూనా డేటా మాత్రమే · ఖాతా లేదా పాస్‌వర్డ్ అవసరం లేదు",
    "Screening workflow demonstration": "స్క్రీనింగ్ ప్రక్రియ ప్రదర్శన",
    "Demo Home": "డెమో హోమ్",
    "Use your image": "మీ చిత్రాన్ని ఉపయోగించండి",
    "Sample case only. These findings are simulated; no diagnostic model is connected.": "నమూనా కేసు మాత్రమే. ఈ ఫలితాలు అనుకరణ మాత్రమే; నిర్ధారణ మోడల్ అనుసంధానించబడలేదు.",
    "Uploaded image preview only. It has not been analyzed because no clinically validated diagnostic model is connected.": "అప్‌లోడ్ చేసిన చిత్రం ప్రివ్యూ మాత్రమే. వైద్యపరంగా ధృవీకరించిన నిర్ధారణ మోడల్ అనుసంధానించనందున దీనిని విశ్లేషించలేదు.",
    "Image preview — not analyzed": "చిత్ర ప్రివ్యూ — విశ్లేషించలేదు",
    "NOT ANALYZED": "విశ్లేషించలేదు",
    "No result": "ఫలితం లేదు",
    "Uploaded image (not analyzed)": "అప్‌లోడ్ చేసిన చిత్రం (విశ్లేషించలేదు)",
    "Clinical review is required. This tool cannot diagnose oral cancer.": "వైద్య పరీక్ష అవసరం. ఈ సాధనం నోటి క్యాన్సర్‌ను నిర్ధారించలేదు.",
    "Select an image file to preview.": "ప్రివ్యూ కోసం చిత్ర ఫైల్‌ను ఎంచుకోండి.",
    "Please choose an image file.": "దయచేసి చిత్ర ఫైల్‌ను ఎంచుకోండి.",
    "Image is too large. Choose a file smaller than 10 MB.": "చిత్ర ఫైల్ చాలా పెద్దది. 10 MB కంటే చిన్న ఫైల్‌ను ఎంచుకోండి.",
    "Could not read this image. Try another image file.": "ఈ చిత్రాన్ని చదవలేకపోయాము. మరొక చిత్ర ఫైల్‌ను ప్రయత్నించండి.",
    "Uploaded image is ready for preview. It has not been analyzed.": "అప్‌లోడ్ చేసిన చిత్రం ప్రివ్యూకు సిద్ధంగా ఉంది. దీనిని విశ్లేషించలేదు.",
    "Simulated sample score": "అనుకరణ నమూనా స్కోరు",
    "DEMO • SIMULATED": "డెమో • అనుకరణ",
    "Oral Image Preview & Sample Cases": "నోటి చిత్ర ప్రివ్యూ మరియు నమూనా కేసులు",
    "Sample findings are simulated; no diagnostic model is connected": "నమూనా ఫలితాలు అనుకరణ మాత్రమే; నిర్ధారణ మోడల్ అనుసంధానించబడలేదు",
    "Select interface language": "ఇంటర్‌ఫేస్ భాషను ఎంచుకోండి",
    "AAROGYA DRISHTI | AI-Assisted Oral Cancer Screening & Tele-Oncology Platform": "ఆరోగ్య దృష్టి | ఏఐ ఆధారిత నోటి క్యాన్సర్ పరీక్ష మరియు టెలీ-ఆంకాలజీ వేదిక",
    "आरोग्य दृष्टि • Tribal Tele-Oncology": "ఆరోగ్య దృష్టి • గిరిజన టెలీ-ఆంకాలజీ",
    "ASHA / Field Worker": "ఆశా / క్షేత్ర కార్యకర్త",
    "PHC Medical Officer": "ప్రాథమిక ఆరోగ్య కేంద్ర వైద్య అధికారి",
    "Cancer Specialist": "క్యాన్సర్ నిపుణుడు",
    "Health Admin / GIS": "ఆరోగ్య పరిపాలన / జీఐఎస్",
    "Cloud Sync Active": "క్లౌడ్ సింక్ సక్రియంగా ఉంది",
    "Offline Mode (3 Cached)": "ఆఫ్‌లైన్ విధానం (3 భద్రపరచబడ్డాయి)",
    "NATIONAL TRIBAL ONCOLOGY INITIATIVE": "జాతీయ గిరిజన ఆంకాలజీ కార్యక్రమం",
    "Bridging the Distance: Early Oral Cancer Detection & Fast-Track Referral in Indigenous Villages": "దూరాన్ని తగ్గిద్దాం: గిరిజన గ్రామాల్లో నోటి క్యాన్సర్‌ను ముందుగా గుర్తించి త్వరిత రిఫరల్ అందిద్దాం",
    "Field AI Screening": "క్షేత్రస్థాయి ఏఐ స్క్రీనింగ్",
    "ASHA Mobile App in Hamlet": "గ్రామంలో ఆశా మొబైల్ యాప్",
    "PHC Doctor Triage": "ప్రాథమిక ఆరోగ్య కేంద్ర వైద్యుడి ప్రాథమిక పరీక్ష",
    "Clinical Validation & Kit": "వైద్య నిర్ధారణ మరియు కిట్",
    "Tele-Oncology Hub": "టెలీ-ఆంకాలజీ కేంద్రం",
    "Digital Biopsy & Surgery": "డిజిటల్ బయాప్సీ మరియు శస్త్రచికిత్స",
    "Epidemiology & Policy": "వ్యాధి వ్యాప్తి శాస్త్రం మరియు విధానం",
    "GIS Hotspots & Turnaround": "జీఐఎస్ హాట్‌స్పాట్‌లు మరియు సేవా సమయం",
    "Indigenous Patient Intake & Habit History": "గిరిజన రోగి నమోదు మరియు అలవాట్ల చరిత్ర",
    "Supports offline caching in remote tribal pockets without mobile signal": "మొబైల్ నెట్‌వర్క్ లేని మారుమూల గిరిజన ప్రాంతాల్లో ఆఫ్‌లైన్‌లో డేటాను భద్రపరుస్తుంది",
    "STEP 1: INTAKE": "దశ 1: నమోదు",
    "Patient Full Name": "రోగి పూర్తి పేరు",
    "ABHA ID / Tribal Ration Card": "ఆభా ఐడి / గిరిజన రేషన్ కార్డు",
    "Age & Gender": "వయస్సు మరియు లింగం",
    "Female": "స్త్రీ",
    "Male": "పురుషుడు",
    "Other": "ఇతరులు",
    "Tribal Village / Gram Panchayat": "గిరిజన గ్రామం / గ్రామ పంచాయతీ",
    "Habits & Substance Exposure (High Correlation with OPMD)": "అలవాట్లు మరియు పదార్థాల వినియోగం",
    "Betel Quid / Slaked Lime": "తాంబూలం / సున్నం",
    "Khaini / Chewing Tobacco": "ఖైనీ / నమిలే పొగాకు",
    "Raw Areca Nut (Supari)": "పచ్చి వక్క (సుపారీ)",
    "Bidi / Chutta Smoking": "బీడి / చుట్ట ధూమపానం",
    "Gutkha / Pan Masala": "గుట్కా / పాన్ మసాలా",
    "Mahua / Handia Brew": "మహువా / హడియా పానీయం",
    "Lesion Anatomical Site": "గాయం ఉన్న శరీర భాగం",
    "Right Lateral Border of Tongue": "నాలుక కుడి పక్క అంచు",
    "Left Buccal Mucosa (Inner Cheek)": "ఎడమ చెంప లోపలి భాగం",
    "Right Buccal Mucosa": "కుడి చెంప లోపలి భాగం",
    "Gingivobuccal Sulcus (Tobacco pouch)": "చిగురు మరియు చెంప మధ్య భాగం",
    "Hard & Soft Palate": "గట్టి మరియు మెత్తటి అంగిలి",
    "Floor of Mouth / Ventral Tongue": "నోటి అడుగు భాగం / నాలుక కింది వైపు",
    "Lower / Upper Lip": "కింది / పై పెదవి",
    "Mouth Opening (Inter-incisal mm)": "నోరు తెరుచుకునే వెడల్పు (మి.మీ.)",
    "Duration of Lesion & Symptoms": "గాయం మరియు లక్షణాలు ఉన్న కాలం",
    "Generate Fast-Track Referral Voucher": "త్వరిత రిఫరల్ వౌచర్ రూపొందించండి",
    "AI Intra-Oral Image Diagnostics": "ఏఐ నోటి చిత్ర పరీక్ష",
    "Guided illumination, focus check & MobileNetV4 lesion bounding": "మార్గదర్శక కాంతి, ఫోకస్ తనిఖీ మరియు గాయాన్ని ఏఐతో గుర్తించడం",
    "🔥 Grad-CAM Heatmap": "🔥 గ్రాడ్-క్యామ్ హీట్‌మ్యాప్",
    "📏 Calipers": "📏 కొలత పరికరం",
    "Switch Clinical Case Demonstration:": "నమూనా వైద్య కేసును ఎంచుకోండి:",
    "Capture Intra-Oral Image or Upload Photo": "నోటి చిత్రాన్ని తీయండి లేదా ఫోటోను అప్‌లోడ్ చేయండి",
    "Illumination guide active: Clean lens, illuminate tongue/buccal borders": "కాంతి సూచన: లెన్స్‌ను శుభ్రపరచి నాలుక/చెంప అంచులపై వెలుతురు వేయండి",
    "AI Confidence": "ఏఐ నిర్ధారణ స్థాయి",
    "Site:": "స్థానం:",
    "Mouth Opening:": "నోరు తెరుచుకునే వెడల్పు:",
    "Reported Habits:": "తెలిపిన అలవాట్లు:",
    "Action Directive:": "చర్య సూచన:",
    "PHC Clinical Triage & Referral Queue": "ప్రాథమిక ఆరోగ్య కేంద్ర వైద్య పరీక్ష మరియు రిఫరల్ జాబితా",
    "Refresh Queue": "జాబితాను రిఫ్రెష్ చేయండి",
    "Patient & Village": "రోగి మరియు గ్రామం",
    "Lesion Site & Duration": "గాయం స్థానం మరియు కాలవ్యవధి",
    "AI Detection & Risk": "ఏఐ గుర్తింపు మరియు ప్రమాద స్థాయి",
    "Clinical Actions": "వైద్య చర్యలు",
    "Clinical Review:": "వైద్య సమీక్ష:",
    "Medical Officer Physical Examination Notes:": "వైద్య అధికారి శారీరక పరీక్ష గమనికలు:",
    "Diagnostic Auxiliary Test Result:": "సహాయక నిర్ధారణ పరీక్ష ఫలితం:",
    "Order Next Step in Continuous Care:": "తదుపరి చికిత్సా దశను ఎంచుకోండి:",
    "Launch Tele-Oncology Video Consultation": "టెలీ-ఆంకాలజీ వీడియో సంప్రదింపును ప్రారంభించండి",
    "Dispatch Punch Biopsy Kit & Lab Requisition": "పంచ్ బయాప్సీ కిట్ మరియు ప్రయోగశాల అభ్యర్థనను పంపండి",
    "Enroll in Indigenous Tobacco Cessation Program": "గిరిజన పొగాకు మాన్పించే కార్యక్రమంలో నమోదు చేయండి",
    "District Tele-Oncology Hub & Tumor Board": "జిల్లా టెలీ-ఆంకాలజీ కేంద్రం మరియు ట్యూమర్ బోర్డు",
    "Epidemiology & GIS Administrative Dashboard": "వ్యాధి వ్యాప్తి శాస్త్రం మరియు జీఐఎస్ పరిపాలనా డ్యాష్‌బోర్డ్",
    "Key Performance Indicators": "ముఖ్య పనితీరు సూచికలు",
    "LIVE TELE-LINK READY": "లైవ్ టెలీ-లింక్ సిద్ధంగా ఉంది",
    "Encrypted Tele-Oncology Video Hub": "ఎన్‌క్రిప్ట్ చేసిన టెలీ-ఆంకాలజీ వీడియో కేంద్రం",
    "Logistics tracking for frontline diagnostic equipment": "క్షేత్రస్థాయి నిర్ధారణ పరికరాల సరఫరా పర్యవేక్షణ",
    "Start Tele-Consultation Session": "టెలీ-సంప్రదింపును ప్రారంభించండి",
    "Clinical Summary": "వైద్య సారాంశం",
    "Digital Histopathology": "డిజిటల్ హిస్టోపాథాలజీ",
    "Mobile Screening Vans & Biopsy Kit Supply": "మొబైల్ స్క్రీనింగ్ వాహనాలు మరియు బయాప్సీ కిట్ సరఫరా",
    "Download State Surveillance Report": "రాష్ట్ర పర్యవేక్షణ నివేదికను డౌన్‌లోడ్ చేయండి",
    "Cancel": "రద్దు చేయండి",
    "Transmit Referral & SMS Notification": "రిఫరల్ మరియు ఎస్‌ఎంఎస్‌ నోటిఫికేషన్ పంపండి",
    "Language updated": "భాష నవీకరించబడింది",
    "Santhali translations are not available yet. The interface is shown in English.": "సంథాలీ అనువాదాలు ఇంకా అందుబాటులో లేవు. ఇంటర్‌ఫేస్ ఆంగ్లంలో చూపబడుతుంది."
  }
};

const originalText = new WeakMap();
const originalAttributes = new WeakMap();
const originalPageTitle = document.title;

function setRole(roleName) {
  document.querySelectorAll(".role-btn").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-role") === roleName);
  });
  document.querySelectorAll(".workflow-step").forEach(step => {
    step.classList.toggle("current", step.id === `step-${roleName}`);
  });
  document.querySelectorAll(".tab-content").forEach(tab => {
    tab.classList.toggle("active", tab.id === `tab-${roleName}`);
  });
  showToast(`Switched view to ${roleName.toUpperCase()}`, "info");
}

function enterDemo() {
  document.body.classList.remove("demo-locked");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function returnToDemoLogin() {
  document.body.classList.add("demo-locked");
  window.scrollTo({ top: 0, behavior: "smooth" });
  document.getElementById("loginLanguage")?.focus();
}

function toggleChip(chip) {
  const cb = chip.querySelector("input[type='checkbox']");
  if (cb) {
    cb.checked = !cb.checked;
    chip.classList.toggle("selected", cb.checked);
  }
}

function toggleHeatmap() {
  heatmapActive = !heatmapActive;
  const btn = document.getElementById("btnToggleHeatmap");
  if (btn) btn.classList.toggle("active", heatmapActive);
  drawCanvas(currentCaseIndex);
  showToast(`Grad-CAM Attention Heatmap: ${heatmapActive ? 'ENABLED' : 'DISABLED'}`, "info");
}

function toggleMeasure() {
  measurementsActive = !measurementsActive;
  const btn = document.getElementById("btnToggleMeasure");
  if (btn) btn.classList.toggle("active", measurementsActive);
  drawCanvas(currentCaseIndex);
}

function toggleOfflineSim() {
  isOnline = !isOnline;
  const b = document.getElementById("syncBadge");
  const t = b ? b.querySelector(".sync-text") : null;
  if (isOnline) {
    if (b) b.classList.remove("offline");
    if (t) t.textContent = "Cloud Sync Active";
    showToast("Online signal restored! 3 village screenings synced to central server.", "success");
  } else {
    if (b) b.classList.add("offline");
    if (t) t.textContent = "Offline Mode (3 Cached)";
    showToast("Operating offline in deep tribal pocket. Data safely cached in browser.", "warn");
  }
}

function loadSampleCase(index) {
  currentCaseIndex = index;
  const c = sampleCases[index];
  if (!c) return;

  if (currentUploadedImageUrl) URL.revokeObjectURL(currentUploadedImageUrl);
  currentUploadedImage = null;
  currentUploadedImageUrl = null;
  const fileInput = document.getElementById("fileUploadInput");
  if (fileInput) fileInput.value = "";
  document.querySelectorAll(".sample-thumb").forEach((thumb, i) => thumb.classList.toggle("active", i === index));
  document.querySelector(".sample-upload-action")?.classList.remove("selected");
  ["btnToggleHeatmap", "btnToggleMeasure"].forEach(id => {
    const button = document.getElementById(id);
    if (button) button.disabled = false;
  });
  const heatmapButton = document.getElementById("btnToggleHeatmap");
  if (heatmapButton) heatmapButton.classList.toggle("active", heatmapActive);
  const measureButton = document.getElementById("btnToggleMeasure");
  if (measureButton) measureButton.classList.toggle("active", measurementsActive);

  const pName = document.getElementById("patientName");
  if (pName) pName.value = c.patientName;
  const pAbha = document.getElementById("patientAbha");
  if (pAbha) pAbha.value = c.abhaId;
  const pAge = document.getElementById("patientAge");
  if (pAge) pAge.value = c.age;
  const pGender = document.getElementById("patientGender");
  if (pGender) pGender.value = c.gender;
  const pVill = document.getElementById("patientVillage");
  if (pVill) pVill.value = c.village;
  const pSite = document.getElementById("anatomicalSite");
  if (pSite) pSite.value = c.quadrant;
  const pMouth = document.getElementById("mouthOpening");
  if (pMouth) pMouth.value = c.mouthOpeningMm;
  const pDur = document.getElementById("lesionDuration");
  if (pDur) pDur.value = c.duration;

  // Update AI card
  const rb = document.getElementById("aiRiskBadge");
  if (rb) {
    rb.className = "badge-risk demo";
    setLocalizedText("aiRiskBadge", "DEMO • SIMULATED");
  }

  setLocalizedText("aiClassTitle", c.aiClass);
  const confVal = document.getElementById("aiConfidenceVal");
  if (confVal) confVal.textContent = `${c.aiConfidence}%`;
  if (confVal) confVal.style.color = "var(--text-muted)";
  setLocalizedText("aiConfidenceLabel", "Simulated sample score");
  setLocalizedText("imageAnalysisStatus", "Sample case only. These findings are simulated; no diagnostic model is connected.");
  const bar = document.getElementById("aiConfidenceBar");
  if (bar) {
    bar.style.width = `${c.aiConfidence}%`;
    bar.style.background = c.riskLevel === 'critical' ? '#ef4444' : (c.riskLevel === 'warning' ? '#f59e0b' : '#10b981');
  }

  const dispSite = document.getElementById("dispAnatomicalSite");
  if (dispSite) dispSite.textContent = c.quadrant;
  const dispMouth = document.getElementById("dispMouthOpening");
  if (dispMouth) dispMouth.textContent = `${c.mouthOpeningMm} mm (${c.mouthOpeningMm < 25 ? 'Restricted' : 'Normal'})`;
  const dispHabit = document.getElementById("dispHabitRisk");
  if (dispHabit) dispHabit.textContent = c.habits.length ? c.habits.join(", ") : "None reported";
  const aiRec = document.getElementById("aiRecommendation");
  if (aiRec) aiRec.textContent = c.recommendedAction;

  // Update MO review view
  const moName = document.getElementById("moReviewPatientName");
  if (moName) moName.textContent = `${c.patientName} (${c.age}y / ${c.gender})`;
  const moMeta = document.getElementById("moReviewMeta");
  if (moMeta) moMeta.textContent = `Village: ${c.village} | ABHA: ${c.abhaId}`;
  const moSummary = document.getElementById("moAiSummary");
  if (moSummary) moSummary.textContent = `Simulated sample finding: ${c.aiClass} | Site: ${c.quadrant} | Not a diagnosis`;
  const moBadge = document.getElementById("moRiskBadge");
  if (moBadge) {
    moBadge.className = "badge-risk demo";
    setLocalizedText("moRiskBadge", "SAMPLE CASE");
  }

  const savedReview = clinicalReviews.get(c.id);
  const validationSelect = document.getElementById("moValidationStatus");
  if (validationSelect) validationSelect.value = savedReview?.outcome || "";
  const testSelect = document.getElementById("moAuxiliaryTest");
  if (testSelect) testSelect.value = savedReview?.auxiliaryTest || "";
  const notesField = document.getElementById("moExamNotes");
  if (notesField) notesField.value = savedReview?.notes || "";
  document.getElementById("moVisualExam").checked = savedReview?.visualExam || false;
  document.getElementById("moPalpation").checked = savedReview?.palpation || false;
  document.getElementById("moNodeExam").checked = savedReview?.nodeExam || false;
  const validationFeedback = document.getElementById("moValidationFeedback");
  if (validationFeedback) {
    setLocalizedText(
      "moValidationFeedback",
      savedReview?.dirty ? "Unsaved changes. Save the review again." : (savedReview ? "Review saved in this demo." : "No clinical review recorded.")
    );
  }
  updateKitRequestUI(savedReview);

  drawCanvas(index);
  applyLanguage(currentLanguage, false);
}

function drawCanvas(index) {
  const canvas = document.getElementById("imageCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const c = sampleCases[index];
  const w = canvas.width = 480;
  const h = canvas.height = 340;

  if (currentUploadedImage) {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, w, h);
    const scale = Math.min(w / currentUploadedImage.naturalWidth, h / currentUploadedImage.naturalHeight);
    const imageWidth = currentUploadedImage.naturalWidth * scale;
    const imageHeight = currentUploadedImage.naturalHeight * scale;
    ctx.drawImage(currentUploadedImage, (w - imageWidth) / 2, (h - imageHeight) / 2, imageWidth, imageHeight);
    return;
  }

  // Base oral mucosa gradient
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

  // Dental row
  ctx.fillStyle = "#f8fafc";
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.roundRect(90 + i * 42, 40 + Math.sin(i * 0.4) * 15, 30, 35, 6);
    ctx.fill();
  }

  // Lesion drawing
  const l = c.lesionCoords;
  ctx.save();
  if (c.riskLevel === 'critical') {
    ctx.beginPath();
    ctx.ellipse(l.x + l.w/2, l.y + l.h/2, l.w/2, l.h/2, 0.2, 0, Math.PI * 2);
    ctx.fillStyle = "#7f1d1d";
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(l.x + l.w/2, l.y + l.h/2, l.w/3, l.h/3, 0.1, 0, Math.PI * 2);
    ctx.fillStyle = "#fef2f2";
    ctx.globalAlpha = 0.85;
    ctx.fill();
  } else if (c.riskLevel === 'warning') {
    ctx.beginPath();
    ctx.ellipse(l.x + l.w/2, l.y + l.h/2, l.w/2, l.h/2.2, -0.15, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.globalAlpha = 0.85;
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(l.x + l.w/2, l.y + l.h/2, 26, 0, Math.PI * 2);
    ctx.fillStyle = "#fef08a";
    ctx.fill();
  }
  ctx.restore();

  // Grad-CAM heatmap overlay
  if (heatmapActive) {
    ctx.save();
    const hGrad = ctx.createRadialGradient(l.x + l.w/2, l.y + l.h/2, 10, l.x + l.w/2, l.y + l.h/2, l.w);
    hGrad.addColorStop(0, "rgba(239, 68, 68, 0.75)");
    hGrad.addColorStop(0.5, "rgba(245, 158, 11, 0.45)");
    hGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Bounding box
  const col = c.riskLevel === 'critical' ? '#ef4444' : (c.riskLevel === 'warning' ? '#f59e0b' : '#10b981');
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 3]);
  ctx.strokeRect(l.x, l.y, l.w, l.h);
  ctx.setLineDash([]);

  // Label
  ctx.fillStyle = col;
  ctx.font = "bold 12px system-ui";
  const txt = ` ${l.label} `;
  const tw = ctx.measureText(txt).width;
  ctx.fillRect(l.x, l.y - 24 > 0 ? l.y - 24 : l.y + 4, tw + 8, 22);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(txt, l.x + 4, (l.y - 24 > 0 ? l.y - 24 : l.y + 4) + 16);

  // Calipers
  if (measurementsActive) {
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const dimY = l.y + l.h + 12;
    ctx.moveTo(l.x, dimY); ctx.lineTo(l.x + l.w, dimY);
    ctx.moveTo(l.x, dimY - 4); ctx.lineTo(l.x, dimY + 4);
    ctx.moveTo(l.x + l.w, dimY - 4); ctx.lineTo(l.x + l.w, dimY + 4);
    ctx.stroke();
    ctx.fillStyle = "#e0f2fe";
    ctx.font = "11px system-ui";
    ctx.fillText(`${Math.round(l.w * 0.16)} mm`, l.x + l.w/2 - 14, dimY + 14);
  }
  ctx.restore();
}

function handleUserUpload(file) {
  if (!file) {
    showToast("Select an image file to preview.", "info");
    return;
  }
  const fileInput = document.getElementById("fileUploadInput");
  if (fileInput) fileInput.value = "";
  if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
    showToast("Please choose an image file.", "error");
    return;
  }
  if (file.size > maxUploadSizeBytes) {
    showToast("Image is too large. Choose a file smaller than 10 MB.", "error");
    return;
  }

  const previewUrl = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
    if (image.naturalWidth * image.naturalHeight > 25_000_000) {
      URL.revokeObjectURL(previewUrl);
      showToast("Image is too large. Choose a file smaller than 10 MB.", "error");
      return;
    }

    if (currentUploadedImageUrl) URL.revokeObjectURL(currentUploadedImageUrl);
    currentUploadedImageUrl = previewUrl;
    currentUploadedImage = image;
    document.querySelectorAll(".sample-thumb").forEach(thumb => thumb.classList.remove("active"));
    document.querySelector(".sample-upload-action")?.classList.add("selected");
    ["btnToggleHeatmap", "btnToggleMeasure"].forEach(id => {
      const button = document.getElementById(id);
      if (button) {
        button.disabled = true;
        button.classList.remove("active");
      }
    });

    const badge = document.getElementById("aiRiskBadge");
    if (badge) {
      badge.className = "badge-risk demo";
      setLocalizedText("aiRiskBadge", "NOT ANALYZED");
    }
    setLocalizedText("aiClassTitle", "Image preview — not analyzed");
    const confidence = document.getElementById("aiConfidenceVal");
    if (confidence) {
      confidence.textContent = "—";
      confidence.style.color = "var(--text-muted)";
    }
    setLocalizedText("aiConfidenceLabel", "No result");
    setLocalizedText("imageAnalysisStatus", "Uploaded image preview only. It has not been analyzed because no clinically validated diagnostic model is connected.");
    setLocalizedText("dispAnatomicalSite", "No result");
    setLocalizedText("dispMouthOpening", "No result");
    setLocalizedText("dispHabitRisk", "No result");
    setLocalizedText("aiRecommendation", "Clinical review is required. This tool cannot diagnose oral cancer.");
    const progress = document.getElementById("aiConfidenceBar");
    if (progress) {
      progress.style.width = "0%";
      progress.style.background = "var(--text-muted)";
    }
    drawCanvas(currentCaseIndex);
    showToast("Uploaded image is ready for preview. It has not been analyzed.", "info");
  };
  image.onerror = () => {
    URL.revokeObjectURL(previewUrl);
    showToast("Could not read this image. Try another image file.", "error");
  };
  image.src = previewUrl;
}

function setLocalizedText(elementId, englishText) {
  const element = document.getElementById(elementId);
  if (!element) return;
  element.textContent = translations[currentLanguage]?.[englishText] || englishText;
  if (element.firstChild?.nodeType === Node.TEXT_NODE) {
    originalText.set(element.firstChild, englishText);
  }
}

function renderTriageTable() {
  const b = document.getElementById("triageQueueBody");
  if (!b) return;
  b.innerHTML = "";
  sampleCases.forEach((c, idx) => {
    const review = clinicalReviews.get(c.id);
    const statusText = review?.kitRequestId
      ? "DEMO KIT REQUESTED"
      : (review?.dirty ? "REVIEW NEEDS SAVE" : (review ? "REVIEW SAVED (DEMO)" : "AWAITING REVIEW"));
    const statusClass = review?.kitRequestId ? "biopsy-scheduled" : (review && !review.dirty ? "reviewed" : "pending");
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>
        <div style="display:flex; align-items:center; gap:0.75rem;">
          <div class="avatar-initials">${c.patientName.split(" ").map(n=>n[0]).join("")}</div>
          <div>
            <strong>${c.patientName}</strong><br>
            <span style="font-size:0.75rem; color:var(--text-muted);">${c.age}y, ${c.gender} • ${c.village}</span>
          </div>
        </div>
      </td>
      <td><strong>${c.quadrant}</strong><br><span style="font-size:0.75rem; color:var(--text-muted);">${c.duration}</span></td>
      <td><span class="badge-risk demo">${c.aiClass.split("(")[0]}</span><br><small style="color:var(--text-muted);">Simulated sample — not diagnostic</small></td>
      <td><span class="status-pill ${statusClass}">${statusText}</span></td>
      <td><button class="btn-secondary" style="padding:0.35rem 0.75rem; font-size:0.78rem;" onclick="loadSampleCase(${idx}); setRole('mo');">Review Case</button></td>
    `;
    b.appendChild(tr);
  });
  applyLanguage(currentLanguage, false);
}

function markClinicalReviewDirty() {
  const caseData = sampleCases[currentCaseIndex];
  const review = caseData && clinicalReviews.get(caseData.id);
  if (!review || review.dirty) return;
  review.dirty = true;
  setLocalizedText("moValidationFeedback", "Unsaved changes. Save the review again.");
  updateKitRequestUI(review);
  renderTriageTable();
}

function saveClinicalValidation() {
  const caseData = sampleCases[currentCaseIndex];
  if (!caseData) {
    showToast("Select a sample case before saving a review.", "error");
    return;
  }
  if (currentUploadedImage) {
    showToast("Uploaded images are previews only. Select a sample case to use this demo review form.", "warn");
    return;
  }

  const outcome = document.getElementById("moValidationStatus").value;
  const notes = document.getElementById("moExamNotes").value.trim();
  const visualExam = document.getElementById("moVisualExam").checked;
  const palpation = document.getElementById("moPalpation").checked;
  const nodeExam = document.getElementById("moNodeExam").checked;
  if (!outcome || !notes || !visualExam || !palpation || !nodeExam) {
    showToast("Choose an outcome, enter notes, and complete each checklist item before saving.", "warn");
    return;
  }

  const previousReview = clinicalReviews.get(caseData.id);
  clinicalReviews.set(caseData.id, {
    outcome,
    auxiliaryTest: document.getElementById("moAuxiliaryTest").value,
    notes,
    visualExam,
    palpation,
    nodeExam,
    kitRequestId: previousReview?.kitRequestId || null,
    dirty: false
  });
  const feedback = document.getElementById("moValidationFeedback");
  if (feedback) setLocalizedText("moValidationFeedback", "Review saved in this demo.");
  updateKitRequestUI(clinicalReviews.get(caseData.id));
  renderTriageTable();
  showToast("Clinical review saved in this browser demo only.", "success");
}

function updateKitRequestUI(review) {
  const button = document.getElementById("requestKitButton");
  const status = document.getElementById("kitRequestStatus");
  const reference = document.getElementById("kitRequestReference");
  const referenceId = document.getElementById("kitRequestId");
  const reviewStatus = document.getElementById("moReviewStatus");
  if (button) button.disabled = !review || review.dirty || Boolean(review.kitRequestId);
  if (status) setLocalizedText(
    "kitRequestStatus",
    review?.kitRequestId
      ? "Demo kit request recorded. No physical kit was dispatched."
      : (review?.dirty
        ? "Unsaved changes. Save the review again."
        : (review ? "Review saved. You may create a demo kit request." : "Save a clinical review to enable this demo request."))
  );
  if (reference) reference.hidden = !review?.kitRequestId;
  if (referenceId) referenceId.textContent = review?.kitRequestId || "";
  if (reviewStatus) {
    reviewStatus.className = `status-pill ${review?.kitRequestId ? "biopsy-scheduled" : (review && !review.dirty ? "reviewed" : "pending")}`;
    setLocalizedText(
      "moReviewStatus",
      review?.kitRequestId ? "DEMO KIT REQUESTED" : (review?.dirty ? "REVIEW NEEDS SAVE" : (review ? "REVIEW SAVED (DEMO)" : "AWAITING REVIEW"))
    );
  }
  applyLanguage(currentLanguage, false);
}

function startTelecon() {
  const placeholder = document.getElementById("teleconPlaceholder");
  const activeScreen = document.getElementById("teleconActiveScreen");
  if (placeholder) placeholder.style.display = "none";
  if (activeScreen) activeScreen.style.display = "flex";
  callSecs = 0;
  teleTimer = setInterval(() => {
    callSecs++;
    const m = String(Math.floor(callSecs / 60)).padStart(2, '0');
    const s = String(callSecs % 60).padStart(2, '0');
    const dur = document.getElementById("callDuration");
    if (dur) dur.textContent = `${m}:${s}`;
  }, 1000);
  showToast("Encrypted Tele-Consultation link established with PHC Koraput!", "success");
}

function endTelecon() {
  clearInterval(teleTimer);
  const placeholder = document.getElementById("teleconPlaceholder");
  const activeScreen = document.getElementById("teleconActiveScreen");
  if (placeholder) placeholder.style.display = "flex";
  if (activeScreen) activeScreen.style.display = "none";
  const dur = document.getElementById("callDuration");
  if (dur) dur.textContent = "00:00";
  showToast("Tele-Consultation call ended. Docket stored.", "info");
}

function orderBiopsyKit() {
  const caseData = sampleCases[currentCaseIndex];
  const review = caseData && clinicalReviews.get(caseData.id);
  if (currentUploadedImage) {
    showToast("Uploaded images are previews only. Select a sample case to use this demo review form.", "warn");
    return;
  }
  if (!caseData || !review || review.dirty) {
    showToast("Save a clinical review before creating a demo kit request.", "warn");
    return;
  }
  if (review.kitRequestId) {
    showToast("A demo kit request already exists for this sample case.", "info");
    return;
  }
  review.kitRequestId = `PB-DEMO-${nextDemoKitRequest++}`;
  updateKitRequestUI(review);
  renderTriageTable();
  showToast("Demo kit request recorded. No physical kit was dispatched.", "success");
}

function openReferralModal() {
  const patInput = document.getElementById("patientName");
  const modalName = document.getElementById("modalPatientName");
  if (patInput && modalName) {
    modalName.textContent = patInput.value;
  }
  const modal = document.getElementById("referralModal");
  if (modal) modal.classList.add("open");
}

function closeReferralModal() {
  const modal = document.getElementById("referralModal");
  if (modal) modal.classList.remove("open");
}

function confirmReferralDispatch() {
  closeReferralModal();
  showToast("Encrypted Referral Token dispatched to PHC Medical Officer & Patient SMS!", "success");
  setTimeout(() => setRole('mo'), 800);
}

function showToast(msg, type = "info") {
  const c = document.getElementById("toastContainer");
  if (!c) return;
  const t = document.createElement("div");
  t.className = `toast ${type}`;
  const localizedMessage = translations[currentLanguage]?.[msg] || msg;
  t.innerHTML = `<span>${type === 'success' ? '✅' : (type === 'warn' ? '⚠️' : 'ℹ️')}</span> <span>${localizedMessage}</span>`;
  c.appendChild(t);
  setTimeout(() => {
    t.style.opacity = '0';
    setTimeout(() => t.remove(), 300);
  }, 3500);
}

function applyLanguage(lang, notify = true) {
  currentLanguage = ["en", "hi", "or", "te", "sat"].includes(lang) ? lang : "en";
  document.documentElement.lang = currentLanguage === "sat" ? "en" : currentLanguage;
  document.querySelectorAll("#langSelect, #loginLanguage").forEach(select => {
    select.value = currentLanguage;
  });

  const dictionary = translations[currentLanguage] || {};
  document.title = dictionary[originalPageTitle] || originalPageTitle;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    if (!originalText.has(node)) originalText.set(node, node.nodeValue);
    const source = originalText.get(node);
    const trimmed = source.trim();
    const translated = dictionary[trimmed];
    if (translated) {
      const start = source.match(/^\s*/)[0];
      const end = source.match(/\s*$/)[0];
      node.nodeValue = `${start}${translated}${end}`;
    } else {
      node.nodeValue = source;
    }
  }

  document.querySelectorAll("[title], [aria-label], [placeholder]").forEach(element => {
    let saved = originalAttributes.get(element);
    if (!saved) {
      saved = {};
      originalAttributes.set(element, saved);
    }
    ["title", "aria-label", "placeholder"].forEach(attribute => {
      if (!element.hasAttribute(attribute)) return;
      if (!(attribute in saved)) saved[attribute] = element.getAttribute(attribute);
      element.setAttribute(attribute, dictionary[saved[attribute]] || saved[attribute]);
    });
  });

  if (!notify) return;
  if (currentLanguage === "sat") {
    showToast("Santhali translations are not available yet. The interface is shown in English.", "info");
  } else if (currentLanguage !== "en") {
    showToast("Language updated", "success");
  }
}

// Initialization on DOM Ready
window.addEventListener("DOMContentLoaded", () => {
  ["moValidationStatus", "moAuxiliaryTest", "moExamNotes", "moVisualExam", "moPalpation", "moNodeExam"].forEach(id => {
    const field = document.getElementById(id);
    if (!field) return;
    field.addEventListener("input", markClinicalReviewDirty);
    field.addEventListener("change", markClinicalReviewDirty);
  });
  loadSampleCase(1);
  renderTriageTable();
});