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

const applyModal = document.getElementById("apply-modal");
const applyRef = document.getElementById("apply-ref");
const applyTitle = document.getElementById("apply-title");
const applyJobId = document.getElementById("apply-job-id");
const applicationForm = document.getElementById("application-form");
const applyReceipt = document.getElementById("apply-receipt");
const receiptTrackingId = document.getElementById("receipt-tracking-id");
const receiptSummary = document.getElementById("receipt-summary");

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
    roleBadge.textContent = "HR / Admin Role";
    roleBadge.className = "role-pill role-admin";
    adminWelcomeMeta.textContent = `Signed in as ${state.session.name} (${state.session.email})`;
    adminDashboard.classList.remove("hidden");
    userDashboard.classList.add("hidden");
    userPortal.classList.add("hidden");
    userNav.classList.add("hidden");
    adminNav.classList.remove("hidden");
    renderAdminTables();
    return;
  }

  adminDashboard.classList.add("hidden");
  userPortal.classList.remove("hidden");
  userNav.classList.remove("hidden");
  adminNav.classList.add("hidden");

  if (isApplicantLoggedIn()) {
    roleBadge.textContent = "Applicant Role";
    roleBadge.className = "role-pill role-user";
    guestAuthActions.classList.add("hidden");
    userSessionActions.classList.remove("hidden");
    navMyDashboardBtn.classList.remove("hidden");
    headerUserName.textContent = state.session.name;
    userDashboard.classList.remove("hidden");
    renderUserDashboard();
  } else {
    roleBadge.textContent = isAdminLoggedIn() ? "Admin (Preview)" : "Guest";
    roleBadge.className = isAdminLoggedIn() ? "role-pill role-admin" : "role-pill role-guest";
    guestAuthActions.classList.remove("hidden");
    userSessionActions.classList.add("hidden");
    navMyDashboardBtn.classList.add("hidden");
    userDashboard.classList.add("hidden");
  }

  renderVacancies();
}

function renderUserDashboard() {
  if (!isApplicantLoggedIn()) return;
  const emailLower = state.session.email.toLowerCase();
  const mine = state.applications.filter((a) => a.email.toLowerCase() === emailLower);

  userDashName.textContent = state.session.name;
  userDashMeta.textContent = `${state.session.email}${state.session.phone ? " • " + state.session.phone : ""}`;

  userKpiTotal.textContent = mine.length;
  userKpiReview.textContent = mine.filter((a) => a.status === "Under Review").length;
  userKpiShortlisted.textContent = mine.filter((a) => a.status === "Shortlisted").length;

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
      return `
        <tr>
          <td><strong>${escapeHtml(app.trackingId)}</strong></td>
          <td>
            <div><strong>${escapeHtml(app.jobTitle)}</strong></div>
            <small style="color:var(--ink-muted)">${escapeHtml(app.refCode)}</small>
          </td>
          <td>${escapeHtml(app.campus || "Bule Hora University")}</td>
          <td>${escapeHtml(app.submittedAt)}</td>
          <td><span class="status-badge ${badgeClass}">${escapeHtml(app.status)}</span></td>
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
  const q = searchInput.value.trim().toLowerCase();
  const cat = categoryFilter.value;
  const camp = campusFilter.value;
  const stat = statusFilter.value;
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

  resultsCount.textContent = `Showing ${filtered.length} ${filtered.length === 1 ? "vacancy" : "vacancies"}`;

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
            <button type="button" class="btn btn-outline btn-sm" onclick="openJobDetail('${escapeHtml(job.id)}')">
              Details
            </button>
            <button type="button" class="btn btn-outline btn-sm" onclick="toggleSaveJob('${escapeHtml(job.id)}')">
              ${isSaved ? "Saved" : "Save"}
            </button>
            <button type="button" class="btn btn-primary btn-sm" ${isClosed ? "disabled" : ""} onclick="openApplyModal('${escapeHtml(job.id)}')">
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

function getAdminFilteredVacancies() {
  const q = (adminJobSearch ? adminJobSearch.value : "").trim().toLowerCase();
  const cat = adminJobCategoryFilter ? adminJobCategoryFilter.value : "all";

  return state.vacancies.filter((job) => {
    const matchesQuery =
      !q ||
      job.refCode.toLowerCase().includes(q) ||
      job.title.toLowerCase().includes(q) ||
      job.department.toLowerCase().includes(q) ||
      job.campus.toLowerCase().includes(q);
    const matchesCat = cat === "all" || job.category === cat;
    return matchesQuery && matchesCat;
  });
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

  const filteredJobs = getAdminFilteredVacancies();
  adminJobsTbody.innerHTML = filteredJobs
    .map((job) => {
      const badgeClass = job.status === "Closed" ? "status-rejected" : job.status === "Closing Soon" ? "status-closing" : "status-open";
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
          <td>${escapeHtml(String(job.positions))}</td>
          <td>${escapeHtml(job.deadline)}</td>
          <td><span class="status-badge ${badgeClass}">${escapeHtml(job.status)}</span></td>
          <td>
            <div class="action-group">
              <button type="button" class="btn btn-outline btn-sm" onclick="openEditVacancyModal('${escapeHtml(job.id)}')">
                Edit
              </button>
              <button type="button" class="btn btn-danger-outline btn-sm" onclick="deleteVacancy('${escapeHtml(job.id)}')">
                Delete
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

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
      const docInfo = [
        app.portfolio ? `<a href="${escapeHtml(app.portfolio)}" target="_blank" rel="noopener">Link</a>` : null,
        app.fileName ? `<span>${escapeHtml(app.fileName)}</span>` : null
      ]
        .filter(Boolean)
        .join(" • ") || "<span style='color:var(--ink-muted)'>—</span>";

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
          <td><span class="status-badge ${badgeClass}">${escapeHtml(app.status)}</span></td>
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

function openApplicantDetail(trackingId) {
  const app = state.applications.find((a) => a.trackingId === trackingId);
  if (!app) return;

  appDetailTracking.textContent = `${app.trackingId} • ${app.status}`;
  appDetailTitle.textContent = app.name;

  const cvDisplay = app.cvUrl
    ? `<a href="${escapeHtml(app.cvUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(app.fileName || "Download CV")}</a>`
    : escapeHtml(app.fileName || "None attached");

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

  showModal(appDetailModal);
}

async function deleteVacancy(jobId) {
  const { error } = await supabaseClient.from("vacancies").delete().eq("id", jobId);
  if (error) {
    alert("Failed to delete vacancy: " + error.message);
    return;
  }
  state.vacancies = state.vacancies.filter((j) => j.id !== jobId);
  renderVacancies();
  if (isAdminLoggedIn()) renderAdminTables();
}

async function updateApplicationStatus(trackingId, newStatus) {
  const { error } = await supabaseClient
    .from("applications")
    .update({ status: newStatus })
    .eq("tracking_id", trackingId);
  if (error) {
    alert("Failed to update status: " + error.message);
    return;
  }
  const target = state.applications.find((a) => a.trackingId === trackingId);
  if (target) target.status = newStatus;
  if (isAdminLoggedIn()) renderAdminTables();
  if (isApplicantLoggedIn()) renderUserDashboard();
}

function openJobDetail(jobId) {
  const job = state.vacancies.find((item) => item.id === jobId);
  if (!job) return;

  state.selectedJobId = job.id;
  detailRef.textContent = `${job.refCode} • ${job.category}`;
  detailTitle.textContent = job.title;

  const qualItems = (job.qualifications || []).map((q) => `<li>${escapeHtml(q)}</li>`).join("");
  const respItems = (job.responsibilities || []).map((r) => `<li>${escapeHtml(r)}</li>`).join("");

  detailBody.innerHTML = `
    <div class="detail-meta-grid">
      <div><strong>Department:</strong> ${escapeHtml(job.department)}</div>
      <div><strong>Campus:</strong> ${escapeHtml(job.campus)}</div>
      <div><strong>Employment Type:</strong> ${escapeHtml(job.type)}</div>
      <div><strong>Openings:</strong> ${escapeHtml(String(job.positions))}</div>
      <div><strong>Salary / Grade:</strong> ${escapeHtml(job.salaryScale)}</div>
      <div><strong>Deadline:</strong> ${escapeHtml(job.deadline)} (${escapeHtml(job.status)})</div>
    </div>

    <h4>Overview</h4>
    <p>${escapeHtml(job.summary)}</p>

    <h4>Minimum Qualifications</h4>
    <ul class="detail-list">${qualItems}</ul>

    ${respItems ? `<h4>Key Responsibilities</h4><ul class="detail-list">${respItems}</ul>` : ""}
  `;

  showModal(detailModal);
}

function openApplyModal(jobId) {
  const job = state.vacancies.find((item) => item.id === jobId);
  if (!job) return;
  if (job.status === "Closed") {
    alert("Applications for this position are closed.");
    return;
  }

  state.selectedJobId = job.id;
  applyRef.textContent = job.refCode;
  applyTitle.textContent = `Apply: ${job.title}`;
  applyJobId.value = job.id;

  applicationForm.reset();
  if (isApplicantLoggedIn()) {
    document.getElementById("applicant-name").value = state.session.name || "";
    document.getElementById("applicant-email").value = state.session.email || "";
    document.getElementById("applicant-phone").value = state.session.phone || "";
  }

  applicationForm.classList.remove("hidden");
  applyReceipt.classList.add("hidden");

  showModal(applyModal);
}

function openNewVacancyModal() {
  editJobIdInput.value = "";
  postModalTitle.textContent = "Post New Job Vacancy";
  postVacancyForm.reset();
  showModal(postModal);
}

function openEditVacancyModal(jobId) {
  const job = state.vacancies.find((item) => item.id === jobId);
  if (!job) return;

  editJobIdInput.value = job.id;
  postModalTitle.textContent = "Edit Job Vacancy";
  document.getElementById("job-ref").value = job.refCode;
  document.getElementById("job-title").value = job.title;
  document.getElementById("job-department").value = job.department;
  document.getElementById("job-category").value = job.category;
  document.getElementById("job-campus").value = job.campus;
  document.getElementById("job-type").value = job.type;
  document.getElementById("job-positions").value = job.positions;
  document.getElementById("job-salary").value = job.salaryScale;
  document.getElementById("job-deadline").value = job.deadline;
  document.getElementById("job-status").value = job.status;
  document.getElementById("job-summary").value = job.summary;
  document.getElementById("job-qualifications").value = (job.qualifications || []).join("\n");
  document.getElementById("job-responsibilities").value = (job.responsibilities || []).join("\n");
  showModal(postModal);
}

// --- Tracking ID Lookup ---
trackForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const code = trackIdInput.value.trim().toUpperCase();
  if (!code) return;

  trackResultBox.innerHTML = "<p>Checking status...</p>";
  const { data, error } = await supabaseClient
    .from("applications")
    .select("*")
    .eq("tracking_id", code)
    .maybeSingle();

  if (error || !data) {
    trackResultBox.innerHTML = `<p style="color:#b91c1c;">No application found with Tracking ID <strong>${escapeHtml(code)}</strong>.</p>`;
    return;
  }

  const badgeClass = getAppStatusClass(data.status);
  trackResultBox.innerHTML = `
    <div style="border:1px solid #e2e8f0; border-radius:8px; padding:12px;">
      <div><strong>Applicant:</strong> ${escapeHtml(data.full_name)}</div>
      <div><strong>Position:</strong> ${escapeHtml(data.job_title)} (${escapeHtml(data.ref_code)})</div>
      <div><strong>Campus:</strong> ${escapeHtml(data.campus || "Main Campus")}</div>
      <div><strong>Submitted:</strong> ${escapeHtml(data.submitted_at)}</div>
      <div style="margin-top:6px;"><strong>Current Status:</strong> <span class="status-badge ${badgeClass}">${escapeHtml(data.status)}</span></div>
    </div>
  `;
});

// Auth & Forms Event Listeners
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginError.classList.add("hidden");
  const email = document.getElementById("login-email").value.trim().toLowerCase();
  const password = document.getElementById("login-password").value;

  try {
    const profile = await signInWithRoleDB(email, password);
    if (!profile) {
      loginError.textContent = "Invalid email or password.";
      loginError.classList.remove("hidden");
      return;
    }

    state.session = {
      id: profile.id,
      name: profile.full_name,
      email: profile.email,
      phone: profile.phone || "",
      role: profile.role
    };
    state.previewPublicInAdmin = false;
    saveSession(state.session);
    if (isApplicantLoggedIn()) await loadSavedJobsFromDB();
    hideModal(loginModal);
    loginForm.reset();
    syncWorkspaceUI();
  } catch (err) {
    loginError.textContent = "Sign-in failed: " + err.message;
    loginError.classList.remove("hidden");
  }
});

signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  signupError.classList.add("hidden");
  const name = document.getElementById("signup-name").value.trim();
  const email = document.getElementById("signup-email").value.trim().toLowerCase();
  const phone = document.getElementById("signup-phone").value.trim();
  const password = document.getElementById("signup-password").value;
  const hashedPassword = await hashPasswordSHA256(password);

  const { data: created, error } = await supabaseClient
    .from("profiles")
    .insert([{ full_name: name, email, phone, password: hashedPassword, role: "applicant" }])
    .select()
    .single();

  if (error) {
    signupError.textContent = error.code === "23505" ? "An account with this email already exists." : error.message;
    signupError.classList.remove("hidden");
    return;
  }

  state.session = {
    id: created.id,
    name: created.full_name,
    email: created.email,
    phone: created.phone || "",
    role: created.role
  };
  saveSession(state.session);
  state.savedJobIds = [];
  hideModal(signupModal);
  signupForm.reset();
  syncWorkspaceUI();
});

adminSecurityForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  adminSecError.classList.add("hidden");
  adminSecSuccess.classList.add("hidden");

  if (!isAdminLoggedIn()) return;
  const currentPass = document.getElementById("admin-current-password").value;
  const newPass = document.getElementById("admin-new-password").value;
  const confirmPass = document.getElementById("admin-confirm-password").value;

  const profile = await signInWithRoleDB(state.session.email, currentPass);
  if (!profile) {
    adminSecError.textContent = "Current password is incorrect.";
    adminSecError.classList.remove("hidden");
    return;
  }
  if (newPass.length < 6) {
    adminSecError.textContent = "New password must be at least 6 characters.";
    adminSecError.classList.remove("hidden");
    return;
  }
  if (newPass !== confirmPass) {
    adminSecError.textContent = "New passwords do not match.";
    adminSecError.classList.remove("hidden");
    return;
  }

  try {
    await updateProfilePasswordDB(profile.id, newPass);
    adminSecSuccess.textContent = "Admin password updated securely (SHA-256).";
    adminSecSuccess.classList.remove("hidden");
    adminSecurityForm.reset();
  } catch (err) {
    adminSecError.textContent = "Failed to update password: " + err.message;
    adminSecError.classList.remove("hidden");
  }
});

applicationForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const job = state.vacancies.find((item) => item.id === applyJobId.value);
  if (!job) return;
  if (job.status === "Closed") {
    alert("This vacancy has closed.");
    return;
  }

  const applicantEmailVal = document.getElementById("applicant-email").value.trim().toLowerCase();
  if (hasAlreadyApplied(applicantEmailVal, job.id)) {
    alert("You have already submitted an application for this position.");
    return;
  }

  const trackingId = `BHU-APP-${Math.floor(100000 + Math.random() * 900000)}`;
  const fileInput = document.getElementById("applicant-cv");
  const fileName = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0].name : "";

  const payload = {
    tracking_id: trackingId,
    vacancy_id: job.id,
    full_name: document.getElementById("applicant-name").value.trim(),
    email: applicantEmailVal,
    phone: document.getElementById("applicant-phone").value.trim(),
    qualification: document.getElementById("applicant-qualification").value.trim(),
    experience_years: Number(document.getElementById("applicant-experience").value || 0),
    cgpa: document.getElementById("applicant-cgpa").value.trim(),
    portfolio_url: document.getElementById("applicant-portfolio").value.trim(),
    file_name: fileName,
    cover_letter: document.getElementById("applicant-cover").value.trim(),
    job_title: job.title,
    ref_code: job.refCode,
    campus: job.campus,
    status: "Submitted"
  };

  try {
    const saved = await submitApplicationToDB(payload);
    state.applications.unshift(normalizeApplicationRow(saved));
    updateStats();
    if (isApplicantLoggedIn()) renderUserDashboard();
    applicationForm.classList.add("hidden");
    applyReceipt.classList.remove("hidden");
    receiptTrackingId.textContent = trackingId;
    receiptSummary.textContent = `${payload.full_name} applied for ${job.title} (${job.refCode}).`;
  } catch (err) {
    alert("Could not submit application: " + err.message);
  }
});

postVacancyForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const editId = editJobIdInput.value;
  const qualLines = document
    .getElementById("job-qualifications")
    .value.split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const respLines = document
    .getElementById("job-responsibilities")
    .value.split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  const payload = {
    ref_code: document.getElementById("job-ref").value.trim(),
    title: document.getElementById("job-title").value.trim(),
    department: document.getElementById("job-department").value.trim(),
    category: document.getElementById("job-category").value,
    campus: document.getElementById("job-campus").value,
    employment_type: document.getElementById("job-type").value.trim(),
    positions: Number(document.getElementById("job-positions").value || 1),
    salary_scale: document.getElementById("job-salary").value.trim(),
    deadline: document.getElementById("job-deadline").value,
    status: document.getElementById("job-status").value,
    summary: document.getElementById("job-summary").value.trim(),
    qualifications: qualLines,
    responsibilities: respLines
  };

  try {
    if (editId) {
      const { data: updated, error } = await supabaseClient
        .from("vacancies")
        .update(payload)
        .eq("id", editId)
        .select()
        .single();
      if (error) throw error;
      const idx = state.vacancies.findIndex((j) => j.id === editId);
      if (idx !== -1) state.vacancies[idx] = normalizeVacancyRow(updated);
    } else {
      const created = await createVacancyInDB(payload);
      state.vacancies.unshift(normalizeVacancyRow(created));
    }
    hideModal(postModal);
    renderVacancies();
    if (isAdminLoggedIn()) renderAdminTables();
  } catch (err) {
    alert("Error saving vacancy: " + err.message);
  }
});

// UI Navigation & Modal Triggers
openLoginBtn?.addEventListener("click", () => {
  loginError.classList.add("hidden");
  showModal(loginModal);
});
openSignupBtn?.addEventListener("click", () => {
  signupError.classList.add("hidden");
  showModal(signupModal);
});
heroSignupBtn?.addEventListener("click", () => {
  signupError.classList.add("hidden");
  showModal(signupModal);
});
switchToSignupBtn?.addEventListener("click", () => {
  hideModal(loginModal);
  showModal(signupModal);
});
switchToLoginBtn?.addEventListener("click", () => {
  hideModal(signupModal);
  showModal(loginModal);
});
openAdminSecurityBtn?.addEventListener("click", () => {
  adminSecError.classList.add("hidden");
  adminSecSuccess.classList.add("hidden");
  showModal(adminSecurityModal);
});
adminSecurityBannerBtn?.addEventListener("click", () => {
  adminSecError.classList.add("hidden");
  adminSecSuccess.classList.add("hidden");
  showModal(adminSecurityModal);
});
openPostModalBtn?.addEventListener("click", openNewVacancyModal);
adminPostBtn?.addEventListener("click", openNewVacancyModal);
document.getElementById("export-csv-btn")?.addEventListener("click", exportApplicationsToCSV);
document.getElementById("export-vacancies-csv-btn")?.addEventListener("click", exportVacanciesToCSV);
document.getElementById("open-track-modal-btn")?.addEventListener("click", () => {
  if (trackResultBox) trackResultBox.innerHTML = "";
  trackForm?.reset();
  showModal(trackModal);
});

function logoutUser() {
  state.session = null;
  state.previewPublicInAdmin = false;
  state.savedJobIds = [];
  saveSession(null);
  syncWorkspaceUI();
}

userLogoutBtn?.addEventListener("click", logoutUser);
adminLogoutBtn?.addEventListener("click", logoutUser);
adminSwitchToPublicBtn?.addEventListener("click", () => {
  state.previewPublicInAdmin = !state.previewPublicInAdmin;
  syncWorkspaceUI();
});

document.querySelectorAll("[data-close-modal]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = document.getElementById(btn.dataset.closeModal);
    hideModal(target);
  });
});

document.querySelectorAll(".lang-btn").forEach((btn) => {
  btn.addEventListener("click", () => applyLanguage(btn.dataset.lang));
});

[searchInput, categoryFilter, campusFilter, statusFilter, savedOnlyFilter].forEach((el) => {
  el?.addEventListener("input", renderVacancies);
  el?.addEventListener("change", renderVacancies);
});

[adminAppSearch, adminAppStatusFilter, adminJobSearch, adminJobCategoryFilter].forEach((el) => {
  el?.addEventListener("input", renderAdminTables);
  el?.addEventListener("change", renderAdminTables);
});

function resetAllFilters() {
  searchInput.value = "";
  categoryFilter.value = "all";
  campusFilter.value = "all";
  statusFilter.value = "all";
  if (savedOnlyFilter) savedOnlyFilter.checked = false;
  renderVacancies();
}

resetFiltersBtn?.addEventListener("click", resetAllFilters);
emptyResetBtn?.addEventListener("click", resetAllFilters);

// Admin Tabs
document.querySelectorAll(".admin-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".admin-tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    const targetPanel = tab.dataset.tab;
    document.querySelectorAll(".admin-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== targetPanel);
    });
  });
});

// Initialize
async function initApp() {
  initDates();
  applyLanguage(state.lang);
  await refreshAllFromDB();
  syncWorkspaceUI();
}

initApp();
// --- Show / Hide Password Toggle ---
document.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-toggle-pw]");
  if (!btn) return;

  const inputId = btn.getAttribute("data-toggle-pw");
  const input = document.getElementById(inputId);
  if (!input) return;

  const isHidden = input.type === "password";
  input.type = isHidden ? "text" : "password";
  btn.textContent = isHidden ? "Hide" : "Show";
});
// --- Admin Dashboard Tabs (Vacancies Manager / Applicants Pipeline) ---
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