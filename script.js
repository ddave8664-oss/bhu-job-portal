const SUPABASE_URL = "https://xeukhfuafywoheparsma.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_O-tCvi4LuyuXh5p3AcHmhg_m5GRPFrE";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// --- Security: SHA-256 Password Hashing ---
async function hashPasswordSHA256(plainText) {
  const encoder = new TextEncoder();
  const data = encoder.encode(plainText);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// --- Supabase Core Helpers ---
async function fetchVacanciesFromDB() {
  const { data, error } = await supabaseClient
    .from("vacancies")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Error loading vacancies:", error.message);
    return [];
  }
  return data || [];
}

async function createVacancyInDB(vacancyObj) {
  const { data, error } = await supabaseClient
    .from("vacancies")
    .insert([vacancyObj])
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function updateVacancyInDB(vacancyId, vacancyObj) {
  const { data, error } = await supabaseClient
    .from("vacancies")
    .update(vacancyObj)
    .eq("id", vacancyId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function deleteVacancyFromDB(vacancyId) {
  const { error } = await supabaseClient
    .from("vacancies")
    .delete()
    .eq("id", vacancyId);
  if (error) throw error;
}

async function uploadCvToStorage(file) {
  if (!file) return { fileName: "", cvUrl: "" };
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = `${Date.now()}_${safeName}`;

  const { error: uploadError } = await supabaseClient.storage
    .from("cvs")
    .upload(filePath, file, { upsert: false });

  if (uploadError) {
    console.warn("CV storage upload warning:", uploadError.message);
    return { fileName: file.name, cvUrl: "" };
  }

  const { data } = supabaseClient.storage.from("cvs").getPublicUrl(filePath);
  return {
    fileName: file.name,
    cvUrl: data?.publicUrl || ""
  };
}

async function submitApplicationToDB(appObj) {
  const { data, error } = await supabaseClient
    .from("applications")
    .insert([appObj])
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function signInWithRoleDB(email, password) {
  const cleanEmail = email.trim().toLowerCase();
  const hashed = await hashPasswordSHA256(password);

  const { data, error } = await supabaseClient
    .from("profiles")
    .select("*")
    .eq("email", cleanEmail)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  if (data.password === hashed || data.password === password) {
    if (data.password === password && data.password !== hashed) {
      await supabaseClient.from("profiles").update({ password: hashed }).eq("id", data.id);
    }
    return data;
  }
  return null;
}

async function signUpApplicantDB(profileObj) {
  const hashedPassword = await hashPasswordSHA256(profileObj.password);
  const payload = {
    full_name: profileObj.fullName,
    email: profileObj.email.trim().toLowerCase(),
    phone: profileObj.phone,
    password: hashedPassword,
    role: "applicant"
  };

  const { data, error } = await supabaseClient
    .from("profiles")
    .insert([payload])
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function updateProfilePasswordDB(profileId, newPassword) {
  const hashed = await hashPasswordSHA256(newPassword);
  const { error } = await supabaseClient
    .from("profiles")
    .update({ password: hashed })
    .eq("id", profileId);
  if (error) throw error;
}

const STORAGE_KEYS = {
  SESSION: "bhu_portal_session_v4",
  LANG: "bhu_portal_lang_v4"
};

const I18N = {
  en: {
    portalSubtitle: "Official Job Vacancy & Recruitment Portal",
    navVacancies: "Vacancies",
    navGuidelines: "Guidelines",
    heroBadge: "Merit-Based • Transparent • Equal Opportunity",
    heroTitle: "Build Your Academic & Administrative Career at Bule Hora University",
    heroDesc:
      "Explore open faculty, research, clinical, and administrative positions across Bule Hora University campuses. Create an applicant account to apply and monitor your recruitment progress.",
    browseBtn: "Browse Open Positions",
    snapshotTitle: "Current Recruitment Snapshot",
    activeLabel: "Active",
    statOpen: "Open Positions",
    statAcademic: "Academic Roles",
    statAdmin: "Non-Academic Roles",
    statApps: "Applications Sent",
    vacanciesHeading: "Open Job Vacancies",
    vacanciesSub: "Filter openings by keyword, category, campus, or closing status.",
    resetFilters: "Reset Filters",
    guidelinesHeading: "Recruitment & Application Guidelines",
    guidelinesSub: "Standard procedures for prospective applicants to Bule Hora University."
  },
  om: {
    portalSubtitle: "Biiroolee Qacarrii fi Ba'ii Hojii Yuunivarsiitii Bulee Horaa",
    navVacancies: "Hojii Banaa",
    navGuidelines: "Qajeelfama",
    heroBadge: "Kanaan Dandeettii • Ifaa • Carraa Walqixa",
    heroTitle: "Guddina Ogummaa Barnootaa fi Bulchiinsaa Yuunivarsiitii Bulee Horaa Keessatti",
    heroDesc:
      "Hojiiwwan barsiisummaa, qorannoo, fayyaa fi bulchiinsaa kaampaasota Yuunivarsiitii Bulee Horaa keessatti banaman ilaalaa, herrega iyyataa uumadhaa yookaan iyyadhaa.",
    browseBtn: "Hojii Banaa Ilaali",
    snapshotTitle: "Cuunfaa Qacarrii Ammaa",
    activeLabel: "Si'aawa",
    statOpen: "Teessoo Banaa",
    statAcademic: "Gahee Barnootaa",
    statAdmin: "Gahee Bulchiinsaa & Kan Biroo",
    statApps: "Iyyannoo Ergame",
    vacanciesHeading: "Carraa Hojii Banaa",
    vacanciesSub: "Jecha ijoo, gosa hojii, kaampaasii yookaan haala cufiinsaan calalaa.",
    resetFilters: "Calallii Deebisi",
    guidelinesHeading: "Qajeelfama Qacarrii fi Iyyannoo",
    guidelinesSub: "Tartiiba idilee kaadhimamtoota Yuunivarsiitii Bulee Horaatiif qophaa'e."
  },
  am: {
    portalSubtitle: "የቡሌ ሆራ ዩኒቨርሲቲ ኦፊሴላዊ የሥራ ማስታወቂያ እና ቅጥር ፖርታል",
    navVacancies: "ክፍት የሥራ ቦታዎች",
    navGuidelines: "መመሪያዎች",
    heroBadge: "በብቃት ላይ የተመሰረተ • ግልጽ • እኩል እድል",
    heroTitle: "በቡሌ ሆራ ዩኒቨርሲቲ የአካዳሚክ እና የአስተዳደር ስራዎን ይገንቡ",
    heroDesc:
      "በቡሌ ሆራ ዩኒቨርሲቲ ካምፓሶች ያሉ ክፍት የመምህርነት፣ የምርምር፣ የጤና እና የአስተዳደር የሥራ ቦታዎችን ይመልከቱ፤ አካውንት ፈጥረው ያመልክቱ።",
    browseBtn: "ክፍት ቦታዎችን ይመልከቱ",
    snapshotTitle: "የወቅቱ የቅጥር አጠቃላይ ሁኔታ",
    activeLabel: "ንቁ",
    statOpen: "ክፍት የሥራ ቦታዎች",
    statAcademic: "የአካዳሚክ ቦታዎች",
    statAdmin: "አስተዳደር እና ሌሎች",
    statApps: "የተላኩ ማመልከቻዎች",
    vacanciesHeading: "ክፍት የሥራ ማስታወቂያዎች",
    vacanciesSub: "በቃላት፣ በዘርፍ፣ በካምፓስ ወይም በሁኔታ ያጣሩ።",
    resetFilters: "ማጣሪያ አጽዳ",
    guidelinesHeading: "የቅጥር እና የማመልከቻ መመሪያዎች",
    guidelinesSub: "ለቡሌ ሆራ ዩኒቨርሲቲ አመልካቾች የተዘጋጁ መደበኛ የአሰራር ስርዓቶች።"
  }
};

const INITIAL_VACANCIES = [
  {
    ref_code: "BHU-HR-2026-01",
    title: "Assistant Professor in Computer Science",
    department: "College of Engineering & Technology",
    category: "Academic",
    campus: "Main Campus (Bule Hora)",
    employment_type: "Full-Time Permanent",
    positions: 2,
    salary_scale: "Academic Scale IX",
    deadline: "2026-12-28",
    status: "Open",
    summary: "Deliver undergraduate and graduate courses, supervise student research, and publish peer-reviewed work.",
    qualifications: [
      "PhD in Computer Science, Software Engineering, or closely related discipline",
      "Proven teaching and research publication record",
      "Strong command of English; knowledge of Afaan Oromo is an advantage"
    ],
    responsibilities: [
      "Teach core courses and develop laboratory/practical materials",
      "Conduct applied research aligned with regional and national priorities",
      "Participate in department committees and community engagement"
    ]
  },
  {
    ref_code: "BHU-HR-2026-02",
    title: "Lecturer in Agricultural Economics",
    department: "College of Agriculture & Natural Resources",
    category: "Academic",
    campus: "Hagerselam Campus",
    employment_type: "Full-Time Permanent",
    positions: 3,
    salary_scale: "Academic Scale VIII",
    deadline: "2026-12-20",
    status: "Closing Soon",
    summary: "Teach agricultural economics and agribusiness courses while supporting rural livelihood research in West Guji.",
    qualifications: [
      "MSc/MA in Agricultural Economics or Agribusiness Management",
      "Minimum CGPA of 3.25 at undergraduate and graduate levels",
      "Experience in statistical data analysis and field research"
    ],
    responsibilities: [
      "Deliver lectures and grade assessments for undergraduate students",
      "Assist in community-based research and extension programs",
      "Advise senior capstone/research projects"
    ]
  },
  {
    ref_code: "BHU-HR-2026-03",
    title: "Senior Human Resource Officer",
    department: "Human Resource Directorate",
    category: "Administrative",
    campus: "Main Campus (Bule Hora)",
    employment_type: "Full-Time Permanent",
    positions: 1,
    salary_scale: "Admin Grade XI",
    deadline: "2027-01-10",
    status: "Open",
    summary: "Coordinate staff recruitment, onboarding, performance appraisal records, and civil/university HR compliance.",
    qualifications: [
      "BA/BSc in Human Resource Management, Public Administration, or Management",
      "At least 4 years of relevant HR experience in a higher education or public institution",
      "Strong organizational, communication, and record-keeping skills"
    ],
    responsibilities: [
      "Support vacancy announcements, shortlisting logs, and interview scheduling",
      "Maintain accurate employee personnel files and contract renewals",
      "Generate periodic HR reports for university leadership"
    ]
  },
  {
    ref_code: "BHU-HR-2026-04",
    title: "Network & Systems Administrator",
    department: "ICT Directorate",
    category: "Technical & Lab",
    campus: "Main Campus (Bule Hora)",
    employment_type: "Full-Time Permanent",
    positions: 2,
    salary_scale: "Technical Scale X",
    deadline: "2026-12-22",
    status: "Closing Soon",
    summary: "Maintain campus network infrastructure, servers, Wi-Fi access points, and institutional digital systems.",
    qualifications: [
      "BSc in Computer Science, Information Technology, or Information Systems",
      "Practical experience with routing/switching, Linux/Windows servers, and network security",
      "Relevant networking certifications (e.g., CCNA) are a plus"
    ],
    responsibilities: [
      "Monitor uptime and troubleshoot campus LAN/WAN and server issues",
      "Implement backup routines, access controls, and security patches",
      "Support academic labs and examination network readiness"
    ]
  },
  {
    ref_code: "BHU-HR-2026-05",
    title: "Clinical Pharmacist",
    department: "School of Pharmacy & Referral Hospital",
    category: "Health & Clinical",
    campus: "University Referral Hospital",
    employment_type: "Full-Time Permanent",
    positions: 3,
    salary_scale: "Health Scale IX",
    deadline: "2027-01-15",
    status: "Open",
    summary: "Provide inpatient and outpatient clinical pharmacy services, medication counseling, and rational drug use monitoring.",
    qualifications: [
      "B.Pharm or PharmD degree from a recognized university",
      "Valid professional license / registration to practice pharmacy",
      "Clinical hospital rotation or work experience"
    ],
    responsibilities: [
      "Review prescriptions and counsel patients on safe medication use",
      "Collaborate with physicians and nurses on ward rounds and drug therapy",
      "Assist with inventory control and adverse drug event reporting"
    ]
  },
  {
    ref_code: "BHU-HR-2026-06",
    title: "Senior Internal Auditor",
    department: "Internal Audit Directorate",
    category: "Administrative",
    campus: "Main Campus (Bule Hora)",
    employment_type: "Full-Time Permanent",
    positions: 1,
    salary_scale: "Admin Grade XII",
    deadline: "2027-01-18",
    status: "Open",
    summary: "Conduct financial, operational, and compliance audits across university directorates, colleges, and projects.",
    qualifications: [
      "BA in Accounting and Finance or related field",
      "At least 5 years of auditing or financial control experience",
      "High ethical standards and analytical reporting proficiency"
    ],
    responsibilities: [
      "Execute scheduled and special audit engagements",
      "Document internal control findings and practical recommendations",
      "Follow up on management responses and corrective actions"
    ]
  }
];

// --- Deadline Auto-Close Helper ---
function isDeadlinePassed(deadlineStr) {
  if (!deadlineStr) return false;
  const todayStr = new Date().toISOString().slice(0, 10);
  return String(deadlineStr) < todayStr;
}

function getEffectiveVacancyStatus(job) {
  if (job.status === "Closed" || isDeadlinePassed(job.deadline)) {
    return "Closed";
  }
  return job.status || "Open";
}

function normalizeVacancyRow(row) {
  const normalized = {
    id: row.id,
    refCode: row.ref_code,
    title: row.title,
    department: row.department,
    category: row.category,
    campus: row.campus,
    type: row.employment_type,
    positions: Number(row.positions || 1),
    salaryScale: row.salary_scale,
    deadline: row.deadline,
    status: row.status,
    summary: row.summary,
    qualifications: Array.isArray(row.qualifications) ? row.qualifications : [],
    responsibilities: Array.isArray(row.responsibilities) ? row.responsibilities : []
  };
  normalized.status = getEffectiveVacancyStatus(normalized);
  return normalized;
}

function normalizeApplicationRow(row) {
  return {
    id: row.id,
    trackingId: row.tracking_id,
    vacancyId: row.vacancy_id,
    name: row.full_name,
    email: row.email,
    phone: row.phone,
    qualification: row.qualification,
    experience: Number(row.experience_years || 0),
    cgpa: row.cgpa || "",
    portfolio: row.portfolio_url || "",
    fileName: row.file_name || "",
    cvUrl: row.cv_url || "",
    reviewNote: row.review_note || "",
    coverLetter: row.cover_letter || "",
    jobTitle: row.job_title,
    refCode: row.ref_code,
    campus: row.campus || "Bule Hora University",
    status: row.status || "Submitted",
    submittedAt: row.submitted_at
  };
}

function loadSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(session) {
  try {
    if (session) localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEYS.SESSION);
  } catch {
    // Ignore storage errors
  }
}

function loadLang() {
  try {
    return localStorage.getItem(STORAGE_KEYS.LANG) || "en";
  } catch {
    return "en";
  }
}

function saveLang(lang) {
  try {
    localStorage.setItem(STORAGE_KEYS.LANG, lang);
  } catch {
    // Ignore
  }
}

const state = {
  vacancies: [],
  applications: [],
  savedJobIds: [],
  session: loadSession(),
  lang: loadLang(),
  selectedJobId: null,
  previewPublicInAdmin: false
};

// DOM Elements
const roleBadge = document.getElementById("role-badge");
const adminDashboard = document.getElementById("admin-dashboard");
const adminWelcomeMeta = document.getElementById("admin-welcome-meta");
const userDashboard = document.getElementById("user-dashboard");
const userPortal = document.getElementById("user-portal");
const userNav = document.getElementById("user-nav");
const adminNav = document.getElementById("admin-nav");

const guestAuthActions = document.getElementById("guest-auth-actions");
const userSessionActions = document.getElementById("user-session-actions");
const headerUserName = document.getElementById("header-user-name");
const navMyDashboardBtn = document.getElementById("nav-my-dashboard-btn");

const openLoginBtn = document.getElementById("open-login-btn");
const openSignupBtn = document.getElementById("open-signup-btn");
const heroSignupBtn = document.getElementById("hero-signup-btn");
const userLogoutBtn = document.getElementById("user-logout-btn");
const adminLogoutBtn = document.getElementById("admin-logout-btn");
const adminSwitchToPublicBtn = document.getElementById("admin-switch-to-public");
const refreshDataBtn = document.getElementById("refresh-data-btn");

const openAdminSecurityBtn = document.getElementById("open-admin-security-btn");
const adminSecurityBannerBtn = document.getElementById("admin-security-banner-btn");

const userDashName = document.getElementById("user-dash-name");
const userDashMeta = document.getElementById("user-dash-meta");
const userKpiTotal = document.getElementById("user-kpi-total");
const userKpiReview = document.getElementById("user-kpi-review");
const userKpiShortlisted = document.getElementById("user-kpi-shortlisted");
const userAppsTbody = document.getElementById("user-apps-tbody");

const adminKpiVacancies = document.getElementById("admin-kpi-vacancies");
const adminKpiSeats = document.getElementById("admin-kpi-seats");
const adminKpiApps = document.getElementById("admin-kpi-apps");
const adminKpiShortlisted = document.getElementById("admin-kpi-shortlisted");
const tabJobsBadge = document.getElementById("tab-jobs-badge");
const tabAppsBadge = document.getElementById("tab-apps-badge");
const adminJobsTbody = document.getElementById("admin-jobs-tbody");
const adminAppsTbody = document.getElementById("admin-apps-tbody");
const adminAppSearch = document.getElementById("admin-app-search");
const adminAppStatusFilter = document.getElementById("admin-app-status-filter");
const adminJobSearch = document.getElementById("admin-job-search");
const adminJobCategoryFilter = document.getElementById("admin-job-category-filter");
const exportCsvBtn = document.getElementById("export-csv-btn");
const exportVacanciesCsvBtn = document.getElementById("export-vacancies-csv-btn");

const vacancyGrid = document.getElementById("vacancy-grid");
const emptyState = document.getElementById("empty-state");
const resultsCount = document.getElementById("results-count");
const searchInput = document.getElementById("search-input");
const categoryFilter = document.getElementById("category-filter");
const campusFilter = document.getElementById("campus-filter");
const statusFilter = document.getElementById("status-filter");
const savedOnlyFilter = document.getElementById("saved-only-filter");
const resetFiltersBtn = document.getElementById("reset-filters");
const emptyResetBtn = document.getElementById("empty-reset-btn");

const statOpenCount = document.getElementById("stat-open-count");
const statAcademicCount = document.getElementById("stat-academic-count");
const statAdminCount = document.getElementById("stat-admin-count");
const statAppsCount = document.getElementById("stat-apps-count");

const loginModal = document.getElementById("login-modal");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const switchToSignupBtn = document.getElementById("switch-to-signup");

const signupModal = document.getElementById("signup-modal");
const signupForm = document.getElementById("signup-form");
const signupError = document.getElementById("signup-error");
const switchToLoginBtn = document.getElementById("switch-to-login");

const adminSecurityModal = document.getElementById("admin-security-modal");
const adminSecurityForm = document.getElementById("admin-security-form");
const adminSecError = document.getElementById("admin-sec-error");
const adminSecSuccess = document.getElementById("admin-sec-success");

const detailModal = document.getElementById("detail-modal");
const detailRef = document.getElementById("detail-ref");
const detailTitle = document.getElementById("detail-title");
const detailBody = document.getElementById("detail-body");
const detailApplyBtn = document.getElementById("detail-apply-btn");

const applyModal = document.getElementById("apply-modal");
const applyRef = document.getElementById("apply-ref");
const applyTitle = document.getElementById("apply-title");
const applyJobId = document.getElementById("apply-job-id");
const applicationForm = document.getElementById("application-form");
const applyReceipt = document.getElementById("apply-receipt");
const receiptTrackingId = document.getElementById("receipt-tracking-id");
const receiptSummary = document.getElementById("receipt-summary");
const printReceiptBtn = document.getElementById("print-receipt-btn");

const postModal = document.getElementById("post-modal");
const postModalTitle = document.getElementById("post-modal-title");
const postVacancyForm = document.getElementById("post-vacancy-form");
const editJobIdInput = document.getElementById("edit-job-id");
const openPostModalBtn = document.getElementById("open-post-modal");
const adminPostBtn = document.getElementById("admin-post-btn");

const appDetailModal = document.getElementById("app-detail-modal");
const appDetailTracking = document.getElementById("app-detail-tracking");
const appDetailTitle = document.getElementById("app-detail-title");
const appDetailBody = document.getElementById("app-detail-body");

const trackModal = document.getElementById("track-modal");
const openTrackModalBtn = document.getElementById("open-track-modal-btn");
const trackForm = document.getElementById("track-form");
const trackIdInput = document.getElementById("track-id-input");
const trackResultBox = document.getElementById("track-result-box");

function isAdminLoggedIn() {
  return state.session && state.session.role === "admin";
}

function isApplicantLoggedIn() {
  return state.session && state.session.role === "applicant";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function showModal(modalEl) {
  if (modalEl) modalEl.classList.remove("hidden");
}

function hideModal(modalEl) {
  if (modalEl) modalEl.classList.add("hidden");
}

function hasAlreadyApplied(email, jobId) {
  if (!email || !jobId) return false;
  const targetEmail = email.trim().toLowerCase();
  return state.applications.some(
    (app) => app.email.toLowerCase() === targetEmail && String(app.vacancyId) === String(jobId)
  );
}

// --- Saved Jobs (Supabase) ---
async function loadSavedJobsFromDB() {
  if (!isApplicantLoggedIn()) {
    state.savedJobIds = [];
    return;
  }
  const { data, error } = await supabaseClient
    .from("saved_jobs")
    .select("vacancy_id")
    .eq("user_email", state.session.email.toLowerCase());
  if (!error && Array.isArray(data)) {
    state.savedJobIds = data.map((row) => String(row.vacancy_id));
  }
}

async function toggleSaveJob(jobId) {
  if (!isApplicantLoggedIn()) {
    alert("Please sign in as an Applicant to save vacancies.");
    showModal(loginModal);
    return;
  }

  const email = state.session.email.toLowerCase();
  const idStr = String(jobId);
  const alreadySaved = state.savedJobIds.includes(idStr);

  if (alreadySaved) {
    const { error } = await supabaseClient
      .from("saved_jobs")
      .delete()
      .eq("user_email", email)
      .eq("vacancy_id", jobId);
    if (!error) state.savedJobIds = state.savedJobIds.filter((id) => id !== idStr);
  } else {
    const { error } = await supabaseClient
      .from("saved_jobs")
      .insert([{ user_email: email, vacancy_id: jobId }]);
    if (!error) state.savedJobIds.push(idStr);
  }
  renderVacancies();
}

// --- CSV Exports ---
function downloadCSV(filename, headers, rows) {
  const escapeCsv = (val) => `"${String(val ?? "").replaceAll('"', '""')}"`;
  const csvLines = [
    headers.map(escapeCsv).join(","),
    ...rows.map((r) => r.map(escapeCsv).join(","))
  ];
  const blob = new Blob(["\uFEFF" + csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function exportApplicationsToCSV() {
  const rows = getFilteredApplications();
  if (!rows.length) {
    alert("No applications to export.");
    return;
  }
  downloadCSV(
    `BHU_Applications_${new Date().toISOString().slice(0, 10)}.csv`,
    ["Tracking ID", "Applicant Name", "Email", "Phone", "Job Title", "Ref Code", "Campus", "Qualification", "Experience", "CGPA", "Status", "Submitted Date"],
    rows.map((a) => [a.trackingId, a.name, a.email, a.phone, a.jobTitle, a.refCode, a.campus, a.qualification, a.experience, a.cgpa, a.status, a.submittedAt])
  );
}

function getAdminFilteredVacancies() {
  const q = (adminJobSearch ? adminJobSearch.value : "").trim().toLowerCase();
  const cat = adminJobCategoryFilter ? adminJobCategoryFilter.value : "all";
  return state.vacancies.filter((job) => {
    const matchesQ =
      !q ||
      job.refCode.toLowerCase().includes(q) ||
      job.title.toLowerCase().includes(q) ||
      job.department.toLowerCase().includes(q) ||
      job.campus.toLowerCase().includes(q);
    const matchesCat = cat === "all" || job.category === cat;
    return matchesQ && matchesCat;
  });
}

function exportVacanciesToCSV() {
  const rows = getAdminFilteredVacancies();
  if (!rows.length) {
    alert("No vacancies to export.");
    return;
  }
  downloadCSV(
    `BHU_Vacancies_${new Date().toISOString().slice(0, 10)}.csv`,
    ["Ref Code", "Title", "Department", "Category", "Campus", "Employment Type", "Positions", "Salary Scale", "Deadline", "Status"],
    rows.map((j) => [j.refCode, j.title, j.department, j.category, j.campus, j.type, j.positions, j.salaryScale, j.deadline, j.status])
  );
}

async function fetchApplicationsFromDB() {
  const { data, error } = await supabaseClient
    .from("applications")
    .select("*")
    .order("submitted_at", { ascending: false });
  if (error) return [];
  return (data || []).map(normalizeApplicationRow);
}

async function refreshAllFromDB() {
  let rawVacancies = await fetchVacanciesFromDB();
  if (rawVacancies.length === 0) {
    const { data: inserted, error } = await supabaseClient
      .from("vacancies")
      .insert(INITIAL_VACANCIES)
      .select();
    if (!error && inserted) {
      rawVacancies = inserted;
    }
  }
  state.vacancies = rawVacancies.map(normalizeVacancyRow);
  state.applications = await fetchApplicationsFromDB();
  await loadSavedJobsFromDB();
}

function initDates() {
  const now = new Date();
  const dateEl = document.getElementById("current-date");
  const yearEl = document.getElementById("footer-year");
  if (dateEl) {
    dateEl.textContent = now.toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  }
  if (yearEl) yearEl.textContent = now.getFullYear();
}

function applyLanguage(lang) {
  state.lang = I18N[lang] ? lang : "en";
  saveLang(state.lang);

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.lang === state.lang);
  });

  const dict = I18N[state.lang];
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (dict[key]) el.textContent = dict[key];
  });
}

function updateStats() {
  const openJobs = state.vacancies.filter((j) => j.status !== "Closed");
  const totalPositions = openJobs.reduce((sum, job) => sum + Number(job.positions || 1), 0);
  const academicCount = openJobs.filter((j) => j.category === "Academic").length;
  const adminCount = openJobs.filter((j) => j.category !== "Academic").length;
  const appsCount = state.applications.length;
  const shortlistedCount = state.applications.filter((a) => a.status === "Shortlisted").length;

  if (statOpenCount) statOpenCount.textContent = totalPositions;
  if (statAcademicCount) statAcademicCount.textContent = academicCount;
  if (statAdminCount) statAdminCount.textContent = adminCount;
  if (statAppsCount) statAppsCount.textContent = appsCount;

  if (adminKpiVacancies) adminKpiVacancies.textContent = state.vacancies.length;
  if (adminKpiSeats) adminKpiSeats.textContent = totalPositions;
  if (adminKpiApps) adminKpiApps.textContent = appsCount;
  if (adminKpiShortlisted) adminKpiShortlisted.textContent = shortlistedCount;
  if (tabJobsBadge) tabJobsBadge.textContent = state.vacancies.length;
  if (tabAppsBadge) tabAppsBadge.textContent = appsCount;
}

function syncWorkspaceUI() {
  if (isAdminLoggedIn() && !state.previewPublicInAdmin) {
    if (roleBadge) {
      roleBadge.textContent = "HR / Admin Role";
      roleBadge.className = "role-pill role-admin";
    }
    if (adminWelcomeMeta) {
      adminWelcomeMeta.textContent = `Signed in as ${state.session.name} (${state.session.email})`;
    }
    if (adminDashboard) adminDashboard.classList.remove("hidden");
    if (userDashboard) userDashboard.classList.add("hidden");
    if (userPortal) userPortal.classList.add("hidden");
    if (userNav) userNav.classList.add("hidden");
    if (adminNav) adminNav.classList.remove("hidden");
    renderAdminTables();
    return;
  }

  if (adminDashboard) adminDashboard.classList.add("hidden");
  if (userPortal) userPortal.classList.remove("hidden");
  if (userNav) userNav.classList.remove("hidden");
  if (adminNav) adminNav.classList.add("hidden");

  if (isApplicantLoggedIn()) {
    if (roleBadge) {
      roleBadge.textContent = "Applicant Role";
      roleBadge.className = "role-pill role-user";
    }
    if (guestAuthActions) guestAuthActions.classList.add("hidden");
    if (userSessionActions) userSessionActions.classList.remove("hidden");
    if (navMyDashboardBtn) navMyDashboardBtn.classList.remove("hidden");
    if (headerUserName) headerUserName.textContent = state.session.name;
    if (userDashboard) userDashboard.classList.remove("hidden");
    renderUserDashboard();
  } else {
    if (roleBadge) {
      roleBadge.textContent = isAdminLoggedIn() ? "Admin (Preview)" : "Guest";
      roleBadge.className = isAdminLoggedIn() ? "role-pill role-admin" : "role-pill role-guest";
    }
    if (guestAuthActions) guestAuthActions.classList.remove("hidden");
    if (userSessionActions) userSessionActions.classList.add("hidden");
    if (navMyDashboardBtn) navMyDashboardBtn.classList.add("hidden");
    if (userDashboard) userDashboard.classList.add("hidden");
  }

  renderVacancies();
}

function renderUserDashboard() {
  if (!isApplicantLoggedIn()) return;
  const emailLower = state.session.email.toLowerCase();
  const mine = state.applications.filter((a) => a.email.toLowerCase() === emailLower);

  if (userDashName) userDashName.textContent = state.session.name;
  if (userDashMeta) {
    userDashMeta.textContent = `${state.session.email}${state.session.phone ? " • " + state.session.phone : ""}`;
  }

  if (userKpiTotal) userKpiTotal.textContent = mine.length;
  if (userKpiReview) userKpiReview.textContent = mine.filter((a) => a.status === "Under Review").length;
  if (userKpiShortlisted) userKpiShortlisted.textContent = mine.filter((a) => a.status === "Shortlisted").length;

  if (!userAppsTbody) return;
  if (mine.length === 0) {
    userAppsTbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center; color:var(--ink-muted);">
          You have not submitted any applications yet. Click "Apply Now" on any open position below.
        </td>
      </tr>
    `;
    return;
  }

  userAppsTbody.innerHTML = mine
    .map((app) => {
      const badgeClass = getAppStatusClass(app.status);
      const noteHtml = app.reviewNote
        ? `<div style="margin-top:0.25rem; font-size:0.8rem; color:var(--ink-muted);">Note: ${escapeHtml(app.reviewNote)}</div>`
        : "";
      return `
        <tr>
          <td><strong>${escapeHtml(app.trackingId)}</strong></td>
          <td>
            <div><strong>${escapeHtml(app.jobTitle)}</strong></div>
            <small style="color:var(--ink-muted)">${escapeHtml(app.refCode)}</small>
          </td>
          <td>${escapeHtml(app.campus || "Bule Hora University")}</td>
          <td>${escapeHtml(app.submittedAt)}</td>
          <td>
            <span class="status-badge ${badgeClass}">${escapeHtml(app.status)}</span>
            ${noteHtml}
          </td>
          <td>
            <button type="button" class="btn btn-danger-outline btn-sm" onclick="withdrawApplication('${escapeHtml(app.trackingId)}')">
              Withdraw
            </button>
          </td>
        </tr>
      `;
    })
    .join("");
}

async function withdrawApplication(trackingId) {
  const { error } = await supabaseClient
    .from("applications")
    .delete()
    .eq("tracking_id", trackingId);
  if (error) {
    alert("Failed to withdraw application: " + error.message);
    return;
  }
  state.applications = state.applications.filter((a) => a.trackingId !== trackingId);
  updateStats();
  renderUserDashboard();
  if (isAdminLoggedIn()) renderAdminTables();
}

function getFilteredVacancies() {
  const q = (searchInput ? searchInput.value : "").trim().toLowerCase();
  const cat = categoryFilter ? categoryFilter.value : "all";
  const camp = campusFilter ? campusFilter.value : "all";
  const stat = statusFilter ? statusFilter.value : "all";
  const onlySaved = savedOnlyFilter && savedOnlyFilter.checked;

  return state.vacancies.filter((job) => {
    const matchesSearch =
      !q ||
      job.title.toLowerCase().includes(q) ||
      job.department.toLowerCase().includes(q) ||
      job.refCode.toLowerCase().includes(q) ||
      job.summary.toLowerCase().includes(q);

    const matchesCategory = cat === "all" || job.category === cat;
    const matchesCampus = camp === "all" || job.campus === camp;
    const matchesStatus = stat === "all" || job.status === stat;
    const matchesSaved = !onlySaved || state.savedJobIds.includes(String(job.id));

    return matchesSearch && matchesCategory && matchesCampus && matchesStatus && matchesSaved;
  });
}

function renderVacancies() {
  const filtered = getFilteredVacancies();
  updateStats();

  if (resultsCount) {
    resultsCount.textContent = `Showing ${filtered.length} ${filtered.length === 1 ? "vacancy" : "vacancies"}`;
  }

  if (!vacancyGrid || !emptyState) return;
  if (filtered.length === 0) {
    vacancyGrid.innerHTML = "";
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");
  vacancyGrid.innerHTML = filtered
    .map((job) => {
      const isClosed = job.status === "Closed";
      const badgeClass = isClosed ? "status-rejected" : job.status === "Closing Soon" ? "status-closing" : "status-open";
      const isSaved = state.savedJobIds.includes(String(job.id));

      return `
        <article class="job-card">
          <div>
            <div class="job-top">
              <span class="ref-tag">${escapeHtml(job.refCode)}</span>
              <span class="status-badge ${badgeClass}">${escapeHtml(job.status)}</span>
            </div>
            <h3 class="job-title">${escapeHtml(job.title)}</h3>
            <p class="job-dept">${escapeHtml(job.department)}</p>

            <div class="job-meta-list">
              <span><strong>Campus:</strong> ${escapeHtml(job.campus)}</span>
              <span><strong>Positions:</strong> ${escapeHtml(String(job.positions))}</span>
              <span><strong>Deadline:</strong> ${escapeHtml(job.deadline)}</span>
            </div>

            <p class="job-summary">${escapeHtml(job.summary)}</p>
          </div>

          <div class="job-actions">
            <button type="button" class="btn btn-outline btn-sm" onclick="toggleSaveJob('${escapeHtml(String(job.id))}')">
              ${isSaved ? "Saved" : "Save"}
            </button>
            <button type="button" class="btn btn-outline btn-sm" onclick="openJobDetail('${escapeHtml(String(job.id))}')">
              Details
            </button>
            <button type="button" class="btn btn-primary btn-sm" ${isClosed ? "disabled" : ""} onclick="openApplyModal('${escapeHtml(String(job.id))}')">
              ${isClosed ? "Closed" : "Apply Now"}
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

function getAppStatusClass(status) {
  switch (status) {
    case "Shortlisted":
      return "status-shortlisted";
    case "Under Review":
      return "status-review";
    case "Rejected":
      return "status-rejected";
    default:
      return "status-submitted";
  }
}

function getFilteredApplications() {
  const q = (adminAppSearch ? adminAppSearch.value : "").trim().toLowerCase();
  const st = adminAppStatusFilter ? adminAppStatusFilter.value : "all";
  return state.applications.filter((app) => {
    const matchesQuery =
      !q ||
      app.trackingId.toLowerCase().includes(q) ||
      app.name.toLowerCase().includes(q) ||
      app.email.toLowerCase().includes(q) ||
      app.jobTitle.toLowerCase().includes(q);
    const matchesStatus = st === "all" || app.status === st;
    return matchesQuery && matchesStatus;
  });
}

function renderAdminTables() {
  updateStats();

  if (adminJobsTbody) {
    const adminJobs = getAdminFilteredVacancies();
    if (adminJobs.length === 0) {
      adminJobsTbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align:center; color:var(--ink-muted);">No matching vacancies found.</td>
        </tr>
      `;
    } else {
      adminJobsTbody.innerHTML = adminJobs
        .map((job) => {
          const isClosed = job.status === "Closed";
          const badgeClass = isClosed ? "status-rejected" : job.status === "Closing Soon" ? "status-closing" : "status-open";
          const jobAppsCount = state.applications.filter((a) => String(a.vacancyId) === String(job.id)).length;
          return `
            <tr>
              <td><strong>${escapeHtml(job.refCode)}</strong></td>
              <td>
                <div><strong>${escapeHtml(job.title)}</strong></div>
                <small style="color:var(--ink-muted)">${escapeHtml(job.department)}</small>
              </td>
              <td>
                <div>${escapeHtml(job.category)}</div>
                <small style="color:var(--ink-muted)">${escapeHtml(job.campus)}</small>
              </td>
              <td>${escapeHtml(String(job.positions))} seats • ${jobAppsCount} app(s)</td>
              <td>${escapeHtml(job.deadline)}</td>
              <td><span class="status-badge ${badgeClass}">${escapeHtml(job.status)}</span></td>
              <td>
                <div class="action-group">
                  <button type="button" class="btn btn-outline btn-sm" onclick="openEditVacancyModal('${escapeHtml(String(job.id))}')">
                    Edit
                  </button>
                  <button type="button" class="btn btn-danger-outline btn-sm" onclick="deleteVacancy('${escapeHtml(String(job.id))}')">
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          `;
        })
        .join("");
    }
  }

  if (adminAppsTbody) {
    const apps = getFilteredApplications();
    if (apps.length === 0) {
      adminAppsTbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align:center; color:var(--ink-muted);">No matching applications found.</td>
        </tr>
      `;
      return;
    }

    adminAppsTbody.innerHTML = apps
      .map((app) => {
        const badgeClass = getAppStatusClass(app.status);
        const cvLinkHtml = app.cvUrl
          ? `<a href="${escapeHtml(app.cvUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(app.fileName || "Open CV")}</a>`
          : app.fileName
            ? `<span>${escapeHtml(app.fileName)}</span>`
            : null;

        const docInfo = [
          app.portfolio ? `<a href="${escapeHtml(app.portfolio)}" target="_blank" rel="noopener noreferrer">Link</a>` : null,
          cvLinkHtml
        ]
          .filter(Boolean)
          .join(" • ") || "<span style='color:var(--ink-muted)'>—</span>";

        const noteText = app.reviewNote
          ? `<div style="margin-top:0.2rem; font-size:0.78rem; color:var(--ink-muted);">${escapeHtml(app.reviewNote)}</div>`
          : "";

        return `
          <tr>
            <td><strong>${escapeHtml(app.trackingId)}</strong></td>
            <td>
              <div><strong>${escapeHtml(app.name)}</strong></div>
              <small style="color:var(--ink-muted)">${escapeHtml(app.email)} • ${escapeHtml(app.phone)}</small>
            </td>
            <td>${escapeHtml(app.jobTitle)}</td>
            <td>${escapeHtml(app.qualification)} • ${escapeHtml(String(app.experience))} yr(s)</td>
            <td>${docInfo}</td>
            <td>
              <span class="status-badge ${badgeClass}">${escapeHtml(app.status)}</span>
              ${noteText}
            </td>
            <td>
              <div class="action-group">
                <select class="status-select" onchange="updateApplicationStatus('${escapeHtml(app.trackingId)}', this.value)">
                  <option value="Submitted" ${app.status === "Submitted" ? "selected" : ""}>Submitted</option>
                  <option value="Under Review" ${app.status === "Under Review" ? "selected" : ""}>Under Review</option>
                  <option value="Shortlisted" ${app.status === "Shortlisted" ? "selected" : ""}>Shortlisted</option>
                  <option value="Rejected" ${app.status === "Rejected" ? "selected" : ""}>Rejected</option>
                </select>
                <button type="button" class="btn btn-outline btn-sm" onclick="openApplicantDetail('${escapeHtml(app.trackingId)}')">
                  View
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }
}

async function updateApplicationStatus(trackingId, newStatus) {
  const target = state.applications.find((a) => a.trackingId === trackingId);
  if (!target) return;

  const { error } = await supabaseClient
    .from("applications")
    .update({ status: newStatus })
    .eq("tracking_id", trackingId);

  if (error) {
    alert("Failed to update application status: " + error.message);
    return;
  }

  target.status = newStatus;
  updateStats();
  if (isAdminLoggedIn()) renderAdminTables();
  if (isApplicantLoggedIn()) renderUserDashboard();
}

function openApplicantDetail(trackingId) {
  const app = state.applications.find((a) => a.trackingId === trackingId);
  if (!app) return;

  if (appDetailTracking) appDetailTracking.textContent = `${app.trackingId} • ${app.status}`;
  if (appDetailTitle) appDetailTitle.textContent = app.name;

  const cvDisplay = app.cvUrl
    ? `<a href="${escapeHtml(app.cvUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(app.fileName || "Open CV")}</a>`
    : escapeHtml(app.fileName || "None attached");

  if (appDetailBody) {
    appDetailBody.innerHTML = `
      <div class="detail-meta-grid">
        <div><strong>Email:</strong> ${escapeHtml(app.email)}</div>
        <div><strong>Phone:</strong> ${escapeHtml(app.phone)}</div>
        <div><strong>Position:</strong> ${escapeHtml(app.jobTitle)} (${escapeHtml(app.refCode)})</div>
        <div><strong>Qualification:</strong> ${escapeHtml(app.qualification)}</div>
        <div><strong>Experience:</strong> ${escapeHtml(String(app.experience))} year(s)</div>
        <div><strong>CGPA:</strong> ${escapeHtml(app.cgpa || "Not specified")}</div>
        <div><strong>Submitted:</strong> ${escapeHtml(app.submittedAt)}</div>
        <div><strong>CV File:</strong> ${cvDisplay}</div>
      </div>
      <h4>Cover Letter / Summary</h4>
      <p>${escapeHtml(app.coverLetter || "")}</p>
    `;
  }

  showModal(appDetailModal);
}

function openJobDetail(jobId) {
  const job = state.vacancies.find((item) => String(item.id) === String(jobId));
  if (!job) return;

  state.selectedJobId = job.id;
  if (detailRef) detailRef.textContent = `${job.refCode} • ${job.category}`;
  if (detailTitle) detailTitle.textContent = job.title;

  const qualItems = (job.qualifications || []).map((q) => `<li>${escapeHtml(q)}</li>`).join("");
  const respItems = (job.responsibilities || []).map((r) => `<li>${escapeHtml(r)}</li>`).join("");

  if (detailBody) {
    detailBody.innerHTML = `
      <div class="detail-meta-grid">
        <div><strong>Department:</strong> ${escapeHtml(job.department)}</div>
        <div><strong>Campus:</strong> ${escapeHtml(job.campus)}</div>
        <div><strong>Employment Type:</strong> ${escapeHtml(job.type)}</div>
        <div><strong>Openings:</strong> ${escapeHtml(String(job.positions))}</div>
        <div><strong>Salary / Grade:</strong> ${escapeHtml(job.salaryScale)}</div>
        <div><strong>Deadline:</strong> ${escapeHtml(job.deadline)}</div>
      </div>
      <h4>Overview</h4>
      <p>${escapeHtml(job.summary)}</p>
      <h4>Minimum Qualifications</h4>
      <ul class="detail-list">${qualItems}</ul>
      ${respItems ? `<h4>Key Responsibilities</h4><ul class="detail-list">${respItems}</ul>` : ""}
    `;
  }

  if (detailApplyBtn) {
    detailApplyBtn.disabled = job.status === "Closed";
  }

  showModal(detailModal);
}

function openApplyModal(jobId) {
  const job = state.vacancies.find((item) => String(item.id) === String(jobId));
  if (!job) return;

  state.selectedJobId = job.id;
  if (applyRef) applyRef.textContent = job.refCode;
  if (applyTitle) applyTitle.textContent = `Apply: ${job.title}`;
  if (applyJobId) applyJobId.value = job.id;

  if (applicationForm) {
    applicationForm.reset();
    applicationForm.classList.remove("hidden");
  }
  if (applyReceipt) applyReceipt.classList.add("hidden");

  if (isApplicantLoggedIn()) {
    const nameEl = document.getElementById("applicant-name");
    const emailEl = document.getElementById("applicant-email");
    const phoneEl = document.getElementById("applicant-phone");
    if (nameEl) nameEl.value = state.session.name || "";
    if (emailEl) emailEl.value = state.session.email || "";
    if (phoneEl) phoneEl.value = state.session.phone || "";
  }

  showModal(applyModal);
}

function openNewVacancyModal() {
  if (editJobIdInput) editJobIdInput.value = "";
  if (postModalTitle) postModalTitle.textContent = "Post New Vacancy";
  if (postVacancyForm) postVacancyForm.reset();
  showModal(postModal);
}

function openEditVacancyModal(jobId) {
  const job = state.vacancies.find((item) => String(item.id) === String(jobId));
  if (!job) return;

  if (editJobIdInput) editJobIdInput.value = job.id;
  if (postModalTitle) postModalTitle.textContent = `Edit Vacancy (${job.refCode})`;

  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val ?? "";
  };

  setVal("post-title", job.title);
  setVal("post-department", job.department);
  setVal("post-category", job.category);
  setVal("post-campus", job.campus);
  setVal("post-type", job.type);
  setVal("post-positions", job.positions);
  setVal("post-salary", job.salaryScale);
  setVal("post-deadline", job.deadline);
  setVal("post-status", job.status);
  setVal("post-qualifications", (job.qualifications || []).join("\n"));
  setVal("post-summary", job.summary);

  showModal(postModal);
}

async function deleteVacancy(jobId) {
  if (!confirm("Are you sure you want to delete this vacancy?")) return;
  try {
    await deleteVacancyFromDB(jobId);
    state.vacancies = state.vacancies.filter((j) => String(j.id) !== String(jobId));
    renderVacancies();
    if (isAdminLoggedIn()) renderAdminTables();
  } catch (err) {
    alert("Failed to delete vacancy: " + err.message);
  }
}

// --- Event Listeners ---
document.querySelectorAll(".lang-btn").forEach((btn) => {
  btn.addEventListener("click", () => applyLanguage(btn.dataset.lang));
});

document.querySelectorAll("[data-close-modal]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const targetId = btn.getAttribute("data-close-modal");
    const modal = document.getElementById(targetId);
    hideModal(modal);
  });
});

document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) hideModal(backdrop);
  });
});

document.querySelectorAll("[data-toggle-pw]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const inputId = btn.getAttribute("data-toggle-pw");
    const input = document.getElementById(inputId);
    if (!input) return;
    const isPassword = input.type === "password";
    input.type = isPassword ? "text" : "password";
    btn.textContent = isPassword ? "Hide" : "Show";
  });
});

document.querySelectorAll("[data-admin-tab]").forEach((tabBtn) => {
  tabBtn.addEventListener("click", () => {
    const targetPanelId = tabBtn.getAttribute("data-admin-tab");

    document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn === tabBtn);
    });

    document.querySelectorAll(".admin-tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== targetPanelId);
    });

    if (typeof renderAdminTables === "function") {
      renderAdminTables();
    }
  });
});

if (openLoginBtn) {
  openLoginBtn.addEventListener("click", () => {
    if (loginForm) loginForm.reset();
    if (loginError) loginError.textContent = "";
    showModal(loginModal);
  });
}

if (openSignupBtn) {
  openSignupBtn.addEventListener("click", () => {
    if (signupForm) signupForm.reset();
    if (signupError) signupError.textContent = "";
    showModal(signupModal);
  });
}

if (heroSignupBtn) {
  heroSignupBtn.addEventListener("click", () => {
    if (signupForm) signupForm.reset();
    if (signupError) signupError.textContent = "";
    showModal(signupModal);
  });
}

if (switchToSignupBtn) {
  switchToSignupBtn.addEventListener("click", () => {
    hideModal(loginModal);
    if (signupForm) signupForm.reset();
    if (signupError) signupError.textContent = "";
    showModal(signupModal);
  });
}

if (switchToLoginBtn) {
  switchToLoginBtn.addEventListener("click", () => {
    hideModal(signupModal);
    if (loginForm) loginForm.reset();
    if (loginError) loginError.textContent = "";
    showModal(loginModal);
  });
}

if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (loginError) loginError.textContent = "";

    const emailInput = document.getElementById("login-email");
    const pwInput = document.getElementById("login-password");
    const email = emailInput ? emailInput.value.trim() : "";
    const password = pwInput ? pwInput.value : "";

    try {
      const profile = await signInWithRoleDB(email, password);
      if (!profile) {
        if (loginError) loginError.textContent = "Invalid email or password.";
        return;
      }

      state.session = {
        id: profile.id,
        name: profile.full_name,
        email: profile.email,
        phone: profile.phone || "",
        role: profile.role || "applicant"
      };
      state.previewPublicInAdmin = false;
      saveSession(state.session);
      await loadSavedJobsFromDB();
      hideModal(loginModal);
      syncWorkspaceUI();
    } catch (err) {
      if (loginError) loginError.textContent = "Sign-in failed: " + err.message;
    }
  });
}

if (signupForm) {
  signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (signupError) signupError.textContent = "";

    const fullName = (document.getElementById("signup-name")?.value || "").trim();
    const email = (document.getElementById("signup-email")?.value || "").trim().toLowerCase();
    const phone = (document.getElementById("signup-phone")?.value || "").trim();
    const password = document.getElementById("signup-password")?.value || "";

    if (password.length < 6) {
      if (signupError) signupError.textContent = "Password must be at least 6 characters.";
      return;
    }

    try {
      const created = await signUpApplicantDB({ fullName, email, phone, password });
      state.session = {
        id: created.id,
        name: created.full_name,
        email: created.email,
        phone: created.phone || "",
        role: created.role || "applicant"
      };
      saveSession(state.session);
      hideModal(signupModal);
      syncWorkspaceUI();
    } catch (err) {
      if (signupError) signupError.textContent = "Registration failed: " + err.message;
    }
  });
}

const handleLogout = () => {
  state.session = null;
  state.savedJobIds = [];
  state.previewPublicInAdmin = false;
  saveSession(null);
  syncWorkspaceUI();
};

if (userLogoutBtn) userLogoutBtn.addEventListener("click", handleLogout);
if (adminLogoutBtn) adminLogoutBtn.addEventListener("click", handleLogout);

if (adminSwitchToPublicBtn) {
  adminSwitchToPublicBtn.addEventListener("click", () => {
    state.previewPublicInAdmin = !state.previewPublicInAdmin;
    syncWorkspaceUI();
  });
}

if (refreshDataBtn) {
  refreshDataBtn.addEventListener("click", async () => {
    await refreshAllFromDB();
    syncWorkspaceUI();
  });
}

const openSecurity = () => {
  if (adminSecurityForm) adminSecurityForm.reset();
  if (adminSecError) adminSecError.textContent = "";
  if (adminSecSuccess) {
    adminSecSuccess.textContent = "";
    adminSecSuccess.classList.add("hidden");
  }
  showModal(adminSecurityModal);
};

if (openAdminSecurityBtn) openAdminSecurityBtn.addEventListener("click", openSecurity);
if (adminSecurityBannerBtn) adminSecurityBannerBtn.addEventListener("click", openSecurity);

if (adminSecurityForm) {
  adminSecurityForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdminLoggedIn()) return;
    if (adminSecError) adminSecError.textContent = "";
    if (adminSecSuccess) {
      adminSecSuccess.textContent = "";
      adminSecSuccess.classList.add("hidden");
    }

    const currentPw = document.getElementById("sec-current-pw")?.value || "";
    const newPw = document.getElementById("sec-new-pw")?.value || "";
    const confirmPw = document.getElementById("sec-confirm-pw")?.value || "";

    if (newPw.length < 6) {
      if (adminSecError) adminSecError.textContent = "New password must be at least 6 characters.";
      return;
    }
    if (newPw !== confirmPw) {
      if (adminSecError) adminSecError.textContent = "New password and confirmation do not match.";
      return;
    }

    try {
      const verified = await signInWithRoleDB(state.session.email, currentPw);
      if (!verified) {
        if (adminSecError) adminSecError.textContent = "Current password is incorrect.";
        return;
      }
      await updateProfilePasswordDB(verified.id, newPw);
      if (adminSecSuccess) {
        adminSecSuccess.textContent = "Password updated successfully.";
        adminSecSuccess.classList.remove("hidden");
      }
    } catch (err) {
      if (adminSecError) adminSecError.textContent = "Failed to update password: " + err.message;
    }
  });
}

if (openPostModalBtn) openPostModalBtn.addEventListener("click", openNewVacancyModal);
if (adminPostBtn) adminPostBtn.addEventListener("click", openNewVacancyModal);

if (postVacancyForm) {
  postVacancyForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdminLoggedIn()) return;

    const existingId = editJobIdInput ? editJobIdInput.value : "";
    const title = (document.getElementById("post-title")?.value || "").trim();
    const department = (document.getElementById("post-department")?.value || "").trim();
    const category = document.getElementById("post-category")?.value || "Academic";
    const campus = document.getElementById("post-campus")?.value || "Main Campus (Bule Hora)";
    const type = document.getElementById("post-type")?.value || "Full-Time Permanent";
    const positions = Number(document.getElementById("post-positions")?.value || 1);
    const salaryScale = (document.getElementById("post-salary")?.value || "").trim();
    const deadline = document.getElementById("post-deadline")?.value || "";
    const status = document.getElementById("post-status")?.value || "Open";
    const qualRaw = document.getElementById("post-qualifications")?.value || "";
    const summary = (document.getElementById("post-summary")?.value || "").trim();

    const qualifications = qualRaw
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const payload = {
      title,
      department,
      category,
      campus,
      employment_type: type,
      positions,
      salary_scale: salaryScale,
      deadline,
      status,
      qualifications,
      summary
    };

    try {
      if (existingId) {
        await updateVacancyInDB(existingId, payload);
      } else {
        payload.ref_code = `BHU-HR-2026-${Math.floor(10 + Math.random() * 89)}`;
        await createVacancyInDB(payload);
      }
      await refreshAllFromDB();
      hideModal(postModal);
      renderVacancies();
      renderAdminTables();
    } catch (err) {
      alert("Failed to save vacancy: " + err.message);
    }
  });
}

if (detailApplyBtn) {
  detailApplyBtn.addEventListener("click", () => {
    hideModal(detailModal);
    if (state.selectedJobId) openApplyModal(state.selectedJobId);
  });
}

if (applicationForm) {
  applicationForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const jobId = applyJobId ? applyJobId.value : state.selectedJobId;
    const job = state.vacancies.find((j) => String(j.id) === String(jobId));
    if (!job) return;

    const name = (document.getElementById("applicant-name")?.value || "").trim();
    const email = (document.getElementById("applicant-email")?.value || "").trim().toLowerCase();
    const phone = (document.getElementById("applicant-phone")?.value || "").trim();
    const qualification = (document.getElementById("applicant-qualification")?.value || "").trim();
    const experience = Number(document.getElementById("applicant-experience")?.value || 0);
    const cgpa = (document.getElementById("applicant-cgpa")?.value || "").trim();
    const portfolio = (document.getElementById("applicant-portfolio")?.value || "").trim();
    const coverLetter = (document.getElementById("applicant-cover")?.value || "").trim();

    const fileInput = document.getElementById("applicant-cv") || document.getElementById("applicant-cv-file");
    const cvFile = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;

    if (hasAlreadyApplied(email, job.id)) {
      alert("You have already submitted an application for this position with this email.");
      return;
    }

    try {
      const { fileName, cvUrl } = await uploadCvToStorage(cvFile);
      const trackingId = `BHU-APP-${Math.floor(100000 + Math.random() * 900000)}`;
      const submittedAt = new Date().toISOString().slice(0, 10);

      const dbPayload = {
        tracking_id: trackingId,
        vacancy_id: job.id,
        full_name: name,
        email,
        phone,
        qualification,
        experience_years: experience,
        cgpa,
        portfolio_url: portfolio,
        file_name: fileName,
        cv_url: cvUrl,
        cover_letter: coverLetter,
        job_title: job.title,
        ref_code: job.refCode,
        campus: job.campus,
        status: "Submitted",
        submitted_at: submittedAt
      };

      const savedRow = await submitApplicationToDB(dbPayload);
      const normalized = normalizeApplicationRow(savedRow);
      state.applications.unshift(normalized);

      updateStats();
      if (isApplicantLoggedIn()) renderUserDashboard();
      if (isAdminLoggedIn()) renderAdminTables();

      if (receiptTrackingId) receiptTrackingId.textContent = trackingId;
      if (receiptSummary) {
        receiptSummary.textContent = `${name} — ${job.title} (${job.refCode})`;
      }
      applicationForm.classList.add("hidden");
      if (applyReceipt) applyReceipt.classList.remove("hidden");
    } catch (err) {
      alert("Failed to submit application: " + err.message);
    }
  });
}

if (printReceiptBtn) {
  printReceiptBtn.addEventListener("click", () => {
    window.print();
  });
}

if (openTrackModalBtn) {
  openTrackModalBtn.addEventListener("click", () => {
    if (trackForm) trackForm.reset();
    if (trackResultBox) trackResultBox.innerHTML = "";
    showModal(trackModal);
  });
}

if (trackForm) {
  trackForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const code = (trackIdInput ? trackIdInput.value : "").trim().toUpperCase();
    const found = state.applications.find((a) => String(a.trackingId).toUpperCase() === code);

    if (!trackResultBox) return;
    if (!found) {
      trackResultBox.innerHTML = `<p class="error-text">No application found with Tracking ID "${escapeHtml(code)}".</p>`;
      return;
    }

    const badgeClass = getAppStatusClass(found.status);
    trackResultBox.innerHTML = `
      <div class="detail-meta-grid">
        <div><strong>Applicant:</strong> ${escapeHtml(found.name)}</div>
        <div><strong>Status:</strong> <span class="status-badge ${badgeClass}">${escapeHtml(found.status)}</span></div>
        <div><strong>Position:</strong> ${escapeHtml(found.jobTitle)}</div>
        <div><strong>Submitted:</strong> ${escapeHtml(found.submittedAt)}</div>
      </div>
      ${found.reviewNote ? `<p><strong>HR Note:</strong> ${escapeHtml(found.reviewNote)}</p>` : ""}
    `;
  });
}

[searchInput, categoryFilter, campusFilter, statusFilter, savedOnlyFilter].forEach((el) => {
  if (!el) return;
  const evt = el.type === "search" || el.type === "text" ? "input" : "change";
  el.addEventListener(evt, renderVacancies);
});

const resetAllFilters = () => {
  if (searchInput) searchInput.value = "";
  if (categoryFilter) categoryFilter.value = "all";
  if (campusFilter) campusFilter.value = "all";
  if (statusFilter) statusFilter.value = "all";
  if (savedOnlyFilter) savedOnlyFilter.checked = false;
  renderVacancies();
};

if (resetFiltersBtn) resetFiltersBtn.addEventListener("click", resetAllFilters);
if (emptyResetBtn) emptyResetBtn.addEventListener("click", resetAllFilters);

if (adminAppSearch) adminAppSearch.addEventListener("input", renderAdminTables);
if (adminAppStatusFilter) adminAppStatusFilter.addEventListener("change", renderAdminTables);
if (adminJobSearch) adminJobSearch.addEventListener("input", renderAdminTables);
if (adminJobCategoryFilter) adminJobCategoryFilter.addEventListener("change", renderAdminTables);

if (exportCsvBtn) exportCsvBtn.addEventListener("click", exportApplicationsToCSV);
if (exportVacanciesCsvBtn) exportVacanciesCsvBtn.addEventListener("click", exportVacanciesToCSV);

// --- App Initialization ---
async function initApp() {
  initDates();
  applyLanguage(state.lang);
  await refreshAllFromDB();
  syncWorkspaceUI();
}

document.addEventListener("DOMContentLoaded", initApp);
async function deleteApplication(trackingId) {
  if (!confirm(`Are you sure you want to permanently delete application ${trackingId}?`)) {
    return;
  }

  if (typeof supabaseClient !== "undefined" && supabaseClient) {
    const { error } = await supabaseClient
      .from("applications")
      .delete()
      .eq("tracking_id", trackingId);

    if (error) {
      alert("Failed to delete application: " + error.message);
      return;
    }
  }

  if (typeof state !== "undefined" && Array.isArray(state.applications)) {
    state.applications = state.applications.filter((a) => a.trackingId !== trackingId);
  }
  if (typeof saveToStorage === "function" && typeof STORAGE_KEYS !== "undefined") {
    saveToStorage(STORAGE_KEYS.APPLICATIONS, state.applications);
  }
  if (typeof updateStats === "function") updateStats();
  if (typeof renderAdminTables === "function") renderAdminTables();
  if (typeof renderUserDashboard === "function") renderUserDashboard();
}

function injectApplicationDeleteButtons() {
  const tbody = document.getElementById("admin-apps-tbody");
  if (!tbody) return;

  tbody.querySelectorAll("tr").forEach((row) => {
    const actionGroup = row.querySelector(".action-group");
    const trackingCell = row.querySelector("td strong");
    if (!actionGroup || !trackingCell) return;
    if (actionGroup.querySelector(".admin-app-delete-btn")) return;

    const trackingId = trackingCell.textContent.trim();
    if (!trackingId) return;

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-danger-outline btn-sm admin-app-delete-btn";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => deleteApplication(trackingId));
    actionGroup.appendChild(delBtn);
  });
}

(function attachDeleteObserver() {
  const tbody = document.getElementById("admin-apps-tbody");
  if (!tbody) return;
  injectApplicationDeleteButtons();
  const observer = new MutationObserver(() => injectApplicationDeleteButtons());
  observer.observe(tbody, { childList: true, subtree: true });
})();
(function initApplicantPasswordChange() {
  const openBtn = document.getElementById("open-applicant-security-btn");
  const modalEl = document.getElementById("applicant-security-modal");
  const formEl = document.getElementById("applicant-security-form");
  const errEl = document.getElementById("applicant-sec-error");
  const okEl = document.getElementById("applicant-sec-success");

  if (!openBtn || !modalEl || !formEl) return;

  openBtn.addEventListener("click", () => {
    if (errEl) {
      errEl.textContent = "";
      errEl.classList.add("hidden");
    }
    if (okEl) okEl.classList.add("hidden");
    formEl.reset();
    showModal(modalEl);
  });

  formEl.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isApplicantLoggedIn()) return;

    const currentPw = document.getElementById("applicant-current-pw").value;
    const newPw = document.getElementById("applicant-new-pw").value;
    const confirmPw = document.getElementById("applicant-confirm-pw").value;

    if (errEl) {
      errEl.textContent = "";
      errEl.classList.add("hidden");
    }
    if (okEl) okEl.classList.add("hidden");

    if (newPw.length < 6) {
      if (errEl) {
        errEl.textContent = "New password must be at least 6 characters.";
        errEl.classList.remove("hidden");
      }
      return;
    }

    if (newPw !== confirmPw) {
      if (errEl) {
        errEl.textContent = "New passwords do not match.";
        errEl.classList.remove("hidden");
      }
      return;
    }

    if (typeof supabaseClient !== "undefined" && supabaseClient) {
      const { data: profile, error: fetchErr } = await supabaseClient
        .from("profiles")
        .select("password")
        .ilike("email", state.session.email)
        .maybeSingle();

      if (fetchErr || !profile || profile.password !== currentPw) {
        if (errEl) {
          errEl.textContent = "Current password is incorrect.";
          errEl.classList.remove("hidden");
        }
        return;
      }

      const { error: updErr } = await supabaseClient
        .from("profiles")
        .update({ password: newPw })
        .ilike("email", state.session.email);

      if (updErr) {
        if (errEl) {
          errEl.textContent = "Failed to update password: " + updErr.message;
          errEl.classList.remove("hidden");
        }
        return;
      }
    }

    if (okEl) okEl.classList.remove("hidden");
    formEl.reset();
  });
})();
(function fixDirectRoleLogin() {
  const form = document.getElementById("login-form");
  if (!form) return;

  form.addEventListener(
    "submit",
    async (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();

      const emailEl = document.getElementById("login-email");
      const pwEl = document.getElementById("login-password");
      const errEl = document.getElementById("login-error");

      const cleanEmail = (emailEl ? emailEl.value : "").trim().toLowerCase();
      const rawPw = pwEl ? pwEl.value : "";

      if (errEl) {
        errEl.classList.add("hidden");
      }

      if (!cleanEmail || !rawPw || typeof supabaseClient === "undefined" || !supabaseClient) {
        if (errEl) errEl.classList.remove("hidden");
        return;
      }

      const enc = new TextEncoder();
      const buf = await crypto.subtle.digest("SHA-256", enc.encode(rawPw));
      const hashedPw = Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      const { data: profile, error } = await supabaseClient
        .from("profiles")
        .select("*")
        .ilike("email", cleanEmail)
        .maybeSingle();

      if (error || !profile) {
        if (errEl) errEl.classList.remove("hidden");
        return;
      }

      const validPw = profile.password === hashedPw || profile.password === rawPw;
      if (!validPw) {
        if (errEl) errEl.classList.remove("hidden");
        return;
      }

      if (profile.password === rawPw && profile.password !== hashedPw) {
        await supabaseClient
          .from("profiles")
          .update({ password: hashedPw })
          .eq("id", profile.id);
      }

      const resolvedName = profile.full_name || profile.name || profile.email;
      const resolvedRole = (profile.role || "applicant").toLowerCase();

      state.session = {
        id: profile.id,
        name: resolvedName,
        email: profile.email,
        phone: profile.phone || "",
        role: resolvedRole
      };
      state.previewPublicInAdmin = false;

      if (typeof saveToStorage === "function" && typeof STORAGE_KEYS !== "undefined") {
        saveToStorage(STORAGE_KEYS.SESSION, state.session);
      }

      if (typeof hideModal === "function" && typeof loginModal !== "undefined") {
        hideModal(loginModal);
      } else {
        document.getElementById("login-modal")?.classList.add("hidden");
      }

      if (typeof refreshAllFromDB === "function") {
        await refreshAllFromDB();
      }
      if (typeof syncWorkspaceUI === "function") {
        syncWorkspaceUI();
      }
    },
    true
  );
})();
(function attachInstantLoginFix() {
  async function sha256Hex(str) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  async function performLogin() {
    const emailInput = document.getElementById("login-email");
    const pwInput = document.getElementById("login-password");
    const errBox = document.getElementById("login-error");

    const email = (emailInput ? emailInput.value : "").trim().toLowerCase();
    const password = pwInput ? pwInput.value : "";

    if (errBox) {
      errBox.textContent = "Invalid email or password. Please try again.";
      errBox.classList.add("hidden");
    }

    if (!email || !password) {
      if (errBox) errBox.classList.remove("hidden");
      return;
    }

    const client =
      typeof supabaseClient !== "undefined" && supabaseClient
        ? supabaseClient
        : window.supabase && typeof SUPABASE_URL !== "undefined" && typeof SUPABASE_ANON_KEY !== "undefined"
        ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
        : null;

    if (!client) {
      if (errBox) {
        errBox.textContent = "Database connection is not ready. Please refresh the page.";
        errBox.classList.remove("hidden");
      }
      return;
    }

    const hashed = await sha256Hex(password);
    const { data: profile, error } = await client
      .from("profiles")
      .select("*")
      .ilike("email", email)
      .maybeSingle();

    if (error || !profile) {
      if (errBox) errBox.classList.remove("hidden");
      return;
    }

    const matches = profile.password === hashed || profile.password === password;
    if (!matches) {
      if (errBox) errBox.classList.remove("hidden");
      return;
    }

    if (profile.password === password && profile.password !== hashed) {
      await client.from("profiles").update({ password: hashed }).eq("id", profile.id);
    }

    const sessionData = {
      id: profile.id,
      name: profile.full_name || profile.name || profile.email,
      email: profile.email,
      phone: profile.phone || "",
      role: (profile.role || "applicant").toLowerCase()
    };

    if (typeof state !== "undefined") {
      state.session = sessionData;
      state.previewPublicInAdmin = false;
    }

    try {
      const key = typeof STORAGE_KEYS !== "undefined" && STORAGE_KEYS.SESSION ? STORAGE_KEYS.SESSION : "bhu_portal_session_v4";
      localStorage.setItem(key, JSON.stringify(sessionData));
    } catch (_) {}

    const modal = document.getElementById("login-modal");
    if (modal) modal.classList.add("hidden");

    if (typeof refreshAllFromDB === "function") {
      await refreshAllFromDB();
    }
    if (typeof syncWorkspaceUI === "function") {
      syncWorkspaceUI();
    } else {
      const roleBadge = document.getElementById("role-badge");
      if (roleBadge) {
        roleBadge.textContent = sessionData.role === "admin" ? "HR / Admin Role" : "Applicant Role";
      }
      if (sessionData.role === "applicant") {
        document.getElementById("user-dashboard")?.classList.remove("hidden");
        const nameEl = document.getElementById("user-dash-name");
        if (nameEl) nameEl.textContent = sessionData.name;
      }
    }
  }

  document.addEventListener(
    "submit",
    (e) => {
      if (e.target && e.target.id === "login-form") {
        e.preventDefault();
        e.stopImmediatePropagation();
        performLogin();
      }
    },
    true
  );

  document.addEventListener(
    "click",
    (e) => {
      const btn = e.target.closest("#login-form button[type='submit']");
      if (btn) {
        e.preventDefault();
        e.stopImmediatePropagation();
        performLogin();
      }
    },
    true
  );
})();
(function attachApplicantSecurityFix() {
  async function hashSha256(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  function getDbClient() {
    if (typeof supabaseClient !== "undefined" && supabaseClient) return supabaseClient;
    if (window.supabase && typeof SUPABASE_URL !== "undefined" && typeof SUPABASE_ANON_KEY !== "undefined") {
      return window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }
    return null;
  }

  function getCurrentApplicantEmail() {
    if (typeof state !== "undefined" && state.session && state.session.email) {
      return state.session.email.trim().toLowerCase();
    }
    try {
      const keys = ["bhu_portal_session_v4", "bhu_session"];
      for (const k of keys) {
        const raw = localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.email) return String(parsed.email).trim().toLowerCase();
        }
      }
    } catch (_) {}
    return "";
  }

  document.addEventListener(
    "click",
    (e) => {
      const btn = e.target.closest("#open-applicant-security-btn");
      if (!btn) return;
      e.preventDefault();
      e.stopImmediatePropagation();

      const modal = document.getElementById("applicant-security-modal");
      const form = document.getElementById("applicant-security-form");
      const errEl = document.getElementById("applicant-sec-error");
      const okEl = document.getElementById("applicant-sec-success");

      if (errEl) {
        errEl.textContent = "";
        errEl.classList.add("hidden");
      }
      if (okEl) okEl.classList.add("hidden");
      if (form) form.reset();

      if (modal) {
        modal.classList.remove("hidden");
        modal.style.display = "grid";
      }
    },
    true
  );

  document.addEventListener(
    "submit",
    async (e) => {
      if (!e.target || e.target.id !== "applicant-security-form") return;
      e.preventDefault();
      e.stopImmediatePropagation();

      const errEl = document.getElementById("applicant-sec-error");
      const okEl = document.getElementById("applicant-sec-success");
      const currentPw = document.getElementById("applicant-current-password")?.value || "";
      const newPw = document.getElementById("applicant-new-password")?.value || "";
      const confirmPw = document.getElementById("applicant-confirm-password")?.value || "";

      if (errEl) {
        errEl.textContent = "";
        errEl.classList.add("hidden");
      }
      if (okEl) okEl.classList.add("hidden");

      if (newPw.length < 6) {
        if (errEl) {
          errEl.textContent = "New password must be at least 6 characters.";
          errEl.classList.remove("hidden");
        }
        return;
      }

      if (newPw !== confirmPw) {
        if (errEl) {
          errEl.textContent = "New passwords do not match.";
          errEl.classList.remove("hidden");
        }
        return;
      }

      const email = getCurrentApplicantEmail();
      const db = getDbClient();
      if (!email || !db) {
        if (errEl) {
          errEl.textContent = "Session or database connection not found.";
          errEl.classList.remove("hidden");
        }
        return;
      }

      const currentHash = await hashSha256(currentPw);
      const newHash = await hashSha256(newPw);

      const { data: profile, error } = await db
        .from("profiles")
        .select("id, password")
        .ilike("email", email)
        .maybeSingle();

      if (error || !profile || (profile.password !== currentHash && profile.password !== currentPw)) {
        if (errEl) {
          errEl.textContent = "Current password is incorrect.";
          errEl.classList.remove("hidden");
        }
        return;
      }

      const { error: updError } = await db
        .from("profiles")
        .update({ password: newHash })
        .eq("id", profile.id);

      if (updError) {
        if (errEl) {
          errEl.textContent = "Failed to update password: " + updError.message;
          errEl.classList.remove("hidden");
        }
        return;
      }

      if (okEl) okEl.classList.remove("hidden");
      e.target.reset();
    },
    true
  );
})();
(function ensureApplicantPasswordModalWorks() {
  function createModalIfMissing() {
    if (document.getElementById("applicant-security-modal")) return;

    const wrap = document.createElement("div");
    wrap.className = "modal-backdrop hidden";
    wrap.id = "applicant-security-modal";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-labelledby", "app-sec-title");

    wrap.innerHTML = `
      <div class="modal-card modal-sm">
        <div class="modal-header">
          <div>
            <span class="ref-tag">Applicant Account Security</span>
            <h2 id="app-sec-title">Change Password</h2>
          </div>
          <button type="button" class="modal-close" id="close-applicant-security-modal" aria-label="Close modal">&times;</button>
        </div>
        <form id="applicant-security-form" class="modal-body" autocomplete="off">
          <div class="form-group">
            <label for="applicant-current-password">Current Password *</label>
            <input type="password" id="applicant-current-password" required placeholder="Enter current password" />
          </div>
          <div class="form-group">
            <label for="applicant-new-password">New Password (min 6 chars) *</label>
            <input type="password" id="applicant-new-password" minlength="6" required placeholder="Enter new password" />
          </div>
          <div class="form-group">
            <label for="applicant-confirm-password">Confirm New Password *</label>
            <input type="password" id="applicant-confirm-password" minlength="6" required placeholder="Re-enter new password" />
          </div>
          <p class="error-text hidden" id="applicant-sec-error"></p>
          <p class="success-text hidden" id="applicant-sec-success">Password updated successfully.</p>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" id="cancel-applicant-security-modal">Close</button>
            <button type="submit" class="btn btn-primary">Update Password</button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(wrap);
  }

  async function sha256(plain) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(plain));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  function getClient() {
    if (typeof supabaseClient !== "undefined" && supabaseClient) return supabaseClient;
    if (window.supabase && typeof SUPABASE_URL !== "undefined" && typeof SUPABASE_ANON_KEY !== "undefined") {
      return window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }
    return null;
  }

  function getUserEmail() {
    if (typeof state !== "undefined" && state.session && state.session.email) {
      return String(state.session.email).trim().toLowerCase();
    }
    for (const key of ["bhu_portal_session_v4", "bhu_session"]) {
      try {
        const val = JSON.parse(localStorage.getItem(key) || "null");
        if (val && val.email) return String(val.email).trim().toLowerCase();
      } catch (_) {}
    }
    return "";
  }

  function openModal() {
    createModalIfMissing();
    const modal = document.getElementById("applicant-security-modal");
    const form = document.getElementById("applicant-security-form");
    const errEl = document.getElementById("applicant-sec-error");
    const okEl = document.getElementById("applicant-sec-success");

    if (errEl) {
      errEl.textContent = "";
      errEl.classList.add("hidden");
    }
    if (okEl) okEl.classList.add("hidden");
    if (form) form.reset();

    if (modal) {
      modal.classList.remove("hidden");
      modal.style.display = "grid";
      modal.style.zIndex = "9999";
    }
  }

  function closeModal() {
    const modal = document.getElementById("applicant-security-modal");
    if (modal) {
      modal.classList.add("hidden");
      modal.style.display = "none";
    }
  }

  document.addEventListener(
    "click",
    (e) => {
      if (e.target.closest("#open-applicant-security-btn")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        openModal();
        return;
      }

      if (
        e.target.closest("#close-applicant-security-modal") ||
        e.target.closest("#cancel-applicant-security-modal") ||
        e.target.closest("[data-close-modal='applicant-security-modal']")
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        closeModal();
      }
    },
    true
  );

  document.addEventListener(
    "submit",
    async (e) => {
      if (!e.target || e.target.id !== "applicant-security-form") return;
      e.preventDefault();
      e.stopImmediatePropagation();

      const errEl = document.getElementById("applicant-sec-error");
      const okEl = document.getElementById("applicant-sec-success");
      const curPw = document.getElementById("applicant-current-password")?.value || "";
      const newPw = document.getElementById("applicant-new-password")?.value || "";
      const confPw = document.getElementById("applicant-confirm-password")?.value || "";

      if (errEl) {
        errEl.textContent = "";
        errEl.classList.add("hidden");
      }
      if (okEl) okEl.classList.add("hidden");

      if (newPw.length < 6) {
        if (errEl) {
          errEl.textContent = "New password must be at least 6 characters.";
          errEl.classList.remove("hidden");
        }
        return;
      }

      if (newPw !== confPw) {
        if (errEl) {
          errEl.textContent = "New passwords do not match.";
          errEl.classList.remove("hidden");
        }
        return;
      }

      const email = getUserEmail();
      const db = getClient();
      if (!email || !db) {
        if (errEl) {
          errEl.textContent = "Session or database connection is missing.";
          errEl.classList.remove("hidden");
        }
        return;
      }

      const curHash = await sha256(curPw);
      const newHash = await sha256(newPw);

      const { data: row, error } = await db
        .from("profiles")
        .select("id, password")
        .ilike("email", email)
        .maybeSingle();

      if (error || !row || (row.password !== curHash && row.password !== curPw)) {
        if (errEl) {
          errEl.textContent = "Current password is incorrect.";
          errEl.classList.remove("hidden");
        }
        return;
      }

      const { error: updErr } = await db
        .from("profiles")
        .update({ password: newHash })
        .eq("id", row.id);

      if (updErr) {
        if (errEl) {
          errEl.textContent = "Failed to update password: " + updErr.message;
          errEl.classList.remove("hidden");
        }
        return;
      }

      if (okEl) okEl.classList.remove("hidden");
      e.target.reset();
    },
    true
  );
})();
(function attachAllPortalEnhancements() {
  const ENH_KEYS = {
    PROFILE_PREF: "bhu_applicant_profile_pref_v1",
    SAVED_FALLBACK: "bhu_saved_jobs_fallback_v1"
  };

  const EXTRA_I18N = {
    en: {
      portalSubtitle: "Official Job Vacancy & Recruitment Portal",
      navVacancies: "Vacancies",
      navGuidelines: "Guidelines",
      heroBadge: "Merit-Based • Transparent • Equal Opportunity",
      heroTitle: "Build Your Academic & Administrative Career at Bule Hora University",
      heroDesc: "Explore open faculty, research, clinical, and administrative positions across Bule Hora University campuses. Create an applicant account to apply and monitor your recruitment progress.",
      browseBtn: "Browse Open Positions",
      snapshotTitle: "Current Recruitment Snapshot",
      activeLabel: "Active",
      statOpen: "Open Positions",
      statAcademic: "Academic Roles",
      statAdmin: "Non-Academic Roles",
      statApps: "Applications Sent",
      vacanciesHeading: "Open Job Vacancies",
      vacanciesSub: "Filter openings by keyword, category, campus, or closing status.",
      resetFilters: "Reset Filters",
      guidelinesHeading: "Recruitment & Application Guidelines",
      guidelinesSub: "Standard procedures for prospective applicants to Bule Hora University."
    },
    om: {
      portalSubtitle: "Poortala Qacarrii fi Ba'ii Hojii Yuunivarsiitii Bulee Horaa",
      navVacancies: "Hojiiwwan Banaa",
      navGuidelines: "Qajeelfama",
      heroBadge: "Dorgommii Ga'umsaan • Ifa • Carraa Walqixa",
      heroTitle: "Hojii Barnootaa fi Bulchiinsaa Yuunivarsiitii Bulee Horaa Keessatti Ijaarradhaa",
      heroDesc: "Gita hojii barsiisummaa, qorannoo, yaalaa fi bulchiinsaa mooraawwan Yuunivarsiitii Bulee Horaa keessatti banaman sakatta'aa. Herrega uummachuun iyyadhaa fi haala iyyata keessanii hordofaa.",
      browseBtn: "Hojiiwwan Banaa Ilaali",
      snapshotTitle: "Cuunfaa Qacarrii Ammaa",
      activeLabel: "Si'aawa",
      statOpen: "Gita Hojii Banaa",
      statAcademic: "Gahee Barnootaa",
      statAdmin: "Gahee Bulchiinsaa",
      statApps: "Iyyattoota Ergamani",
      vacanciesHeading: "Hojiiwwan Banaa Jiran",
      vacanciesSub: "Jecha ijoo, gosa, mooraa ykn haala cufamuutiin calalaa.",
      resetFilters: "Calallii Deebisi",
      guidelinesHeading: "Qajeelfama Iyyannoo fi Qacarrii",
      guidelinesSub: "Tartiiba idilee kaadhimamtoota Yuunivarsiitii Bulee Horaa."
    },
    am: {
      portalSubtitle: "የቡሌ ሆራ ዩኒቨርሲቲ ኦፊሴላዊ የስራ ማስታወቂያ እና ቅጥር ፖርታል",
      navVacancies: "ክፍት የስራ ቦታዎች",
      navGuidelines: "መመሪያዎች",
      heroBadge: "በብቃት ላይ የተመሰረተ • ግልጽ • እኩል እድል",
      heroTitle: "በቡሌ ሆራ ዩኒቨርሲቲ የትምህርት እና የአስተዳደር ስራዎን ይገንቡ",
      heroDesc: "በቡሌ ሆራ ዩኒቨርሲቲ ካምፓሶች ያሉ ክፍት የመምህርነት፣ የምርምር፣ የህክምና እና የአስተዳደር የስራ ቦታዎችን ይመልከቱ። አካውንት በመፍጠር ያመልክቱ እና ሁኔታውን ይከታተሉ።",
      browseBtn: "ክፍት የስራ ቦታዎችን ይመልከቱ",
      snapshotTitle: "የወቅቱ የቅጥር አጠቃላይ እይታ",
      activeLabel: "ንቁ",
      statOpen: "ክፍት የስራ ቦታዎች",
      statAcademic: "የትምህርት ዘርፍ",
      statAdmin: "አስተዳደራዊ ዘርፍ",
      statApps: "የተላኩ ማመልከቻዎች",
      vacanciesHeading: "ክፍት የስራ ማስታወቂያዎች",
      vacanciesSub: "በቃላት፣ በዘርፍ፣ በካምፓስ ወይም በሁኔታ ያጣሩ።",
      resetFilters: "ማጣሪያ ዳግም አስጀምር",
      guidelinesHeading: "የቅጥር እና የማመልከቻ መመሪያዎች",
      guidelinesSub: "ለቡሌ ሆራ ዩኒቨርሲቲ አመልካቾች መደበኛ የአሰራር ቅደም ተከተል።"
    }
  };

  function db() {
    if (typeof supabaseClient !== "undefined" && supabaseClient) return supabaseClient;
    if (window.supabase && typeof SUPABASE_URL !== "undefined" && typeof SUPABASE_ANON_KEY !== "undefined") {
      return window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }
    return null;
  }

  async function sha256(plain) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(plain));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  function currentEmail() {
    if (typeof state !== "undefined" && state.session && state.session.email) {
      return String(state.session.email).trim().toLowerCase();
    }
    try {
      const s = JSON.parse(localStorage.getItem("bhu_portal_session_v4") || "null");
      if (s && s.email) return String(s.email).trim().toLowerCase();
    } catch (_) {}
    return "";
  }

  // 1. Full EN / OM / AM language support
  function applyEnhancedLanguage(lang) {
    const chosen = EXTRA_I18N[lang] ? lang : "en";
    const dict = EXTRA_I18N[chosen];
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (dict[k]) el.textContent = dict[k];
    });
    document.querySelectorAll(".lang-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.lang === chosen);
    });
    try {
      localStorage.setItem("bhu_portal_lang_v4", chosen);
    } catch (_) {}
  }

  document.addEventListener("click", (e) => {
    const langBtn = e.target.closest(".lang-btn");
    if (langBtn && langBtn.dataset.lang) {
      applyEnhancedLanguage(langBtn.dataset.lang);
    }
  });

  // 2. Saved Jobs Sync with Supabase saved_jobs + fallback
  async function syncSavedJob(jobId) {
    const email = currentEmail();
    const client = db();
    let localSaved = [];
    try {
      localSaved = JSON.parse(localStorage.getItem(ENH_KEYS.SAVED_FALLBACK) || "[]");
    } catch (_) {}

    const exists = localSaved.includes(jobId);
    if (exists) {
      localSaved = localSaved.filter((id) => id !== jobId);
    } else {
      localSaved.push(jobId);
    }
    try {
      localStorage.setItem(ENH_KEYS.SAVED_FALLBACK, JSON.stringify(localSaved));
    } catch (_) {}

    if (typeof state !== "undefined") {
      state.savedJobIds = localSaved;
      if (typeof renderVacancies === "function") renderVacancies();
    }

    if (client && email) {
      if (exists) {
        await client.from("saved_jobs").delete().eq("user_email", email).eq("job_id", jobId);
      } else {
        await client.from("saved_jobs").insert([{ user_email: email, job_id: jobId }]);
      }
    }
  }

  document.addEventListener("click", (e) => {
    const saveBtn = e.target.closest("[data-save-job], .save-job-btn");
    if (saveBtn) {
      const jobId = saveBtn.dataset.saveJob || saveBtn.dataset.jobId;
      if (jobId) {
        syncSavedJob(jobId);
      }
    }
  });

  // 3. Applicant Profile Auto-Fill Modal & Pre-fill on Apply
  function getSavedProfilePref() {
    try {
      return JSON.parse(localStorage.getItem(ENH_KEYS.PROFILE_PREF) || "{}");
    } catch (_) {
      return {};
    }
  }

  function ensureProfilePrefModal() {
    if (document.getElementById("applicant-pref-modal")) return;
    const modal = document.createElement("div");
    modal.className = "modal-backdrop hidden";
    modal.id = "applicant-pref-modal";
    modal.innerHTML = `
      <div class="modal-card modal-sm">
        <div class="modal-header">
          <div>
            <span class="ref-tag">Applicant Profile</span>
            <h2>Saved Auto-Fill Details</h2>
          </div>
          <button type="button" class="modal-close" id="close-pref-modal">&times;</button>
        </div>
        <form id="applicant-pref-form" class="modal-body">
          <div class="form-group">
            <label for="pref-qualification">Highest Qualification</label>
            <input type="text" id="pref-qualification" placeholder="e.g., MSc in Computer Science" />
          </div>
          <div class="form-group">
            <label for="pref-experience">Years of Experience</label>
            <input type="number" id="pref-experience" min="0" max="50" value="0" />
          </div>
          <div class="form-group">
            <label for="pref-cgpa">CGPA / Score</label>
            <input type="text" id="pref-cgpa" placeholder="e.g., 3.70 / 4.00" />
          </div>
          <div class="form-group">
            <label for="pref-portfolio">CV / Portfolio / LinkedIn URL</label>
            <input type="url" id="pref-portfolio" placeholder="https://..." />
          </div>
          <p class="success-text hidden" id="pref-saved-msg">Auto-fill preferences saved.</p>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" id="cancel-pref-modal">Close</button>
            <button type="submit" class="btn btn-primary">Save Preferences</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(modal);
  }

  function applyPrefToApplicationForm() {
    const pref = getSavedProfilePref();
    if (!pref) return;
    const qEl = document.getElementById("applicant-qualification");
    const eEl = document.getElementById("applicant-experience");
    const cEl = document.getElementById("applicant-cgpa");
    const pEl = document.getElementById("applicant-portfolio");
    if (qEl && !qEl.value && pref.qualification) qEl.value = pref.qualification;
    if (eEl && (!eEl.value || eEl.value === "0") && pref.experience != null) eEl.value = pref.experience;
    if (cEl && !cEl.value && pref.cgpa) cEl.value = pref.cgpa;
    if (pEl && !pEl.value && pref.portfolio) pEl.value = pref.portfolio;
  }

  // 4. Forgot Password Reset Modal
  function ensureForgotPasswordModal() {
    if (document.getElementById("forgot-pw-modal")) return;
    const modal = document.createElement("div");
    modal.className = "modal-backdrop hidden";
    modal.id = "forgot-pw-modal";
    modal.innerHTML = `
      <div class="modal-card modal-sm">
        <div class="modal-header">
          <div>
            <span class="ref-tag">Account Recovery</span>
            <h2>Reset Password</h2>
          </div>
          <button type="button" class="modal-close" id="close-forgot-modal">&times;</button>
        </div>
        <form id="forgot-pw-form" class="modal-body" autocomplete="off">
          <div class="form-group">
            <label for="fp-email">Registered Email *</label>
            <input type="email" id="fp-email" required placeholder="Enter your email" />
          </div>
          <div class="form-group">
            <label for="fp-phone">Registered Phone Number *</label>
            <input type="tel" id="fp-phone" required placeholder="Enter phone on your profile" />
          </div>
          <div class="form-group">
            <label for="fp-new-pw">New Password (min 6 chars) *</label>
            <input type="password" id="fp-new-pw" minlength="6" required placeholder="New password" />
          </div>
          <p class="error-text hidden" id="fp-error"></p>
          <p class="success-text hidden" id="fp-success">Password reset successfully. You can now Sign In.</p>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" id="cancel-forgot-modal">Close</button>
            <button type="submit" class="btn btn-primary">Reset Password</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(modal);
  }

  // 5. Duplicate Application Prevention & Printable Receipt
  function ensurePrintReceiptButton() {
    const receiptBox = document.getElementById("apply-receipt");
    if (!receiptBox || document.getElementById("enh-print-btn")) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "enh-print-btn";
    btn.className = "btn btn-outline btn-sm";
    btn.textContent = "Print / Save PDF Receipt";
    btn.style.marginTop = "10px";
    btn.addEventListener("click", () => window.print());
    receiptBox.querySelector(".receipt-box")?.appendChild(btn);
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest("#open-profile-autofill-btn")) {
      e.preventDefault();
      ensureProfilePrefModal();
      const pref = getSavedProfilePref();
      document.getElementById("pref-qualification").value = pref.qualification || "";
      document.getElementById("pref-experience").value = pref.experience || 0;
      document.getElementById("pref-cgpa").value = pref.cgpa || "";
      document.getElementById("pref-portfolio").value = pref.portfolio || "";
      document.getElementById("pref-saved-msg")?.classList.add("hidden");
      const m = document.getElementById("applicant-pref-modal");
      m.classList.remove("hidden");
      m.style.display = "grid";
      return;
    }

    if (e.target.closest("#close-pref-modal") || e.target.closest("#cancel-pref-modal")) {
      const m = document.getElementById("applicant-pref-modal");
      if (m) {
        m.classList.add("hidden");
        m.style.display = "none";
      }
      return;
    }

    if (e.target.closest("#open-forgot-pw-btn") || e.target.closest("#login-forgot-pw-btn")) {
      e.preventDefault();
      document.getElementById("login-modal")?.classList.add("hidden");
      ensureForgotPasswordModal();
      document.getElementById("forgot-pw-form")?.reset();
      document.getElementById("fp-error")?.classList.add("hidden");
      document.getElementById("fp-success")?.classList.add("hidden");
      const m = document.getElementById("forgot-pw-modal");
      m.classList.remove("hidden");
      m.style.display = "grid";
      return;
    }

    if (e.target.closest("#close-forgot-modal") || e.target.closest("#cancel-forgot-modal")) {
      const m = document.getElementById("forgot-pw-modal");
      if (m) {
        m.classList.add("hidden");
        m.style.display = "none";
      }
      return;
    }

    if (e.target.closest("[data-apply-job], .apply-job-btn")) {
      setTimeout(applyPrefToApplicationForm, 60);
    }
  });

  document.addEventListener("submit", async (e) => {
    if (e.target && e.target.id === "applicant-pref-form") {
      e.preventDefault();
      const data = {
        qualification: document.getElementById("pref-qualification")?.value.trim() || "",
        experience: Number(document.getElementById("pref-experience")?.value || 0),
        cgpa: document.getElementById("pref-cgpa")?.value.trim() || "",
        portfolio: document.getElementById("pref-portfolio")?.value.trim() || ""
      };
      localStorage.setItem(ENH_KEYS.PROFILE_PREF, JSON.stringify(data));
      document.getElementById("pref-saved-msg")?.classList.remove("hidden");
      return;
    }

    if (e.target && e.target.id === "forgot-pw-form") {
      e.preventDefault();
      const errEl = document.getElementById("fp-error");
      const okEl = document.getElementById("fp-success");
      errEl?.classList.add("hidden");
      okEl?.classList.add("hidden");

      const email = (document.getElementById("fp-email")?.value || "").trim().toLowerCase();
      const phone = (document.getElementById("fp-phone")?.value || "").trim();
      const newPw = document.getElementById("fp-new-pw")?.value || "";
      const client = db();

      if (!client) {
        if (errEl) {
          errEl.textContent = "Database connection unavailable.";
          errEl.classList.remove("hidden");
        }
        return;
      }

      const { data: profile, error } = await client
        .from("profiles")
        .select("id, phone")
        .ilike("email", email)
        .maybeSingle();

      const normPhone = (p) => String(p || "").replace(/\s+/g, "");
      if (error || !profile || normPhone(profile.phone) !== normPhone(phone)) {
        if (errEl) {
          errEl.textContent = "Email and phone number do not match any account.";
          errEl.classList.remove("hidden");
        }
        return;
      }

      const hashed = await sha256(newPw);
      const { error: updErr } = await client.from("profiles").update({ password: hashed }).eq("id", profile.id);
      if (updErr) {
        if (errEl) {
          errEl.textContent = "Reset failed: " + updErr.message;
          errEl.classList.remove("hidden");
        }
        return;
      }

      okEl?.classList.remove("hidden");
      e.target.reset();
      return;
    }

    if (e.target && e.target.id === "application-form") {
      const jobId = document.getElementById("apply-job-id")?.value || "";
      const appEmail = (document.getElementById("applicant-email")?.value || "").trim().toLowerCase();
      if (typeof state !== "undefined" && Array.isArray(state.applications) && jobId && appEmail) {
        const dup = state.applications.some(
          (a) => String(a.jobId || a.job_id) === String(jobId) && String(a.email || "").toLowerCase() === appEmail
        );
        if (dup) {
          e.preventDefault();
          e.stopImmediatePropagation();
          alert("You have already submitted an application for this position with this email.");
          return;
        }
      }
      setTimeout(ensurePrintReceiptButton, 150);
    }
  }, true);

  // Initialize saved language on load
  try {
    const savedLang = localStorage.getItem("bhu_portal_lang_v4") || "en";
    applyEnhancedLanguage(savedLang);
    ensurePrintReceiptButton();
  } catch (_) {}
})();
(function fixForgotPasswordClick() {
  async function sha256Hex(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  function resolveClient() {
    if (typeof supabaseClient !== "undefined" && supabaseClient) return supabaseClient;
    if (window.supabase && typeof SUPABASE_URL !== "undefined" && typeof SUPABASE_ANON_KEY !== "undefined") {
      return window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }
    return null;
  }

  function buildResetModal() {
    if (document.getElementById("forgot-pw-modal")) return;

    const modal = document.createElement("div");
    modal.className = "modal-backdrop hidden";
    modal.id = "forgot-pw-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");

    modal.innerHTML = `
      <div class="modal-card modal-sm">
        <div class="modal-header">
          <div>
            <span class="ref-tag">Account Recovery</span>
            <h2>Reset Password</h2>
          </div>
          <button type="button" class="modal-close" id="fp-x-close" aria-label="Close modal">&times;</button>
        </div>
        <form id="forgot-pw-form" class="modal-body" autocomplete="off">
          <div class="form-group">
            <label for="fp-email">Registered Email *</label>
            <input type="email" id="fp-email" required placeholder="Enter your email" />
          </div>
          <div class="form-group">
            <label for="fp-phone">Registered Phone Number *</label>
            <input type="tel" id="fp-phone" required placeholder="Enter phone on your profile" />
          </div>
          <div class="form-group">
            <label for="fp-new-pw">New Password (min 6 chars) *</label>
            <input type="password" id="fp-new-pw" minlength="6" required placeholder="New password" />
          </div>
          <p class="error-text hidden" id="fp-error"></p>
          <p class="success-text hidden" id="fp-success">Password reset successfully. You can now Sign In.</p>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" id="fp-btn-close">Close</button>
            <button type="submit" class="btn btn-primary">Reset Password</button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(modal);
  }

  function showResetModal() {
    buildResetModal();
    const loginModal = document.getElementById("login-modal");
    if (loginModal) {
      loginModal.classList.add("hidden");
      loginModal.style.display = "none";
    }

    const form = document.getElementById("forgot-pw-form");
    const errEl = document.getElementById("fp-error");
    const okEl = document.getElementById("fp-success");
    if (form) form.reset();
    if (errEl) {
      errEl.textContent = "";
      errEl.classList.add("hidden");
    }
    if (okEl) okEl.classList.add("hidden");

    const modal = document.getElementById("forgot-pw-modal");
    if (modal) {
      modal.classList.remove("hidden");
      modal.style.display = "grid";
      modal.style.zIndex = "9999";
    }
  }

  function hideResetModal() {
    const modal = document.getElementById("forgot-pw-modal");
    if (modal) {
      modal.classList.add("hidden");
      modal.style.display = "none";
    }
  }

  document.addEventListener(
    "click",
    (e) => {
      if (e.target.closest("#login-forgot-pw-btn") || e.target.closest("#open-forgot-pw-btn")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        showResetModal();
        return;
      }

      if (e.target.closest("#fp-x-close") || e.target.closest("#fp-btn-close")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        hideResetModal();
      }
    },
    true
  );

  document.addEventListener(
    "submit",
    async (e) => {
      if (!e.target || e.target.id !== "forgot-pw-form") return;
      e.preventDefault();
      e.stopImmediatePropagation();

      const errEl = document.getElementById("fp-error");
      const okEl = document.getElementById("fp-success");
      if (errEl) {
        errEl.textContent = "";
        errEl.classList.add("hidden");
      }
      if (okEl) okEl.classList.add("hidden");

      const email = (document.getElementById("fp-email")?.value || "").trim().toLowerCase();
      const phone = (document.getElementById("fp-phone")?.value || "").trim();
      const newPw = document.getElementById("fp-new-pw")?.value || "";
      const client = resolveClient();

      if (!client) {
        if (errEl) {
          errEl.textContent = "Database connection is not ready.";
          errEl.classList.remove("hidden");
        }
        return;
      }

      const { data: profile, error } = await client
        .from("profiles")
        .select("id, phone")
        .ilike("email", email)
        .maybeSingle();

      const normalizePhone = (v) => String(v || "").replace(/\s+/g, "");
      if (error || !profile || normalizePhone(profile.phone) !== normalizePhone(phone)) {
        if (errEl) {
          errEl.textContent = "Email and phone number do not match any account.";
          errEl.classList.remove("hidden");
        }
        return;
      }

      const hashedPw = await sha256Hex(newPw);
      const { error: updErr } = await client
        .from("profiles")
        .update({ password: hashedPw })
        .eq("id", profile.id);

      if (updErr) {
        if (errEl) {
          errEl.textContent = "Failed to reset password: " + updErr.message;
          errEl.classList.remove("hidden");
        }
        return;
      }

      if (okEl) okEl.classList.remove("hidden");
      e.target.reset();
    },
    true
  );
})();
(function attachProfessionalRequirements() {
  const AUDIT_KEY = "bhu_hr_audit_log_v1";
  const EVAL_KEY = "bhu_hr_evaluations_v1";

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function logAudit(action, detail) {
    const logs = loadJson(AUDIT_KEY, []);
    const actor =
      typeof state !== "undefined" && state.session && state.session.email
        ? state.session.email
        : "admin@bhu.edu.et";
    logs.unshift({
      id: "AUD-" + Date.now(),
      actor,
      action,
      detail,
      at: new Date().toLocaleString()
    });
    saveJson(AUDIT_KEY, logs.slice(0, 100));
  }

  function getEvaluations() {
    return loadJson(EVAL_KEY, {});
  }

  function saveEvaluation(trackingId, score, note) {
    const map = getEvaluations();
    map[trackingId] = {
      score: score === "" ? "" : Number(score),
      note: String(note || "").trim(),
      updatedAt: new Date().toISOString().slice(0, 10)
    };
    saveJson(EVAL_KEY, map);
  }

  function isVacancyClosedOrExpired(job) {
    if (!job) return false;
    if (String(job.status || "").toLowerCase() === "closed") return true;
    if (job.deadline) {
      const today = new Date().toISOString().slice(0, 10);
      if (String(job.deadline) < today) return true;
    }
    return false;
  }

  function ensureHrEvalModal() {
    if (document.getElementById("hr-eval-modal")) return;
    const modal = document.createElement("div");
    modal.className = "modal-backdrop hidden";
    modal.id = "hr-eval-modal";
    modal.innerHTML = `
      <div class="modal-card modal-sm">
        <div class="modal-header">
          <div>
            <span class="ref-tag">HR Evaluation &amp; Remark</span>
            <h2 id="hr-eval-title">Evaluate Applicant</h2>
          </div>
          <button type="button" class="modal-close" id="close-hr-eval-modal">&times;</button>
        </div>
        <form id="hr-eval-form" class="modal-body">
          <input type="hidden" id="hr-eval-tracking-id" />
          <div class="form-group">
            <label for="hr-eval-score">Evaluation Score (0 - 100)</label>
            <input type="number" id="hr-eval-score" min="0" max="100" step="0.5" placeholder="e.g., 85" />
          </div>
          <div class="form-group">
            <label for="hr-eval-note">HR Note / Exam or Interview Instruction</label>
            <textarea id="hr-eval-note" rows="3" placeholder="e.g., Shortlisted for written exam on Monday at 2:30 LT..."></textarea>
          </div>
          <p class="success-text hidden" id="hr-eval-saved">Evaluation saved.</p>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" id="cancel-hr-eval-modal">Close</button>
            <button type="submit" class="btn btn-primary">Save Evaluation</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(modal);
  }

  function injectEvalButtonsIntoAdminTable() {
    const tbody = document.getElementById("admin-apps-tbody");
    if (!tbody) return;
    const evals = getEvaluations();

    tbody.querySelectorAll("tr").forEach((tr) => {
      const cells = tr.querySelectorAll("td");
      if (cells.length < 7) return;
      const trackingId = (cells[0].textContent || "").trim();
      if (!trackingId || !trackingId.startsWith("BHU-")) return;

      const ev = evals[trackingId];
      if (ev && (ev.score !== "" || ev.note)) {
        const statusCell = cells[5];
        if (statusCell && !statusCell.querySelector(".enh-eval-badge")) {
          const info = document.createElement("div");
          info.className = "enh-eval-badge";
          info.style.cssText = "margin-top:4px; font-size:0.78rem; color:var(--ink-muted);";
          const parts = [];
          if (ev.score !== "" && ev.score != null) parts.push("Score: " + ev.score + "/100");
          if (ev.note) parts.push("Note: " + ev.note);
          info.textContent = parts.join(" • ");
          statusCell.appendChild(info);
        }
      }

      const actionGroup = cells[6].querySelector(".action-group");
      if (actionGroup && !actionGroup.querySelector(".enh-eval-btn")) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-outline btn-sm enh-eval-btn";
        btn.textContent = "Score & Note";
        btn.dataset.evalTracking = trackingId;
        actionGroup.appendChild(btn);
      }
    });
  }

  function injectNotesIntoApplicantTable() {
    const tbody = document.getElementById("user-apps-tbody");
    if (!tbody) return;
    const evals = getEvaluations();

    tbody.querySelectorAll("tr").forEach((tr) => {
      const cells = tr.querySelectorAll("td");
      if (cells.length < 5) return;
      const trackingId = (cells[0].textContent || "").trim();
      const ev = evals[trackingId];
      if (!ev || (!ev.note && (ev.score === "" || ev.score == null))) return;

      const statusCell = cells[4];
      if (statusCell && !statusCell.querySelector(".enh-app-note")) {
        const div = document.createElement("div");
        div.className = "enh-app-note";
        div.style.cssText = "margin-top:4px; font-size:0.78rem; color:var(--primary);";
        const bits = [];
        if (ev.score !== "" && ev.score != null) bits.push("Score: " + ev.score + "/100");
        if (ev.note) bits.push(ev.note);
        div.textContent = bits.join(" • ");
        statusCell.appendChild(div);
      }
    });
  }

  document.addEventListener("click", (e) => {
    const applyTrigger = e.target.closest("[onclick*='openApplyModal'], .apply-job-btn");
    if (applyTrigger && typeof state !== "undefined" && Array.isArray(state.vacancies)) {
      const rawAttr = applyTrigger.getAttribute("onclick") || "";
      const match = rawAttr.match(/openApplyModal\(['"]([^'"]+)['"]\)/);
      const jobId = match ? match[1] : applyTrigger.dataset.jobId;
      const job = state.vacancies.find((j) => String(j.id) === String(jobId));
      if (job && isVacancyClosedOrExpired(job)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        alert("This vacancy is closed or its application deadline has passed.");
        return;
      }
    }

    const evalBtn = e.target.closest(".enh-eval-btn");
    if (evalBtn) {
      e.preventDefault();
      e.stopImmediatePropagation();
      ensureHrEvalModal();
      const tId = evalBtn.dataset.evalTracking || "";
      const existing = getEvaluations()[tId] || {};
      document.getElementById("hr-eval-tracking-id").value = tId;
      document.getElementById("hr-eval-score").value = existing.score ?? "";
      document.getElementById("hr-eval-note").value = existing.note || "";
      document.getElementById("hr-eval-saved")?.classList.add("hidden");
      const m = document.getElementById("hr-eval-modal");
      m.classList.remove("hidden");
      m.style.display = "grid";
      return;
    }

    if (e.target.closest("#close-hr-eval-modal") || e.target.closest("#cancel-hr-eval-modal")) {
      const m = document.getElementById("hr-eval-modal");
      if (m) {
        m.classList.add("hidden");
        m.style.display = "none";
      }
    }
  }, true);

  document.addEventListener("submit", (e) => {
    if (e.target && e.target.id === "application-form") {
      const fileInput = document.getElementById("applicant-cv") || document.getElementById("applicant-cv-file");
      const file = fileInput && fileInput.files && fileInput.files[0];
      if (file) {
        const allowed = /\.(pdf|doc|docx)$/i.test(file.name);
        const maxBytes = 5 * 1024 * 1024;
        if (!allowed) {
          e.preventDefault();
          e.stopImmediatePropagation();
          alert("Only PDF, DOC, and DOCX files are allowed for CV upload.");
          return;
        }
        if (file.size > maxBytes) {
          e.preventDefault();
          e.stopImmediatePropagation();
          alert("CV file size must not exceed 5 MB.");
          return;
        }
      }
      logAudit("APPLICATION_SUBMITTED", "Applicant submitted form for job ID: " + (document.getElementById("apply-job-id")?.value || ""));
      return;
    }

    if (e.target && e.target.id === "hr-eval-form") {
      e.preventDefault();
      e.stopImmediatePropagation();
      const tId = document.getElementById("hr-eval-tracking-id")?.value || "";
      const score = document.getElementById("hr-eval-score")?.value ?? "";
      const note = document.getElementById("hr-eval-note")?.value || "";
      saveEvaluation(tId, score, note);
      logAudit("APPLICANT_EVALUATED", "Tracking ID " + tId + " scored " + (score || "N/A"));
      document.getElementById("hr-eval-saved")?.classList.remove("hidden");
      injectEvalButtonsIntoAdminTable();
      injectNotesIntoApplicantTable();
    }
  }, true);

  document.addEventListener("change", (e) => {
    if (e.target && e.target.classList.contains("status-select")) {
      logAudit("STATUS_UPDATED", "Changed status to " + e.target.value);
      setTimeout(injectEvalButtonsIntoAdminTable, 120);
    }
  });

  setInterval(() => {
    injectEvalButtonsIntoAdminTable();
    injectNotesIntoApplicantTable();
  }, 800);
})();
(function ensureScoreNoteButtonVisible() {
  function addScoreNoteToRows() {
    const tbody = document.getElementById("admin-apps-tbody");
    if (!tbody) return;

    tbody.querySelectorAll("tr").forEach((tr) => {
      const cells = tr.querySelectorAll("td");
      if (cells.length < 7) return;

      const trackingText = (cells[0].textContent || "").trim();
      const match = trackingText.match(/BHU-[A-Z0-9-]+/i);
      const trackingId = match ? match[0] : trackingText;
      if (!trackingId) return;

      const actionCell = cells[6];
      let group = actionCell.querySelector(".action-group");
      if (!group) {
        group = document.createElement("div");
        group.className = "action-group";
        actionCell.appendChild(group);
      }

      if (!group.querySelector(".enh-eval-btn")) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-outline btn-sm enh-eval-btn";
        btn.textContent = "Score & Note";
        btn.dataset.evalTracking = trackingId;
        group.appendChild(btn);
      }
    });
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".enh-eval-btn");
    if (!btn) return;

    e.preventDefault();
    e.stopImmediatePropagation();

    const tId = btn.dataset.evalTracking || "";
    let existing = {};
    try {
      const all = JSON.parse(localStorage.getItem("bhu_hr_evaluations_v1") || "{}");
      existing = all[tId] || {};
    } catch (_) {}

    let modal = document.getElementById("hr-eval-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.className = "modal-backdrop";
      modal.id = "hr-eval-modal";
      modal.innerHTML = `
        <div class="modal-card modal-sm">
          <div class="modal-header">
            <div>
              <span class="ref-tag">HR Evaluation &amp; Remark</span>
              <h2>Evaluate Applicant (${tId})</h2>
            </div>
            <button type="button" class="modal-close" id="close-hr-eval-modal-x">&times;</button>
          </div>
          <form id="hr-eval-form-live" class="modal-body">
            <input type="hidden" id="live-eval-tid" value="${tId}" />
            <div class="form-group">
              <label for="live-eval-score">Evaluation Score (0 - 100)</label>
              <input type="number" id="live-eval-score" min="0" max="100" step="0.5" placeholder="e.g., 88" />
            </div>
            <div class="form-group">
              <label for="live-eval-note">HR Note / Exam or Interview Instruction</label>
              <textarea id="live-eval-note" rows="3" placeholder="e.g., Shortlisted for written exam on Monday at 2:30 LT..."></textarea>
            </div>
            <p class="success-text hidden" id="live-eval-saved">Score &amp; Note saved successfully.</p>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline" id="close-hr-eval-modal-btn">Close</button>
              <button type="submit" class="btn btn-primary">Save</button>
            </div>
          </form>
        </div>
      `;
      document.body.appendChild(modal);
    }

    const heading = modal.querySelector(".modal-header h2");
    if (heading) heading.textContent = "Evaluate Applicant (" + tId + ")";
    const tidInput = document.getElementById("live-eval-tid");
    const scoreInput = document.getElementById("live-eval-score");
    const noteInput = document.getElementById("live-eval-note");
    const savedMsg = document.getElementById("live-eval-saved");
    if (tidInput) tidInput.value = tId;
    if (scoreInput) scoreInput.value = existing.score ?? "";
    if (noteInput) noteInput.value = existing.note || "";
    if (savedMsg) savedMsg.classList.add("hidden");

    modal.classList.remove("hidden");
    modal.style.display = "grid";
    modal.style.zIndex = "9999";
  }, true);

  document.addEventListener("click", (e) => {
    if (e.target.closest("#close-hr-eval-modal-x") || e.target.closest("#close-hr-eval-modal-btn")) {
      const m = document.getElementById("hr-eval-modal");
      if (m) {
        m.classList.add("hidden");
        m.style.display = "none";
      }
    }
  }, true);

  document.addEventListener("submit", (e) => {
    if (!e.target || e.target.id !== "hr-eval-form-live") return;
    e.preventDefault();
    e.stopImmediatePropagation();

    const tId = document.getElementById("live-eval-tid")?.value || "";
    const scoreVal = document.getElementById("live-eval-score")?.value ?? "";
    const noteVal = (document.getElementById("live-eval-note")?.value || "").trim();

    let all = {};
    try {
      all = JSON.parse(localStorage.getItem("bhu_hr_evaluations_v1") || "{}");
    } catch (_) {}

    all[tId] = {
      score: scoreVal === "" ? "" : Number(scoreVal),
      note: noteVal,
      updatedAt: new Date().toISOString().slice(0, 10)
    };

    try {
      localStorage.setItem("bhu_hr_evaluations_v1", JSON.stringify(all));
    } catch (_) {}

    document.getElementById("live-eval-saved")?.classList.remove("hidden");
  }, true);

  setInterval(addScoreNoteToRows, 500);
})();
(function setCvMaxSizeTo20MB() {
  const MAX_CV_BYTES = 20 * 1024 * 1024; // 20 MB
  const ALLOWED_CV_EXT = /\.(pdf|doc|docx)$/i;

  function show20MbMessage(msg) {
    if (typeof showBlockedBanner === "function") {
      showBlockedBanner(msg);
      return;
    }
    let box = document.getElementById("bhu-cv-20mb-alert");
    if (!box) {
      box = document.createElement("div");
      box.id = "bhu-cv-20mb-alert";
      box.style.cssText =
        "position:fixed; top:16px; left:50%; transform:translateX(-50%); z-index:10000; " +
        "background:#991b1b; color:#fff; padding:12px 18px; border-radius:8px; " +
        "box-shadow:0 10px 25px rgba(0,0,0,0.28); font-size:0.9rem; font-weight:600; " +
        "display:flex; align-items:center; gap:12px; max-width:92vw;";
      document.body.appendChild(box);
    }
    box.innerHTML =
      "<span>" +
      msg +
      "</span><button type='button' onclick=\"this.parentElement.style.display='none'\" " +
      "style='background:rgba(255,255,255,0.2);color:#fff;border:none;border-radius:4px;padding:2px 8px;cursor:pointer;font-weight:700;'>OK</button>";
    box.style.display = "flex";
  }

  function validate20MbFile(file) {
    if (!file) return { ok: true };
    if (!ALLOWED_CV_EXT.test(file.name)) {
      return {
        ok: false,
        msg: "የተከለከለ ፋይል ተመርጧል (" + file.name + ")። የሚፈቀዱት PDF, DOC, እና DOCX ፋይሎች ብቻ ናቸው።"
      };
    }
    if (file.size > MAX_CV_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      return {
        ok: false,
        msg: "የ CV ፋይል መጠን (" + sizeMb + " MB) ከ 20 MB በላይ ስለሆነ አይፈቀድም። እባክዎ እስከ 20 MB የሆነ ፋይል ይምረጡ።"
      };
    }
    return { ok: true };
  }

  document.addEventListener(
    "change",
    (e) => {
      const input = e.target;
      if (!input || input.type !== "file") return;
      const file = input.files && input.files[0];
      const check = validate20MbFile(file);
      if (!check.ok) {
        input.value = "";
        show20MbMessage(check.msg);
      }
    },
    true
  );

  document.addEventListener(
    "submit",
    (e) => {
      if (!e.target || e.target.id !== "application-form") return;
      const inputs = e.target.querySelectorAll("input[type='file']");
      for (const fi of inputs) {
        const file = fi.files && fi.files[0];
        const check = validate20MbFile(file);
        if (!check.ok) {
          e.preventDefault();
          e.stopImmediatePropagation();
          fi.value = "";
          show20MbMessage(check.msg);
          return;
        }
      }
    },
    true
  );
})();
(function attachHrToApplicantPhoneMessage() {
  const MSG_STORAGE_KEY = "bhu_hr_applicant_messages_v1";

  function loadMessages() {
    try {
      const raw = localStorage.getItem(MSG_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveMessages(map) {
    try {
      localStorage.setItem(MSG_STORAGE_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function cleanPhone(rawPhone) {
    return String(rawPhone || "").replace(/[^\d+]/g, "").trim();
  }

  function findApplicantByTracking(trackingId) {
    if (typeof state === "undefined" || !Array.isArray(state.applications)) return null;
    return state.applications.find((a) => String(a.trackingId) === String(trackingId)) || null;
  }

  function buildDefaultMessage(app, statusOverride, scoreOverride, noteOverride) {
    const name = app?.name || "Applicant";
    const tid = app?.trackingId || "";
    const role = app?.jobTitle || "position";
    const status = statusOverride || app?.status || "Updated";
    let msg =
      "BHU HR Update (" +
      tid +
      "): Dear " +
      name +
      ", your application for " +
      role +
      " is now '" +
      status +
      "'.";
    if (scoreOverride !== "" && scoreOverride != null) {
      msg += " Score: " + scoreOverride + "/20.";
    }
    if (noteOverride) {
      msg += " Note: " + noteOverride;
    }
    return msg;
  }

  function ensureMessageModal() {
    if (document.getElementById("hr-sms-modal")) return;

    const modal = document.createElement("div");
    modal.className = "modal-backdrop hidden";
    modal.id = "hr-sms-modal";
    modal.innerHTML = `
      <div class="modal-card modal-sm">
        <div class="modal-header">
          <div>
            <span class="ref-tag">Applicant Notification</span>
            <h2 id="hr-sms-title">Send Message to Phone</h2>
          </div>
          <button type="button" class="modal-close" id="hr-sms-x">&times;</button>
        </div>
        <form id="hr-sms-form" class="modal-body">
          <input type="hidden" id="hr-sms-tid" />
          <div class="form-group">
            <label for="hr-sms-phone">Applicant Phone Number</label>
            <input type="tel" id="hr-sms-phone" required placeholder="+2519..." />
          </div>
          <div class="form-group">
            <label for="hr-sms-text">Message Text</label>
            <textarea id="hr-sms-text" rows="4" required></textarea>
          </div>
          <p class="success-text hidden" id="hr-sms-saved">Message saved and ready for phone SMS.</p>
          <div class="modal-footer" style="flex-wrap:wrap; gap:8px;">
            <button type="button" class="btn btn-outline" id="hr-sms-close">Close</button>
            <button type="submit" class="btn btn-outline" id="hr-sms-save-only">Save to Portal</button>
            <a id="hr-sms-launch-link" href="sms:" class="btn btn-primary">Send via Phone SMS</a>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(modal);
  }

  function toEtInternationalPhone(raw) {
  const digitsAndPlus = String(raw || "").replace(/[^\d+]/g, "").trim();
  if (!digitsAndPlus) return "";
  if (/^\+251[79]\d{8}$/.test(digitsAndPlus)) return digitsAndPlus;
  if (/^251[79]\d{8}$/.test(digitsAndPlus)) return "+" + digitsAndPlus;
  if (/^0[79]\d{8}$/.test(digitsAndPlus)) return "+251" + digitsAndPlus.slice(1);
  if (/^[79]\d{8}$/.test(digitsAndPlus)) return "+251" + digitsAndPlus;
  return digitsAndPlus;
}

function toEtInternationalPhone(raw) {
  const digitsAndPlus = String(raw || "").replace(/[^\d+]/g, "").trim();
  if (!digitsAndPlus) return "";
  if (/^\+251[79]\d{8}$/.test(digitsAndPlus)) return digitsAndPlus;
  if (/^251[79]\d{8}$/.test(digitsAndPlus)) return "+" + digitsAndPlus;
  if (/^0[79]\d{8}$/.test(digitsAndPlus)) return "+251" + digitsAndPlus.slice(1);
  if (/^[79]\d{8}$/.test(digitsAndPlus)) return "+251" + digitsAndPlus;
  return digitsAndPlus;
}


function toEtInternationalPhone(raw) {
  const digitsAndPlus = String(raw || "").replace(/[^\d+]/g, "").trim();
  if (!digitsAndPlus) return "";
  if (/^\+251[79]\d{8}$/.test(digitsAndPlus)) return digitsAndPlus;
  if (/^251[79]\d{8}$/.test(digitsAndPlus)) return "+" + digitsAndPlus;
  if (/^0[79]\d{8}$/.test(digitsAndPlus)) return "+251" + digitsAndPlus.slice(1);
  if (/^[79]\d{8}$/.test(digitsAndPlus)) return "+251" + digitsAndPlus;
  return digitsAndPlus;
}

function updateSmsHref() {
  const phone = toEtInternationalPhone(document.getElementById("hr-sms-phone")?.value || "");
  const text = document.getElementById("hr-sms-text")?.value || "";
  const link = document.getElementById("hr-sms-launch-link");
  if (!link) return;
  if (!phone) {
    link.href = "sms:?body=" + encodeURIComponent(text);
  } else {
    link.href = "sms:" + phone + "?body=" + encodeURIComponent(text);
  }
}

  function addMessageButtonsToAdminRows() {
    const tbody = document.getElementById("admin-apps-tbody");
    if (!tbody) return;

    tbody.querySelectorAll("tr").forEach((tr) => {
      const cells = tr.querySelectorAll("td");
      if (cells.length < 7) return;
      const match = (cells[0].textContent || "").trim().match(/BHU-[A-Z0-9-]+/i);
      const tId = match ? match[0] : (cells[0].textContent || "").trim();
      if (!tId) return;

      const group = cells[6].querySelector(".action-group") || cells[6];
      if (!group.querySelector(".enh-sms-btn")) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-outline btn-sm enh-sms-btn";
        btn.textContent = "Message";
        btn.dataset.smsTracking = tId;
        group.appendChild(btn);
      }
    });
  }

  function showMessagesInApplicantDashboard() {
    const tbody = document.getElementById("user-apps-tbody");
    if (!tbody) return;
    const msgs = loadMessages();

    tbody.querySelectorAll("tr").forEach((tr) => {
      const cells = tr.querySelectorAll("td");
      if (cells.length < 5) return;
      const tId = (cells[0].textContent || "").trim();
      const entry = msgs[tId];
      if (!entry || !entry.message) return;

      const statusCell = cells[4];
      if (statusCell && !statusCell.querySelector(".enh-hr-msg")) {
        const div = document.createElement("div");
        div.className = "enh-hr-msg";
        div.style.cssText =
          "margin-top:6px; padding:6px 8px; border-radius:6px; background:var(--surface-alt); font-size:0.78rem; color:var(--ink);";
        div.textContent = "HR Message: " + entry.message;
        statusCell.appendChild(div);
      }
    });
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".enh-sms-btn");
    if (btn) {
      e.preventDefault();
      e.stopImmediatePropagation();
      ensureMessageModal();

      const tId = btn.dataset.smsTracking || "";
      const app = findApplicantByTracking(tId);
      const savedMap = loadMessages();
      let evalData = {};
      try {
        const evMap = JSON.parse(localStorage.getItem("bhu_hr_evaluations_v1") || "{}");
        evalData = evMap[tId] || {};
      } catch (_) {}

      const phoneVal = cleanPhone(savedMap[tId]?.phone || app?.phone || "");
      const msgVal =
        savedMap[tId]?.message ||
        buildDefaultMessage(app, app?.status, evalData.score, evalData.note);

      document.getElementById("hr-sms-tid").value = tId;
      document.getElementById("hr-sms-phone").value = phoneVal;
      document.getElementById("hr-sms-text").value = msgVal;
      document.getElementById("hr-sms-title").textContent = "Message (" + tId + ")";
      document.getElementById("hr-sms-saved")?.classList.add("hidden");
      updateSmsHref();

      const modal = document.getElementById("hr-sms-modal");
      modal.classList.remove("hidden");
      modal.style.display = "grid";
      modal.style.zIndex = "9999";
      return;
    }

    if (e.target.closest("#hr-sms-x") || e.target.closest("#hr-sms-close")) {
      const modal = document.getElementById("hr-sms-modal");
      if (modal) {
        modal.classList.add("hidden");
        modal.style.display = "none";
      }
    }
  }, true);

  document.addEventListener("input", (e) => {
    if (e.target && (e.target.id === "hr-sms-phone" || e.target.id === "hr-sms-text")) {
      updateSmsHref();
    }
  });

  document.addEventListener("submit", (e) => {
    if (!e.target || e.target.id !== "hr-sms-form") return;
    e.preventDefault();
    e.stopImmediatePropagation();

    const tId = document.getElementById("hr-sms-tid")?.value || "";
    const phone = cleanPhone(document.getElementById("hr-sms-phone")?.value || "");
    const message = (document.getElementById("hr-sms-text")?.value || "").trim();
    if (!tId || !message) return;

    const map = loadMessages();
    map[tId] = {
      phone,
      message,
      sentAt: new Date().toLocaleString()
    };
    saveMessages(map);
    updateSmsHref();
    document.getElementById("hr-sms-saved")?.classList.remove("hidden");
    showMessagesInApplicantDashboard();
  }, true);

  setInterval(() => {
    addMessageButtonsToAdminRows();
    showMessagesInApplicantDashboard();
  }, 600);
})();
(function autoSaveBeforePhoneSms() {
  document.addEventListener(
    "click",
    (e) => {
      const link = e.target.closest("#hr-sms-launch-link");
      if (!link) return;

      const tId = document.getElementById("hr-sms-tid")?.value || "";
      const phone = String(document.getElementById("hr-sms-phone")?.value || "")
        .replace(/[^\d+]/g, "")
        .trim();
      const message = (document.getElementById("hr-sms-text")?.value || "").trim();

      if (tId && message) {
        try {
          const map = JSON.parse(localStorage.getItem("bhu_hr_applicant_messages_v1") || "{}");
          map[tId] = {
            phone,
            message,
            sentAt: new Date().toLocaleString()
          };
          localStorage.setItem("bhu_hr_applicant_messages_v1", JSON.stringify(map));
          document.getElementById("hr-sms-saved")?.classList.remove("hidden");
        } catch (_) {}
      }

      link.href = phone
        ? "sms:" + phone + "?body=" + encodeURIComponent(message)
        : "sms:?body=" + encodeURIComponent(message);
    },
    true
  );
})();
(function enableDirectPortalMessageAndSmsApi() {
  const DIRECT_MSG_KEY = "bhu_hr_applicant_messages_v1";
  const SMS_API_KEY = "bhu_hr_sms_webhook_url_v1";

  function loadMsgMap() {
    try {
      return JSON.parse(localStorage.getItem(DIRECT_MSG_KEY) || "{}");
    } catch (_) {
      return {};
    }
  }

  function saveMsgMap(map) {
    try {
      localStorage.setItem(DIRECT_MSG_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function addDirectInboxToApplicantDashboard() {
    const userDash = document.getElementById("user-dashboard");
    if (!userDash || userDash.classList.contains("hidden")) return;

    const sessionEmail = String(
      (typeof state !== "undefined" && state.session && state.session.email) || ""
    )
      .trim()
      .toLowerCase();
    if (!sessionEmail) return;

    const apps =
      typeof state !== "undefined" && Array.isArray(state.applications)
        ? state.applications
        : [];
    const myTrackingIds = new Set(
      apps
        .filter((a) => String(a.email || "").trim().toLowerCase() === sessionEmail)
        .map((a) => String(a.trackingId || "").trim())
    );

    const msgMap = loadMsgMap();
    const myMessages = Object.entries(msgMap)
      .filter(([tid]) => myTrackingIds.has(String(tid).trim()))
      .map(([tid, item]) => ({ trackingId: tid, ...(item || {}) }));

    let box = document.getElementById("bhu-applicant-direct-inbox");
    if (!box) {
      box = document.createElement("div");
      box.id = "bhu-applicant-direct-inbox";
      box.style.cssText =
        "margin: 1rem 0 1.25rem; padding: 1rem 1.2rem; border-radius: 10px; " +
        "background: var(--surface); border: 1px solid var(--border); border-left: 4px solid var(--primary);";
      const targetContainer = userDash.querySelector(".container") || userDash;
      const kpiGrid = targetContainer.querySelector(".kpi-grid");
      if (kpiGrid) {
        targetContainer.insertBefore(box, kpiGrid);
      } else {
        targetContainer.appendChild(box);
      }
    }

    if (myMessages.length === 0) {
      box.innerHTML =
        "<strong style='display:block; margin-bottom:0.25rem;'>HR Direct Messages</strong>" +
        "<span style='font-size:0.86rem; color:var(--ink-muted);'>No direct messages from HR yet.</span>";
      return;
    }

    box.innerHTML =
      "<strong style='display:block; margin-bottom:0.5rem; color:var(--primary);'>HR Direct Messages (" +
      myMessages.length +
      ")</strong>" +
      myMessages
        .map(
          (m) =>
            "<div style='padding:0.65rem 0.8rem; margin-bottom:0.5rem; border-radius:8px; background:var(--surface-alt); font-size:0.88rem;'>" +
            "<div><strong>" +
            String(m.trackingId || "") +
            "</strong> • <small style='color:var(--ink-muted);'>" +
            String(m.sentAt || "") +
            "</small></div>" +
            "<div style='margin-top:0.25rem;'>" +
            String(m.message || "") +
            "</div>" +
            "</div>"
        )
        .join("");
  }

  document.addEventListener(
    "submit",
    async (e) => {
      if (!e.target || e.target.id !== "hr-sms-form") return;
      const tId = document.getElementById("hr-sms-tid")?.value || "";
      const phone = String(document.getElementById("hr-sms-phone")?.value || "").trim();
      const message = String(document.getElementById("hr-sms-text")?.value || "").trim();
      if (!tId || !message) return;

      const map = loadMsgMap();
      map[tId] = {
        phone,
        message,
        sentAt: new Date().toLocaleString()
      };
      saveMsgMap(map);
      addDirectInboxToApplicantDashboard();

      const webhookUrl = localStorage.getItem(SMS_API_KEY) || "";
      if (webhookUrl) {
        try {
          await fetch(webhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ trackingId: tId, phone, message })
          });
        } catch (_) {}
      }
    },
    true
  );

  setInterval(addDirectInboxToApplicantDashboard, 700);
})();
(function attachRealPhoneSmsGateway() {
  const SMS_ENDPOINT_KEY = "bhu_real_sms_gateway_url_v1";
  const SMS_API_KEY_STORAGE = "bhu_real_sms_api_key_v1";

  function formatPhoneInternational(raw) {
    const cleaned = String(raw || "").replace(/[^\d+]/g, "").trim();
    if (/^0[79]\d{8}$/.test(cleaned)) {
      return "+251" + cleaned.slice(1);
    }
    if (/^251[79]\d{8}$/.test(cleaned)) {
      return "+" + cleaned;
    }
    return cleaned;
  }

  function ensureRealSmsControls() {
    const form = document.getElementById("hr-sms-form");
    if (!form || document.getElementById("hr-send-real-sms-btn")) return;

    const statusBox = document.createElement("div");
    statusBox.id = "hr-real-sms-status";
    statusBox.style.cssText =
      "margin-top:8px; font-size:0.82rem; font-weight:600; display:none;";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "hr-send-real-sms-btn";
    btn.className = "btn btn-primary btn-sm";
    btn.textContent = "Send Real SMS";

    const footer = form.querySelector(".modal-footer");
    if (footer) {
      footer.appendChild(btn);
      footer.parentElement.insertBefore(statusBox, footer);
    }
  }

  function showRealSmsStatus(text, isError) {
    const box = document.getElementById("hr-real-sms-status");
    if (!box) return;
    box.style.display = "block";
    box.style.color = isError ? "#b91c1c" : "#047857";
    box.textContent = text;
  }

  document.addEventListener("click", async (e) => {
    const btn = e.target.closest("#hr-send-real-sms-btn");
    if (!btn) return;

    e.preventDefault();
    e.stopImmediatePropagation();

    const tId = document.getElementById("hr-sms-tid")?.value || "";
    const phone = formatPhoneInternational(document.getElementById("hr-sms-phone")?.value || "");
    const message = (document.getElementById("hr-sms-text")?.value || "").trim();

    if (!phone) {
      showRealSmsStatus("እባክዎ ትክክለኛ የአመልካች ስልክ ቁጥር ያስገቡ።", true);
      return;
    }
    if (!message) {
      showRealSmsStatus("እባክዎ የሚላከውን መልዕክት ያስገቡ።", true);
      return;
    }

    // Save to portal history first
    try {
      const map = JSON.parse(localStorage.getItem("bhu_hr_applicant_messages_v1") || "{}");
      map[tId] = { phone, message, sentAt: new Date().toLocaleString() };
      localStorage.setItem("bhu_hr_applicant_messages_v1", JSON.stringify(map));
    } catch (_) {}

    let endpoint = (window.BHU_SMS_GATEWAY_URL || localStorage.getItem(SMS_ENDPOINT_KEY) || "").trim();
    if (!endpoint) {
      const entered = window.prompt(
        "የ SMS Gateway / Webhook URL ያስገቡ (ለምሳሌ https://your-backend.onrender.com/api/send-sms):"
      );
      if (!entered) {
        showRealSmsStatus("SMS Gateway URL ስላልተሰጠ በፖርታሉ ብቻ ተቀምጧል።", true);
        return;
      }
      endpoint = entered.trim();
      try {
        localStorage.setItem(SMS_ENDPOINT_KEY, endpoint);
      } catch (_) {}
    }

    const apiKey = (window.BHU_SMS_API_KEY || localStorage.getItem(SMS_API_KEY_STORAGE) || "").trim();

    btn.disabled = true;
    btn.textContent = "Sending...";
    showRealSmsStatus("መልዕክቱ ወደ " + phone + " በ SMS በመላክ ላይ ነው...", false);

    try {
      const headers = { "Content-Type": "application/json" };
      if (apiKey) {
        headers["Authorization"] = "Bearer " + apiKey;
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({
          trackingId: tId,
          to: phone,
          phone,
          message,
          sender: "BHU-HR"
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) {
        throw new Error(data.error || "SMS gateway returned status " + res.status);
      }

      showRealSmsStatus("SMS በተሳካ ሁኔታ ወደ " + phone + " ተልኳል።", false);
    } catch (err) {
      showRealSmsStatus(
        "SMS መላክ አልተቻለም (" + (err?.message || "Network error") + ")። Backend SMS endpoint መስራቱን ያረጋግጡ።",
        true
      );
    } finally {
      btn.disabled = false;
      btn.textContent = "Send Real SMS";
    }
  }, true);

  setInterval(ensureRealSmsControls, 600);
})();
// POST /api/send-sms (Node.js + Express example)
app.post("/api/send-sms", async (req, res) => {
  try {
    const { to, phone, message, trackingId } = req.body || {};
    const recipient = String(to || phone || "").trim();
    const text = String(message || "").trim();

    if (!recipient || !text) {
      return res.status(400).json({ ok: false, error: "Phone and message are required" });
    }

    // Example: Forward to your SMS provider API using secret key from environment variable
    // const response = await fetch("https://api.afromessage.com/api/send", {
    //   method: "POST",
    //   headers: {
    //     "Content-Type": "application/json",
    //     Authorization: `Bearer ${process.env.SMS_API_KEY}`
    //   },
    //   body: JSON.stringify({ to: recipient, message: text })
    // });

    console.log("SMS queued:", { trackingId, recipient, text });
    return res.json({ ok: true, to: recipient });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});
(function connectSupabaseSendSmsFunction() {
  const SUPABASE_SMS_URL =
    "https://xeukhfuafywoheparsma.supabase.co/functions/v1/send-sms";

  function normalizeEtPhone(raw) {
    const clean = String(raw || "").replace(/[^\d+]/g, "").trim();
    if (/^0[79]\d{8}$/.test(clean)) return "+251" + clean.slice(1);
    if (/^251[79]\d{8}$/.test(clean)) return "+" + clean;
    return clean;
  }

  document.addEventListener(
    "click",
    async (e) => {
      const btn = e.target.closest("#hr-send-real-sms-btn");
      if (!btn) return;

      e.preventDefault();
      e.stopImmediatePropagation();

      const tId = document.getElementById("hr-sms-tid")?.value || "";
      const phone = normalizeEtPhone(document.getElementById("hr-sms-phone")?.value || "");
      const message = (document.getElementById("hr-sms-text")?.value || "").trim();
      const statusBox = document.getElementById("hr-real-sms-status");

      if (!phone || !message) {
        if (statusBox) {
          statusBox.style.display = "block";
          statusBox.style.color = "#b91c1c";
          statusBox.textContent = "እባክዎ ስልክ ቁጥር እና መልዕክት ያስገቡ።";
        }
        return;
      }

      btn.disabled = true;
      btn.textContent = "Sending...";
      if (statusBox) {
        statusBox.style.display = "block";
        statusBox.style.color = "#047857";
        statusBox.textContent = "በ Supabase ወደ " + phone + " በ SMS በመላክ ላይ ነው...";
      }

      try {
        const anonKey =
          typeof SUPABASE_ANON_KEY !== "undefined"
            ? SUPABASE_ANON_KEY
            : "sb_publishable_O-tCvi4LuyuXh5p3AcHmhg_m5GRPFrE";

        const resp = await fetch(SUPABASE_SMS_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": anonKey,
            "Authorization": "Bearer " + anonKey,
          },
          body: JSON.stringify({
            trackingId: tId,
            to: phone,
            phone,
            message,
          }),
        });

        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || data.ok === false) {
          throw new Error(data.error || "Edge function error");
        }

        if (statusBox) {
          statusBox.style.color = "#047857";
          statusBox.textContent = "SMS በ Supabase በኩል ወደ " + phone + " ተልኳል።";
        }
      } catch (err) {
        if (statusBox) {
          statusBox.style.color = "#b91c1c";
          statusBox.textContent =
            "SMS መላክ አልተቻለም (" + (err?.message || "Error") + ")። Supabase secrets እና function deploy ያረጋግጡ።";
        }
      } finally {
        btn.disabled = false;
        btn.textContent = "Send Real SMS";
      }
    },
    true
  );
})();
function normalizeEthiopiaPhone(rawPhone) {
  const cleaned = String(rawPhone || "").replace(/[^\d+]/g, "").trim();
  if (!cleaned) return "";
  if (cleaned.startsWith("+251") && cleaned.length === 13) return cleaned;
  if (cleaned.startsWith("251") && cleaned.length === 12) return `+${cleaned}`;
  if ((cleaned.startsWith("09") || cleaned.startsWith("07")) && cleaned.length === 10) {
    return `+251${cleaned.slice(1)}`;
  }
  if ((cleaned.startsWith("9") || cleaned.startsWith("7")) && cleaned.length === 9) {
    return `+251${cleaned}`;
  }
  return cleaned;
}
(function attachSupabaseSmsAuthHeaders() {
  const SUPABASE_SMS_URL =
    "https://xeukhfuafywoheparsma.supabase.co/functions/v1/send-sms";
  const FALLBACK_ANON_KEY =
    typeof SUPABASE_ANON_KEY !== "undefined"
      ? SUPABASE_ANON_KEY
      : "sb_publishable_O-tCvi4LuyuXh5p3AcHmhg_m5GRPFrE";

  const originalFetch = window.fetch.bind(window);
  window.fetch = async function (input, init = {}) {
    const url = typeof input === "string" ? input : input?.url || "";
    if (url.includes("/functions/v1/send-sms")) {
      const headers = new Headers(init.headers || {});
      if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
      if (!headers.has("apikey")) {
        headers.set("apikey", FALLBACK_ANON_KEY);
      }
      if (!headers.has("Authorization")) {
        headers.set("Authorization", `Bearer ${FALLBACK_ANON_KEY}`);
      }
      return originalFetch(input, { ...init, headers });
    }
    return originalFetch(input, init);
  };
})();
(function attachExtraNavFeatures() {
  function syncNavSavedCounter() {
    const countEl = document.getElementById("nav-saved-count");
    if (!countEl) return;

    let count = 0;
    if (typeof state !== "undefined" && Array.isArray(state.savedJobIds)) {
      count = state.savedJobIds.length;
    } else {
      try {
        const raw = localStorage.getItem("bhu_portal_saved_v4") || localStorage.getItem("bhu_saved_jobs_v1") || "[]";
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) count = parsed.length;
      } catch (_) {}
    }
    countEl.textContent = String(count);
  }

  document.addEventListener("click", (e) => {
    const toggleBtn = e.target.closest("#mobile-menu-toggle");
    const nav = document.getElementById("main-nav");
    if (toggleBtn && nav) {
      const isOpen = nav.classList.toggle("is-open");
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
      return;
    }

    if (e.target.closest("#main-nav a.nav-link") && nav) {
      nav.classList.remove("is-open");
      toggleBtn?.setAttribute("aria-expanded", "false");
    }

    if (e.target.closest("#nav-track-btn")) {
      const existingTrackBtn =
        document.getElementById("open-track-modal-btn") ||
        document.querySelector("[data-open-track]");
      if (existingTrackBtn) {
        existingTrackBtn.click();
      } else {
        const trackModal = document.getElementById("track-modal");
        if (trackModal) {
          trackModal.classList.remove("hidden");
          trackModal.style.display = "grid";
        }
      }
    }

    if (e.target.closest("#nav-saved-btn")) {
      const savedCheckbox =
        document.getElementById("saved-only-filter") ||
        document.querySelector('input[type="checkbox"][id*="saved"]');
      if (savedCheckbox) {
        savedCheckbox.checked = !savedCheckbox.checked;
        savedCheckbox.dispatchEvent(new Event("change", { bubbles: true }));
      }
      document.getElementById("vacancies")?.scrollIntoView({ behavior: "smooth" });
    }
  });

  setInterval(syncNavSavedCounter, 500);
})();