const SUPABASE_URL = "https://YOUR-PROJECT-REF.supabase.co";
const SUPABASE_ANON_KEY = "YOUR-SUPABASE-ANON-KEY";

const supabaseClient =
  window.supabase && typeof window.supabase.createClient === "function"
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

const STORAGE_KEYS = {
  SESSION: "bhu_portal_session_v1",
  LANG: "bhu_portal_lang_v1"
};

const DEFAULT_ADMIN_ACCOUNT = {
  name: "BHU HR Administrator",
  email: "admin@bhu.edu.et",
  password: "bhu123",
  phone: "+251 46 443 0000",
  role: "admin"
};

const INITIAL_VACANCIES = [
  {
    ref_code: "BHU-HR-2026-01",
    title: "Lecturer in Computer Science / Software Engineering",
    department: "College of Engineering & Technology",
    category: "Academic",
    campus: "Main Campus (Bule Hora)",
    employment_type: "Full-Time Permanent",
    positions: 3,
    salary_scale: "University Scale IX",
    deadline: "2026-12-30",
    status: "Open",
    summary:
      "Deliver undergraduate lectures, supervise senior projects, conduct applied research, and contribute to departmental curriculum development.",
    qualifications: [
      "MSc or MTech in Computer Science, Software Engineering, or closely related discipline",
      "Strong academic record and demonstrated teaching/lab instruction competence",
      "Proficiency in modern programming, databases, or software engineering practices"
    ],
    responsibilities: [
      "Teach assigned undergraduate courses and laboratory sessions",
      "Advise student capstone projects and academic assessments",
      "Participate in departmental research, committees, and community service"
    ]
  },
  {
    ref_code: "BHU-HR-2026-02",
    title: "Senior Human Resource Officer",
    department: "Human Resource Directorate",
    category: "Administrative",
    campus: "Main Campus (Bule Hora)",
    employment_type: "Full-Time Permanent",
    positions: 2,
    salary_scale: "Administrative Scale VII",
    deadline: "2026-12-22",
    status: "Closing Soon",
    summary:
      "Coordinate recruitment workflows, staff records, onboarding documentation, and HR policy compliance across university units.",
    qualifications: [
      "BA/BSc in Human Resource Management, Public Administration, Management, or related field",
      "At least 3 years of relevant HR experience in higher education or large institutions",
      "Strong organizational, communication, and record-keeping skills"
    ],
    responsibilities: [
      "Support vacancy announcements, shortlisting logs, and onboarding checklists",
      "Maintain accurate employee files and leave/contract tracking records",
      "Assist staff and applicants with HR policy and procedural inquiries"
    ]
  },
  {
    ref_code: "BHU-HR-2026-03",
    title: "Network & Systems Administrator",
    department: "ICT Directorate",
    category: "Technical & Lab",
    campus: "Main Campus (Bule Hora)",
    employment_type: "Full-Time Permanent",
    positions: 2,
    salary_scale: "Technical Scale VIII",
    deadline: "2026-12-28",
    status: "Open",
    summary:
      "Maintain campus network infrastructure, servers, firewall security, and reliable connectivity across academic and administrative blocks.",
    qualifications: [
      "BSc in Computer Science, Information Technology, Computer Engineering, or related field",
      "Practical experience with routing/switching, VLANs, Linux/Windows servers, and network security",
      "Strong troubleshooting and incident response skills"
    ],
    responsibilities: [
      "Monitor campus core/distribution network uptime and bandwidth performance",
      "Configure and maintain servers, backups, access controls, and security patches",
      "Resolve escalated technical issues with ICT support teams"
    ]
  },
  {
    ref_code: "BHU-HR-2026-04",
    title: "Clinical Pharmacist / Hospital Pharmacist",
    department: "School of Pharmacy & Clinical Services",
    category: "Health & Clinical",
    campus: "University Referral Hospital",
    employment_type: "Full-Time Permanent",
    positions: 4,
    salary_scale: "Health Scale VIII",
    deadline: "2026-12-26",
    status: "Open",
    summary:
      "Provide safe medication dispensing, clinical ward consultation, inventory control, and rational drug use guidance at the referral hospital.",
    qualifications: [
      "BPharm or PharmD degree from a recognized university",
      "Valid professional license / registration and clinical or hospital pharmacy experience",
      "Commitment to patient safety and evidence-based pharmacotherapy"
    ],
    responsibilities: [
      "Review prescriptions, counsel patients, and support ward clinical rounds",
      "Manage pharmaceutical stock, cold-chain/storage standards, and reporting",
      "Collaborate with physicians, nurses, and hospital pharmacy leadership"
    ]
  }
];

const I18N = {
  en: {
    portalSubtitle: "Official Job Vacancy & Recruitment Portal",
    navVacancies: "Vacancies",
    navGuidelines: "Guidelines",
    navContact: "HR Contact"
  },
  om: {
    portalSubtitle: "Siistama Beeksisa Hojii fi Qacarrii Yuunivarsiitii Bulee Horaa",
    navVacancies: "Baniinsa Hojii",
    navGuidelines: "Qajeelfama",
    navContact: "Qunnamtii HR"
  },
  am: {
    portalSubtitle: "የቡሌ ሆራ ዩኒቨርሲቲ ኦፊሴላዊ የሥራ ማስታወቂያ እና ቅጥር ፖርታል",
    navVacancies: "ክፍት የሥራ ቦታዎች",
    navGuidelines: "መመሪያዎች",
    navContact: "የሰው ኃይል አድራሻ"
  }
};

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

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
const detailApplyBtn = document.getElementById("detail-apply-btn");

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

const exportCsvBtn = document.getElementById("export-csv-btn");
const exportVacanciesCsvBtn = document.getElementById("export-vacancies-csv-btn");

function isAdminLoggedIn() {
  return Boolean(state.session && state.session.role === "admin");
}

function isApplicantLoggedIn() {
  return Boolean(state.session && state.session.role === "applicant");
}

function showModal(modalEl) {
  if (!modalEl) return;
  modalEl.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function hideModal(modalEl) {
  if (!modalEl) return;
  modalEl.classList.add("hidden");
  const anyOpen = document.querySelector(".modal-backdrop:not(.hidden)");
  if (!anyOpen) {
    document.body.style.overflow = "";
  }
}

async function ensureDefaultAdminInDB() {
  if (!supabaseClient) return;
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("id, email, role")
    .eq("email", DEFAULT_ADMIN_ACCOUNT.email)
    .maybeSingle();

  if (!error && !data) {
    await supabaseClient.from("profiles").insert([DEFAULT_ADMIN_ACCOUNT]);
  }
}

async function fetchVacanciesFromDB() {
  if (!supabaseClient) return [];
  const { data, error } = await supabaseClient
    .from("vacancies")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Error fetching vacancies:", error);
    return [];
  }
  return data || [];
}

async function fetchApplicationsFromDB() {
  if (!supabaseClient) return [];
  const { data, error } = await supabaseClient
    .from("applications")
    .select("*")
    .order("id", { ascending: false });
  if (error) {
    console.error("Error fetching applications:", error);
    return [];
  }
  return (data || []).map(normalizeApplicationRow);
}

async function loadSavedJobsFromDB() {
  if (!supabaseClient || !isApplicantLoggedIn()) {
    state.savedJobIds = [];
    return;
  }
  const { data, error } = await supabaseClient
    .from("saved_jobs")
    .select("vacancy_id")
    .ilike("user_email", state.session.email);
  if (error) {
    console.error("Error loading saved jobs:", error);
    state.savedJobIds = [];
    return;
  }
  state.savedJobIds = (data || []).map((row) => String(row.vacancy_id));
}

async function toggleSaveJob(jobId) {
  if (!isApplicantLoggedIn()) {
    if (loginError) loginError.textContent = "Please sign in as an applicant to save vacancies.";
    showModal(loginModal);
    return;
  }
  if (!supabaseClient) return;

  const jobKey = String(jobId);
  const alreadySaved = state.savedJobIds.includes(jobKey);

  if (alreadySaved) {
    const { error } = await supabaseClient
      .from("saved_jobs")
      .delete()
      .ilike("user_email", state.session.email)
      .eq("vacancy_id", jobId);
    if (error) {
      alert("Failed to remove saved job: " + error.message);
      return;
    }
    state.savedJobIds = state.savedJobIds.filter((id) => id !== jobKey);
  } else {
    const { error } = await supabaseClient.from("saved_jobs").insert([
      {
        user_email: state.session.email,
        vacancy_id: jobId
      }
    ]);
    if (error) {
      alert("Failed to save job: " + error.message);
      return;
    }
    state.savedJobIds.push(jobKey);
  }

  renderVacancies();
}

async function updateProfilePasswordDB(email, newPassword) {
  if (!supabaseClient) return { error: new Error("Database client unavailable") };
  return await supabaseClient
    .from("profiles")
    .update({ password: newPassword })
    .ilike("email", email);
}

async function refreshAllFromDB() {
  let rawVacancies = await fetchVacanciesFromDB();
  if (rawVacancies.length === 0 && supabaseClient) {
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

function renderUserDashboard() {
  if (!isApplicantLoggedIn() || !userAppsTbody) return;
  const emailLower = state.session.email.toLowerCase();
  const mine = state.applications.filter((a) => (a.email || "").toLowerCase() === emailLower);

  if (userDashName) userDashName.textContent = state.session.name;
  if (userDashMeta) {
    userDashMeta.textContent = `${state.session.email}${
      state.session.phone ? " • " + state.session.phone : ""
    }`;
  }
  if (userKpiTotal) userKpiTotal.textContent = mine.length;
  if (userKpiReview) {
    userKpiReview.textContent = mine.filter((a) => a.status === "Under Review").length;
  }
  if (userKpiShortlisted) {
    userKpiShortlisted.textContent = mine.filter((a) => a.status === "Shortlisted").length;
  }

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
            <button
              type="button"
              class="btn btn-danger-outline btn-sm"
              onclick="withdrawApplication('${escapeHtml(app.trackingId)}')"
            >
              Withdraw
            </button>
          </td>
        </tr>
      `;
    })
    .join("");
}

async function withdrawApplication(trackingId) {
  if (!supabaseClient) return;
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
  const onlySaved = Boolean(savedOnlyFilter && savedOnlyFilter.checked);

  return state.vacancies.filter((job) => {
    const matchesSearch =
      !q ||
      (job.title || "").toLowerCase().includes(q) ||
      (job.department || "").toLowerCase().includes(q) ||
      (job.refCode || "").toLowerCase().includes(q) ||
      (job.summary || "").toLowerCase().includes(q);
    const matchesCategory = cat === "all" || job.category === cat;
    const matchesCampus = camp === "all" || job.campus === camp;
    const matchesStatus = stat === "all" || job.status === stat;
    const matchesSaved = !onlySaved || state.savedJobIds.includes(String(job.id));

    return matchesSearch && matchesCategory && matchesCampus && matchesStatus && matchesSaved;
  });
}

function renderVacancies() {
  if (!vacancyGrid) return;
  const filtered = getFilteredVacancies();
  updateStats();

  if (resultsCount) {
    resultsCount.textContent = `Showing ${filtered.length} ${
      filtered.length === 1 ? "vacancy" : "vacancies"
    }`;
  }

  if (filtered.length === 0) {
    vacancyGrid.innerHTML = "";
    if (emptyState) emptyState.classList.remove("hidden");
    return;
  }

  if (emptyState) emptyState.classList.add("hidden");
  vacancyGrid.innerHTML = filtered
    .map((job) => {
      const isClosed = job.status === "Closed";
      const badgeClass = isClosed
        ? "status-rejected"
        : job.status === "Closing Soon"
        ? "status-closing"
        : "status-open";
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
            <button
              type="button"
              class="btn btn-outline btn-sm"
              onclick="toggleSaveJob('${escapeHtml(String(job.id))}')"
            >
              ${isSaved ? "Saved" : "Save"}
            </button>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              onclick="openJobDetail('${escapeHtml(String(job.id))}')"
            >
              Details
            </button>
            <button
              type="button"
              class="btn btn-primary btn-sm"
              ${isClosed ? "disabled" : ""}
              onclick="openApplyModal('${escapeHtml(String(job.id))}')"
            >
              ${isClosed ? "Closed" : "Apply Now"}
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

function getFilteredApplications() {
  const q = (adminAppSearch ? adminAppSearch.value : "").trim().toLowerCase();
  const st = adminAppStatusFilter ? adminAppStatusFilter.value : "all";

  return state.applications.filter((app) => {
    const matchesQuery =
      !q ||
      (app.trackingId || "").toLowerCase().includes(q) ||
      (app.name || "").toLowerCase().includes(q) ||
      (app.email || "").toLowerCase().includes(q) ||
      (app.jobTitle || "").toLowerCase().includes(q);
    const matchesStatus = st === "all" || app.status === st;
    return matchesQuery && matchesStatus;
  });
}

function renderAdminTables() {
  updateStats();

  if (adminJobsTbody) {
    const jq = (adminJobSearch ? adminJobSearch.value : "").trim().toLowerCase();
    const jcat = adminJobCategoryFilter ? adminJobCategoryFilter.value : "all";
    const filteredJobs = state.vacancies.filter((job) => {
      const matchesQ =
        !jq ||
        (job.refCode || "").toLowerCase().includes(jq) ||
        (job.title || "").toLowerCase().includes(jq) ||
        (job.department || "").toLowerCase().includes(jq) ||
        (job.campus || "").toLowerCase().includes(jq);
      const matchesCat = jcat === "all" || job.category === jcat;
      return matchesQ && matchesCat;
    });

    adminJobsTbody.innerHTML = filteredJobs
      .map((job) => {
        const badgeClass =
          job.status === "Closed"
            ? "status-rejected"
            : job.status === "Closing Soon"
            ? "status-closing"
            : "status-open";
        const appCount = state.applications.filter(
          (a) => String(a.vacancyId) === String(job.id) || a.refCode === job.refCode
        ).length;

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
            <td>${escapeHtml(String(job.positions))} (${appCount})</td>
            <td>${escapeHtml(job.deadline)}</td>
            <td><span class="status-badge ${badgeClass}">${escapeHtml(job.status)}</span></td>
            <td>
              <div class="action-group">
                <button
                  type="button"
                  class="btn btn-outline btn-sm"
                  onclick="openEditVacancyModal('${escapeHtml(String(job.id))}')"
                >
                  Edit
                </button>
                <button
                  type="button"
                  class="btn btn-danger-outline btn-sm"
                  onclick="deleteVacancy('${escapeHtml(String(job.id))}')"
                >
                  Delete
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  if (!adminAppsTbody) return;
  const apps = getFilteredApplications();
  if (apps.length === 0) {
    adminAppsTbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; color:var(--ink-muted);">
          No matching applications found.
        </td>
      </tr>
    `;
    return;
  }

  adminAppsTbody.innerHTML = apps
    .map((app) => {
      const badgeClass = getAppStatusClass(app.status);
      const docInfo =
        [
          app.portfolio
            ? `<a href="${escapeHtml(app.portfolio)}" target="_blank" rel="noopener">Link</a>`
            : null,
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
              <select
                class="status-select"
                onchange="updateApplicationStatus('${escapeHtml(app.trackingId)}', this.value)"
              >
                <option value="Submitted" ${app.status === "Submitted" ? "selected" : ""}>Submitted</option>
                <option value="Under Review" ${app.status === "Under Review" ? "selected" : ""}>Under Review</option>
                <option value="Shortlisted" ${app.status === "Shortlisted" ? "selected" : ""}>Shortlisted</option>
                <option value="Rejected" ${app.status === "Rejected" ? "selected" : ""}>Rejected</option>
              </select>
              <button
                type="button"
                class="btn btn-outline btn-sm"
                onclick="openApplicantDetail('${escapeHtml(app.trackingId)}')"
              >
                View
              </button>
              <button
                type="button"
                class="btn btn-danger-outline btn-sm"
                onclick="deleteApplication('${escapeHtml(app.trackingId)}')"
              >
                Delete
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

async function deleteApplication(trackingId) {
  if (!confirm(`Are you sure you want to permanently delete application ${trackingId}?`)) {
    return;
  }

  if (!supabaseClient) {
    alert("Database client unavailable.");
    return;
  }

  const { error } = await supabaseClient
    .from("applications")
    .delete()
    .eq("tracking_id", trackingId);

  if (error) {
    alert("Failed to delete application: " + error.message);
    return;
  }

  state.applications = state.applications.filter((a) => a.trackingId !== trackingId);
  updateStats();
  renderAdminTables();
  if (typeof renderUserDashboard === "function") {
    renderUserDashboard();
  }
}

async function deleteVacancy(jobId) {
  if (!confirm("Are you sure you want to delete this vacancy?")) return;
  if (!supabaseClient) return;

  const { error } = await supabaseClient.from("vacancies").delete().eq("id", jobId);
  if (error) {
    alert("Failed to delete vacancy: " + error.message);
    return;
  }

  state.vacancies = state.vacancies.filter((j) => String(j.id) !== String(jobId));
  renderVacancies();
  if (isAdminLoggedIn()) renderAdminTables();
}

async function updateApplicationStatus(trackingId, newStatus) {
  const target = state.applications.find((a) => a.trackingId === trackingId);
  if (!target || !supabaseClient) return;

  const { error } = await supabaseClient
    .from("applications")
    .update({ status: newStatus })
    .eq("tracking_id", trackingId);

  if (error) {
    alert("Failed to update status: " + error.message);
    return;
  }

  target.status = newStatus;
  if (isAdminLoggedIn()) renderAdminTables();
  if (isApplicantLoggedIn()) renderUserDashboard();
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

  showModal(detailModal);
}

function openApplyModal(jobId) {
  const job = state.vacancies.find((item) => String(item.id) === String(jobId));
  if (!job || job.status === "Closed") return;

  state.selectedJobId = job.id;
  if (applyRef) applyRef.textContent = job.refCode;
  if (applyTitle) applyTitle.textContent = `Apply: ${job.title}`;
  if (applyJobId) applyJobId.value = job.id;

  if (applicationForm) {
    applicationForm.reset();
    if (isApplicantLoggedIn()) {
      const nameEl = document.getElementById("applicant-name");
      const emailEl = document.getElementById("applicant-email");
      const phoneEl = document.getElementById("applicant-phone");
      if (nameEl) nameEl.value = state.session.name || "";
      if (emailEl) emailEl.value = state.session.email || "";
      if (phoneEl) phoneEl.value = state.session.phone || "";
    }
    applicationForm.classList.remove("hidden");
  }
  if (applyReceipt) applyReceipt.classList.add("hidden");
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
  if (postModalTitle) postModalTitle.textContent = "Edit Vacancy";

  const titleEl = document.getElementById("post-title");
  const deptEl = document.getElementById("post-department");
  const catEl = document.getElementById("post-category");
  const campEl = document.getElementById("post-campus");
  const typeEl = document.getElementById("post-type");
  const posEl = document.getElementById("post-positions");
  const salEl = document.getElementById("post-salary");
  const deadEl = document.getElementById("post-deadline");
  const qualEl = document.getElementById("post-qualifications");
  const sumEl = document.getElementById("post-summary");

  if (titleEl) titleEl.value = job.title || "";
  if (deptEl) deptEl.value = job.department || "";
  if (catEl) catEl.value = job.category || "Academic";
  if (campEl) campEl.value = job.campus || "Main Campus (Bule Hora)";
  if (typeEl) typeEl.value = job.type || "Full-Time Permanent";
  if (posEl) posEl.value = job.positions || 1;
  if (salEl) salEl.value = job.salaryScale || "";
  if (deadEl) deadEl.value = job.deadline || "";
  if (qualEl) qualEl.value = (job.qualifications || []).join("\n");
  if (sumEl) sumEl.value = job.summary || "";

  showModal(postModal);
}

function openApplicantDetail(trackingId) {
  const app = state.applications.find((a) => a.trackingId === trackingId);
  if (!app) return;

  if (appDetailTracking) appDetailTracking.textContent = `${app.trackingId} • ${app.status}`;
  if (appDetailTitle) appDetailTitle.textContent = app.name;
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
        <div><strong>CV File:</strong> ${escapeHtml(app.fileName || "None attached")}</div>
      </div>
      <h4>Cover Letter / Summary</h4>
      <p>${escapeHtml(app.coverLetter || "")}</p>
    `;
  }

  showModal(appDetailModal);
}

// Event Listeners
document.querySelectorAll("[data-close-modal]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const modalId = btn.getAttribute("data-close-modal");
    hideModal(document.getElementById(modalId));
  });
});

document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) hideModal(backdrop);
  });
});

document.querySelectorAll(".lang-btn").forEach((btn) => {
  btn.addEventListener("click", () => applyLanguage(btn.dataset.lang));
});

[searchInput, categoryFilter, campusFilter, statusFilter].forEach((el) => {
  if (el) {
    el.addEventListener("input", renderVacancies);
    el.addEventListener("change", renderVacancies);
  }
});

if (savedOnlyFilter) {
  savedOnlyFilter.addEventListener("change", renderVacancies);
}

function resetAllFilters() {
  if (searchInput) searchInput.value = "";
  if (categoryFilter) categoryFilter.value = "all";
  if (campusFilter) campusFilter.value = "all";
  if (statusFilter) statusFilter.value = "all";
  if (savedOnlyFilter) savedOnlyFilter.checked = false;
  renderVacancies();
}

if (resetFiltersBtn) resetFiltersBtn.addEventListener("click", resetAllFilters);
if (emptyResetBtn) emptyResetBtn.addEventListener("click", resetAllFilters);

if (detailApplyBtn) {
  detailApplyBtn.addEventListener("click", () => {
    const currentId = state.selectedJobId;
    hideModal(detailModal);
    if (currentId) openApplyModal(currentId);
  });
}

if (applicationForm) {
  applicationForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!supabaseClient) {
      alert("Database client unavailable.");
      return;
    }

    const jobId = applyJobId ? applyJobId.value : state.selectedJobId;
    const job = state.vacancies.find((item) => String(item.id) === String(jobId));
    if (!job) return;

    const fullName = document.getElementById("applicant-name").value.trim();
    const email = document.getElementById("applicant-email").value.trim();
    const phone = document.getElementById("applicant-phone").value.trim();
    const qualification = document.getElementById("applicant-qualification").value;
    const experience = Number(document.getElementById("applicant-experience").value || 0);
    const cgpa = document.getElementById("applicant-cgpa").value.trim();
    const portfolio = document.getElementById("applicant-portfolio").value.trim();
    const coverLetter = document.getElementById("applicant-cover").value.trim();
    const cvInput = document.getElementById("applicant-cv");
    const cvFile = cvInput && cvInput.files && cvInput.files[0] ? cvInput.files[0] : null;

    const alreadyApplied = state.applications.some(
      (a) =>
        (a.email || "").toLowerCase() === email.toLowerCase() &&
        (String(a.vacancyId) === String(job.id) || a.refCode === job.refCode)
    );
    if (alreadyApplied) {
      alert("You have already submitted an application for this position with this email.");
      return;
    }

    let fileName = cvFile ? cvFile.name : "";
    let uploadedUrl = portfolio;

    if (cvFile) {
      const safeName = `${Date.now()}_${cvFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { error: uploadError } = await supabaseClient.storage
        .from("cvs")
        .upload(safeName, cvFile);
      if (uploadError) {
        console.warn("CV upload warning:", uploadError.message);
      } else {
        const { data: pubData } = supabaseClient.storage.from("cvs").getPublicUrl(safeName);
        if (pubData && pubData.publicUrl) {
          uploadedUrl = uploadedUrl || pubData.publicUrl;
        }
      }
    }

    const trackingId = `BHU-APP-${Math.floor(100000 + Math.random() * 900000)}`;
    const submittedAt = new Date().toISOString().slice(0, 10);

    const payload = {
      tracking_id: trackingId,
      vacancy_id: job.id,
      full_name: fullName,
      email,
      phone,
      qualification,
      experience_years: experience,
      cgpa,
      portfolio_url: uploadedUrl,
      file_name: fileName,
      cover_letter: coverLetter,
      job_title: job.title,
      ref_code: job.refCode,
      campus: job.campus,
      status: "Submitted",
      submitted_at: submittedAt
    };

    const { data: insertedRow, error } = await supabaseClient
      .from("applications")
      .insert([payload])
      .select()
      .maybeSingle();

    if (error) {
      alert("Failed to submit application: " + error.message);
      return;
    }

    const normalized = normalizeApplicationRow(insertedRow || payload);
    state.applications.unshift(normalized);
    updateStats();
    if (isApplicantLoggedIn()) renderUserDashboard();
    if (isAdminLoggedIn()) renderAdminTables();

    if (receiptTrackingId) receiptTrackingId.textContent = trackingId;
    if (receiptSummary) {
      receiptSummary.innerHTML = `
        <div><strong>Applicant:</strong> ${escapeHtml(fullName)}</div>
        <div><strong>Position:</strong> ${escapeHtml(job.title)} (${escapeHtml(job.refCode)})</div>
        <div><strong>Date:</strong> ${escapeHtml(submittedAt)}</div>
      `;
    }
    applicationForm.classList.add("hidden");
    if (applyReceipt) applyReceipt.classList.remove("hidden");
  });
}

if (openPostModalBtn) openPostModalBtn.addEventListener("click", openNewVacancyModal);
if (adminPostBtn) adminPostBtn.addEventListener("click", openNewVacancyModal);

if (postVacancyForm) {
  postVacancyForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!supabaseClient) return;

    const editingId = editJobIdInput ? editJobIdInput.value : "";
    const title = document.getElementById("post-title").value.trim();
    const department = document.getElementById("post-department").value.trim();
    const category = document.getElementById("post-category").value;
    const campus = document.getElementById("post-campus").value;
    const employmentType = document.getElementById("post-type").value;
    const positions = Number(document.getElementById("post-positions").value || 1);
    const salaryScale = document.getElementById("post-salary").value.trim();
    const deadline = document.getElementById("post-deadline").value;
    const qualifications = document
      .getElementById("post-qualifications")
      .value.split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const summary = document.getElementById("post-summary").value.trim();

    if (editingId) {
      const { error } = await supabaseClient
        .from("vacancies")
        .update({
          title,
          department,
          category,
          campus,
          employment_type: employmentType,
          positions,
          salary_scale: salaryScale,
          deadline,
          qualifications,
          summary
        })
        .eq("id", editingId);

      if (error) {
        alert("Failed to update vacancy: " + error.message);
        return;
      }
    } else {
      const refCode = `BHU-HR-2026-${String(Math.floor(10 + Math.random() * 89))}`;
      const { error } = await supabaseClient.from("vacancies").insert([
        {
          ref_code: refCode,
          title,
          department,
          category,
          campus,
          employment_type: employmentType,
          positions,
          salary_scale: salaryScale,
          deadline,
          status: "Open",
          summary,
          qualifications,
          responsibilities: []
        }
      ]);

      if (error) {
        alert("Failed to publish vacancy: " + error.message);
        return;
      }
    }

    await refreshAllFromDB();
    renderVacancies();
    if (isAdminLoggedIn()) renderAdminTables();
    hideModal(postModal);
  });
}

if (openLoginBtn) {
  openLoginBtn.addEventListener("click", () => {
    if (loginError) loginError.textContent = "";
    if (loginForm) loginForm.reset();
    showModal(loginModal);
  });
}

if (openSignupBtn) {
  openSignupBtn.addEventListener("click", () => {
    if (signupError) signupError.textContent = "";
    if (signupForm) signupForm.reset();
    showModal(signupModal);
  });
}

if (heroSignupBtn) {
  heroSignupBtn.addEventListener("click", () => {
    if (signupError) signupError.textContent = "";
    if (signupForm) signupForm.reset();
    showModal(signupModal);
  });
}

if (switchToSignupBtn) {
  switchToSignupBtn.addEventListener("click", () => {
    hideModal(loginModal);
    if (signupError) signupError.textContent = "";
    showModal(signupModal);
  });
}

if (switchToLoginBtn) {
  switchToLoginBtn.addEventListener("click", () => {
    hideModal(signupModal);
    if (loginError) loginError.textContent = "";
    showModal(loginModal);
  });
}

if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!supabaseClient) return;
    if (loginError) loginError.textContent = "";

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    const { data: profile, error } = await supabaseClient
      .from("profiles")
      .select("*")
      .ilike("email", email)
      .maybeSingle();

    if (error || !profile || profile.password !== password) {
      if (loginError) loginError.textContent = "Invalid email or password.";
      return;
    }

    state.session = {
      name: profile.name || email,
      email: profile.email,
      phone: profile.phone || "",
      role: profile.role || "applicant"
    };
    state.previewPublicInAdmin = false;
    saveSession(state.session);
    await loadSavedJobsFromDB();
    hideModal(loginModal);
    syncWorkspaceUI();
  });
}

if (signupForm) {
  signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!supabaseClient) return;
    if (signupError) signupError.textContent = "";

    const name = document.getElementById("signup-name").value.trim();
    const email = document.getElementById("signup-email").value.trim();
    const phone = document.getElementById("signup-phone").value.trim();
    const password = document.getElementById("signup-password").value;

    const { data: existing } = await supabaseClient
      .from("profiles")
      .select("id")
      .ilike("email", email)
      .maybeSingle();

    if (existing) {
      if (signupError) signupError.textContent = "An account with this email already exists.";
      return;
    }

    const { error } = await supabaseClient.from("profiles").insert([
      {
        name,
        email,
        phone,
        password,
        role: "applicant"
      }
    ]);

    if (error) {
      if (signupError) signupError.textContent = "Registration failed: " + error.message;
      return;
    }

    state.session = { name, email, phone, role: "applicant" };
    state.previewPublicInAdmin = false;
    saveSession(state.session);
    await loadSavedJobsFromDB();
    hideModal(signupModal);
    syncWorkspaceUI();
  });
}

function handleLogout() {
  state.session = null;
  state.savedJobIds = [];
  state.previewPublicInAdmin = false;
  saveSession(null);
  syncWorkspaceUI();
}

if (userLogoutBtn) userLogoutBtn.addEventListener("click", handleLogout);
if (adminLogoutBtn) adminLogoutBtn.addEventListener("click", handleLogout);

if (adminSwitchToPublicBtn) {
  adminSwitchToPublicBtn.addEventListener("click", () => {
    state.previewPublicInAdmin = !state.previewPublicInAdmin;
    syncWorkspaceUI();
  });
}

function openSecurityModal() {
  if (adminSecError) adminSecError.textContent = "";
  if (adminSecSuccess) adminSecSuccess.textContent = "";
  if (adminSecurityForm) adminSecurityForm.reset();
  showModal(adminSecurityModal);
}

if (openAdminSecurityBtn) openAdminSecurityBtn.addEventListener("click", openSecurityModal);
if (adminSecurityBannerBtn) adminSecurityBannerBtn.addEventListener("click", openSecurityModal);

if (adminSecurityForm) {
  adminSecurityForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!supabaseClient || !isAdminLoggedIn()) return;
    if (adminSecError) adminSecError.textContent = "";
    if (adminSecSuccess) adminSecSuccess.textContent = "";

    const currentPass = document.getElementById("admin-current-password").value;
    const newPass = document.getElementById("admin-new-password").value;
    const confirmPass = document.getElementById("admin-confirm-password").value;

    if (newPass.length < 6) {
      if (adminSecError) adminSecError.textContent = "New password must be at least 6 characters.";
      return;
    }
    if (newPass !== confirmPass) {
      if (adminSecError) adminSecError.textContent = "New passwords do not match.";
      return;
    }

    const { data: profile, error: fetchErr } = await supabaseClient
      .from("profiles")
      .select("password")
      .ilike("email", state.session.email)
      .maybeSingle();

    if (fetchErr || !profile || profile.password !== currentPass) {
      if (adminSecError) adminSecError.textContent = "Current password is incorrect.";
      return;
    }

    const { error: updErr } = await updateProfilePasswordDB(state.session.email, newPass);
    if (updErr) {
      if (adminSecError) adminSecError.textContent = "Failed to update password: " + updErr.message;
      return;
    }

    if (adminSecSuccess) adminSecSuccess.textContent = "Password updated successfully.";
    adminSecurityForm.reset();
  });
}

document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const targetTab = btn.getAttribute("data-admin-tab");
    document.querySelectorAll("[data-admin-tab]").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    document.querySelectorAll(".admin-tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== targetTab);
    });
  });
});

if (adminAppSearch) adminAppSearch.addEventListener("input", renderAdminTables);
if (adminAppStatusFilter) adminAppStatusFilter.addEventListener("change", renderAdminTables);
if (adminJobSearch) adminJobSearch.addEventListener("input", renderAdminTables);
if (adminJobCategoryFilter) adminJobCategoryFilter.addEventListener("change", renderAdminTables);

function downloadCsv(filename, rows) {
  const csvContent = rows
    .map((row) =>
      row
        .map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`)
        .join(",")
    )
    .join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

if (exportCsvBtn) {
  exportCsvBtn.addEventListener("click", () => {
    const rows = [
      [
        "Tracking ID",
        "Applicant Name",
        "Email",
        "Phone",
        "Position",
        "Ref Code",
        "Qualification",
        "Experience (Yrs)",
        "CGPA",
        "Status",
        "Submitted Date"
      ],
      ...getFilteredApplications().map((a) => [
        a.trackingId,
        a.name,
        a.email,
        a.phone,
        a.jobTitle,
        a.refCode,
        a.qualification,
        a.experience,
        a.cgpa,
        a.status,
        a.submittedAt
      ])
    ];
    downloadCsv("bhu_applications.csv", rows);
  });
}

if (exportVacanciesCsvBtn) {
  exportVacanciesCsvBtn.addEventListener("click", () => {
    const rows = [
      ["Ref Code", "Title", "Department", "Category", "Campus", "Positions", "Deadline", "Status"],
      ...state.vacancies.map((j) => [
        j.refCode,
        j.title,
        j.department,
        j.category,
        j.campus,
        j.positions,
        j.deadline,
        j.status
      ])
    ];
    downloadCsv("bhu_vacancies.csv", rows);
  });
}

async function initApp() {
  initDates();
  applyLanguage(state.lang);
  await ensureDefaultAdminInDB();
  await refreshAllFromDB();
  syncWorkspaceUI();
}

initApp();