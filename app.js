const SUPABASE_URL = "https://efeayniqqqthzfkmwkia.supabase.co";
const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_sB4e5aWKf_dmlwmwJWDxjg_r2YBleoD";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

/* =========================================================
   STATE
========================================================= */

const state = {
  user: null,
  profile: null,
  page: "home",
  role: "student",
  replayCache: [],
  classes: [],
  notifications: []
};

// V20: expose a read-only identity accessor for account-scoped local-only tools.
// No profile data or authentication token is exposed to the browser feature modules.
window.smartAcademyGetUserId = () => state.user?.id || null;

/* =========================================================
   SMART ACADEMY THEME — SINGLE SOURCE OF TRUTH
========================================================= */

const SMART_THEME_KEY = "smart-academy-theme";

function applySmartTheme(theme) {
  const safeTheme = theme === "light" ? "light" : "dark";

  document.documentElement.dataset.theme = safeTheme;
  document.body?.classList.toggle("light-mode", safeTheme === "light");
  document.body?.classList.toggle("dark-mode", safeTheme === "dark");

  try {
    localStorage.setItem(SMART_THEME_KEY, safeTheme);
  } catch (error) {
    console.warn("Theme preference could not be saved:", error);
  }

  return safeTheme;
}

function initializeSmartTheme() {
  let savedTheme = "dark";

  try {
    savedTheme = localStorage.getItem(SMART_THEME_KEY) || "dark";
  } catch (error) {
    console.warn("Theme preference could not be read:", error);
  }

  applySmartTheme(savedTheme);
}

initializeSmartTheme();

/* =========================================================
   HELPERS
========================================================= */

const $ = (selector) => document.querySelector(selector);

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#004099;"
  }[char]));
}

function showToast(message) {
  const el = $("#toast");

  if (!el) return;

  el.textContent = message;
  el.style.display = "block";

  clearTimeout(showToast.timer);

  showToast.timer = setTimeout(() => {
    el.style.display = "none";
  }, 2800);
}

function openModal(html) {
  const content = $("#modalContent");
  const modal = $("#modal");

  if (!content || !modal) return;

  content.innerHTML = html;
  modal.classList.remove("hidden");
}

function closeModal() {
  $("#modal")?.classList.add("hidden");
}

window.closeModal = closeModal;

/* =========================================================
   CLASS CODE GENERATOR
========================================================= */

function generateClassCode() {
  const characters =
    "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  let code = "";

  for (let i = 0; i < 6; i++) {
    code +=
      characters[
        Math.floor(
          Math.random() * characters.length
        )
      ];
  }

  return `ST-${code}`;
}

/* =========================================================
   ROLE HELPERS
========================================================= */

const VALID_ROLES = [
  "student",
  "teacher",
  "parent"
];

function getDisplayName(user = state.user) {
  return (
    state.profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "User"
  );
}


/* =========================================================
   NAVIGATION
========================================================= */

const NAV = {
  student: [
    ["home", "⌂", "Home"],
    ["classes", "▣", "Classes"],
    ["live-classroom", "●", "LIVE Classroom"],
    ["replay", "▶", "Replay"],
    ["homework", "✓", "Homework"],
    ["notes", "✎", "Notes"],
    ["quiz", "?", "Quiz"],
    ["progress", "↗", "Progress"],
    ["calendar", "▦", "Calendar"],
    ["attendance", "✓", "Attendance"],
    ["grades", "▤", "Gradebook"],
    ["resources", "▣", "Resources"],
    ["planner", "◷", "Study Planner"],
    ["console", "⌘", "Console"],
    ["learning-path", "⌁", "Learning Path"],
    ["flashcards", "▤", "Flashcards"],
    ["bookmarks", "☆", "Smart Bookmarks"],
    ["exam-center", "◎", "Exam Center"],
    ["reports", "▥", "Reports"],
    ["chat", "◌", "Messages"],
    ["notifications", "🔔", "Notifications"],
    ["profile", "◉", "Profile"]
  ],

  teacher: [
    ["home", "⌂", "Dashboard"],
    ["classes", "▣", "Classes"],
    ["live-classroom", "●", "LIVE Classroom"],
    ["class-pricing", "◇", "Class Pricing"],
    ["replay", "▶", "Replay"],
    ["homework", "✓", "Homework"],
    ["notes", "✎", "Notes"],
    ["quiz", "?", "Quiz"],
    ["calendar", "▦", "Calendar"],
    ["attendance", "✓", "Attendance"],
    ["grades", "▤", "Gradebook"],
    ["resources", "▣", "Resources"],
    ["planner", "◷", "Study Planner"],
    ["console", "⌘", "Console"],
    ["exam-center", "◎", "Exam Builder"],
    ["reports", "▥", "Reports"],
    ["chat", "◌", "Messages"],
    ["notifications", "🔔", "Notifications"],
    ["earnings", "RM", "Earnings"],
    ["profile", "◉", "Profile"]
  ],

  parent: [
    ["home", "⌂", "Overview"],
    ["classes", "▣", "My Child's Classes"],
    ["homework", "✓", "Homework"],
    ["grades", "▤", "Quiz Results"],
    ["attendance", "◷", "Attendance"],
    ["reports", "▥", "Academic Analytics"],
    ["notifications", "🔔", "Notifications"],
    ["profile", "◉", "Profile"]
  ]
};

function renderNav() {

  const items = NAV[state.role] || NAV.student;

  const sidebar = $("#sidebarNav");
  const mobile = $("#mobileNav");

  if (sidebar) {

    sidebar.innerHTML = items
      .map(
        ([id, icon, label]) => `
          <button
            data-page="${id}"
            class="${state.page === id ? "active" : ""}">
            <span class="nav-icon">${icon}</span>
            <span>${escapeHtml(label)}</span>
          </button>
        `
      )
      .join("");
  }

  if (mobile) {

    mobile.innerHTML = items
      .slice(0, 5)
      .map(
        ([id, icon, label]) => `
          <button
            data-page="${id}"
            class="${state.page === id ? "active" : ""}">
            <span class="nav-icon">${icon}</span>
            <span>${escapeHtml(label)}</span>
          </button>
        `
      )
      .join("");
  }
}

/* =========================================================
   PROFILE
========================================================= */

async function ensureRoleApplication(user = state.user) {
  if (!user || !supabaseClient) return false;

  // Teacher remains approval-based. Parent activation is handled by the database signup trigger;
  // Parent academic access remains restricted to approved parent_children relationships.
  const requestedRole = user.user_metadata?.requested_account_type;
  if (requestedRole !== "teacher") return true;

  const { error } = await supabaseClient
    .from("account_role_applications")
    .insert({
      user_id: user.id,
      requested_role: requestedRole
    });

  // A unique (user_id, requested_role) constraint makes this safe to retry
  // after login without creating duplicate applications.
  if (error && error.code !== "23505") {
    console.warn("Role application could not be submitted:", error);
    return false;
  }
  return true;
}

async function loadProfile() {
  if (!state.user) return;

  const metadata = state.user.user_metadata || {};
  const displayName =
    metadata.full_name ||
    state.user.email?.split("@")[0] ||
    "User";

  let { data, error } = await supabaseClient
    .from("profiles")
    .select("*")
    .eq("id", state.user.id)
    .maybeSingle();

  if (error) {
    console.warn("Profile read error:", error);
  }

  // Create only the columns explicitly permitted for authenticated users.
  // The database supplies role='student'; the client never writes profiles.role.
  if (!data && !error) {
    const { error: insertError } = await supabaseClient
      .from("profiles")
      .insert({
        id: state.user.id,
        full_name: displayName
      });

    if (insertError && insertError.code !== "23505") {
      console.warn("Profile creation error:", insertError);
    }

    const profileResult = await supabaseClient
      .from("profiles")
      .select("*")
      .eq("id", state.user.id)
      .maybeSingle();

    data = profileResult.data || null;
    if (profileResult.error) {
      console.warn("Profile reload error:", profileResult.error);
    }
  }

  const databaseRole =
    VALID_ROLES.includes(data?.role)
      ? data.role
      : "student";

  state.profile = {
    ...(data || {}),
    id: state.user.id,
    full_name: data?.full_name || displayName,
    role: databaseRole
  };

  state.role = databaseRole;

  // Only creates a pending request. It cannot promote the user's role.
  try {
    await ensureRoleApplication(state.user);
  } catch (applicationError) {
    console.warn("Role application submission error:", applicationError);
  }

  console.log("CURRENT ROLE:", databaseRole);
}

/* =========================================================
   SHOW APP
========================================================= */

async function showApp() {
  $("#splash")?.classList.add("hidden");
  $("#authScreen")?.classList.add("hidden");
  $("#appShell")?.classList.remove("hidden");

  updateAvatar();

  const requestedPage = new URLSearchParams(location.search).get("page");
  state.page = requestedPage === "live-classroom" ? "live-classroom" : "home";

  await renderPage();
}

/* =========================================================
   START APP
========================================================= */

async function startApp() {
  await runV17Intro();
  const { data, error } =
    await supabaseClient.auth.getSession();

  if (error) {
    console.error(
      "Session error:",
      error
    );
  }

  if (data?.session) {
    state.user = data.session.user;

    await loadProfile();

    await showApp();

    return;
  }

  setTimeout(() => {
    $("#splash")?.classList.add("hidden");
    $("#authScreen")?.classList.remove("hidden");
  }, 900);
}

/* =========================================================
   AVATAR
========================================================= */

function updateAvatar() {
  const avatar = $("#avatar");

  if (!avatar) return;

  const name = getDisplayName();

  avatar.textContent =
    name
      .trim()
      .charAt(0)
      .toUpperCase() || "N";
}

/* =========================================================
   DATABASE LOADERS
========================================================= */

async function loadStudentClasses() {
  if (!state.user) return [];

  const { data, error } =
    await supabaseClient
      .from("class_members")
      .select(`
        id,
        class_id,
        status,
        classes (
          id,
          title,
          description,
          price,
          schedule_text,
          is_published,
          class_code,
          teacher_id,
          subjects (
            id,
            name
          ),
          profiles:teacher_id (
            full_name
          )
        )
      `)
      .eq(
        "student_id",
        state.user.id
      )
      .eq(
        "status",
        "active"
      );

  if (error) {
    console.warn(
      "Student classes:",
      error
    );

    return [];
  }

  return (data || [])
    .map((item) => item.classes)
    .filter(Boolean);
}

async function loadTeacherClasses() {
  if (!state.user) return [];

  const { data, error } =
    await supabaseClient
      .from("classes")
      .select(`
        id,
        title,
        description,
        price,
        schedule_text,
        is_published,
        class_code,
        created_at,
        subjects (
          id,
          name
        )
      `)
      .eq(
        "teacher_id",
        state.user.id
      )
      .order(
        "created_at",
        {
          ascending: false
        }
      );

  if (error) {
    console.warn(
      "Teacher classes:",
      error
    );

    return [];
  }

  return data || [];
}

async function loadPublishedClasses() {
  const { data, error } =
    await supabaseClient
      .from("classes")
      .select(`
        id,
        title,
        description,
        price,
        schedule_text,
        is_published,
        class_code,
        teacher_id,
        created_at,
        subjects (
          id,
          name
        ),
        profiles:teacher_id (
          full_name
        )
      `)
      .eq(
        "is_published",
        true
      )
      .order(
        "created_at",
        {
          ascending: false
        }
      );

  if (error) {
    console.warn(
      "Published classes:",
      error
    );

    return [];
  }

  return data || [];
}

async function loadNotifications() {
  if (!state.user) return [];

  const { data, error } =
    await supabaseClient
      .from("notifications")
      .select("*")
      .eq(
        "user_id",
        state.user.id
      )
      .order(
        "created_at",
        {
          ascending: false
        }
      )
      .limit(20);

  if (error) {
    console.warn(
      "Notifications:",
      error
    );

    state.notifications = [];

    return [];
  }

  state.notifications = data || [];

  return state.notifications;
}

/* =========================================================
   STUDENT DASHBOARD
========================================================= */

async function renderStudentHome() {
  const name =
    getDisplayName();

  const classes =
    await loadStudentClasses();

  $("#content").innerHTML = `
    <div class="page-head">

      <div>

        <div class="eyebrow">
          STUDENT DASHBOARD
        </div>

        <h1>
          Keep learning,
          ${escapeHtml(name)}.
        </h1>

        <p>
          Learn smarter. Go beyond the grade.
        </p>

      </div>

      <button
        class="primary-btn"
        data-page="classes">

        Find a Class

      </button>

    </div>

    <div class="stats-grid">

      <div class="stat-card">
        <span>📚</span>
        <strong>${classes.length}</strong>
        <small>My Classes</small>
      </div>

      <div class="stat-card">
        <span>🎥</span>
        <strong>${state.replayCache.length}</strong>
        <small>Class Replays</small>
      </div>

      <div class="stat-card">
        <span>🔥</span>
        <strong>0 days</strong>
        <small>Study Streak</small>
      </div>

      <div class="stat-card">
        <span>🏆</span>
        <strong>0 XP</strong>
        <small>Total XP</small>
      </div>

    </div>

    <div class="two-col">

      <div class="panel">

        <h2>
          My Classes
        </h2>

        ${
          classes.length
            ? classes
                .slice(0, 4)
                .map(
                  (c) => `
                    <div class="list-item">

                      <strong>
                        ${escapeHtml(c.title)}
                      </strong>

                      <br>

                      <small>
                        ${escapeHtml(
                          c.subjects?.name ||
                          "Subject"
                        )}

                        ${
                          c.schedule_text
                            ? " · " +
                              escapeHtml(
                                c.schedule_text
                              )
                            : ""
                        }

                      </small>

                    </div>
                  `
                )
                .join("")
            : `
              <div class="empty">

                <h3>
                  No classes yet
                </h3>

                <p>
                  Join your first class to start learning.
                </p>

              </div>
            `
        }

      </div>

      <div class="panel">

        <h2>
          Quick Actions
        </h2>

        <div class="card-grid">

          <button
            class="feature-card"
            data-page="classes">

            <h3>
              📚 Browse Classes
            </h3>

            <p>
              Explore available tuition classes.
            </p>

          </button>

          <button
            class="feature-card"
            data-page="replay">

            <h3>
              🎥 Watch Replay
            </h3>

            <p>
              Review your previous classes.
            </p>

          </button>

          <button
            class="feature-card"
            data-page="homework">

            <h3>
              📝 Homework
            </h3>

            <p>
              Check your assignments.
            </p>

          </button>

          <button
            class="feature-card"
            data-page="quiz">

            <h3>
              ❓ Quiz
            </h3>

            <p>
              Practice your knowledge.
            </p>

          </button>

        </div>

      </div>

    </div>
  `;
}

/* =========================================================
   TEACHER DASHBOARD
========================================================= */

async function renderTeacherHome() {
  const name =
    getDisplayName();

  const classes =
    await loadTeacherClasses();

  let studentCount = 0;

  for (const cls of classes) {

    const { count } =
      await supabaseClient
        .from("class_members")
        .select(
          "*",
          {
            count: "exact",
            head: true
          }
        )
        .eq(
          "class_id",
          cls.id
        )
        .eq(
          "status",
          "active"
        );

    studentCount += count || 0;
  }

  $("#content").innerHTML = `
    <div class="page-head">

      <div>

        <div class="eyebrow">
          TEACHER DASHBOARD
        </div>

        <h1>
          Welcome,
          ${escapeHtml(name)}.
        </h1>

        <p>
          Manage your classes and students.
        </p>

      </div>

      <button
        class="primary-btn"
        onclick="openCreateClassModal()">

        + Create Class

      </button>

    </div>

    <div class="stats-grid">

      <div class="stat-card">
        <span>👥</span>
        <strong>${studentCount}</strong>
        <small>Students</small>
      </div>

      <div class="stat-card">
        <span>📚</span>
        <strong>${classes.length}</strong>
        <small>Classes</small>
      </div>

      <div class="stat-card">
        <span>🎥</span>
        <strong>${state.replayCache.length}</strong>
        <small>Replays</small>
      </div>

      <div class="stat-card">
        <span>💰</span>
        <strong>RM0</strong>
        <small>Earnings</small>
      </div>

    </div>

    <div class="panel">

      <h2>
        My Classes
      </h2>

      ${
        classes.length
          ? `
            <div class="card-grid">

              ${classes
                .map(
                  (c) => `
                    <article class="class-card">

                      <div class="class-thumb">
                        📚
                      </div>

                      <div class="class-info">

                        <span class="badge">
                          ${escapeHtml(
                            c.subjects?.name ||
                            "Subject"
                          )}
                        </span>

                        <h3>
                          ${escapeHtml(c.title)}
                        </h3>

                        <p>
                          ${escapeHtml(
                            c.schedule_text ||
                            "Schedule not set"
                          )}
                        </p>

                        <div style="
                          margin:12px 0;
                          padding:10px 12px;
                          border-radius:12px;
                          background:rgba(0, 106, 255, .08);
                        ">

                          🔑
                          <strong>
                            Class Code:
                          </strong>

                          <strong>
                            ${escapeHtml(
                              c.class_code ||
                              "Not generated"
                            )}
                          </strong>

                        </div>

                        <p>
                          ${
                            c.is_published
                              ? "🟢 Published"
                              : "🟡 Draft"
                          }
                        </p>

                        <button
                          class="primary-btn"
                          onclick="openCreateLessonModal('${c.id}')">

                          + Add Lesson

                        </button>

                      </div>

                    </article>
                  `
                )
                .join("")}

            </div>
          `
          : `
            <div class="empty">

              <h3>
                No classes yet
              </h3>

              <p>
                Create your first tuition class.
              </p>

            </div>
          `
      }

    </div>
  `;
}

/* =========================================================
   TEACHER EARNINGS
========================================================= */

async function renderEarnings() {

  if (!state.user || state.role !== "teacher") {

    $("#content").innerHTML = `
      <div class="empty">

        <h3>Earnings unavailable</h3>

        <p>
          Only teacher accounts can view earnings.
        </p>

      </div>
    `;

    return;
  }

  const { data, error } =
    await supabaseClient
      .from("transactions")
      .select(`
        id,
        amount,
        currency,
        status,
        description,
        created_at
      `)
      .eq(
        "teacher_id",
        state.user.id
      )
      .order(
        "created_at",
        {
          ascending: false
        }
      );

  if (error) {

    console.error(
      "Earnings error:",
      error
    );

    $("#content").innerHTML = `
      <div class="empty">

        <h3>Unable to load earnings</h3>

        <p>
          ${escapeHtml(error.message)}
        </p>

      </div>
    `;

    return;
  }

  const transactions =
    data || [];

  let totalEarnings = 0;
  let monthlyEarnings = 0;
  let pendingAmount = 0;
  let paidTransactions = 0;

  const now =
    new Date();

  transactions.forEach(
    (transaction) => {

      const amount =
        Number(
          transaction.amount || 0
        );

      if (
        transaction.status === "paid"
      ) {

        totalEarnings +=
          amount;

        paidTransactions++;

        const date =
          new Date(
            transaction.created_at
          );

        if (
          date.getMonth() ===
            now.getMonth() &&
          date.getFullYear() ===
            now.getFullYear()
        ) {

          monthlyEarnings +=
            amount;

        }

      }

      if (
        transaction.status ===
        "pending"
      ) {

        pendingAmount +=
          amount;

      }

    }
  );

  const money =
    (amount) =>
      `RM ${amount.toFixed(2)}`;

  const formatDate =
    (date) => {

      if (!date) {
        return "-";
      }

      return new Date(
        date
      ).toLocaleDateString(
        "en-MY",
        {
          day: "numeric",
          month: "short",
          year: "numeric"
        }
      );

    };

  const transactionHTML =
    transactions.length

      ? transactions
          .map(
            (transaction) => {

              const status =
                transaction.status ||
                "pending";

              let statusIcon =
                "🟡";

              if (
                status === "paid"
              ) {
                statusIcon = "🟢";
              }

              if (
                status === "refunded"
              ) {
                statusIcon = "🔴";
              }

              return `
                <div
                  class="list-item"
                  style="
                    display:flex;
                    justify-content:space-between;
                    align-items:center;
                    gap:16px;
                    padding:18px;
                    flex-wrap:wrap;
                  "
                >

                  <div>

                    <strong>
                      ${escapeHtml(
                        transaction.description ||
                        "Tuition Payment"
                      )}
                    </strong>

                    <br>

                    <small>
                      ${formatDate(
                        transaction.created_at
                      )}
                    </small>

                  </div>

                  <div
                    style="
                      text-align:right;
                    "
                  >

                    <strong
                      style="
                        font-size:18px;
                      "
                    >
                      ${money(
                        Number(
                          transaction.amount ||
                          0
                        )
                      )}
                    </strong>

                    <br>

                    <small>
                      ${statusIcon}
                      ${escapeHtml(
                        status
                      )}
                    </small>

                  </div>

                </div>
              `;

            }
          )
          .join("")

      : `
          <div class="empty">

            <div
              style="
                font-size:42px;
                margin-bottom:10px;
              "
            >
              💰
            </div>

            <h3>
              No earnings yet
            </h3>

            <p>
              Your payment records
              will appear here.
            </p>

          </div>
        `;

  $("#content").innerHTML = `

    <div class="page-head">

      <div>

        <div class="eyebrow">
          TEACHER EARNINGS
        </div>

        <h1>
          Earnings
        </h1>

        <p>
          Track your tuition income
          and payment records.
        </p>

      </div>

    </div>


    <div class="stats-grid">

      <div class="stat-card">

        <span>
          💰
        </span>

        <strong>
          ${money(
            totalEarnings
          )}
        </strong>

        <small>
          Total Earnings
        </small>

      </div>


      <div class="stat-card">

        <span>
          📅
        </span>

        <strong>
          ${money(
            monthlyEarnings
          )}
        </strong>

        <small>
          This Month
        </small>

      </div>


      <div class="stat-card">

        <span>
          💳
        </span>

        <strong>
          ${paidTransactions}
        </strong>

        <small>
          Paid Transactions
        </small>

      </div>


      <div class="stat-card">

        <span>
          ⏳
        </span>

        <strong>
          ${money(
            pendingAmount
          )}
        </strong>

        <small>
          Pending
        </small>

      </div>

    </div>


    <div class="panel">

      <h2>
        Recent Earnings
      </h2>

      <p
        style="
          opacity:.65;
          margin-bottom:18px;
        "
      >
        Latest payment records
      </p>

      <div
        style="
          display:flex;
          flex-direction:column;
          gap:12px;
        "
      >

        ${transactionHTML}

      </div>

    </div>

  `;
}

/* =========================================================
   QUIZ
========================================================= */



/* =========================================================
   TEACHER QUIZ
========================================================= */

async function renderTeacherQuiz() {

  const { data: classes, error } =
    await supabaseClient
      .from("classes")
      .select("id, title")
      .eq("teacher_id", state.user.id)
      .order("created_at", {
        ascending: false
      });

  if (error) {
    console.error(error);
    showToast(error.message);
    return;
  }

  $("#content").innerHTML = `
    <div class="page-head">

      <div>

        <div class="eyebrow">
          QUIZ
        </div>

        <h1>
          Create Quiz
        </h1>

        <p>
          Create quizzes for your students.
        </p>

      </div>

      <button
        class="primary-btn"
        onclick="openCreateQuizModal()">

        + Create Quiz

      </button>

    </div>

    <div class="panel">

      <h2>
        Your Quizzes
      </h2>

      <div id="teacherQuizList">
        Loading quizzes...
      </div>

    </div>
  `;

  await loadTeacherQuizzes();
}


/* =========================================================
   LOAD TEACHER QUIZZES
========================================================= */

async function loadTeacherQuizzes() {

  const box =
    $("#teacherQuizList");

  if (!box) return;

  const { data, error } =
    await supabaseClient
      .from("quizzes")
      .select(`
        id,
        title,
        description,
        time_limit_minutes,
        created_at,
        classes (
          title
        )
      `)
      .order("created_at", {
        ascending: false
      });

  if (error) {

    console.error(error);

    box.innerHTML = `
      <div class="empty">

        ${escapeHtml(
          error.message
        )}

      </div>
    `;

    return;
  }

  if (
    !data ||
    data.length === 0
  ) {

    box.innerHTML = `
      <div class="empty">

        <h3>
          No quizzes yet
        </h3>

        <p>
          Create your first quiz
          for your students.
        </p>

      </div>
    `;

    return;
  }

  box.innerHTML = data
    .map(
      (quiz) => `

        <div
          class="list-item"
          style="margin-bottom:16px;">

          <strong>

            📝

            ${escapeHtml(
              quiz.title ||
              "Untitled Quiz"
            )}

          </strong>

          <p>

            ${escapeHtml(
              quiz.description ||
              "No description"
            )}

          </p>

          <small>

            Class:

            ${escapeHtml(
              quiz.classes?.title ||
              "Unknown class"
            )}

            •

            ${quiz.time_limit_minutes || 0}
            minutes

          </small>

          <div
            style="
              margin-top:16px;
              display:flex;
              gap:10px;
              flex-wrap:wrap;
            ">

            <button
              class="primary-btn"
              onclick="viewQuizResults(
                '${quiz.id}',
                '${escapeHtml(
                  quiz.title ||
                  "Untitled Quiz"
                ).replace(
                  /'/g,
                  "\\'"
                )}'
              )">

              View Results

            </button>

          </div>

        </div>

      `
    )
    .join("");
}


/* =========================================================
   TEACHER QUIZ RESULTS
========================================================= */

async function viewQuizResults(
  quizId,
  quizTitle
) {

  const { data, error } =
    await supabaseClient
      .from("quiz_attempts")
      .select(`
        id,
        score,
        started_at,
        completed_at,
        profiles:student_id (
          full_name
        )
      `)
      .eq("quiz_id", quizId)
      .order("score", {
        ascending: false
      });

  if (error) {

    console.error(error);

    showToast(
      error.message
    );

    return;
  }

  openModal(`
    <div class="modal-card">

      <h2>
        Quiz Results
      </h2>

      <p
        style="
          margin-bottom:20px;
        ">

        ${escapeHtml(
          quizTitle ||
          "Quiz"
        )}

      </p>

      ${
        data &&
        data.length > 0

          ? `

            <div>

              ${data
                .map(
                  (
                    attempt,
                    index
                  ) => `

                    <div
                      class="list-item"
                      style="
                        margin-bottom:12px;
                      ">

                      <strong>

                        ${index + 1}.

                        ${escapeHtml(
                          attempt
                            .profiles
                            ?.full_name ||
                          "Student"
                        )}

                      </strong>

                      <p>

                        Score:

                        <strong>

                          ${Number(
                            attempt.score || 0
                          )}%

                        </strong>

                      </p>

                      <small>

                        Completed:

                        ${
                          attempt.completed_at
                            ? new Date(
                                attempt.completed_at
                              ).toLocaleString()
                            : "-"
                        }

                      </small>

                    </div>

                  `
                )
                .join("")}

            </div>

          `

          : `

            <div class="empty">

              <h3>
                No attempts yet
              </h3>

              <p>
                No student has completed
                this quiz.
              </p>

            </div>

          `
      }

    </div>
  `);
}

/* =========================================================
   CREATE QUIZ MODAL
========================================================= */

async function openCreateQuizModal() {

  const { data: classes, error } =
    await supabaseClient
      .from("classes")
      .select("id, title")
      .eq("teacher_id", state.user.id)
      .order("created_at", {
        ascending: false
      });

  if (error) {
    showToast(error.message);
    return;
  }

  openModal(`
    <div class="modal-card">

      <h2>
        Create Quiz
      </h2>

      <form
        id="createQuizForm"
        style="margin-top:20px;">

        <label>
          Quiz Title
        </label>

        <input
          id="quizTitle"
          type="text"
          placeholder="Example: Mathematics Chapter 1"
          required
        >

        <label>
          Description
        </label>

        <textarea
          id="quizDescription"
          placeholder="Enter quiz description..."
          rows="4"
        ></textarea>

        <label>
          Class
        </label>

        <select
          id="quizClass"
          required>

          <option value="">
            Select class
          </option>

          ${
            (classes || [])
              .map(
                (item) => `
                  <option value="${item.id}">
                    ${escapeHtml(item.title)}
                  </option>
                `
              )
              .join("")
          }

        </select>

        <label>
          Time Limit (minutes)
        </label>

        <input
          id="quizTime"
          type="number"
          min="1"
          value="30"
          required
        >

        <button
          class="primary-btn"
          type="submit"
          style="margin-top:20px;">

          Create Quiz

        </button>

      </form>

    </div>
  `);

  const form = $("#createQuizForm");

  form.addEventListener(
    "submit",
    async (event) => {

      event.preventDefault();

      const title =
        $("#quizTitle").value.trim();

      const description =
        $("#quizDescription").value.trim();

      const classId =
        $("#quizClass").value;

      const time =
        Number(
          $("#quizTime").value
        );

      if (!title || !classId) {
        showToast(
          "Please fill in all required fields."
        );
        return;
      }

      const { data, error } =
        await supabaseClient
          .from("quizzes")
          .insert({
            class_id: Number(classId),
            title,
            description,
            time_limit_minutes: time
          })
          .select()
          .single();

      if (error) {
        console.error(error);
        showToast(error.message);
        return;
      }

      closeModal();

      showToast(
        "Quiz created successfully!"
      );

      await renderQuiz();

      if (data?.id) {
        setTimeout(() => {
          openAddQuizQuestionModal(data.id);
        }, 300);
      }

    }
  );
}


/* =========================================================
   ADD QUIZ QUESTION
========================================================= */

function openAddQuizQuestionModal(
  quizId
) {

  openModal(`
    <div class="modal-card">

      <h2>
        Add Question
      </h2>

      <form
        id="addQuizQuestionForm"
        style="margin-top:20px;">

        <label>
          Question
        </label>

        <textarea
          id="questionText"
          rows="4"
          placeholder="Enter your question..."
          required
        ></textarea>

        <label>
          Option A
        </label>

        <input
          id="optionA"
          required
          placeholder="Option A"
        >

        <label>
          Option B
        </label>

        <input
          id="optionB"
          required
          placeholder="Option B"
        >

        <label>
          Option C
        </label>

        <input
          id="optionC"
          required
          placeholder="Option C"
        >

        <label>
          Option D
        </label>

        <input
          id="optionD"
          required
          placeholder="Option D"
        >

        <label>
          Correct Answer
        </label>

        <select
          id="correctAnswer"
          required>

          <option value="A">
            A
          </option>

          <option value="B">
            B
          </option>

          <option value="C">
            C
          </option>

          <option value="D">
            D
          </option>

        </select>

        <div
          style="
            display:flex;
            gap:10px;
            margin-top:20px;
            flex-wrap:wrap;
          ">

          <button
            class="primary-btn"
            type="submit">

            Save & Add Another

          </button>

          <button
            type="button"
            class="secondary-btn"
            onclick="finishAddingQuizQuestions('${quizId}')">

            Done

          </button>

        </div>

      </form>

    </div>
  `);

  const form =
    $("#addQuizQuestionForm");

  form.addEventListener(
    "submit",
    async (event) => {

      event.preventDefault();

      const question =
        $("#questionText")
          .value
          .trim();

      const optionA =
        $("#optionA")
          .value
          .trim();

      const optionB =
        $("#optionB")
          .value
          .trim();

      const optionC =
        $("#optionC")
          .value
          .trim();

      const optionD =
        $("#optionD")
          .value
          .trim();

      const correctAnswer =
        $("#correctAnswer")
          .value;

      if (
        !question ||
        !optionA ||
        !optionB ||
        !optionC ||
        !optionD
      ) {

        showToast(
          "Please fill in all fields."
        );

        return;
      }

      const { error } =
        await supabaseClient
          .from("quiz_questions")
          .insert({
            quiz_id: quizId,
            question,
            option_a: optionA,
            option_b: optionB,
            option_c: optionC,
            option_d: optionD,
            correct_answer:
              correctAnswer
          });

      if (error) {

        console.error(error);

        showToast(
          error.message
        );

        return;
      }

      showToast(
        "Question added successfully!"
      );

      /*
       * Open a fresh form for the next question.
       */
      openAddQuizQuestionModal(
        quizId
      );

    }
  );
}


/* =========================================================
   FINISH ADDING QUESTIONS
========================================================= */

async function finishAddingQuizQuestions(
  quizId
) {

  closeModal();

  showToast(
    "Quiz questions saved successfully!"
  );

  await renderQuiz();
}


/* =========================================================
   STUDENT QUIZ
========================================================= */

async function renderStudentQuiz() {

  const box = $("#content");

  if (!box) return;

  const { data: quizzes, error: quizError } =
    await supabaseClient
      .from("quizzes")
      .select(`
        id,
        title,
        description,
        time_limit_minutes,
        created_at,
        classes (
          title
        )
      `)
      .order("created_at", {
        ascending: false
      });

  if (quizError) {

    console.error(quizError);

    box.innerHTML = `
      <div class="empty">
        ${escapeHtml(
          quizError.message
        )}
      </div>
    `;

    return;
  }


  /* =====================================================
     GET STUDENT ATTEMPTS
  ===================================================== */

  const { data: attempts, error: attemptError } =
    await supabaseClient
      .from("quiz_attempts")
      .select(`
        id,
        quiz_id,
        score,
        started_at,
        completed_at
      `)
      .eq(
        "student_id",
        state.user.id
      )
      .order(
        "completed_at",
        {
          ascending: false
        }
      );

  if (attemptError) {

    console.error(attemptError);

    box.innerHTML = `
      <div class="empty">
        ${escapeHtml(
          attemptError.message
        )}
      </div>
    `;

    return;
  }


  /* =====================================================
     CREATE ATTEMPT MAP
  ===================================================== */

  const attemptMap = {};

  (attempts || []).forEach(
    (attempt) => {

      /*
       * Keep latest attempt
       */
      if (
        !attemptMap[
          attempt.quiz_id
        ]
      ) {

        attemptMap[
          attempt.quiz_id
        ] = attempt;

      }

    }
  );


  /* =====================================================
     PAGE
  ===================================================== */

  box.innerHTML = `

    <div class="page-head">

      <div>

        <div class="eyebrow">
          QUIZ
        </div>

        <h1>
          My Quizzes
        </h1>

        <p>
          Test your knowledge and track your results.
        </p>

      </div>

    </div>


    <!-- QUIZ LIST -->

    <div class="panel">

      <h2>
        Available Quizzes
      </h2>

      <div
        style="
          margin-top:18px;
        ">

        ${
          quizzes &&
          quizzes.length > 0

            ? quizzes
                .map(
                  (quiz) => {

                    const attempt =
                      attemptMap[
                        quiz.id
                      ];

                    return `

                      <div
                        class="list-item"
                        style="
                          margin-bottom:16px;
                        ">

                        <strong>

                          📝

                          ${escapeHtml(
                            quiz.title ||
                            "Untitled Quiz"
                          )}

                        </strong>


                        <p>

                          ${escapeHtml(
                            quiz.description ||
                            "No description"
                          )}

                        </p>


                        <small>

                          📚

                          ${escapeHtml(
                            quiz.classes?.title ||
                            "Unknown class"
                          )}

                          &nbsp; • &nbsp;

                          ⏱

                          ${
                            quiz.time_limit_minutes ||
                            0
                          }

                          minutes

                        </small>


                        <div
                          style="
                            margin-top:14px;
                            display:flex;
                            align-items:center;
                            gap:12px;
                            flex-wrap:wrap;
                          ">

                          ${
                            attempt
                              ? `

                                <span
                                  style="
                                    font-weight:700;
                                  ">

                                  Score:
                                  ${Number(
                                    attempt.score || 0
                                  )}%

                                </span>

                                <span
                                  style="
                                    opacity:.7;
                                  ">

                                  Completed:

                                  ${
                                    attempt.completed_at
                                      ? new Date(
                                          attempt.completed_at
                                        ).toLocaleDateString()
                                      : "-"
                                  }

                                </span>

                              `
                              : `

                                <span
                                  style="
                                    opacity:.7;
                                  ">

                                  Not attempted yet

                                </span>

                              `
                          }

                        </div>


                        <br>


                        <button
                          class="primary-btn"
                          onclick="startQuiz('${quiz.id}')">

                          ${
                            attempt
                              ? "Retake Quiz"
                              : "Start Quiz"
                          }

                        </button>

                      </div>

                    `;

                  }
                )
                .join("")

            : `

              <div class="empty">

                <h3>
                  No quizzes available
                </h3>

                <p>
                  Your teacher hasn't created
                  a quiz yet.
                </p>

              </div>

            `
        }

      </div>

    </div>


    <!-- QUIZ HISTORY -->

    <div
      class="panel"
      style="
        margin-top:20px;
      ">

      <h2>
        Quiz History
      </h2>

      <div
        style="
          margin-top:18px;
        ">

        ${
          attempts &&
          attempts.length > 0

            ? attempts
                .map(
                  (attempt) => {

                    const quiz =
                      (quizzes || [])
                        .find(
                          (item) =>
                            String(
                              item.id
                            ) ===
                            String(
                              attempt.quiz_id
                            )
                        );

                    return `

                      <div
                        class="list-item"
                        style="
                          margin-bottom:12px;
                        ">

                        <strong>

                          🏆

                          ${escapeHtml(
                            quiz?.title ||
                            "Quiz"
                          )}

                        </strong>

                        <p>

                          Score:

                          <strong>

                            ${Number(
                              attempt.score || 0
                            )}%

                          </strong>

                        </p>

                        <small>

                          Completed:

                          ${
                            attempt.completed_at
                              ? new Date(
                                  attempt.completed_at
                                ).toLocaleString()
                              : "-"
                          }

                        </small>

                      </div>

                    `;

                  }
                )
                .join("")

            : `

              <div class="empty">

                <h3>
                  No quiz history yet
                </h3>

                <p>
                  Complete a quiz to see
                  your results here.
                </p>

              </div>

            `
        }

      </div>

    </div>

  `;
}

/* =========================================================
   START QUIZ
========================================================= */

async function startQuiz(
  quizId
) {

  const { data: quiz, error } =
    await supabaseClient
      .from("quizzes")
      .select("*")
      .eq("id", quizId)
      .single();

  if (error) {
    showToast(error.message);
    return;
  }

  const { data: questions, error: questionError } =
    await supabaseClient
      .from("quiz_questions")
      .select("*")
      .eq("quiz_id", quizId)
      .order("id", {
        ascending: true
      });

  if (questionError) {
    showToast(questionError.message);
    return;
  }

  if (
    !questions ||
    questions.length === 0
  ) {
    showToast(
      "This quiz has no questions yet."
    );
    return;
  }

  const timeLimit =
    Number(
      quiz.time_limit_minutes || 30
    );

  let timeLeft =
    timeLimit * 60;

  let submitted = false;

  $("#content").innerHTML = `
    <div class="page-head">

      <div>

        <div class="eyebrow">
          QUIZ
        </div>

        <h1>
          ${escapeHtml(
            quiz.title
          )}
        </h1>

        <p>
          ${escapeHtml(
            quiz.description || ""
          )}
        </p>

      </div>

      <div
        class="panel"
        style="
          margin-top:16px;
          text-align:center;
        ">

        <div
          style="
            font-size:14px;
            opacity:.7;
          ">

          TIME REMAINING

        </div>

        <div
          id="quizTimer"
          style="
            font-size:28px;
            font-weight:800;
            margin-top:4px;
          ">

          ${formatQuizTime(
            timeLeft
          )}

        </div>

      </div>

    </div>

    <div class="panel">

      <form id="studentQuizForm">

        ${questions
          .map(
            (q, index) => `

              <div
                class="list-item"
                style="
                  margin-bottom:18px;
                ">

                <strong>

                  ${index + 1}.
                  ${escapeHtml(
                    q.question
                  )}

                </strong>

                <div
                  style="
                    margin-top:14px;
                  ">

                  ${[
                    "a",
                    "b",
                    "c",
                    "d"
                  ]
                    .map(
                      (letter) => `

                        <label
                          style="
                            display:block;
                            margin:10px 0;
                            cursor:pointer;
                          ">

                          <input
                            type="radio"
                            name="q_${q.id}"
                            value="${letter.toUpperCase()}"
                            required
                          >

                          ${letter.toUpperCase()}.

                          ${escapeHtml(
                            q[
                              `option_${letter}`
                            ]
                          )}

                        </label>

                      `
                    )
                    .join("")}

                </div>

              </div>

            `
          )
          .join("")}

        <button
          class="primary-btn"
          type="submit">

          Submit Quiz

        </button>

      </form>

    </div>
  `;

  const form =
    $("#studentQuizForm");

  async function submitQuiz() {

    if (submitted) return;

    submitted = true;

    let correct = 0;

    questions.forEach(
      (q) => {

        const answer =
          document.querySelector(
            `input[name="q_${q.id}"]:checked`
          )?.value;

        if (
          answer &&
          answer.toUpperCase() ===
            String(
              q.correct_answer
            ).toUpperCase()
        ) {

          correct++;

        }

      }
    );

    const score =
      Number(
        (
          (correct /
            questions.length) *
          100
        ).toFixed(2)
      );

    const { error } =
      await supabaseClient
        .from("quiz_attempts")
        .insert({
          quiz_id: quizId,
          student_id: state.user.id,
          score,
          started_at:
            new Date(
              Date.now() -
              (
                (timeLimit * 60 -
                  timeLeft) *
                1000
              )
            ).toISOString(),
          completed_at:
            new Date().toISOString()
        });

    if (error) {

      console.error(error);

      submitted = false;

      showToast(
        error.message
      );

      return;
    }

    clearInterval(
      quizTimerInterval
    );

    $("#content").innerHTML = `

      <div class="panel">

        <div class="empty">

          <h2>
            Quiz Completed 🎉
          </h2>

          <p>
            Your score:
            <strong>
              ${score}%
            </strong>
          </p>

          <p>
            ${correct}
            / ${questions.length}
            correct
          </p>

          <button
            class="primary-btn"
            onclick="renderQuiz()">

            Back to Quiz

          </button>

        </div>

      </div>

    `;

  }

  form.addEventListener(
    "submit",
    async (event) => {

      event.preventDefault();

      await submitQuiz();

    }
  );

  window.quizTimerInterval =
    setInterval(
      async () => {

        timeLeft--;

        const timer =
          $("#quizTimer");

        if (timer) {

          timer.textContent =
            formatQuizTime(
              timeLeft
            );

        }

        if (
          timeLeft <= 0
        ) {

          clearInterval(
            quizTimerInterval
          );

          showToast(
            "Time is up! Quiz submitted automatically."
          );

          await submitQuiz();

        }

      },
      1000
    );
}


/* =========================================================
   QUIZ TIMER FORMAT
========================================================= */

function formatQuizTime(
  seconds
) {

  const safeSeconds =
    Math.max(
      0,
      Number(seconds) || 0
    );

  const minutes =
    Math.floor(
      safeSeconds / 60
    );

  const remainingSeconds =
    safeSeconds % 60;

  return (
    String(minutes)
      .padStart(2, "0") +
    ":" +
    String(
      remainingSeconds
    ).padStart(2, "0")
  );
}

/* =========================================================
   PARENT DASHBOARD
========================================================= */

/* =========================================================
   PARENT MONITORING V1 — ACTUAL SUPABASE SCHEMA
   Uses existing tables:
   parent_children, profiles, class_members, classes,
   subjects, attendance, homework, homework_submissions,
   quizzes, quiz_attempts, student_progress.
========================================================= */

async function parentGetChildren() {
  const { data: links, error: linkError } = await supabaseClient
    .from("parent_children")
    .select("id,student_id,status,verified_at")
    .eq("parent_id", state.user.id)
    .eq("status", "approved");

  if (linkError) throw linkError;
  if (!links?.length) return [];

  const ids = links.map(row => row.student_id);
  const { data: profiles, error: profileError } = await supabaseClient
    .from("profiles")
    .select("id,full_name,role,school,form_year,avatar_url")
    .in("id", ids);

  if (profileError) throw profileError;

  const byId = Object.fromEntries((profiles || []).map(p => [p.id, p]));
  return links
    .map(link => ({ ...link, profile: byId[link.student_id] }))
    .filter(link => link.profile?.role === "student");
}

async function parentLoadAcademicData(children) {
  const studentIds = children.map(child => child.student_id);
  if (!studentIds.length) {
    return {
      memberships: [], classes: [], attendance: [], homework: [],
      submissions: [], quizzes: [], attempts: [], progress: []
    };
  }

  const [membershipResult, attendanceResult, attemptResult, progressResult, submissionResult] =
    await Promise.all([
      supabaseClient.from("class_members")
        .select("id,class_id,student_id,status")
        .in("student_id", studentIds)
        .eq("status", "active"),
      supabaseClient.from("attendance")
        .select("id,class_id,student_id,attended,attended_at")
        .in("student_id", studentIds)
        .order("attended_at", { ascending: false })
        .limit(500),
      supabaseClient.from("quiz_attempts")
        .select("id,quiz_id,student_id,score,started_at,completed_at,quizzes(id,title,class_id)")
        .in("student_id", studentIds)
        .order("completed_at", { ascending: false })
        .limit(500),
      supabaseClient.from("student_progress")
        .select("id,student_id,subject_id,progress,lessons_completed,homework_completed,quiz_average,updated_at,subjects(id,name)")
        .in("student_id", studentIds),
      supabaseClient.from("homework_submissions")
        .select("id,homework_id,student_id,score,feedback,submitted_at")
        .in("student_id", studentIds)
        .order("submitted_at", { ascending: false })
        .limit(500)
    ]);

  for (const result of [membershipResult, attendanceResult, attemptResult, progressResult, submissionResult]) {
    if (result.error) throw result.error;
  }

  const memberships = membershipResult.data || [];
  const classIds = [...new Set(memberships.map(row => row.class_id))];
  const [classResult, homeworkResult] = await Promise.all([
    classIds.length
      ? supabaseClient.from("classes")
          .select("id,title,description,subject_id,teacher_id,schedule_text,status,subjects(name),profiles:teacher_id(full_name)")
          .in("id", classIds)
      : Promise.resolve({ data: [], error: null }),
    classIds.length
      ? supabaseClient.from("homework")
          .select("id,class_id,title,description,due_at,created_at,teacher_id")
          .in("class_id", classIds)
          .order("due_at", { ascending: true })
          .limit(500)
      : Promise.resolve({ data: [], error: null })
  ]);

  if (classResult.error) throw classResult.error;
  if (homeworkResult.error) throw homeworkResult.error;

  const homework = homeworkResult.data || [];
  const homeworkIds = homework.map(row => row.id);
  const submissionRows = submissionResult.data || [];

  return {
    memberships,
    classes: classResult.data || [],
    attendance: attendanceResult.data || [],
    homework,
    submissions: submissionRows,
    quizzes: [],
    attempts: attemptResult.data || [],
    progress: progressResult.data || []
  };
}

function parentEmpty(title, detail) {
  return `<div class="parent-empty"><div class="parent-empty-icon">◇</div><h3>${escapeHtml(title)}</h3><p>${escapeHtml(detail)}</p></div>`;
}

function parentChildName(children, studentId) {
  return children.find(child => child.student_id === studentId)?.profile?.full_name || "Student";
}

async function renderParentHome() {
  $("#content").innerHTML = `<section class="parent-shell">
    <div class="parent-hero">
      <div>
        <div class="eyebrow">SMART ACADEMY · PARENT MONITORING CENTER</div>
        <h1>Welcome, ${escapeHtml(getDisplayName())}</h1>
        <p>Monitor verified academic records and your child's learning progress.</p>
      </div>
      <button class="primary-btn" onclick="openLinkChildModal()">＋ Request child link</button>
    </div>
    <div id="parentOverview" class="parent-stats">
      <article class="parent-stat"><small>LINKED CHILDREN</small><strong>—</strong><span>Verified accounts</span></article>
      <article class="parent-stat"><small>QUIZ ATTEMPTS</small><strong>—</strong><span>Recorded results</span></article>
      <article class="parent-stat"><small>ATTENDANCE RATE</small><strong>—</strong><span>Recorded sessions</span></article>
    </div>
    <div class="parent-section-head"><div><div class="eyebrow">FAMILY MONITORING</div><h2>My Children</h2></div></div>
    <div id="parentChildren" class="parent-child-grid"><div class="panel">Loading verified links…</div></div>
    <div class="parent-note"><strong>Privacy protection</strong><span>Only children with an approved parent-child link are shown. Parent access is read-only.</span></div>
  </section>`;

  try {
    const children = await parentGetChildren();
    if (!children.length) {
      $("#parentOverview").innerHTML = `
        <article class="parent-stat"><small>LINKED CHILDREN</small><strong>0</strong><span>Verified accounts</span></article>
        <article class="parent-stat"><small>QUIZ ATTEMPTS</small><strong>—</strong><span>No linked child data</span></article>
        <article class="parent-stat"><small>ATTENDANCE RATE</small><strong>—</strong><span>No linked child data</span></article>`;
      $("#parentChildren").innerHTML = parentEmpty(
        "No verified child linked",
        "Enter your child's Student account UUID to send a link request. Your child must approve it before their information is displayed."
      ) + `<div class="parent-empty"><button class="primary-btn" onclick="openLinkChildModal()">Request child link</button></div>`;
      return;
    }

    const data = await parentLoadAcademicData(children);
    const attendance = data.attendance;
    const presentCount = attendance.filter(row => row.attended === true).length;
    const attendanceRate = attendance.length
      ? Math.round((presentCount / attendance.length) * 100) + "%"
      : "—";

    $("#parentOverview").innerHTML = `
      <article class="parent-stat"><small>LINKED CHILDREN</small><strong>${children.length}</strong><span>Verified accounts</span></article>
      <article class="parent-stat"><small>QUIZ ATTEMPTS</small><strong>${data.attempts.length}</strong><span>Recorded attempts</span></article>
      <article class="parent-stat"><small>ATTENDANCE RATE</small><strong>${attendanceRate}</strong><span>${attendance.length} attendance records</span></article>`;

    $("#parentChildren").innerHTML = children.map(child => {
      const sid = child.student_id;
      const childAttempts = data.attempts.filter(row => row.student_id === sid && row.score !== null);
      const childAttendance = attendance.filter(row => row.student_id === sid);
      const childProgress = data.progress.filter(row => row.student_id === sid);
      const average = childAttempts.length
        ? Math.round(childAttempts.reduce((sum, row) => sum + Number(row.score), 0) / childAttempts.length) + "%"
        : "—";
      const rate = childAttendance.length
        ? Math.round(childAttendance.filter(row => row.attended === true).length / childAttendance.length * 100) + "%"
        : "—";
      const progress = childProgress.length
        ? Math.round(childProgress.reduce((sum, row) => sum + Number(row.progress || 0), 0) / childProgress.length) + "%"
        : "—";
      return `<article class="parent-child-card">
        <div class="parent-child-top">
          <div class="parent-avatar">✦</div>
          <div><h3>${escapeHtml(child.profile.full_name || "Student")}</h3>
          <small>${escapeHtml([child.profile.form_year, child.profile.school].filter(Boolean).join(" · ") || "Student account")}</small></div>
          <span class="parent-verified">VERIFIED</span>
        </div>
        <div class="parent-child-metrics">
          <div><small>QUIZ AVG.</small><strong>${average}</strong></div>
          <div><small>ATTENDANCE</small><strong>${rate}</strong></div>
          <div><small>PROGRESS</small><strong>${progress}</strong></div>
        </div>
        <p class="parent-muted">${childAttempts.length} quiz attempts · ${childAttendance.length} attendance records · ${childProgress.length} subject progress records</p>
      </article>`;
    }).join("");
  } catch (error) {
    console.error("Parent dashboard load failed:", error);
    $("#parentChildren").innerHTML = parentEmpty(
      "Parent data unavailable",
      error.message || "Check the Parent Monitoring SQL migration and Supabase RLS policies."
    );
  }
}

async function renderParentAttendance() {
  $("#content").innerHTML = v15PageHead(
    "FAMILY MONITORING", "Attendance", "Read-only attendance history for verified linked children."
  ) + `<div class="panel"><div id="parentAttendanceList">Loading attendance…</div></div>`;

  try {
    const children = await parentGetChildren();
    if (!children.length) {
      $("#parentAttendanceList").innerHTML = parentEmpty("No verified child linked", "A Student account must approve your link request first.");
      return;
    }
    const data = await parentLoadAcademicData(children);
    const names = Object.fromEntries(children.map(child => [child.student_id, child.profile.full_name || "Student"]));
    const rows = data.attendance;
    $("#parentAttendanceList").innerHTML = rows.length
      ? `<div class="v15-table-wrap"><table class="v15-table"><thead><tr><th>Student</th><th>Class ID</th><th>Date</th><th>Status</th></tr></thead><tbody>
        ${rows.map(row => `<tr><td>${escapeHtml(names[row.student_id])}</td><td>${escapeHtml(row.class_id ?? "—")}</td><td>${escapeHtml(v15Date(row.attended_at))}</td><td><span class="v15-status ${row.attended ? "present" : "absent"}">${row.attended ? "Present" : "Absent"}</span></td></tr>`).join("")}
      </tbody></table></div>`
      : parentEmpty("No attendance records", "Attendance records will appear after the teacher records attendance.");
  } catch (error) {
    $("#parentAttendanceList").innerHTML = parentEmpty("Attendance unavailable", error.message || "Check Supabase access.");
  }
}

async function renderParentGrades() {
  $("#content").innerHTML = v15PageHead(
    "ACADEMIC MONITORING", "Quiz Results", "Quiz attempts recorded for verified linked children."
  ) + `<div class="panel"><div id="parentGradeList">Loading quiz results…</div></div>`;

  try {
    const children = await parentGetChildren();
    if (!children.length) {
      $("#parentGradeList").innerHTML = parentEmpty("No verified child linked", "A Student account must approve your link request first.");
      return;
    }
    const data = await parentLoadAcademicData(children);
    const rows = data.attempts;
    $("#parentGradeList").innerHTML = rows.length
      ? `<div class="v15-table-wrap"><table class="v15-table"><thead><tr><th>Student</th><th>Quiz</th><th>Score</th><th>Completed</th></tr></thead><tbody>
        ${rows.map(row => `<tr><td>${escapeHtml(parentChildName(children, row.student_id))}</td><td>${escapeHtml(row.quizzes?.title || "Quiz")}</td><td><strong>${row.score === null ? "—" : Number(row.score) + "%"}</strong></td><td>${escapeHtml(v15Date(row.completed_at))}</td></tr>`).join("")}
      </tbody></table></div>`
      : parentEmpty("No quiz attempts yet", "Quiz results will appear after your child completes a quiz.");
  } catch (error) {
    $("#parentGradeList").innerHTML = parentEmpty("Quiz results unavailable", error.message || "Check Supabase access.");
  }
}

async function renderParentClasses() {
  $("#content").innerHTML = v15PageHead(
    "LEARNING OVERVIEW", "My Child's Classes", "Classes joined by your verified children."
  ) + `<div id="parentClassesList" class="parent-child-grid">Loading classes…</div>`;

  try {
    const children = await parentGetChildren();
    if (!children.length) {
      $("#parentClassesList").innerHTML = parentEmpty("No verified child linked", "Link a Student account to view classes.");
      return;
    }
    const data = await parentLoadAcademicData(children);
    const classMap = Object.fromEntries(data.classes.map(row => [row.id, row]));
    const cards = data.memberships.map(member => {
      const klass = classMap[member.class_id];
      if (!klass) return "";
      return `<article class="parent-child-card">
        <div class="eyebrow">${escapeHtml(klass.subjects?.name || "SUBJECT")}</div>
        <h3>${escapeHtml(klass.title || "Class")}</h3>
        <p class="parent-muted">${escapeHtml(klass.description || "No class description provided.")}</p>
        <p><strong>Student:</strong> ${escapeHtml(parentChildName(children, member.student_id))}</p>
        <p><strong>Teacher:</strong> ${escapeHtml(klass.profiles?.full_name || "—")}</p>
        <p><strong>Schedule:</strong> ${escapeHtml(klass.schedule_text || "Not specified")}</p>
      </article>`;
    }).filter(Boolean);
    $("#parentClassesList").innerHTML = cards.length ? cards.join("") : parentEmpty("No active classes", "No active class memberships were found for the linked child accounts.");
  } catch (error) {
    $("#parentClassesList").innerHTML = parentEmpty("Classes unavailable", error.message || "Check Supabase access.");
  }
}

async function renderParentHomework() {
  $("#content").innerHTML = v15PageHead(
    "LEARNING ACTIVITIES", "Homework Monitoring", "Assignments and submissions from your verified children's classes."
  ) + `<div class="panel"><div id="parentHomeworkList">Loading homework…</div></div>`;

  try {
    const children = await parentGetChildren();
    if (!children.length) {
      $("#parentHomeworkList").innerHTML = parentEmpty("No verified child linked", "Link a Student account to view homework.");
      return;
    }
    const data = await parentLoadAcademicData(children);
    const studentIds = children.map(child => child.student_id);
    const homeworkIds = data.homework.map(row => row.id);
    const submissions = data.submissions;
    const submittedByKey = new Set(submissions.map(row => `${row.student_id}:${row.homework_id}`));
    const classMap = Object.fromEntries(data.classes.map(row => [row.id, row]));
    const items = [];
    for (const task of data.homework) {
      const members = data.memberships.filter(row => row.class_id === task.class_id && studentIds.includes(row.student_id));
      for (const member of members) {
        const submission = submissions.find(row => row.homework_id === task.id && row.student_id === member.student_id);
        items.push({ task, member, submission });
      }
    }
    $("#parentHomeworkList").innerHTML = items.length
      ? `<div class="v15-table-wrap"><table class="v15-table"><thead><tr><th>Student</th><th>Class</th><th>Homework</th><th>Due</th><th>Submission</th><th>Score</th></tr></thead><tbody>
        ${items.map(item => `<tr><td>${escapeHtml(parentChildName(children, item.member.student_id))}</td><td>${escapeHtml(classMap[item.task.class_id]?.title || "Class")}</td><td>${escapeHtml(item.task.title)}</td><td>${escapeHtml(v15Date(item.task.due_at))}</td><td>${item.submission ? "Submitted" : "Not submitted"}</td><td>${item.submission?.score === null || !item.submission ? "—" : escapeHtml(item.submission.score)}</td></tr>`).join("")}
      </tbody></table></div>`
      : parentEmpty("No homework found", "Homework assigned to the linked children's active classes will appear here.");
  } catch (error) {
    $("#parentHomeworkList").innerHTML = parentEmpty("Homework unavailable", error.message || "Check Supabase access.");
  }
}

async function renderParentAnalytics() {
  $("#content").innerHTML = v15PageHead(
    "ACADEMIC INSIGHTS", "Academic Analytics", "A summary calculated from available attendance, quiz and subject progress records.",
    `<button class="secondary-btn" onclick="window.print()">Print report</button>`
  ) + `<div id="parentAnalyticsContent"><div class="panel">Generating report…</div></div>`;

  try {
    const children = await parentGetChildren();
    if (!children.length) {
      $("#parentAnalyticsContent").innerHTML = parentEmpty("No verified child linked", "Link a Student account to generate academic analytics.");
      return;
    }
    const data = await parentLoadAcademicData(children);
    const present = data.attendance.filter(row => row.attended === true).length;
    const attendanceRate = data.attendance.length ? Math.round(present / data.attendance.length * 100) : null;
    const scored = data.attempts.filter(row => row.score !== null);
    const quizAverage = scored.length ? Math.round(scored.reduce((sum, row) => sum + Number(row.score), 0) / scored.length) : null;
    const submittedCount = data.submissions.length;
    const totalAssignments = data.homework.reduce((count, task) =>
      count + data.memberships.filter(member => member.class_id === task.class_id).length, 0);
    const homeworkRate = totalAssignments ? Math.round(submittedCount / totalAssignments * 100) : null;
    const progressRows = data.progress;

    $("#parentAnalyticsContent").innerHTML = `
      <div class="parent-stats">
        <article class="parent-stat"><small>ATTENDANCE RATE</small><strong>${attendanceRate === null ? "—" : attendanceRate + "%"}</strong><span>${data.attendance.length} recorded sessions</span></article>
        <article class="parent-stat"><small>QUIZ AVERAGE</small><strong>${quizAverage === null ? "—" : quizAverage + "%"}</strong><span>${scored.length} scored attempts</span></article>
        <article class="parent-stat"><small>HOMEWORK SUBMITTED</small><strong>${homeworkRate === null ? "—" : homeworkRate + "%"}</strong><span>${submittedCount} submissions · ${totalAssignments} assigned slots</span></article>
      </div>
      <div class="panel"><div class="v15-panel-head"><h2>Subject progress</h2></div>
        ${progressRows.length ? `<div class="v15-table-wrap"><table class="v15-table"><thead><tr><th>Student</th><th>Subject</th><th>Progress</th><th>Lessons</th><th>Homework</th><th>Quiz avg.</th></tr></thead><tbody>
        ${progressRows.map(row => `<tr><td>${escapeHtml(parentChildName(children, row.student_id))}</td><td>${escapeHtml(row.subjects?.name || "Subject")}</td><td>${Number(row.progress || 0)}%</td><td>${Number(row.lessons_completed || 0)}</td><td>${Number(row.homework_completed || 0)}</td><td>${row.quiz_average === null ? "—" : Number(row.quiz_average) + "%"}</td></tr>`).join("")}
        </tbody></table></div>` : parentEmpty("No subject progress yet", "Subject progress appears when progress records are saved.")}
      </div>
      <div class="parent-note"><strong>Report accuracy</strong><span>Only records returned by Supabase are included. Missing records are shown as — and are not treated as zero.</span></div>`;
  } catch (error) {
    $("#parentAnalyticsContent").innerHTML = parentEmpty("Analytics unavailable", error.message || "Check Supabase access.");
  }
}

/* =========================================================
   HOME ROUTER
========================================================= */

async function renderHome() {

  if (state.role === "teacher") {
    return renderTeacherHome();
  }

  if (state.role === "parent") {
    return renderParentHome();
  }

  return renderStudentHome();
}

/* =========================================================
   CLASSES
========================================================= */

async function renderClasses() {

  $("#content").innerHTML = `
    <div class="page-head">

      <div>

        <div class="eyebrow">
          CLASSES
        </div>

        <h1>
          ${
            state.role === "teacher"
              ? "My Classes"
              : "Find your next class."
          }
        </h1>

        <p>
          ${
            state.role === "teacher"
              ? "Manage your tuition classes."
              : "Teacher-led tuition with LIVE learning and replay support."
          }
        </p>

      </div>

      <div style="
        display:flex;
        gap:10px;
        flex-wrap:wrap;
      ">

                 ${
                    state.role === "student"
                        ? `
                         <button
                          class="primary-btn"
                          onclick="openJoinClassCodeModal()">

                      🔑 Join with Class Code

                     </button>

                      <button
                         class="primary-btn"
                         onclick="showStudentLiveClasses()">

                       🔴 Live Now

                    </button>
                       `
                     : ""
                 }

        ${
          state.role === "teacher"
            ? `
              <button
                class="primary-btn"
                onclick="openCreateClassModal()">

                + Create Class

              </button>
            `
            : ""
        }

      </div>

    </div>

    <div
      id="classesList"
      class="card-grid">

      <div class="empty">
        Loading classes...
      </div>

    </div>
  `;

  let classes = [];

  if (state.role === "teacher") {
    classes =
      await loadTeacherClasses();
  } else {
    classes =
      await loadPublishedClasses();
  }

  state.classes =
    classes || [];

  const list =
    $("#classesList");

  if (!state.classes.length) {

    list.innerHTML = `
      <div class="empty">

        <h3>
          No classes available
        </h3>

        <p>
          New classes will appear here.
        </p>

      </div>
    `;

    return;
  }

  list.innerHTML =
    state.classes
      .map(
        (c) => `
          <article class="class-card">

            <div class="class-thumb">
              📚
            </div>

            <div class="class-info">

              <span class="badge">
                ${escapeHtml(
                  c.subjects?.name ||
                  "Subject"
                )}
              </span>

              <h3>
                ${escapeHtml(c.title)}
              </h3>

              <p>
                ${escapeHtml(
                  c.description ||
                  "Teacher-led tuition class."
                )}
              </p>

              ${
                c.profiles?.full_name
                  ? `
                    <p>
                      👨‍🏫
                      ${escapeHtml(
                        c.profiles.full_name
                      )}
                    </p>
                  `
                  : ""
              }

              ${
                c.class_code
                  ? `
                    <p>
                      🔑
                      <strong>
                        ${escapeHtml(
                          c.class_code
                        )}
                      </strong>
                    </p>
                  `
                  : ""
              }

              <p>
                RM${Number(
                  c.price || 0
                ).toFixed(2)}
              </p>

              ${
                state.role === "student"
                  ? `
                    <button
                      class="primary-btn"
                      onclick="openClassDetails('${c.id}')">

                      View Class

                    </button>
                  `
                  : `
                    <button
                      class="primary-btn"
                      onclick="openCreateLessonModal('${c.id}')">

                      + Add Lesson

                    </button>

                    <button
                      class="primary-btn"
                      onclick="openStartLiveModal('${c.id}')">

                     🔴 Start Live

                    </button>

                    <span class="badge">
                      ${
                       c.is_published
                        ? "Published"
                        : "Draft"
                          }
                   </span>
                  `
              }

            </div>

          </article>
        `
      )
      .join("");
}

/* =========================================================
   CLASS PRICING — SMART ACADEMY
   EONIX TECH STUDIO
========================================================= */

async function renderClassPricing() {

  if (!state.user || state.role !== "teacher") {
    state.page = "home";
    await renderPage();
    return;
  }

  $("#content").innerHTML = `
    <div class="page-head">
      <div>
        <div class="eyebrow">TEACHER MANAGEMENT</div>
        <h1>Class Pricing</h1>
        <p>Manage your tuition class prices and payment settings.</p>
      </div>
    </div>

    <div id="pricingOverview"
      style="
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(180px,1fr));
        gap:16px;
        margin-bottom:24px;
      ">
      <div class="empty">Loading pricing...</div>
    </div>

    <div class="card" style="padding:24px;margin-bottom:24px;">
      <h2 style="margin-top:0;">Pricing Management</h2>
      <p style="opacity:.7;">
        Set the price for each of your tuition classes.
      </p>

      <div id="pricingList">
        <div class="empty">Loading your classes...</div>
      </div>
    </div>
  `;

  try {

    const classes = await loadTeacherClasses();

    state.classes = classes || [];

    const total = state.classes.length;

    const paid = state.classes.filter(
      c => Number(c.price || 0) > 0
    ).length;

    const free = total - paid;

    $("#pricingOverview").innerHTML = `

      <div class="card" style="padding:22px;">
        <div style="opacity:.7;">Total Classes</div>
        <h2 style="font-size:30px;margin:10px 0;">
          ${total}
        </h2>
        <small>All your classes</small>
      </div>

      <div class="card" style="padding:22px;">
        <div style="opacity:.7;">Paid Classes</div>
        <h2 style="font-size:30px;margin:10px 0;color:#8bb9fa;">
          ${paid}
        </h2>
        <small>Classes with a price</small>
      </div>

      <div class="card" style="padding:22px;">
        <div style="opacity:.7;">Free Classes</div>
        <h2 style="font-size:30px;margin:10px 0;color:#60a0fa;">
          ${free}
        </h2>
        <small>Free tuition classes</small>
      </div>

    `;

    const list = $("#pricingList");

    if (!total) {

      list.innerHTML = `
        <div class="empty">
          <h3>No classes found</h3>
          <p>Create your first class to manage its pricing.</p>
        </div>
      `;

      return;
    }

    list.innerHTML = state.classes.map(c => {

      const price = Number(c.price || 0);
      const isFree = price <= 0;

      return `
        <div style="
          padding:20px 0;
          border-bottom:1px solid rgba(255,255,255,.10);
        ">

          <div style="
            display:flex;
            justify-content:space-between;
            align-items:flex-start;
            gap:12px;
            flex-wrap:wrap;
          ">

            <div style="flex:1;min-width:180px;">

              <span class="badge">
                ${escapeHtml(c.subjects?.name || "Subject")}
              </span>

              <h3 style="margin:12px 0 6px;">
                ${escapeHtml(c.title || "Untitled Class")}
              </h3>

              <p style="opacity:.65;margin:0;">
                ${escapeHtml(c.description || "Tuition class")}
              </p>

            </div>

            <div style="text-align:right;">

              <div style="font-size:12px;opacity:.6;">
                CURRENT PRICE
              </div>

              <div style="
                font-size:24px;
                font-weight:800;
                margin-top:5px;
              ">
                ${isFree ? "FREE" : "RM " + price.toFixed(2)}
              </div>

              <span class="badge">
                ${isFree ? "Free Class" : "Paid Class"}
              </span>

            </div>

          </div>

          <div style="
            display:flex;
            gap:12px;
            align-items:end;
            flex-wrap:wrap;
            margin-top:20px;
          ">

            <div style="flex:1;min-width:180px;">

              <label style="display:block;margin-bottom:8px;">
                Set Class Price (RM)
              </label>

              <input
                type="number"
                id="price-${escapeHtml(c.id)}"
                min="0"
                step="0.01"
                value="${price.toFixed(2)}"
                placeholder="0.00"
                style="width:100%;"
              >

              <small style="opacity:.6;">
                Enter 0.00 to make this class free.
              </small>

            </div>

            <button
              class="primary-btn"
              onclick="saveClassPrice('${escapeHtml(c.id)}')"
              style="min-height:44px;"
            >
              Save Price
            </button>

          </div>

        </div>
      `;

    }).join("");

  } catch (error) {

    console.error("Class Pricing Error:", error);

    $("#pricingList").innerHTML = `
      <div class="empty">
        <h3>Unable to load pricing</h3>
        <p>Please refresh and try again.</p>
      </div>
    `;

  }

}


/* =========================================================
   SAVE CLASS PRICE
========================================================= */

async function saveClassPrice(classId) {

  if (!state.user || state.role !== "teacher") {
    alert("Only teachers can update class pricing.");
    return;
  }

  const input = document.getElementById(
    `price-${classId}`
  );

  if (!input) return;

  const price = Number(input.value);

  if (
    input.value.trim() === "" ||
    !Number.isFinite(price) ||
    price < 0
  ) {
    alert("Please enter a valid class price.");
    return;
  }

  const button = input.parentElement.querySelector("button");

  try {

    if (button) {
      button.disabled = true;
      button.textContent = "Saving...";
    }

    const { error } = await supabaseClient
      .from("classes")
      .update({
        price: Number(price.toFixed(2))
      })
      .eq("id", classId);

    if (error) throw error;

    alert("Class price updated successfully!");

    await renderClassPricing();

  } catch (error) {

    console.error("Save Class Price Error:", error);

    alert(
      "Unable to save class price: " +
      (error.message || "Unknown error")
    );

    if (button) {
      button.disabled = false;
      button.textContent = "Save Price";
    }

  }

}


/* =========================================================
   LIVE CLASS — LIVEKIT
========================================================= */

const LIVEKIT_URL =
  "wss://smart-academy-7ph2syol.livekit.cloud";

const LIVEKIT_TOKEN_URL =
  "https://smart-tuisyen-livekit.norizkandarfaizal.workers.dev/token";

let liveRoom = null;
let livePreviewStream = null;



/* =========================================================
   GET LIVEKIT TOKEN — WITH CLASS ACCESS CHECK
========================================================= */


function openStartLiveModal(classId) {

  const selectedClass =
    (state.classes || []).find(
      c => String(c.id) === String(classId)
    );

  if (!selectedClass) {
    alert("Class not found.");
    return;
  }

  openModal(`
    <div class="eyebrow">
      LIVE CLASS
    </div>

    <h2>
      Start Live Class
    </h2>

    <p>
      ${escapeHtml(selectedClass.title)}
    </p>

    <div style="
      margin-top:20px;
      background:#050a12;
      border-radius:18px;
      overflow:hidden;
      aspect-ratio:16/9;
    ">

      <video
        id="livePreviewVideo"
        autoplay
        muted
        playsinline
        style="
          width:100%;
          height:100%;
          object-fit:cover;
          display:block;
        "
      ></video>

    </div>

    <div style="
      display:grid;
      gap:12px;
      margin-top:18px;
    ">

      <input
        id="liveTitleInput"
        class="input"
        placeholder="Live title"
        value="${escapeHtml(selectedClass.title)}"
      >

      <input
        id="liveDurationInput"
        class="input"
        type="number"
        min="1"
        value="60"
        placeholder="Duration in minutes"
      >

    </div>

    <div style="
      display:flex;
      gap:10px;
      flex-wrap:wrap;
      margin-top:18px;
    ">

      <button
        class="secondary-btn"
        onclick="startLiveCamera()"
      >
        📷 Camera & Mic
      </button>

      <button
        class="primary-btn"
        onclick="startLiveClass('${classId}')"
      >
        🔴 Start Live
      </button>

    </div>

    <p
      id="liveCameraStatus"
      style="
        margin-top:12px;
        color:#9ca3af;
      "
    >
      Camera and microphone belum dimulakan.
    </p>
  `);
}


/* =========================================================
   CAMERA PREVIEW
========================================================= */

async function startLiveCamera() {

  const video =
    document.getElementById(
      "livePreviewVideo"
    );

  const status =
    document.getElementById(
      "liveCameraStatus"
    );

  if (!video) {
    alert("Video preview not found.");
    return;
  }

  try {

    if (livePreviewStream) {

      livePreviewStream
        .getTracks()
        .forEach(track => track.stop());

    }

    livePreviewStream =
      await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });

    video.srcObject =
      livePreviewStream;

    if (status) {

      status.innerHTML =
        "🟢 Camera & microphone ready.";

    }

  } catch (error) {

    console.error(
      "Camera/Mic error:",
      error
    );

    if (status) {

      status.innerHTML =
        "❌ Camera atau microphone tidak dapat digunakan.";

    }

    alert(
      "Please allow camera and microphone permission."
    );

  }
}


/* =========================================================
   TEACHER START LIVE
========================================================= */

function openTeacherLiveRoom(
  liveClass,
  roomName
) {

  openModal(`

    <div class="eyebrow">
      LIVE CLASS
    </div>

    <h2>
      🔴 ${escapeHtml(liveClass.title)}
    </h2>

    <p>
      You are live now.
    </p>

    <div
      id="liveVideoGrid"
      style="
        display:grid;
        grid-template-columns:
          repeat(
            auto-fit,
            minmax(260px, 1fr)
          );
        gap:12px;
        margin-top:20px;
      "
    ></div>

    <div style="
      display:flex;
      gap:10px;
      margin-top:18px;
      flex-wrap:wrap;
    ">

      <button
        class="secondary-btn"
        onclick="leaveLiveClass('${liveClass.id}')"
      >
        🚪 Leave Live
      </button>

      <button
        class="primary-btn"
        onclick="toggleScreenShare()"
      >
        🖥️ Share Screen
      </button>

    </div>

  `);

  setTimeout(() => {

    attachLocalLiveVideo();

  }, 50);
}


/* =========================================================
   ATTACH LOCAL VIDEO
========================================================= */

function attachLocalLiveVideo() {

  if (!liveRoom) {
    return;
  }

  const grid =
    document.getElementById(
      "liveVideoGrid"
    );

  if (!grid) {
    return;
  }

  let video =
    document.getElementById(
      "local-live-video"
    );

  if (!video) {

    video =
      document.createElement(
        "video"
      );

    video.id =
      "local-live-video";

    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;

    video.style.width =
      "100%";

    video.style.aspectRatio =
      "16/9";

    video.style.objectFit =
      "cover";

    video.style.borderRadius =
      "16px";

    video.style.background =
      "#050a12";

    grid.appendChild(
      video
    );
  }


  const cameraPublication =
    Array.from(
      liveRoom
        .localParticipant
        .trackPublications
        .values()
    ).find(
      publication =>
        publication.kind ===
        LivekitClient.Track.Kind.Video
    );


  if (
    cameraPublication &&
    cameraPublication.track
  ) {

    const track =
      cameraPublication.track;

    if (
      track.mediaStreamTrack
    ) {

      video.srcObject =
        new MediaStream([
          track.mediaStreamTrack
        ]);

    }

  }
}


/* =========================================================
   ATTACH REMOTE TRACK
========================================================= */

function attachLiveTrack(
  track,
  participant
) {

  const grid =
    document.getElementById(
      "liveVideoGrid"
    );

  if (!grid) {
    return;
  }


  const existing =
    document.getElementById(
      `participant-${participant.identity}-${track.sid}`
    );

  if (existing) {
    return;
  }


  const element =
    track.attach();

  element.id =
    `participant-${participant.identity}-${track.sid}`;

  element.autoplay = true;
  element.playsInline = true;

  element.style.width =
    "100%";

  element.style.aspectRatio =
    "16/9";

  element.style.objectFit =
    "cover";

  element.style.borderRadius =
    "16px";

  element.style.background =
    "#050a12";

  grid.appendChild(
    element
  );
}


/* =========================================================
   LOAD ACTIVE LIVE CLASSES
========================================================= */

function openStudentLiveRoom(
  liveClass
) {

  openModal(`

    <div class="eyebrow">
      LIVE CLASS
    </div>

    <h2>
      🔴 ${escapeHtml(
        liveClass.title
      )}
    </h2>

    <p>
      ${escapeHtml(
        liveClass.classes?.title ||
        "Live Class"
      )}
    </p>

    <div
      id="liveVideoGrid"
      style="
        display:grid;
        grid-template-columns:
          repeat(
            auto-fit,
            minmax(260px, 1fr)
          );
        gap:12px;
        margin-top:20px;
      "
    >

      <div
        id="liveConnectingMessage"
        style="
          min-height:220px;
          display:flex;
          align-items:center;
          justify-content:center;
          background:#050a12;
          border-radius:16px;
          color:#9ca3af;
        "
      >
        Connecting to teacher...
      </div>

    </div>

    <div style="
      display:flex;
      gap:10px;
      margin-top:18px;
      flex-wrap:wrap;
    ">

      <button
        class="secondary-btn"
        onclick="leaveLiveClass('${liveClass.id}')"
      >
        🚪 Leave Live
      </button>

    </div>

  `);

}


/* =========================================================
   LEAVE LIVE
========================================================= */

async function loadClassLessons(classId) {

  const { data, error } =
    await supabaseClient
      .from("lessons")
      .select(`
        id,
        class_id,
        teacher_id,
        title,
        description,
        video_url,
        lesson_type,
        created_at
      `)
      .eq(
        "class_id",
        classId
      )
      .order(
        "created_at",
        {
          ascending: true
        }
      );

  if (error) {

    console.error(
      "Load lessons:",
      error
    );

    return [];
  }

  return data || [];
}

/* =========================================================
   SHOW CLASS LESSONS
========================================================= */

async function openLessons(classId) {

  const cls =
    state.classes.find(
      (c) =>
        String(c.id) ===
        String(classId)
    );

  if (!cls) {

    showToast(
      "Class not found."
    );

    return;
  }

  openModal(`
    <div class="eyebrow">
      LESSONS
    </div>

    <h2>
      ${escapeHtml(cls.title)}
    </h2>

    <p>
      Lessons and learning materials for this class.
    </p>

    <div
      id="classLessonsList"
      class="card-grid">

      <div class="empty">
        Loading lessons...
      </div>

    </div>
  `);

  const lessons =
    await loadClassLessons(
      classId
    );

  const list =
    $("#classLessonsList");

  if (!list) return;

  if (!lessons.length) {

    list.innerHTML = `
      <div class="empty">

        <h3>
          📚 No lessons yet
        </h3>

        <p>
          Your teacher hasn't added any lessons yet.
        </p>

      </div>
    `;

    return;
  }

  list.innerHTML =
    lessons
      .map(
        (lesson, index) => `
          <article class="class-card">

            <div class="class-thumb">
              ${
                lesson.lesson_type === "recorded"
                  ? "🎥"
                  : "📖"
              }
            </div>

            <div class="class-info">

              <span class="badge">
                Lesson ${index + 1}
              </span>

              <h3>
                ${escapeHtml(
                  lesson.title
                )}
              </h3>

              <p>
                ${escapeHtml(
                  lesson.description ||
                  "No description provided."
                )}
              </p>

              ${
                lesson.video_url
                  ? `
                    <button
                      class="primary-btn"
                      onclick="openLessonVideo('${lesson.id}')">

                      ▶ Watch Lesson

                    </button>
                  `
                  : `
                    <span class="badge">
                      📖 Reading lesson
                    </span>
                  `
              }

            </div>

          </article>
        `
      )
      .join("");
}

window.openLessons =
  openLessons;

/* =========================================================
   OPEN LESSON VIDEO
========================================================= */

async function openLessonVideo(
  lessonId
) {

  const {
    data: lesson,
    error
  } =
    await supabaseClient
      .from("lessons")
      .select(`
        id,
        title,
        description,
        video_url,
        lesson_type
      `)
      .eq(
        "id",
        lessonId
      )
      .maybeSingle();

  if (
    error ||
    !lesson
  ) {

    console.error(
      "Lesson:",
      error
    );

    showToast(
      "Lesson not found."
    );

    return;
  }

  if (!lesson.video_url) {

    showToast(
      "This lesson has no video."
    );

    return;
  }

  openModal(`
    <div class="eyebrow">
      LESSON
    </div>

    <h2>
      ${escapeHtml(
        lesson.title
      )}
    </h2>

    <p>
      ${escapeHtml(
        lesson.description ||
        ""
      )}
    </p>

    <div style="
      margin-top:20px;
      overflow:hidden;
      border-radius:18px;
    ">

      <video
        controls
        playsinline
        preload="metadata"
        style="
          width:100%;
          display:block;
          border-radius:18px;
        ">

        <source
          src="${escapeHtml(
            lesson.video_url
          )}"
          type="video/mp4">

        Your browser does not support video playback.

      </video>

    </div>
  `);
}

window.openLessonVideo =
  openLessonVideo;

/* =========================================================
   CLASS DETAILS
========================================================= */

async function openClassDetails(id) {

  const cls =
    state.classes.find(
      (c) =>
        String(c.id) ===
        String(id)
    );

  if (!cls) {

    showToast(
      "Class not found."
    );

    return;
  }

  openModal(`
    <div class="eyebrow">
      CLASS DETAILS
    </div>

    <h2>
      ${escapeHtml(cls.title)}
    </h2>

    <p>
      ${escapeHtml(
        cls.description ||
        "No description available."
      )}
    </p>

    <div class="panel">

      <p>
        <strong>
          Subject:
        </strong>

        ${escapeHtml(
          cls.subjects?.name ||
          "—"
        )}
      </p>

      <p>
        <strong>
          Teacher:
        </strong>

        ${escapeHtml(
          cls.profiles?.full_name ||
          "—"
        )}
      </p>

      <p>
        <strong>
          Class Code:
        </strong>

        <strong>
          ${escapeHtml(
            cls.class_code ||
            "Not available"
          )}
        </strong>
      </p>

      <p>
        <strong>
          Schedule:
        </strong>

        ${escapeHtml(
          cls.schedule_text ||
          "Not set"
        )}
      </p>

<p>
  <strong>
    Price:
  </strong>

  ${
    Number(cls.price || 0) <= 0
      ? "FREE"
      : "RM" + Number(cls.price).toFixed(2)
  }

</p>

    </div>

    <div style="
      margin-top:18px;
      display:flex;
      gap:10px;
      flex-wrap:wrap;
    ">



${
  state.role === "student"
    ? `
      <button
        class="primary-btn"
        onclick="openLessons('${cls.id}')">
        📚 View Lessons
      </button>

      <button
        class="primary-btn"
        onclick="joinClass('${cls.id}')">
        Join Class
      </button>

      <button
        class="primary-btn"
        onclick="openTeacherRating('${cls.id}')">
        ⭐ Rate Teacher
      </button>

      <button
        class="secondary-btn"
        onclick="openTeacherReviews('${cls.teacher_id || cls.profiles?.id}')">
        💬 View Reviews
      </button>
    `
    : ""
}


      ${
        state.role === "teacher"
          ? `
            <button
              class="primary-btn"
              onclick="openCreateLessonModal('${cls.id}')">

              + Add Lesson

            </button>
          `
          : ""
      }

    </div>
  `);
}

window.openClassDetails =
  openClassDetails;


/* =========================================================
   TEACHER RATING & REVIEWS
========================================================= */

async function openTeacherRating(classId) {
  if (!state.user || state.role !== "student") {
    showToast("Student access required.");
    return;
  }

  const cls = (state.classes || []).find(
    c => String(c.id) === String(classId)
  );

  if (!cls) {
    showToast("Class not found.");
    return;
  }

  const teacherId = cls.teacher_id || cls.profiles?.id;

  if (!teacherId) {
    showToast("Teacher information is unavailable.");
    return;
  }

  const { data: membership, error: membershipError } =
    await supabaseClient
      .from("class_members")
      .select("class_id")
      .eq("class_id", classId)
      .eq("student_id", state.user.id)
      .eq("status", "active")
      .maybeSingle();

  if (membershipError || !membership) {
    showToast("Join this class before rating the teacher.");
    return;
  }

  const { data: existingReview, error: reviewError } =
    await supabaseClient
      .from("teacher_reviews")
      .select("rating, review_text")
      .eq("student_id", state.user.id)
      .eq("teacher_id", teacherId)
      .maybeSingle();

  if (reviewError) {
    console.error(reviewError);
    showToast("Could not check your previous review.");
    return;
  }

  openModal(`
    <div class="eyebrow">TEACHER REVIEW</div>
    <h2>Rate Your Teacher</h2>
    <p>${escapeHtml(cls.profiles?.full_name || "Your teacher")}</p>

    <form id="teacherRatingForm">
      <label for="teacherRating">Rating</label>
      <select id="teacherRating" required>
        <option value="">Choose a rating</option>
        <option value="5">★★★★★ — Excellent</option>
        <option value="4">★★★★ — Very good</option>
        <option value="3">★★★ — Good</option>
        <option value="2">★★ — Fair</option>
        <option value="1">★ — Needs improvement</option>
      </select>

      <label for="teacherReviewText">Your review (optional)</label>
      <textarea
        id="teacherReviewText"
        rows="4"
        maxlength="1000"
        placeholder="Share your learning experience..."
      >${escapeHtml(existingReview?.review_text || "")}</textarea>

      ${
        existingReview
          ? `<p>You have already rated this teacher. Each student can submit one rating per teacher.</p>`
          : ""
      }

      <button class="primary-btn" type="submit">
        ${existingReview ? "Review Already Submitted" : "Submit Review"}
      </button>
    </form>
  `);

  const ratingSelect = document.getElementById("teacherRating");
  const reviewText = document.getElementById("teacherReviewText");
  const form = document.getElementById("teacherRatingForm");

  if (existingReview && ratingSelect) {
    ratingSelect.value = String(existingReview.rating);
    ratingSelect.disabled = true;
    if (reviewText) reviewText.disabled = true;
  }

  if (existingReview && form) {
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) submitButton.disabled = true;
  }

  form?.addEventListener("submit", async event => {
    event.preventDefault();

    if (existingReview) return;

    const rating = Number(ratingSelect?.value);
    const text = reviewText?.value.trim() || "";

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      showToast("Please choose a rating from 1 to 5.");
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) submitButton.disabled = true;

    const { error } = await supabaseClient
      .from("teacher_reviews")
      .insert({
        student_id: state.user.id,
        teacher_id: teacherId,
        class_id: classId,
        rating,
        review_text: text || null
      });

    if (error) {
      console.error("Teacher review submission failed:", error);
      showToast(
        error.code === "23505"
          ? "You have already rated this teacher."
          : "Could not submit your review. Please try again."
      );
      if (submitButton) submitButton.disabled = false;
      return;
    }

    showToast("Thank you for reviewing your teacher!");
    await openTeacherReviews(teacherId, cls.profiles?.full_name || "Teacher");
  });
}

async function openTeacherReviews(teacherId, teacherName = "Teacher") {
  const { data, error } = await supabaseClient
    .from("teacher_reviews")
    .select("rating, review_text, created_at")
    .eq("teacher_id", teacherId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error);
    showToast("Could not load teacher reviews.");
    return;
  }

  const reviews = data || [];
  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + Number(review.rating), 0) / reviews.length
    : 0;

  openModal(`
    <div class="eyebrow">STUDENT FEEDBACK</div>
    <h2>${escapeHtml(teacherName)}</h2>
    <p>
      ${reviews.length
        ? `⭐ ${average.toFixed(1)} / 5 · ${reviews.length} review(s)`
        : "No reviews yet."}
    </p>

    <div style="display:grid;gap:12px;margin-top:16px;">
      ${
        reviews.length
          ? reviews.map(review => `
              <article class="panel">
                <p>${"★".repeat(Number(review.rating))}${"☆".repeat(5 - Number(review.rating))}</p>
                <p>${escapeHtml(review.review_text || "No written comment.")}</p>
                <small>${escapeHtml(new Date(review.created_at).toLocaleDateString())}</small>
              </article>
            `).join("")
          : `<p>Be the first to leave feedback after joining a class.</p>`
      }
    </div>
  `);
}

window.openTeacherRating = openTeacherRating;
window.openTeacherReviews = openTeacherReviews;


/* =========================================================
   CREATE LESSON MODAL
========================================================= */

async function openCreateLessonModal(
  selectedClassId = ""
) {

  if (
    !state.user ||
    state.role !== "teacher"
  ) {

    showToast(
      "Teacher access required."
    );

    return;
  }

  const {
    data: classes,
    error
  } =
    await supabaseClient
      .from("classes")
      .select(`
        id,
        title,
        subjects (
          name
        )
      `)
      .eq(
        "teacher_id",
        state.user.id
      )
      .order(
        "created_at",
        {
          ascending: false
        }
      );

  if (error) {

    console.error(
      "Lesson classes:",
      error
    );

    showToast(
      "Could not load your classes."
    );

    return;
  }

  if (!classes?.length) {

    showToast(
      "Create a class first."
    );

    return;
  }

  openModal(`
    <div class="eyebrow">
      TEACHER
    </div>

    <h2>
      Create Lesson
    </h2>

    <p>
      Add a recorded lesson or learning material to your class.
    </p>

    <form
      id="createLessonForm">

      <label>
        Class
      </label>

      <select
        id="lessonClass"
        required>

        <option value="">
          Select class
        </option>

        ${classes
          .map(
            (c) => `
              <option
                value="${c.id}"
                ${
                  String(c.id) ===
                  String(selectedClassId)
                    ? "selected"
                    : ""
                }>

                ${escapeHtml(
                  c.title
                )}

                ${
                  c.subjects?.name
                    ? " — " +
                      escapeHtml(
                        c.subjects.name
                      )
                    : ""
                }

              </option>
            `
          )
          .join("")}

      </select>

      <label>
        Lesson Title
      </label>

      <input
        id="lessonTitle"
        type="text"
        placeholder="e.g. Chapter 1 — Algebra"
        required
      >

      <label>
        Description
      </label>

      <textarea
        id="lessonDescription"
        rows="5"
        placeholder="Explain what students will learn..."
      ></textarea>

      <label>
        Video URL
      </label>

      <input
        id="lessonVideoUrl"
        type="url"
        placeholder="https://..."
      >

      <label>
        Lesson Type
      </label>

      <select
        id="lessonType">

        <option value="recorded">
          Recorded Video
        </option>

        <option value="reading">
          Reading Material
        </option>

      </select>

      <button
        class="primary-btn"
        type="submit">

        Create Lesson

      </button>

    </form>
  `);

  $("#createLessonForm")
    ?.addEventListener(
      "submit",
      createLesson
    );
}

window.openCreateLessonModal =
  openCreateLessonModal;

/* =========================================================
   CREATE LESSON ACTION
========================================================= */

async function createLesson(
  event
) {

  event.preventDefault();

  if (
    !state.user ||
    state.role !== "teacher"
  ) {

    showToast(
      "Teacher access required."
    );

    return;
  }

  const classId =
    $("#lessonClass")
      ?.value;

  const title =
    $("#lessonTitle")
      ?.value
      .trim();

  const description =
    $("#lessonDescription")
      ?.value
      .trim();

  const videoUrl =
    $("#lessonVideoUrl")
      ?.value
      .trim();

  const lessonType =
    $("#lessonType")
      ?.value ||
    "recorded";

  if (
    !classId ||
    !title
  ) {

    showToast(
      "Please complete the required fields."
    );

    return;
  }

  const {
    data: lesson,
    error
  } =
    await supabaseClient
      .from("lessons")
      .insert({
        class_id:
          classId,

        teacher_id:
          state.user.id,

        title,

        description:
          description || null,

        video_url:
          videoUrl || null,

        lesson_type:
          lessonType
      })
      .select()
      .single();

  if (error) {

    console.error(
      "Create lesson:",
      error
    );

    showToast(
      error.message ||
      "Could not create lesson."
    );

    return;
  }

  console.log(
    "Lesson created:",
    lesson
  );

  closeModal();

  showToast(
    "Lesson created successfully!"
  );

  state.page =
    "classes";

  await renderPage();
}

/* =========================================================
   JOIN CLASS BY DATABASE ID
========================================================= */

async function joinClass(
  classId
) {

  if (
    !state.user ||
    state.role !== "student"
  ) {

    showToast(
      "Only students can join classes."
    );

    return;
  }

  const existing =
    await supabaseClient
      .from("class_members")
      .select("id")
      .eq(
        "class_id",
        classId
      )
      .eq(
        "student_id",
        state.user.id
      )
      .maybeSingle();

  if (existing.data) {

    showToast(
      "You are already enrolled."
    );

    closeModal();

    return;
  }

  if (
    existing.error &&
    existing.error.code !== "PGRST116"
  ) {

    console.error(
      existing.error
    );
  }

  const { error } =
    await supabaseClient
      .from("class_members")
      .insert({
        class_id:
          classId,

        student_id:
          state.user.id,

        status:
          "active"
      });

  if (error) {

    console.error(error);

    showToast(
      error.message ||
      "Could not join class."
    );

    return;
  }

  closeModal();

  showToast(
    "Class joined successfully!"
  );

  state.page =
    "home";

  await renderPage();
}

window.joinClass =
  joinClass;

/* =========================================================
   JOIN CLASS BY CODE MODAL
========================================================= */

function openJoinClassCodeModal() {

  if (
    !state.user ||
    state.role !== "student"
  ) {

    showToast(
      "Only students can join classes."
    );

    return;
  }

  openModal(`
    <div class="eyebrow">
      STUDENT
    </div>

    <h2>
      Join a Class
    </h2>

    <p>
      Enter the class code given by your teacher.
    </p>

    <form
      id="joinClassCodeForm">

      <input
        id="joinClassCode"
        type="text"
        placeholder="Example: ST-K7P2Q9"
        maxlength="9"
        autocomplete="off"
        required
      >

      <button
        class="primary-btn"
        type="submit">

        Join Class

      </button>

    </form>
  `);

  $("#joinClassCode")
    ?.focus();

  $("#joinClassCodeForm")
    ?.addEventListener(
      "submit",
      joinClassByCode
    );
}

window.openJoinClassCodeModal =
  openJoinClassCodeModal;

/* =========================================================
   JOIN CLASS BY CODE ACTION
========================================================= */

async function joinClassByCode(
  event
) {

  event.preventDefault();

  if (
    !state.user ||
    state.role !== "student"
  ) {

    showToast(
      "Only students can join classes."
    );

    return;
  }

  const input =
    $("#joinClassCode");

  let classCode =
    input?.value
      ?.trim()
      .toUpperCase();

  if (!classCode) {

    showToast(
      "Please enter a class code."
    );

    return;
  }

  const {
    data: cls,
    error: classError
  } =
    await supabaseClient
      .from("classes")
      .select(`
        id,
        title,
        class_code,
        is_published
      `)
      .eq(
        "class_code",
        classCode
      )
      .maybeSingle();

  if (classError) {

    console.error(
      "Find class by code:",
      classError
    );

    showToast(
      classError.message ||
      "Could not find class."
    );

    return;
  }

  if (!cls) {

    showToast(
      "Invalid class code."
    );

    return;
  }

  if (!cls.is_published) {

    showToast(
      "This class is not published yet."
    );

    return;
  }

  const {
    data: existingMember,
    error: existingError
  } =
    await supabaseClient
      .from("class_members")
      .select(`
        id,
        class_id,
        student_id,
        status
      `)
      .eq(
        "class_id",
        cls.id
      )
      .eq(
        "student_id",
        state.user.id
      )
      .maybeSingle();

  if (existingError) {

    console.error(
      "Check existing membership:",
      existingError
    );

    showToast(
      existingError.message ||
      "Could not check enrollment."
    );

    return;
  }

  if (existingMember) {

    showToast(
      "You are already enrolled in this class."
    );

    closeModal();

    return;
  }

  const {
    data: joinedMember,
    error: joinError
  } =
    await supabaseClient
      .from("class_members")
      .insert({
        class_id:
          cls.id,

        student_id:
          state.user.id,

        status:
          "active"
      })
      .select(`
        id,
        class_id,
        student_id,
        status
      `)
      .single();

  if (joinError) {

    console.error(
      "Join class error:",
      joinError
    );

    showToast(
      joinError.message ||
      "Could not join class."
    );

    return;
  }

  if (
    !joinedMember ||
    !joinedMember.class_id
  ) {

    console.error(
      "Membership created but class_id is missing:",
      joinedMember
    );

    showToast(
      "Class joined, but class ID was not saved."
    );

    return;
  }

  console.log(
    "JOIN SUCCESS:",
    joinedMember
  );

  closeModal();

  showToast(
    `Joined ${cls.title} successfully!`
  );

  state.page =
    "home";

  await renderPage();
}

window.joinClassByCode =
  joinClassByCode;

/* =========================================================
   REPLAY
========================================================= */

async function renderReplay() {

  const isTeacher =
    state.role === "teacher";

  $("#content").innerHTML = `

    <div class="page-head">

      <div>

        <div class="eyebrow">
          CLASS REPLAY
        </div>

        <h1>
          ${
            isTeacher
              ? "Manage your class replays."
              : "Watch your classes again."
          }
        </h1>

        <p>
          ${
            isTeacher
              ? "Add recorded lessons for your students."
              : "Replay recordings from your classes."
          }
        </p>

      </div>


      ${
        isTeacher
          ? `
            <button
              class="primary-btn"
              onclick="showAddReplayForm()"
            >
              + Add Replay
            </button>
          `
          : ""
      }

    </div>


    ${
      isTeacher
        ? `
          <div
            id="addReplayForm"
            style="display:none; margin-bottom:24px;"
          ></div>
        `
        : ""
    }


    <div
      id="replayList"
      class="card-grid"
    >

      <div class="empty">
        Loading replays...
      </div>

    </div>

  `;

  await loadReplays();
}


/* =========================================================
   LOAD REPLAYS
========================================================= */

async function loadReplays() {

  const list = $("#replayList");

  if (!list || !state.user) {
    return;
  }


  const {
    data,
    error
  } = await supabaseClient
    .from("replays")
    .select(`
      id,
      class_id,
      title,
      description,
      video_url,
      created_at,
      classes (
        id,
        title,
        subject_id
      )
    `)
    .order("created_at", {
      ascending: false
    });


  if (error) {

    console.error("Replay error:", error);

    list.innerHTML = `

      <div class="empty">

        <h3>
          🎥 Unable to load replays
        </h3>

        <p>
          ${escapeHtml(error.message)}
        </p>

      </div>

    `;

    return;
  }


  state.replayCache = data || [];


  if (!state.replayCache.length) {

    list.innerHTML = `

      <div class="empty">

        <h3>
          🎥 No replay yet
        </h3>

        <p>
          ${
            state.role === "teacher"
              ? "Add your first class replay using the button above."
              : "Class recordings will appear here when a teacher adds a replay."
          }
        </p>

      </div>

    `;

    return;
  }


  list.innerHTML =
    state.replayCache
      .map((r) => {

        const classInfo =
          r.classes || {};


        return `

          <article class="class-card">

            <div class="class-thumb">
              ▶
            </div>


            <div class="class-info">

              <span class="badge">
                CLASS REPLAY
              </span>


              <h3>
                ${escapeHtml(
                  r.title || "Class Replay"
                )}
              </h3>


              <p>
                📚
                ${escapeHtml(
                  classInfo.title || "Class"
                )}
              </p>


              ${
                r.description
                  ? `
                    <p>
                      ${escapeHtml(
                        r.description
                      )}
                    </p>
                  `
                  : ""
              }


              <p>
                📅
                ${new Date(
                  r.created_at
                ).toLocaleDateString()}
              </p>


              <button
                class="primary-btn"
                onclick="openReplay('${r.id}')"
              >
                ▶ Watch Replay
              </button>

            </div>

          </article>

        `;

      })
      .join("");
}


/* =========================================================
   SHOW ADD REPLAY FORM
========================================================= */

async function showAddReplayForm() {

  const form =
    $("#addReplayForm");

  if (!form) {
    return;
  }


  const {
    data: classes,
    error
  } = await supabaseClient
    .from("classes")
    .select(`
      id,
      title,
      subject_id
    `)
    .eq(
      "teacher_id",
      state.user.id
    )
    .order("created_at", {
      ascending: false
    });


  if (error) {

    console.error(
      "Class loading error:",
      error
    );

    form.style.display = "block";

    form.innerHTML = `

      <div class="empty">

        <h3>
          Unable to load classes
        </h3>

        <p>
          ${escapeHtml(error.message)}
        </p>

      </div>

    `;

    return;
  }


  if (!classes || !classes.length) {

    form.style.display = "block";

    form.innerHTML = `

      <div class="empty">

        <h3>
          No class available
        </h3>

        <p>
          Create a class first before adding a replay.
        </p>

      </div>

    `;

    return;
  }


  form.style.display = "block";


  form.innerHTML = `

    <div class="card">

      <div class="eyebrow">
        ADD CLASS REPLAY
      </div>


      <h2>
        Add a recorded lesson
      </h2>


      <div style="margin-top:20px;">

        <label>
          Class
        </label>

        <select
          id="replayClass"
          class="input"
          style="width:100%; margin-top:8px;"
        >

          ${
            classes
              .map(
                (c) => `
                  <option value="${c.id}">
                    ${escapeHtml(
                      c.title || "Class"
                    )}
                  </option>
                `
              )
              .join("")
          }

        </select>

      </div>


      <div style="margin-top:16px;">

        <label>
          Replay Title
        </label>

        <input
          id="replayTitle"
          class="input"
          type="text"
          placeholder="Example: Mathematics Chapter 3"
          style="width:100%; margin-top:8px;"
        >

      </div>


      <div style="margin-top:16px;">

        <label>
          Description
        </label>

        <textarea
          id="replayDescription"
          class="input"
          placeholder="Short description of this lesson"
          rows="3"
          style="width:100%; margin-top:8px;"
        ></textarea>

      </div>


      <div style="margin-top:16px;">

        <label>
          YouTube Video URL
        </label>

        <input
          id="replayVideoUrl"
          class="input"
          type="url"
          placeholder="https://www.youtube.com/watch?v=..."
          style="width:100%; margin-top:8px;"
        >

      </div>


      <div
        style="
          display:flex;
          gap:12px;
          margin-top:20px;
        "
      >

        <button
          class="primary-btn"
          onclick="addReplay()"
        >
          Add Replay
        </button>


        <button
          class="secondary-btn"
          onclick="hideAddReplayForm()"
        >
          Cancel
        </button>

      </div>

    </div>

  `;

}


/* =========================================================
   HIDE ADD REPLAY FORM
========================================================= */

function hideAddReplayForm() {

  const form =
    $("#addReplayForm");

  if (!form) {
    return;
  }

  form.style.display = "none";

  form.innerHTML = "";
}


/* =========================================================
   ADD REPLAY
========================================================= */

async function addReplay() {

  const classId =
    $("#replayClass")?.value;

  const title =
    $("#replayTitle")?.value.trim();

  const description =
    $("#replayDescription")?.value.trim();

  const videoUrl =
    $("#replayVideoUrl")?.value.trim();


  if (!classId) {

    showToast(
      "Please select a class."
    );

    return;
  }


  if (!title) {

    showToast(
      "Please enter a replay title."
    );

    return;
  }


  if (!videoUrl) {

    showToast(
      "Please enter the video URL."
    );

    return;
  }


  const {
    data,
    error
  } = await supabaseClient
    .from("replays")
    .insert({
      class_id: Number(classId),
      title: title,
      description:
        description || null,
      video_url: videoUrl
    })
    .select()
    .single();


  if (error) {

    console.error(
      "Add replay error:",
      error
    );

    showToast(
      error.message
    );

    return;
  }


  showToast(
    "Replay added successfully!"
  );


  hideAddReplayForm();


  await loadReplays();

}


/* =========================================================
   OPEN REPLAY
========================================================= */

async function openReplay(id) {

  const replay =
    state.replayCache.find(
      (r) =>
        String(r.id) ===
        String(id)
    );


  if (!replay) {

    showToast(
      "Replay not found."
    );

    return;
  }


  const videoUrl =
    replay.video_url || "";


  let youtubeId = null;


  const youtubeMatch =
    videoUrl.match(
      /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&?/]+)/
    );


  if (youtubeMatch) {

    youtubeId =
      youtubeMatch[1];

  }


  if (youtubeId) {

    openModal(`

      <div class="replay-player">

        <iframe
          src="https://www.youtube.com/embed/${encodeURIComponent(
            youtubeId
          )}"
          title="Class Replay"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowfullscreen
          style="
            width:100%;
            aspect-ratio:16/9;
            border:0;
            border-radius:18px;
            background:#000;
          "
        ></iframe>

      </div>


      <div class="replay-meta">

        <div class="eyebrow">
          CLASS REPLAY
        </div>


        <h2>
          ${escapeHtml(
            replay.title ||
            "Class Replay"
          )}
        </h2>


        <p>
          📚
          ${escapeHtml(
            replay.classes?.title ||
            "Class"
          )}
        </p>


        ${
          replay.description
            ? `
              <p>
                ${escapeHtml(
                  replay.description
                )}
              </p>
            `
            : ""
        }

      </div>

    `);

    return;
  }


  openModal(`

    <div class="replay-player">

      <video
        controls
        playsinline
        preload="metadata"
        style="
          width:100%;
          border-radius:18px;
          background:#000;
        "
      >

        <source
          src="${escapeHtml(videoUrl)}"
        >

        Your browser does not support
        video playback.

      </video>

    </div>


    <div class="replay-meta">

      <div class="eyebrow">
        CLASS REPLAY
      </div>


      <h2>
        ${escapeHtml(
          replay.title ||
          "Class Replay"
        )}
      </h2>


      <p>
        📚
        ${escapeHtml(
          replay.classes?.title ||
          "Class"
        )}
      </p>


      ${
        replay.description
          ? `
            <p>
              ${escapeHtml(
                replay.description
              )}
            </p>
          `
          : ""
      }

    </div>

  `);

}


window.openReplay =
  openReplay;

window.showAddReplayForm =
  showAddReplayForm;

window.hideAddReplayForm =
  hideAddReplayForm;

window.addReplay =
  addReplay;

/* =========================================================
   HOMEWORK
========================================================= */

async function renderHomework() {

  if (state.role === "teacher") {
    return renderTeacherHomework();
  }

  if (state.role === "parent") {

    return renderSimple(
      "Homework",
      "HOMEWORK",
      "Your child's homework will appear here."
    );
  }

  return renderStudentHomework();
}

/* =========================================================
   STUDENT HOMEWORK
========================================================= */

async function renderStudentHomework() {

  $("#content").innerHTML = `
    <div class="page-head">

      <div>

        <div class="eyebrow">
          HOMEWORK
        </div>

        <h1>
          Your Assignments
        </h1>

        <p>
          Complete your homework and submit your answers.
        </p>

      </div>

    </div>

    <div
      id="homeworkList"
      class="card-grid">

      <div class="empty">
        Loading homework...
      </div>

    </div>
  `;

  const { data, error } =
    await supabaseClient
      .from("homework")
      .select(`
        id,
        class_id,
        title,
        description,
        due_at,
        created_at,
        classes (
          id,
          title,
          subjects (
            name
          )
        )
      `)
      .order(
        "created_at",
        {
          ascending: false
        }
      );

  const list =
    $("#homeworkList");

  if (error) {

    console.error(
      "Student homework:",
      error
    );

    list.innerHTML = `
      <div class="empty">

        <h3>
          Unable to load homework
        </h3>

        <p>
          ${escapeHtml(
            error.message
          )}
        </p>

      </div>
    `;

    return;
  }

  if (!data?.length) {

    list.innerHTML = `
      <div class="empty">

        <h3>
          📝 No homework yet
        </h3>

        <p>
          Homework from your enrolled classes
          will appear here.
        </p>

      </div>
    `;

    return;
  }

  list.innerHTML =
    data
      .map(
        (hw) => `
          <article class="class-card">

            <div class="class-thumb">
              📝
            </div>

            <div class="class-info">

              <span class="badge">
                ${escapeHtml(
                  hw.classes?.subjects?.name ||
                  "Homework"
                )}
              </span>

              <h3>
                ${escapeHtml(
                  hw.title
                )}
              </h3>

              <p>
                ${escapeHtml(
                  hw.description ||
                  "No description provided."
                )}
              </p>

              <p>
                📚
                ${escapeHtml(
                  hw.classes?.title ||
                  "Class"
                )}
              </p>

              ${
                hw.due_at
                  ? `
                    <p>
                      ⏰ Due:
                      ${new Date(
                        hw.due_at
                      ).toLocaleString()}
                    </p>
                  `
                  : `
                    <p>
                      ⏰ No deadline
                    </p>
                  `
              }

              <button
                class="primary-btn"
                onclick="openHomework('${hw.id}')">

                View Homework

              </button>

            </div>

          </article>
        `
      )
      .join("");
}

/* =========================================================
   OPEN HOMEWORK
========================================================= */

async function openHomework(
  homeworkId
) {

  const {
    data: homework,
    error
  } =
    await supabaseClient
      .from("homework")
      .select(`
        id,
        class_id,
        title,
        description,
        due_at,
        created_at,
        classes (
          id,
          title,
          subjects (
            name
          )
        )
      `)
      .eq(
        "id",
        homeworkId
      )
      .maybeSingle();

  if (
    error ||
    !homework
  ) {

    console.error(error);

    showToast(
      "Homework not found."
    );

    return;
  }

  let submission = null;

  if (
    state.role === "student"
  ) {

    const result =
      await supabaseClient
        .from(
          "homework_submissions"
        )
        .select(`
          id,
          answer,
          status,
          submitted_at
        `)
        .eq(
          "homework_id",
          homework.id
        )
        .eq(
          "student_id",
          state.user.id
        )
        .maybeSingle();

    if (!result.error) {
      submission =
        result.data;
    }
  }

  openModal(`
    <div class="eyebrow">
      HOMEWORK
    </div>

    <h2>
      ${escapeHtml(
        homework.title
      )}
    </h2>

    <p>
      ${escapeHtml(
        homework.description ||
        "No description provided."
      )}
    </p>

    <div class="panel">

      <p>
        <strong>
          Class:
        </strong>

        ${escapeHtml(
          homework.classes?.title ||
          "Class"
        )}
      </p>

      <p>
        <strong>
          Subject:
        </strong>

        ${escapeHtml(
          homework.classes?.subjects?.name ||
          "Subject"
        )}
      </p>

      <p>
        <strong>
          Due:
        </strong>

        ${
          homework.due_at
            ? new Date(
                homework.due_at
              ).toLocaleString()
            : "No deadline"
        }

      </p>

    </div>

    ${
      state.role === "student"
        ? `
          <form
            id="homeworkSubmitForm">

            <label>
              Your Answer
            </label>

            <textarea
              id="homeworkAnswer"
              rows="8"
              placeholder="Write your answer here..."
              required
            >${escapeHtml(
              submission?.answer ||
              ""
            )}</textarea>

            <button
              class="primary-btn"
              type="submit">

              ${
                submission
                  ? "Update Submission"
                  : "Submit Homework"
              }

            </button>

            ${
              submission
                ? `
                  <p>
                    ✅ Submitted:
                    ${new Date(
                      submission.submitted_at
                    ).toLocaleString()}
                  </p>
                `
                : ""
            }

          </form>
        `
        : ""
    }

  `);

  const form =
    $("#homeworkSubmitForm");

  if (form) {

    form.addEventListener(
      "submit",
      async (event) => {

        await submitHomework(
          event,
          homework.id,
          submission
        );

      }
    );
  }
}

window.openHomework =
  openHomework;

/* =========================================================
   SUBMIT HOMEWORK
========================================================= */

async function submitHomework(
  event,
  homeworkId,
  existingSubmission
) {
  event.preventDefault();

  if (
    !state.user ||
    state.role !== "student"
  ) {
    showToast(
      "Student access required."
    );
    return;
  }

  const answer =
    $("#homeworkAnswer")
      ?.value
      .trim();

  if (!answer) {
    showToast(
      "Please write your answer."
    );
    return;
  }

  let result;

  if (existingSubmission) {

    result =
      await supabaseClient
        .from(
          "homework_submissions"
        )
        .update({
          answer,
          submitted_at:
            new Date().toISOString()
        })
        .eq(
          "id",
          existingSubmission.id
        )
        .eq(
          "student_id",
          state.user.id
        );

  } else {

    result =
      await supabaseClient
        .from(
          "homework_submissions"
        )
        .insert({
          homework_id:
            homeworkId,

          student_id:
            state.user.id,

          answer,

          submitted_at:
            new Date().toISOString()
        });
  }

  if (result.error) {

    console.error(
      "Homework submission:",
      result.error
    );

    showToast(
      result.error.message ||
      "Could not submit homework."
    );

    return;
  }

  closeModal();

  showToast(
    existingSubmission
      ? "Homework updated successfully!"
      : "Homework submitted successfully!"
  );

  await renderPage();
}

/* =========================================================
   TEACHER HOMEWORK
========================================================= */

async function renderTeacherHomework() {

  $("#content").innerHTML = `
    <div class="page-head">

      <div>

        <div class="eyebrow">
          TEACHER
        </div>

        <h1>
          Homework Manager
        </h1>

        <p>
          Create and manage homework for your classes.
        </p>

      </div>

      <button
        class="primary-btn"
        onclick="openCreateHomeworkModal()">

        + Create Homework

      </button>

    </div>

    <div
      id="teacherHomeworkList"
      class="card-grid">

      <div class="empty">
        Loading homework...
      </div>

    </div>
  `;

  const { data, error } =
    await supabaseClient
      .from("homework")
      .select(`
        id,
        class_id,
        title,
        description,
        due_at,
        created_at,
        classes (
          id,
          title,
          subjects (
            name
          )
        )
      `)
      .eq(
        "teacher_id",
        state.user.id
      )
      .order(
        "created_at",
        {
          ascending: false
        }
      );

  const list =
    $("#teacherHomeworkList");

  if (error) {

    console.error(
      "Teacher homework:",
      error
    );

    list.innerHTML = `
      <div class="empty">

        <h3>
          Unable to load homework
        </h3>

        <p>
          ${escapeHtml(
            error.message
          )}
        </p>

      </div>
    `;

    return;
  }

  if (!data?.length) {

    list.innerHTML = `
      <div class="empty">

        <h3>
          📝 No homework yet
        </h3>

        <p>
          Create your first homework assignment.
        </p>

      </div>
    `;

    return;
  }

  list.innerHTML =
    data
      .map(
        (hw) => `
          <article class="class-card">

            <div class="class-thumb">
              📝
            </div>

            <div class="class-info">

              <span class="badge">
                ${escapeHtml(
                  hw.classes?.subjects?.name ||
                  "Homework"
                )}
              </span>

              <h3>
                ${escapeHtml(
                  hw.title
                )}
              </h3>

              <p>
                ${escapeHtml(
                  hw.classes?.title ||
                  "Class"
                )}
              </p>

              ${
                hw.due_at
                  ? `
                    <p>
                      ⏰ Due:
                      ${new Date(
                        hw.due_at
                      ).toLocaleString()}
                    </p>
                  `
                  : `
                    <p>
                      ⏰ No deadline
                    </p>
                  `
              }

              <button
                class="primary-btn"
                onclick="openHomework('${hw.id}')">

                View Homework

              </button>

            </div>

          </article>
        `
      )
      .join("");
}

/* =========================================================
   CREATE HOMEWORK
========================================================= */

async function openCreateHomeworkModal() {

  if (
    !state.user ||
    state.role !== "teacher"
  ) {

    showToast(
      "Teacher access required."
    );

    return;
  }

  const {
    data: classes,
    error
  } =
    await supabaseClient
      .from("classes")
      .select(`
        id,
        title,
        subjects (
          name
        )
      `)
      .eq(
        "teacher_id",
        state.user.id
      )
      .order(
        "created_at",
        {
          ascending: false
        }
      );

  if (error) {

    console.error(error);

    showToast(
      "Could not load your classes."
    );

    return;
  }

  if (!classes?.length) {

    showToast(
      "Create a class first."
    );

    return;
  }

  openModal(`
    <div class="eyebrow">
      TEACHER
    </div>

    <h2>
      Create Homework
    </h2>

    <form
      id="createHomeworkForm">

      <label>
        Class
      </label>

      <select
        id="homeworkClass"
        required>

        <option value="">
          Select class
        </option>

        ${classes
          .map(
            (c) => `
              <option
                value="${c.id}">

                ${escapeHtml(
                  c.title
                )}

                ${
                  c.subjects?.name
                    ? " — " +
                      escapeHtml(
                        c.subjects.name
                      )
                    : ""
                }

              </option>
            `
          )
          .join("")}

      </select>

      <label>
        Homework Title
      </label>

      <input
        id="homeworkTitle"
        type="text"
        placeholder="e.g. Mathematics Chapter 3"
        required
      >

      <label>
        Description
      </label>

      <textarea
        id="homeworkDescription"
        rows="5"
        placeholder="Explain the homework..."
      ></textarea>

      <label>
        Due Date
      </label>

      <input
        id="homeworkDue"
        type="datetime-local"
      >

      <button
        class="primary-btn"
        type="submit">

        Create Homework

      </button>

    </form>
  `);

  $("#createHomeworkForm")
    ?.addEventListener(
      "submit",
      createHomework
    );
}

window.openCreateHomeworkModal =
  openCreateHomeworkModal;

/* =========================================================
   CREATE HOMEWORK ACTION
========================================================= */

async function createHomework(
  event
) {

  event.preventDefault();

  const classId =
    $("#homeworkClass")
      ?.value;

  const title =
    $("#homeworkTitle")
      ?.value
      .trim();

  const description =
    $("#homeworkDescription")
      ?.value
      .trim();

  const dueValue =
    $("#homeworkDue")
      ?.value;

  if (
    !classId ||
    !title
  ) {

    showToast(
      "Please complete the required fields."
    );

    return;
  }

  const { error } =
    await supabaseClient
      .from("homework")
      .insert({
        class_id:
          classId,

        teacher_id:
          state.user.id,

        title,

        description,

        due_at:
          dueValue
            ? new Date(
                dueValue
              ).toISOString()
            : null
      });

  if (error) {

    console.error(
      "Create homework:",
      error
    );

    showToast(
      error.message ||
      "Could not create homework."
    );

    return;
  }

  closeModal();

  showToast(
    "Homework created successfully!"
  );

  await renderPage();
}

/* =========================================================
   NOTES
========================================================= */

async function renderNotes() {

  if (state.role === "teacher") {
    return renderTeacherNotes();
  }

  if (state.role === "parent") {
    return renderSimple(
      "Child Notes",
      "NOTES",
      "Your child's learning notes will appear here."
    );
  }

  return renderStudentNotes();
}

/* =========================================================
   STUDENT NOTES
========================================================= */

async function renderStudentNotes() {

  $("#content").innerHTML = `
    <div class="page-head">

      <div>
        <div class="eyebrow">
          NOTES
        </div>

        <h1>
          Your Notes
        </h1>

        <p>
          Lesson notes and learning materials from your classes.
        </p>
      </div>

    </div>

    <div
      id="notesList"
      class="card-grid">

      <div class="empty">
        Loading notes...
      </div>

    </div>
  `;

  const { data, error } =
    await supabaseClient
      .from("notes")
      .select(`
        id,
        class_id,
        title,
        description,
        file_url,
        created_at,
        classes (
          id,
          title,
          subjects (
            name
          )
        )
      `)
      .order(
        "created_at",
        {
          ascending: false
        }
      );

  const list = $("#notesList");

  if (error) {

    console.error(
      "Student notes:",
      error
    );

    list.innerHTML = `
      <div class="empty">

        <h3>
          Unable to load notes
        </h3>

        <p>
          ${escapeHtml(error.message)}
        </p>

      </div>
    `;

    return;
  }

  if (!data?.length) {

    list.innerHTML = `
      <div class="empty">

        <h3>
          📖 No notes yet
        </h3>

        <p>
          Notes from your classes will appear here.
        </p>

      </div>
    `;

    return;
  }

  list.innerHTML =
    data
      .map(
        (note) => `
          <article class="class-card">

            <div class="class-thumb">
              📖
            </div>

            <div class="class-info">

              <span class="badge">
                ${escapeHtml(
                  note.classes?.subjects?.name ||
                  "Note"
                )}
              </span>

              <h3>
                ${escapeHtml(
                  note.title
                )}
              </h3>

              <p>
                ${escapeHtml(
                  note.description ||
                  "No description provided."
                )}
              </p>

              <p>
                📚
                ${escapeHtml(
                  note.classes?.title ||
                  "Class"
                )}
              </p>

              ${
                note.file_url
                  ? `
                    <button
                      class="primary-btn"
                      onclick="openNote('${note.id}')">

                      📄 Open Note

                    </button>
                  `
                  : `
                    <span class="badge">
                      📝 Text Note
                    </span>
                  `
              }

            </div>

          </article>
        `
      )
      .join("");
}

/* =========================================================
   TEACHER NOTES
========================================================= */

async function renderTeacherNotes() {

  $("#content").innerHTML = `
    <div class="page-head">

      <div>

        <div class="eyebrow">
          TEACHER
        </div>

        <h1>
          Notes Manager
        </h1>

        <p>
          Create learning notes and share them with your students.
        </p>

      </div>

      <button
        class="primary-btn"
        onclick="openCreateNoteModal()">

        + Add Note

      </button>

    </div>

    <div
      id="teacherNotesList"
      class="card-grid">

      <div class="empty">
        Loading notes...
      </div>

    </div>
  `;

  const { data, error } =
    await supabaseClient
      .from("notes")
      .select(`
        id,
        class_id,
        title,
        description,
        file_url,
        created_at,
        classes (
          id,
          title,
          subjects (
            name
          )
        )
      `)

      .order(
        "created_at",
        {
          ascending: false
        }
      );

  const list =
    $("#teacherNotesList");

  if (error) {

    console.error(
      "Teacher notes:",
      error
    );

    list.innerHTML = `
      <div class="empty">

        <h3>
          Unable to load notes
        </h3>

        <p>
          ${escapeHtml(
            error.message
          )}
        </p>

      </div>
    `;

    return;
  }

  if (!data?.length) {

    list.innerHTML = `
      <div class="empty">

        <h3>
          📖 No notes yet
        </h3>

        <p>
          Create your first learning note.
        </p>

      </div>
    `;

    return;
  }

  list.innerHTML =
    data
      .map(
        (note) => `
          <article class="class-card">

            <div class="class-thumb">
              📖
            </div>

            <div class="class-info">

              <span class="badge">
                ${escapeHtml(
                  note.classes?.subjects?.name ||
                  "Note"
                )}
              </span>

              <h3>
                ${escapeHtml(
                  note.title
                )}
              </h3>

              <p>
                ${escapeHtml(
                  note.description ||
                  "No description provided."
                )}
              </p>

              <p>
                📚
                ${escapeHtml(
                  note.classes?.title ||
                  "Class"
                )}
              </p>

              ${
                note.file_url
                  ? `
                    <button
                      class="primary-btn"
                      onclick="openNote('${note.id}')">

                      📄 Open Note

                    </button>
                  `
                  : ""
              }

            </div>

          </article>
        `
      )
      .join("");
}

/* =========================================================
   CREATE NOTE MODAL
========================================================= */

async function openCreateNoteModal() {

  if (
    !state.user ||
    state.role !== "teacher"
  ) {

    showToast(
      "Teacher access required."
    );

    return;
  }

  const {
    data: classes,
    error
  } =
    await supabaseClient
      .from("classes")
      .select(`
        id,
        title,
        subjects (
          name
        )
      `)
      .eq(
        "teacher_id",
        state.user.id
      )
      .order(
        "created_at",
        {
          ascending: false
        }
      );

  if (error) {

    console.error(
      "Note classes:",
      error
    );

    showToast(
      "Could not load your classes."
    );

    return;
  }

  if (!classes?.length) {

    showToast(
      "Create a class first."
    );

    return;
  }

  openModal(`
    <div class="eyebrow">
      TEACHER
    </div>

    <h2>
      Add Note
    </h2>

    <p>
      Share a learning note with your class.
    </p>

    <form
      id="createNoteForm">

      <label>
        Class
      </label>

      <select
        id="noteClass"
        required>

        <option value="">
          Select class
        </option>

        ${classes
          .map(
            (c) => `
              <option
                value="${c.id}">

                ${escapeHtml(
                  c.title
                )}

                ${
                  c.subjects?.name
                    ? " — " +
                      escapeHtml(
                        c.subjects.name
                      )
                    : ""
                }

              </option>
            `
          )
          .join("")}

      </select>

      <label>
        Note Title
      </label>

      <input
        id="noteTitle"
        type="text"
        placeholder="e.g. Chapter 1 — Algebra"
        required
      >

      <label>
        Description
      </label>

      <textarea
        id="noteDescription"
        rows="6"
        placeholder="Explain the topic or note..."
      ></textarea>

      <label>
        File URL
      </label>

      <input
        id="noteFileUrl"
        type="url"
        placeholder="https://..."
      >

      <button
        class="primary-btn"
        type="submit">

        Save Note

      </button>

    </form>
  `);

  $("#createNoteForm")
    ?.addEventListener(
      "submit",
      createNote
    );
}

window.openCreateNoteModal =
  openCreateNoteModal;

/* =========================================================
   CREATE NOTE ACTION
========================================================= */

async function createNote(event) {

  event.preventDefault();

  if (
    !state.user ||
    state.role !== "teacher"
  ) {
    showToast("Teacher access required.");
    return;
  }

  const classId =
    $("#noteClass")?.value;

  const title =
    $("#noteTitle")?.value.trim();

  const description =
    $("#noteDescription")?.value.trim();

  const fileUrl =
    $("#noteFileUrl")?.value.trim();

  if (!classId || !title) {
    showToast(
      "Please complete the required fields."
    );
    return;
  }

  const { error } =
    await supabaseClient
      .from("notes")
      .insert({
        class_id: classId,
        title: title,
        description: description || null,
        file_url: fileUrl || null
      });

  if (error) {

    console.error(
      "Create note:",
      error
    );

    showToast(
      error.message ||
      "Could not create note."
    );

    return;
  }

  closeModal();

  showToast(
    "Note created successfully!"
  );

  state.page = "notes";

  await renderPage();
}

/* =========================================================
   OPEN NOTE
========================================================= */

async function openNote(
  noteId
) {

  const {
    data: note,
    error
  } =
    await supabaseClient
      .from("notes")
      .select(`
        id,
        class_id,
        title,
        description,
        file_url,
        created_at,
        classes (
          id,
          title,
          subjects (
            name
          )
        )
      `)
      .eq(
        "id",
        noteId
      )
      .maybeSingle();

  if (
    error ||
    !note
  ) {

    console.error(
      "Open note:",
      error
    );

    showToast(
      "Note not found."
    );

    return;
  }

  openModal(`
    <div class="eyebrow">
      NOTE
    </div>

    <h2>
      ${escapeHtml(
        note.title
      )}
    </h2>

    <p>
      ${escapeHtml(
        note.description ||
        "No description provided."
      )}
    </p>

    <div class="panel">

      <p>
        <strong>
          Class:
        </strong>

        ${escapeHtml(
          note.classes?.title ||
          "Class"
        )}
      </p>

      <p>
        <strong>
          Subject:
        </strong>

        ${escapeHtml(
          note.classes?.subjects?.name ||
          "Subject"
        )}
      </p>

    </div>

    ${
      note.file_url
        ? `
          <div style="
            margin-top:18px;
          ">

            <a
              href="${escapeHtml(
                note.file_url
              )}"
              target="_blank"
              rel="noopener noreferrer"
              class="primary-btn"
              style="
                display:inline-block;
                text-decoration:none;
              ">

              📄 Open File

            </a>

          </div>
        `
        : ""
    }
  `);
}

window.openNote =
  openNote;

/* =========================================================
   QUIZ
========================================================= */


/* =========================================================
   PROGRESS
========================================================= */

async function renderProgress() {

  /* =======================================================
     PARENT
  ======================================================= */

  if (state.role === "parent") {

    return renderSimple(
      "Child Progress",
      "PROGRESS",
      "Your child's learning progress will appear here."
    );

  }


  /* =======================================================
     GET QUIZ ATTEMPTS
  ======================================================= */

  const {
    data: attempts,
    error: attemptError
  } = await supabaseClient
    .from("quiz_attempts")
    .select(`
      id,
      quiz_id,
      score,
      completed_at,
      quizzes (
        title
      )
    `)
    .eq(
      "student_id",
      state.user.id
    )
    .order(
      "completed_at",
      {
        ascending: false
      }
    );


  if (attemptError) {

    console.error(
      attemptError
    );

    showToast(
      attemptError.message
    );

    return;

  }


  /* =======================================================
     QUIZ STATISTICS
  ======================================================= */

  const quizAttempts =
    attempts || [];

  const quizCount =
    quizAttempts.length;

  let quizAverage = 0;

  if (quizCount > 0) {

    const totalScore =
      quizAttempts.reduce(
        (
          total,
          item
        ) =>
          total +
          Number(
            item.score || 0
          ),
        0
      );

    quizAverage =
      Math.round(
        totalScore /
        quizCount
      );

  }


  /* =======================================================
     OVERALL PROGRESS
  ======================================================= */

  /*
   * Simple progress calculation:
   * quiz average = main progress indicator
   */

  const overallProgress =
    quizCount > 0
      ? quizAverage
      : 0;


  /* =======================================================
     RECENT QUIZZES
  ======================================================= */

  const recentQuizzes =
    quizAttempts
      .slice(0, 5);


  /* =======================================================
     RENDER
  ======================================================= */

  $("#content").innerHTML = `

    <div class="page-head">

      <div>

        <div class="eyebrow">
          PROGRESS
        </div>

        <h1>
          Learning Progress
        </h1>

        <p>
          Track your learning activity,
          results and achievements.
        </p>

      </div>

    </div>


    <!-- OVERALL PROGRESS -->

    <div
      class="panel"
      style="
        margin-bottom:20px;
      ">

      <h2>
        Overall Progress
      </h2>

      <div
        style="
          display:flex;
          align-items:center;
          gap:24px;
          margin-top:20px;
          flex-wrap:wrap;
        ">

        <div
          style="
            width:120px;
            height:120px;
            border-radius:50%;
            display:flex;
            align-items:center;
            justify-content:center;
            font-size:28px;
            font-weight:800;
            background:
              conic-gradient(
                #005fe5
                ${overallProgress * 3.6}deg,
                rgba(255,255,255,.08)
                0deg
              );
          ">

          <div
            style="
              width:92px;
              height:92px;
              border-radius:50%;
              display:flex;
              align-items:center;
              justify-content:center;
              background:#07111f;
            ">

            ${overallProgress}%

          </div>

        </div>


        <div>

          <h3>
            ${
              quizCount > 0
                ? "Keep going! 🚀"
                : "Start learning! 🚀"
            }
          </h3>

          <p
            style="
              opacity:.7;
              margin-top:6px;
            ">

            ${
              quizCount > 0
                ? `You have completed ${quizCount} quiz${quizCount > 1 ? "zes" : ""}.`
                : "Complete your first quiz to start tracking your progress."
            }

          </p>

        </div>

      </div>

    </div>


    <!-- STATISTICS -->

    <div
      style="
        display:grid;
        grid-template-columns:
          repeat(
            auto-fit,
            minmax(180px, 1fr)
          );
        gap:16px;
        margin-bottom:20px;
      ">


      <div class="panel">

        <div
          style="
            font-size:13px;
            opacity:.7;
          ">

          QUIZZES COMPLETED

        </div>

        <div
          style="
            font-size:32px;
            font-weight:800;
            margin-top:8px;
          ">

          ${quizCount}

        </div>

      </div>


      <div class="panel">

        <div
          style="
            font-size:13px;
            opacity:.7;
          ">

          QUIZ AVERAGE

        </div>

        <div
          style="
            font-size:32px;
            font-weight:800;
            margin-top:8px;
          ">

          ${quizAverage}%

        </div>

      </div>


      <div class="panel">

        <div
          style="
            font-size:13px;
            opacity:.7;
          ">

          BEST SCORE

        </div>

        <div
          style="
            font-size:32px;
            font-weight:800;
            margin-top:8px;
          ">

          ${
            quizCount > 0
              ? Math.max(
                  ...quizAttempts.map(
                    (item) =>
                      Number(
                        item.score || 0
                      )
                  )
                )
              : 0
          }%

        </div>

      </div>

    </div>


    <!-- RECENT QUIZ RESULTS -->

    <div class="panel">

      <h2>
        Recent Quiz Results
      </h2>


      <div
        style="
          margin-top:18px;
        ">

        ${
          recentQuizzes.length > 0

            ? recentQuizzes
                .map(
                  (attempt) => `

                    <div
                      class="list-item"
                      style="
                        margin-bottom:12px;
                      ">

                      <strong>

                        📝

                        ${escapeHtml(
                          attempt
                            .quizzes
                            ?.title ||
                          "Quiz"
                        )}

                      </strong>


                      <p>

                        Score:

                        <strong>

                          ${Number(
                            attempt.score || 0
                          )}%

                        </strong>

                      </p>


                      <small>

                        Completed:

                        ${
                          attempt.completed_at
                            ? new Date(
                                attempt.completed_at
                              ).toLocaleString()
                            : "-"
                        }

                      </small>

                    </div>

                  `
                )
                .join("")

            : `

              <div class="empty">

                <h3>
                  No quiz results yet
                </h3>

                <p>
                  Complete a quiz to see
                  your progress here.
                </p>

              </div>

            `
        }

      </div>

    </div>

  `;
}

/* =========================================================
   CHAT
========================================================= */

async function renderChat() {
  const app = $("#content");
  if (!app || !state.user) return;

  const targetRole = state.role === "teacher" ? "student" : "teacher";
  const roleLabel = targetRole === "student" ? "Students" : "Teachers";
  const emptyText = state.role === "teacher"
    ? "Choose a student to start a conversation."
    : "Choose a teacher to start a conversation.";

  const { data: chatUsers, error } = await supabaseClient
    .from("profiles")
    .select("id, full_name, role")
    .eq("role", targetRole)
    .order("full_name", { ascending: true });

  if (error) {
    console.error(error);
    app.innerHTML = `
      <section class="messenger-page">
        <div class="messenger-error">
          <div class="messenger-empty-mark">!</div>
          <h2>Messages unavailable</h2>
          <p>${escapeHtml(error.message)}</p>
        </div>
      </section>`;
    return;
  }

  const users = chatUsers || [];
  const safeName = user => user.full_name || (targetRole === "student" ? "Student" : "Teacher");
  const initials = name => (name || "U").trim().split(/\s+/).slice(0, 2).map(part => part[0] || "").join("").toUpperCase();

  app.innerHTML = `
    <section class="messenger-page" aria-label="Messages">
      <div class="messenger-topline">
        <div>
          <div class="messenger-kicker">SMART ACADEMY / COMMUNICATION</div>
          <h1>Messages</h1>
          <p>Keep classroom conversations in one place.</p>
        </div>
        <div class="messenger-secure-label"><span></span> Private conversations</div>
      </div>

      <div class="messenger-window">
        <aside class="messenger-contacts" aria-label="Conversation contacts">
          <div class="messenger-contacts-head">
            <div>
              <span class="messenger-section-label">INBOX</span>
              <h2>Chats <span>${users.length}</span></h2>
            </div>
            <div class="messenger-compose-mark" aria-hidden="true">✎</div>
          </div>
          <label class="messenger-search">
            <span aria-hidden="true">⌕</span>
            <input id="messengerSearch" type="search" placeholder="Search ${roleLabel.toLowerCase()}" autocomplete="off" aria-label="Search contacts">
            <kbd>/</kbd>
          </label>
          <div class="messenger-filter-row">
            <span class="messenger-filter-active">All conversations</span>
            <span class="messenger-count">${users.length} ${users.length === 1 ? "contact" : "contacts"}</span>
          </div>
          <div class="messenger-contact-list" id="messengerContactList">
            ${users.length ? users.map(user => `
              <button class="messenger-contact" type="button" data-user-id="${escapeHtml(user.id)}" data-search-name="${escapeHtml(safeName(user).toLowerCase())}">
                <span class="messenger-avatar">${escapeHtml(initials(safeName(user)))}</span>
                <span class="messenger-contact-copy">
                  <span class="messenger-contact-line"><strong>${escapeHtml(safeName(user))}</strong><time> </time></span>
                  <span class="messenger-contact-preview">${targetRole === "student" ? "Student account" : "Teacher account"}</span>
                </span>
                <span class="messenger-contact-arrow" aria-hidden="true">›</span>
              </button>`).join("") : `
              <div class="messenger-list-empty">
                <span class="messenger-empty-mark">＋</span>
                <strong>No ${roleLabel.toLowerCase()} found</strong>
                <p>Contacts will appear here when available to your account.</p>
              </div>`}
          </div>
          <div class="messenger-contacts-foot"><span class="messenger-online-dot"></span> Your account is connected</div>
        </aside>

        <section class="messenger-conversation" aria-label="Conversation">
          <div class="messenger-empty-state" id="messengerEmptyState">
            <div class="messenger-empty-art"><span class="messenger-art-back"></span><span class="messenger-art-front">✉</span></div>
            <h2>Your conversations</h2>
            <p>${escapeHtml(emptyText)}</p>
            <span class="messenger-empty-hint">Select a contact from the list to view messages</span>
          </div>
          <div class="messenger-chat-panel hidden" id="messengerChatPanel">
            <header class="messenger-chat-header">
              <button class="messenger-back" id="messengerBack" type="button" aria-label="Back to contacts">‹</button>
              <span class="messenger-avatar messenger-avatar-large" id="messengerAvatar">U</span>
              <div class="messenger-chat-person"><strong id="messengerPersonName">Contact</strong><span id="messengerPersonRole">${roleLabel.slice(0, -1)} account</span></div>
              <div class="messenger-chat-tools"><span class="messenger-private-pill"><span></span> Direct chat</span></div>
            </header>
            <div class="messenger-message-area" id="chatMessages" aria-live="polite">
              <div class="messenger-loading">Loading conversation…</div>
            </div>
            <form class="messenger-composer" id="chatForm">
              <input id="chatUser" type="hidden" value="">
              <button class="messenger-attach" type="button" disabled aria-label="Attachments unavailable" title="Attachments are not enabled">＋</button>
              <input id="chatInput" type="text" placeholder="Write a message…" autocomplete="off" maxlength="4000" required disabled aria-label="Write a message">
              <span class="messenger-composer-divider"></span>
              <button class="messenger-send" type="submit" disabled><span>Send</span><b aria-hidden="true">➤</b></button>
            </form>
            <div class="messenger-composer-note">Please keep conversations respectful and related to learning.</div>
          </div>
        </section>
      </div>
    </section>`;

  const userInput = $("#chatUser");
  const input = $("#chatInput");
  const form = $("#chatForm");
  const sendButton = form?.querySelector(".messenger-send");
  const contactList = $("#messengerContactList");
  const search = $("#messengerSearch");
  let activeUserId = "";

  const selectContact = async userId => {
    const user = users.find(item => item.id === userId);
    if (!user) return;
    activeUserId = userId;
    userInput.value = userId;
    $("#messengerPersonName").textContent = safeName(user);
    $("#messengerPersonRole").textContent = `${user.role === "student" ? "Student" : "Teacher"} account`;
    $("#messengerAvatar").textContent = initials(safeName(user));
    $("#messengerEmptyState")?.classList.add("hidden");
    $("#messengerChatPanel")?.classList.remove("hidden");
    app.querySelector(".messenger-window")?.classList.add("mobile-chat-open");
    document.querySelectorAll(".messenger-contact").forEach(button => {
      button.classList.toggle("is-active", button.dataset.userId === userId);
    });
    input.disabled = false;
    sendButton.disabled = false;
    await loadChatMessages(userId);
    input.focus();
  };

  contactList?.addEventListener("click", event => {
    const button = event.target.closest(".messenger-contact");
    if (button) selectContact(button.dataset.userId);
  });

  search?.addEventListener("input", () => {
    const query = search.value.trim().toLowerCase();
    let visible = 0;
    contactList.querySelectorAll(".messenger-contact").forEach(button => {
      const match = button.dataset.searchName.includes(query);
      button.hidden = !match;
      if (match) visible++;
    });
    const old = contactList.querySelector(".messenger-no-results");
    if (old) old.remove();
    if (!visible && users.length) {
      contactList.insertAdjacentHTML("beforeend", `<div class="messenger-no-results">No matching contacts</div>`);
    }
  });

  $("#messengerBack")?.addEventListener("click", () => {
    $("#messengerChatPanel")?.classList.add("hidden");
    $("#messengerEmptyState")?.classList.remove("hidden");
    app.querySelector(".messenger-window")?.classList.remove("mobile-chat-open");
    document.querySelectorAll(".messenger-contact").forEach(button => button.classList.remove("is-active"));
  });

  form?.addEventListener("submit", async event => {
    event.preventDefault();
    const message = input.value.trim();
    if (!activeUserId || !message || !state.user) return;
    sendButton.disabled = true;
    const { error: sendError } = await supabaseClient.from("chat_messages").insert({
      sender_id: state.user.id,
      receiver_id: activeUserId,
      message
    });
    if (sendError) {
      console.error(sendError);
      showToast(sendError.message);
      sendButton.disabled = false;
      return;
    }
    input.value = "";
    await loadChatMessages(activeUserId);
    sendButton.disabled = false;
    input.focus();
  });
}


/* =========================================================
   LOAD CHAT MESSAGES
========================================================= */

async function loadChatMessages(userId) {
  const box = $("#chatMessages");
  if (!box || !state.user || !userId) return;
  const myId = state.user.id;
  box.innerHTML = `<div class="messenger-loading">Loading conversation…</div>`;

  const { data, error } = await supabaseClient
    .from("chat_messages")
    .select("*")
    .or(`and(sender_id.eq.${myId},receiver_id.eq.${userId}),and(sender_id.eq.${userId},receiver_id.eq.${myId})`)
    .order("created_at", { ascending: true });

  if (error) {
    console.error(error);
    box.innerHTML = `<div class="messenger-load-error">${escapeHtml(error.message)}</div>`;
    return;
  }

  if (!data || data.length === 0) {
    box.innerHTML = `
      <div class="messenger-first-message">
        <span>✦</span>
        <strong>This is the beginning of your conversation</strong>
        <p>Send a message to get things started.</p>
      </div>`;
    return;
  }

  let previousDay = "";
  box.innerHTML = data.map(item => {
    const mine = item.sender_id === myId;
    const date = item.created_at ? new Date(item.created_at) : null;
    const validDate = date && !Number.isNaN(date.getTime());
    const dayKey = validDate ? date.toLocaleDateString() : "";
    const time = validDate ? date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
    let dayDivider = "";
    if (dayKey && dayKey !== previousDay) {
      previousDay = dayKey;
      dayDivider = `<div class="messenger-day-divider"><span>${escapeHtml(date.toLocaleDateString([], { weekday: "long", day: "numeric", month: "short" }))}</span></div>`;
    }
    return `${dayDivider}
      <div class="messenger-message-row ${mine ? "is-mine" : "is-theirs"}">
        <div class="messenger-bubble">
          <p>${escapeHtml(item.message || "")}</p>
          <time>${escapeHtml(time)}</time>
        </div>
      </div>`;
  }).join("");
  box.scrollTop = box.scrollHeight;
}


/* =========================================================
   NOTIFICATIONS
========================================================= */

async function renderNotifications() {

  await loadNotifications();

  $("#content").innerHTML = `
    <div class="page-head">

      <div>

        <div class="eyebrow">
          NOTIFICATIONS
        </div>

        <h1>
          Notifications
        </h1>

        <p>
          Important updates from Smart Tuisyen.
        </p>

      </div>

    </div>

    <div class="panel">

      ${
        state.notifications.length
          ? state.notifications
              .map(
                (n) => `
                  <div class="list-item">

                    <strong>
                      ${escapeHtml(
                        n.title ||
                        "Notification"
                      )}
                    </strong>

                    <p>
                      ${escapeHtml(
                        n.message ||
                        ""
                      )}
                    </p>

                    <small>
                      ${
                        n.created_at
                          ? new Date(
                              n.created_at
                            ).toLocaleString()
                          : ""
                      }
                    </small>

                  </div>
                `
              )
              .join("")
          : `
            <div class="empty">

              <h3>
                You're all caught up 🎉
              </h3>

              <p>
                No notifications yet.
              </p>

            </div>
          `
      }

    </div>
  `;
}

/* =========================================================
   PROFILE PAGE
========================================================= */

async function renderProfile() {

  const p = state.profile || {};
  const user = state.user || {};
  const userId = user.id;

  const avatarUrl = p.avatar_url || "";

  const initials =
    (p.full_name || "User")
      .trim()
      .split(/\s+/)
      .map(name => name.charAt(0))
      .slice(0, 2)
      .join("")
      .toUpperCase();


  /* =======================================================
     PROFILE UI
  ======================================================= */

  $("#content").innerHTML = `

    <div class="page-head">

      <div>

        <div class="eyebrow">
          PROFILE
        </div>

        <h1>
          Your Profile
        </h1>

        <p>
          Manage your Smart Tuisyen account.
        </p>

      </div>

    </div>


    <div class="panel profile-card">

      <div
        style="
          display:flex;
          flex-direction:column;
          align-items:center;
          text-align:center;
          padding:20px;
        "
      >

        <div
          style="
            width:120px;
            height:120px;
            border-radius:50%;
            overflow:hidden;
            display:flex;
            align-items:center;
            justify-content:center;
            font-size:36px;
            font-weight:800;
            background:linear-gradient(135deg,#1056b9,#065cd4);
            color:white;
            margin-bottom:15px;
          "
        >

          ${
            avatarUrl
              ? `
                <img
                  src="${escapeHtml(avatarUrl)}"
                  alt="Profile photo"
                  style="
                    width:100%;
                    height:100%;
                    object-fit:cover;
                  "
                >
              `
              : `
                ${escapeHtml(initials || "U")}
              `
          }

        </div>


        <h2>
          ${escapeHtml(
            p.full_name || "User"
          )}
        </h2>


        <p>
          ${escapeHtml(
            user.email || ""
          )}
        </p>


        <button
          id="changeProfilePhoto"
          class="primary-btn"
          type="button"
          style="margin-top:10px;"
        >
          📷 Change Photo
        </button>


        <input
          id="profileImageInput"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
        >

      </div>


      <div class="list-item">

        <strong>
          👤 Full Name
        </strong>

        <p>
          ${escapeHtml(
            p.full_name || "User"
          )}
        </p>

      </div>


      <div class="list-item">

        <strong>
          📧 Email
        </strong>

        <p>
          ${escapeHtml(
            user.email || ""
          )}
        </p>

      </div>


      <div class="list-item">

        <strong>
          🎓 Role
        </strong>

        <p>
          ${escapeHtml(
            String(
              p.role ||
              state.role ||
              "student"
            ).toUpperCase()
          )}
        </p>

      </div>


      ${
        p.phone
          ? `
            <div class="list-item">

              <strong>
                📱 Phone
              </strong>

              <p>
                ${escapeHtml(
                  p.phone
                )}
              </p>

            </div>
          `
          : ""
      }

    </div>

  `;


  /* =======================================================
     CHANGE PHOTO BUTTON
  ======================================================= */

  const changeButton =
    $("#changeProfilePhoto");

  const imageInput =
    $("#profileImageInput");


  if (
    !changeButton ||
    !imageInput
  ) {
    return;
  }


  changeButton.addEventListener(
    "click",
    () => {
      imageInput.click();
    }
  );


  /* =======================================================
     UPLOAD PROFILE PHOTO
  ======================================================= */

  imageInput.addEventListener(
    "change",
    async () => {

      const file =
        imageInput.files?.[0];

      if (!file) {
        return;
      }


      /* FILE SIZE */

      if (
        file.size >
        5 * 1024 * 1024
      ) {

        showToast(
          "Image must be smaller than 5 MB."
        );

        imageInput.value = "";

        return;
      }


      /* FILE TYPE */

      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
      ];


      if (
        !allowedTypes.includes(
          file.type
        )
      ) {

        showToast(
          "Please use JPG, PNG or WebP."
        );

        imageInput.value = "";

        return;
      }


      try {

        /* GET SESSION */

        const {
          data: sessionData,
          error: sessionError
        } =
          await supabaseClient.auth.getSession();


        if (
          sessionError ||
          !sessionData?.session?.user
        ) {

          showToast(
            "Please log in again."
          );

          return;
        }


        const currentUser =
          sessionData.session.user;

        const currentUserId =
          currentUser.id;


        showToast(
          "Uploading photo..."
        );


        /* FILE EXTENSION */

        const extension =
          file.name
            .split(".")
            .pop()
            .toLowerCase();


        const filePath =
          `${currentUserId}/avatar.${extension}`;


        /* UPLOAD */

        const {
          error: uploadError
        } =
          await supabaseClient
            .storage
            .from("avatars")
            .upload(
              filePath,
              file,
              {
                upsert: true,
                contentType: file.type
              }
            );


        if (uploadError) {

          console.error(
            "UPLOAD ERROR:",
            uploadError
          );

          showToast(
            uploadError.message
          );

          return;
        }


        /* PUBLIC URL */

        const {
          data: publicData
        } =
          supabaseClient
            .storage
            .from("avatars")
            .getPublicUrl(
              filePath
            );


        const publicUrl =
          publicData?.publicUrl;


        if (!publicUrl) {

          showToast(
            "Could not get image URL."
          );

          return;
        }


        /* SAVE URL */

        const {
          error: profileError
        } =
          await supabaseClient
            .from("profiles")
            .update({
              avatar_url:
                publicUrl
            })
            .eq(
              "id",
              currentUserId
            );


        if (profileError) {

          console.error(
            "PROFILE UPDATE ERROR:",
            profileError
          );

          showToast(
            profileError.message
          );

          return;
        }


        /* UPDATE STATE */

        state.profile = {
          ...state.profile,
          avatar_url:
            publicUrl
        };


        imageInput.value = "";


        showToast(
          "Profile photo updated!"
        );


        /* REFRESH */

        await renderProfile();

      } catch (error) {

        console.error(
          "AVATAR ERROR:",
          error
        );

        showToast(
          error.message ||
          "Upload failed."
        );

      }

    }
  );

}

/* =========================================================
   SETTINGS
========================================================= */

function renderSettings() {

  const app = $("#content");

  if (!app || !state.user) return;


  const profile =
    state.profile || {};

  const name =
    profile.full_name ||
    state.user.email?.split("@")[0] ||
    "User";

  const email =
    state.user.email ||
    "No email";


  const role =
    state.role || "student";


  app.innerHTML = `

    <section class="page-section">


      <!-- HEADER -->

      <div class="page-header">

        <div>

          <div class="eyebrow">
            SETTINGS
          </div>

          <h1>
            Settings
          </h1>

          <p>
            Manage your account and preferences.
          </p>

        </div>

      </div>


      <!-- ACCOUNT -->

      <div
        class="card"
        style="margin-top:20px;"
      >

        <h3>
          Account
        </h3>

        <p
          style="
            opacity:.65;
            margin-bottom:20px;
          "
        >
          Your Smart Academy account information.
        </p>


        <div
          style="
            display:grid;
            gap:15px;
          "
        >

          <div>

            <small
              style="opacity:.6;"
            >
              Full Name
            </small>

            <div
              style="
                margin-top:5px;
                font-weight:600;
              "
            >
              ${escapeHtml(name)}
            </div>

          </div>


          <div>

            <small
              style="opacity:.6;"
            >
              Email
            </small>

            <div
              style="
                margin-top:5px;
                font-weight:600;
              "
            >
              ${escapeHtml(email)}
            </div>

          </div>


          <div>

            <small
              style="opacity:.6;"
            >
              Account Type
            </small>

            <div
              style="
                margin-top:5px;
                font-weight:600;
                text-transform:capitalize;
              "
            >
              ${escapeHtml(role)}
            </div>

          </div>

        </div>

      </div>


      <!-- APPEARANCE -->

      <div
        class="card"
        style="margin-top:20px;"
      >

        <h3>
          Appearance
        </h3>

        <p
          style="
            opacity:.65;
            margin-bottom:20px;
          "
        >
          Customize how Smart Academy looks.
        </p>


        <div
          style="
            display:flex;
            justify-content:space-between;
            align-items:center;
            gap:20px;
          "
        >

          <div>

            <strong>
              Dark Mode
            </strong>

            <div
              style="
                opacity:.6;
                margin-top:4px;
              "
            >
              Use the dark interface.
            </div>

          </div>


          <button
            id="themeToggle"
            type="button"
            class="primary-btn"
          >
            Toggle Theme
          </button>

        </div>

      </div>


      <!-- V17 INTRO -->
      <div class="card" style="margin-top:20px;">
        <h3>Smart Academy experience</h3>
        <p style="opacity:.65;margin-bottom:16px;">Replay the cinematic opening sequence.</p>
        <button id="replayV17Intro" type="button" class="secondary-btn" onclick="replayV17Intro()">Replay Intro</button>
        <p style="opacity:.55;font-size:11px;margin-top:12px;">VULORA AI is an independent AI technology provider.</p>
      </div>

      <!-- SECURITY -->

      <div
        class="card"
        style="margin-top:20px;"
      >

        <h3>
          Security
        </h3>

        <p
          style="
            opacity:.65;
            margin-bottom:20px;
          "
        >
          Manage your account security.
        </p>


        <button
          id="changePasswordBtn"
          type="button"
          class="primary-btn"
        >
          Change Password
        </button>

      </div>


      <!-- ACCOUNT ACTIONS -->

      <div
        class="card"
        style="margin-top:20px;"
      >

        <h3>
          Account Actions
        </h3>

        <p
          style="
            opacity:.65;
            margin-bottom:20px;
          "
        >
          Sign out from your Smart Academy account.
        </p>


        <button
          id="settingsLogout"
          type="button"
          class="primary-btn"
        >
          Log Out
        </button>

      </div>


    </section>

  `;


  /* =======================================================
     THEME
  ======================================================= */

  const themeToggle =
    $("#themeToggle");

  if (themeToggle) {
    const isLight =
      document.documentElement.dataset.theme === "light";

    themeToggle.textContent =
      isLight ? "Switch to Dark Mode" : "Switch to Light Mode";
    themeToggle.setAttribute("aria-pressed", String(isLight));
  }

  themeToggle?.addEventListener(
    "click",
    () => {
      const currentTheme =
        document.documentElement.dataset.theme || "dark";

      const nextTheme =
        currentTheme === "dark" ? "light" : "dark";

      applySmartTheme(nextTheme);

      themeToggle.textContent =
        nextTheme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode";
      themeToggle.setAttribute(
        "aria-pressed",
        String(nextTheme === "light")
      );
    }
  );


  /* =======================================================
     CHANGE PASSWORD
  ======================================================= */

  const changePasswordBtn =
    $("#changePasswordBtn");


  changePasswordBtn.addEventListener(
    "click",
    async () => {

      const newPassword =
        prompt(
          "Enter your new password:"
        );


      if (!newPassword) return;


      if (newPassword.length < 6) {

        showToast(
          "Password must be at least 6 characters."
        );

        return;

      }


      const {
        error
      } = await supabaseClient.auth.updateUser({
        password: newPassword
      });


      if (error) {

        console.error(error);

        showToast(
          error.message
        );

        return;

      }


      showToast(
        "Password updated successfully."
      );

    }
  );


  /* =======================================================
     LOG OUT
  ======================================================= */

  const logoutButton =
    $("#settingsLogout");


  logoutButton.addEventListener(
    "click",
    async () => {

      const {
        error
      } =
        await supabaseClient.auth.signOut();


      if (error) {

        console.error(error);

        showToast(
          error.message
        );

        return;

      }


      localStorage.removeItem(
        "st_user"
      );

      localStorage.removeItem(
        "st_role"
      );

      location.reload();

    }
  );

}

/* =========================================================
   SIMPLE PAGE
========================================================= */

function renderSimple(
  title,
  eyebrow,
  body
) {

  $("#content").innerHTML = `
    <div class="page-head">

      <div>

        <div class="eyebrow">
          ${escapeHtml(eyebrow)}
        </div>

        <h1>
          ${escapeHtml(title)}
        </h1>

        <p>
          ${escapeHtml(body)}
        </p>

      </div>

    </div>

    <div class="panel">

      <div class="empty">

        <h3>
          Coming next 🚀
        </h3>

        <p>
          This module is prepared for the Smart Tuisyen
          backend and will be connected to Supabase.
        </p>

      </div>

    </div>
  `;
}


/* =========================================================
   QUIZ
========================================================= */

async function renderQuiz() {

  if (!state.user) return;

  if (state.role === "teacher") {

    await renderTeacherQuiz();

  } else {

    await renderStudentQuiz();

  }
}
/* =========================================================
   CREATE CLASS MODAL
========================================================= */

async function openCreateClassModal() {

  if (
    state.role !== "teacher"
  ) {

    showToast(
      "Teacher access required."
    );

    return;
  }

  const {
    data: subjects,
    error
  } =
    await supabaseClient
      .from("subjects")
      .select(
        "id,name"
      )
      .order(
        "name"
      );

  if (error) {

    console.error(error);

    showToast(
      "Could not load subjects."
    );

    return;
  }

  openModal(`
    <div class="eyebrow">
      TEACHER
    </div>

    <h2>
      Create a Class
    </h2>

    <form
      id="createClassForm">

      <input
        id="newClassTitle"
        type="text"
        placeholder="Class title"
        required
      >

      <textarea
        id="newClassDescription"
        placeholder="Class description"
        rows="4"
      ></textarea>

      <select
        id="newClassSubject">

        <option value="">
          Select subject
        </option>

        ${(subjects || [])
          .map(
            (s) => `
              <option
                value="${s.id}">

                ${escapeHtml(
                  s.name
                )}

              </option>
            `
          )
          .join("")}

      </select>

      <input
        id="newClassPrice"
        type="number"
        min="0"
        step="0.01"
        value="45"
        placeholder="Price"
      >

      <input
        id="newClassSchedule"
        type="text"
        placeholder="Schedule e.g. Monday 8:00 PM"
      >

      <label>

        <input
          id="newClassPublished"
          type="checkbox"
        >

        Publish class

      </label>

      <button
        class="primary-btn"
        type="submit">

        Create Class

      </button>

    </form>
  `);

  $("#createClassForm")
    ?.addEventListener(
      "submit",
      createClass
    );
}

window.openCreateClassModal =
  openCreateClassModal;

/* =========================================================
   CREATE CLASS ACTION
========================================================= */

async function createClass(
  event
) {

  event.preventDefault();

  const title =
    $("#newClassTitle")
      ?.value
      .trim();

  const description =
    $("#newClassDescription")
      ?.value
      .trim();

  const subjectId =
    $("#newClassSubject")
      ?.value ||
    null;

  const price =
    Number(
      $("#newClassPrice")
        ?.value ||
      45
    );

  const schedule =
    $("#newClassSchedule")
      ?.value
      .trim();

  const published =
    $("#newClassPublished")
      ?.checked;

  if (!title) {

    showToast(
      "Please enter a class title."
    );

    return;
  }

  let classCode =
    generateClassCode();

  let codeCheck =
    await supabaseClient
      .from("classes")
      .select("id")
      .eq(
        "class_code",
        classCode
      )
      .maybeSingle();

  let attempts = 0;

  while (
    codeCheck.data &&
    attempts < 5
  ) {

    classCode =
      generateClassCode();

    codeCheck =
      await supabaseClient
        .from("classes")
        .select("id")
        .eq(
          "class_code",
          classCode
        )
        .maybeSingle();

    attempts++;
  }

  if (codeCheck.error) {

    console.warn(
      "Class code check:",
      codeCheck.error
    );

  }

  const { error } =
    await supabaseClient
      .from("classes")
      .insert({

        teacher_id:
          state.user.id,

        subject_id:
          subjectId,

        title,

        description,

        price,

        schedule_text:
          schedule,

        is_published:
          published,

        class_code:
          classCode
      });

  if (error) {

    console.error(
      "Create class:",
      error
    );

    showToast(
      error.message ||
      "Could not create class."
    );

    return;
  }

  closeModal();

  showToast(
    `Class created! Code: ${classCode}`
  );

  state.page =
    "classes";

  await renderPage();
}

/* =========================================================
   LINK CHILD
========================================================= */

async function openLinkChildModal() {
  if(state.role!=="parent")return showToast("Parent access required.");
  openModal(`<div class="eyebrow">SECURE FAMILY LINK</div><h2>Request child access</h2><p>Enter the Student account ID. Your child must approve before their academic information is shared.</p><form id="linkChildForm" class="v15-form"><label>Student account ID<input id="childId" autocomplete="off" placeholder="Paste Student UUID" required></label><button class="primary-btn" type="submit">Send approval request</button></form>`);
  $("#linkChildForm")?.addEventListener("submit",linkChild);
}
window.openLinkChildModal=openLinkChildModal;
async function linkChild(event){event.preventDefault();const studentId=$("#childId")?.value.trim();if(!studentId)return;const {error}=await supabaseClient.rpc("request_parent_child_link",{p_student_id:studentId});if(error){console.error(error);return showToast(error.message||"Request failed. Apply the Parent Monitoring migration first.");}closeModal();showToast("Request sent. Waiting for student approval.");await renderParentHome();}
window.approveParentLink=async function(id){const{error}=await supabaseClient.rpc("respond_parent_child_link",{p_request_id:id,p_approve:true});if(error)return showToast(error.message||"Could not approve request.");showToast("Parent link approved.");await renderPage();};
window.rejectParentLink=async function(id){const{error}=await supabaseClient.rpc("respond_parent_child_link",{p_request_id:id,p_approve:false});if(error)return showToast(error.message||"Could not decline request.");showToast("Request declined.");await renderPage();};
async function renderIncomingParentRequests(){
  if(state.role!=="student")return;const host=$("#content");if(!host)return;
  try{const{data,error}=await supabaseClient.from("parent_child_link_requests").select("id,parent_id,created_at").eq("student_id",state.user.id).eq("status","pending").order("created_at",{ascending:false});if(error)throw error;if(!data?.length)return;
    const section=document.createElement("section");section.className="panel parent-request-panel";section.innerHTML=`<div class="eyebrow">ACCOUNT PRIVACY</div><h2>Parent access requests</h2><p>Approve only if you recognise this parent. Approval allows read-only access to your academic records.</p>`+data.map(r=>`<article class="v15-record"><div class="v15-record-main"><strong>Parent account · …${escapeHtml(r.parent_id.slice(-6))}</strong><p>Requests access to your academic progress.</p></div><button class="primary-btn" onclick="approveParentLink('${r.id}')">Approve</button><button class="secondary-btn" onclick="rejectParentLink('${r.id}')">Decline</button></article>`).join("");host.prepend(section);
  }catch(e){console.warn("Incoming parent requests:",e.message);}
}
const V15_TABLES = {
  calendar: "calendar_events",
  attendance: "attendance_records",
  grades: "grade_records",
  resources: "learning_resources",
  tasks: "study_tasks"
};

function v15Date(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function v15Today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function v15ClassOptions() {
  return (state.classes || []).map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.title || "Class")}</option>`).join("");
}

async function v15LoadClasses() {
  try {
    state.classes = state.role === "teacher" ? await loadTeacherClasses() : await loadStudentClasses();
  } catch (error) {
    console.warn("V15 class list unavailable:", error);
    state.classes = [];
  }
  return state.classes || [];
}

function v15PageHead(eyebrow, title, description, action="") {
  return `<div class="page-head"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${description}</p></div>${action}</div>`;
}

function v15Empty(title, detail) {
  return `<div class="empty"><h3>${title}</h3><p>${detail}</p></div>`;
}

async function v15Fetch(table, query) {
  const { data, error } = await query;
  if (error) {
    console.error(`${table} query failed:`, error);
    throw error;
  }
  return data || [];
}

/* 1. CALENDAR */
async function renderCalendar() {
  const canCreate = ["teacher", "student", "parent"].includes(state.role);
  const action = canCreate ? `<button class="primary-btn" onclick="openCalendarEventModal()">+ Add event</button>` : "";
  $("#content").innerHTML = v15PageHead("ACADEMIC ORGANISER", "Calendar & Timetable", "Keep classes, assessments and important dates in one place.", action) + `<div class="v15-stats-grid"><div class="panel"><small>YOUR EVENTS</small><h2 id="calendarCount">—</h2></div><div class="panel"><small>UPCOMING</small><h2 id="calendarUpcoming">—</h2></div></div><div class="panel"><div class="v15-panel-head"><h2>Upcoming schedule</h2><button class="secondary-btn" onclick="renderCalendar()">Refresh</button></div><div id="calendarList">Loading schedule…</div></div>`;
  try {
    const rows = await v15Fetch(V15_TABLES.calendar, supabaseClient.from(V15_TABLES.calendar).select("*").eq("user_id", state.user.id).order("starts_at", {ascending:true}).limit(100));
    const now = Date.now();
    $("#calendarCount").textContent = rows.length;
    $("#calendarUpcoming").textContent = rows.filter(x => new Date(x.starts_at).getTime() >= now).length;
    $("#calendarList").innerHTML = rows.length ? rows.map(x => `<article class="v15-record"><div class="v15-record-date">${escapeHtml(new Date(x.starts_at).toLocaleDateString(undefined,{month:"short",day:"numeric"}))}</div><div class="v15-record-main"><strong>${escapeHtml(x.title)}</strong><p>${escapeHtml(x.event_type || "Event")} · ${escapeHtml(v15Date(x.starts_at))}</p>${x.description ? `<small>${escapeHtml(x.description)}</small>` : ""}</div><button class="icon-btn" title="Delete event" onclick="deleteV15Record('calendar_events','${x.id}')">×</button></article>`).join("") : v15Empty("Your calendar is clear", "Add a class session, assessment or reminder to get started.");
  } catch (e) { $("#calendarList").innerHTML = v15Empty("Calendar database not ready", "Run the V15-Supabase-Migration.sql file in Supabase SQL Editor, then refresh."); }
}

function openCalendarEventModal() {
  openModal(`<div class="modal-head"><h2>Add calendar event</h2></div><form onsubmit="saveCalendarEvent(event)" class="v15-form"><label>Event title<input id="v15EventTitle" required maxlength="120" placeholder="e.g. Mathematics revision"></label><div class="v15-form-row"><label>Type<select id="v15EventType"><option value="class">Class</option><option value="assessment">Assessment</option><option value="study">Study session</option><option value="reminder">Reminder</option><option value="other">Other</option></select></label><label>Date & time<input id="v15EventStart" type="datetime-local" required></label></div><label>Description<textarea id="v15EventDescription" rows="3" maxlength="500" placeholder="Optional details"></textarea></label><button class="primary-btn" type="submit">Save event</button></form>`);
}
async function saveCalendarEvent(event) {
  event.preventDefault();
  const payload = { user_id: state.user.id, title: $("#v15EventTitle").value.trim(), event_type: $("#v15EventType").value, starts_at: new Date($("#v15EventStart").value).toISOString(), description: $("#v15EventDescription").value.trim() || null };
  const { error } = await supabaseClient.from(V15_TABLES.calendar).insert(payload);
  if (error) return showToast(`Could not save event: ${error.message}`);
  closeModal(); showToast("Calendar event saved"); await renderCalendar();
}

/* 2. ATTENDANCE */
async function renderAttendance() {
  if(state.role==="parent") return renderParentAttendance();
  await v15LoadClasses();
  const teacher = state.role === "teacher";
  $("#content").innerHTML = v15PageHead("CLASS MANAGEMENT", "Attendance", teacher ? "Record and review attendance for your classes." : "Review your attendance history and check in to a class.") + `<div class="panel"><div class="v15-panel-head"><h2>${teacher ? "Record attendance" : "Class check-in"}</h2></div><form class="v15-form" onsubmit="saveV15Attendance(event)"><div class="v15-form-row"><label>Class<select id="v15AttendanceClass" required>${v15ClassOptions()}</select></label><label>Date<input id="v15AttendanceDate" type="date" value="${v15Today()}" required></label></div>${teacher ? `<label>Student user ID<input id="v15AttendanceStudent" required placeholder="Paste student's Supabase user ID"></label>` : ""}<label>Status<select id="v15AttendanceStatus"><option value="present">Present</option><option value="late">Late</option><option value="absent">Absent</option><option value="excused">Excused</option></select></label><button class="primary-btn" type="submit">${teacher ? "Save attendance" : "Submit attendance"}</button></form></div><div class="panel"><div class="v15-panel-head"><h2>Attendance history</h2><button class="secondary-btn" onclick="renderAttendance()">Refresh</button></div><div id="attendanceList">Loading records…</div></div>`;
  if (!state.classes.length) $("#attendanceList").innerHTML = v15Empty("No classes found", "Join a class or create one before recording attendance.");
  try {
    const q = supabaseClient.from(V15_TABLES.attendance).select("*").order("attendance_date", {ascending:false}).limit(100);
    const rows = await v15Fetch(V15_TABLES.attendance, teacher ? q.eq("teacher_id",state.user.id) : q.eq("student_id",state.user.id));
    $("#attendanceList").innerHTML = rows.length ? rows.map(r => `<article class="v15-record"><div class="v15-record-main"><strong>${escapeHtml(r.attendance_date)}</strong><p>Student: ${escapeHtml(r.student_id)}</p></div><span class="v15-status ${escapeHtml(r.status)}">${escapeHtml(r.status)}</span></article>`).join("") : v15Empty("No attendance records", "Records will appear here after attendance is submitted.");
  } catch (e) { $("#attendanceList").innerHTML = v15Empty("Attendance database not ready", "Run the V15 Supabase migration to enable attendance records."); }
}
async function saveV15Attendance(event) {
  event.preventDefault();
  const teacher = state.role === "teacher";
  const payload = { class_id: $("#v15AttendanceClass").value, student_id: teacher ? $("#v15AttendanceStudent").value.trim() : state.user.id, teacher_id: teacher ? state.user.id : null, attendance_date: $("#v15AttendanceDate").value, status: $("#v15AttendanceStatus").value };
  const { error } = await supabaseClient.from(V15_TABLES.attendance).upsert(payload,{onConflict:"class_id,student_id,attendance_date"});
  if (error) return showToast(`Attendance not saved: ${error.message}`);
  showToast("Attendance saved"); await renderAttendance();
}

/* 3. GRADEBOOK */
async function renderGrades() {
  if(state.role==="parent") return renderParentGrades();
  await v15LoadClasses();
  const teacher = state.role === "teacher";
  $("#content").innerHTML = v15PageHead("ACADEMIC PERFORMANCE", "Gradebook", teacher ? "Record assessment scores and monitor class results." : "View your assessment results and academic feedback.") + (teacher ? `<div class="panel"><h2>Add assessment result</h2><form class="v15-form" onsubmit="saveV15Grade(event)"><div class="v15-form-row"><label>Class<select id="v15GradeClass" required>${v15ClassOptions()}</select></label><label>Student user ID<input id="v15GradeStudent" required placeholder="Student's Supabase user ID"></label></div><label>Assessment title<input id="v15GradeTitle" required maxlength="120" placeholder="e.g. Chapter 3 Test"></label><div class="v15-form-row"><label>Score<input id="v15GradeScore" type="number" min="0" step="0.01" required></label><label>Maximum score<input id="v15GradeMax" type="number" min="0.01" step="0.01" value="100" required></label></div><button class="primary-btn" type="submit">Save result</button></form></div>` : "") + `<div class="panel"><div class="v15-panel-head"><h2>${teacher ? "Recorded results" : "My results"}</h2><button class="secondary-btn" onclick="renderGrades()">Refresh</button></div><div id="gradeList">Loading results…</div></div>`;
  try {
    const q = supabaseClient.from(V15_TABLES.grades).select("*").order("graded_at",{ascending:false}).limit(150);
    const rows = await v15Fetch(V15_TABLES.grades, teacher ? q.eq("teacher_id",state.user.id) : q.eq("student_id",state.user.id));
    $("#gradeList").innerHTML = rows.length ? `<div class="v15-table-wrap"><table class="v15-table"><thead><tr><th>Assessment</th><th>Score</th><th>Percentage</th><th>Date</th></tr></thead><tbody>${rows.map(r=>{const pct=Number(r.max_score)>0?Math.round(Number(r.score)/Number(r.max_score)*100):0;return `<tr><td>${escapeHtml(r.title)}</td><td>${Number(r.score)} / ${Number(r.max_score)}</td><td><strong>${pct}%</strong></td><td>${escapeHtml(v15Date(r.graded_at))}</td></tr>`}).join("")}</tbody></table></div>` : v15Empty("No results yet", "Assessment results will appear here once recorded.");
  } catch(e) { $("#gradeList").innerHTML = v15Empty("Gradebook database not ready", "Run the V15 Supabase migration to enable the gradebook."); }
}
async function saveV15Grade(event) {
  event.preventDefault();
  const score=Number($("#v15GradeScore").value), max=Number($("#v15GradeMax").value);
  if (score<0 || max<=0 || score>max) return showToast("Check the score and maximum score values.");
  const payload={class_id:$("#v15GradeClass").value,student_id:$("#v15GradeStudent").value.trim(),teacher_id:state.user.id,title:$("#v15GradeTitle").value.trim(),score,max_score:max,graded_at:new Date().toISOString()};
  const {error}=await supabaseClient.from(V15_TABLES.grades).insert(payload);
  if(error)return showToast(`Result not saved: ${error.message}`);
  showToast("Assessment result saved");await renderGrades();
}

/* 4. RESOURCE LIBRARY */
async function renderResources() {
  await v15LoadClasses();
  const teacher=state.role==="teacher";
  $("#content").innerHTML=v15PageHead("LEARNING MATERIALS","Resource Library","Keep useful links, worksheets and revision resources organised.",`<button class="primary-btn" onclick="openV15ResourceModal()">+ Add resource</button>`)+`<div class="panel"><div class="v15-panel-head"><h2>Learning resources</h2><button class="secondary-btn" onclick="renderResources()">Refresh</button></div><div id="resourceList">Loading resources…</div></div>`;
  try{
    const q=supabaseClient.from(V15_TABLES.resources).select("*").order("created_at",{ascending:false}).limit(100);
    const rows=await v15Fetch(V15_TABLES.resources,q);
    $("#resourceList").innerHTML=rows.length?rows.map(r=>`<article class="v15-record"><div class="v15-record-icon">${r.resource_type==="video"?"▶":r.resource_type==="document"?"▤":"↗"}</div><div class="v15-record-main"><strong>${escapeHtml(r.title)}</strong><p>${escapeHtml(r.resource_type||"link")}${r.description?" · "+escapeHtml(r.description):""}</p><a href="${escapeHtml(r.resource_url)}" target="_blank" rel="noopener noreferrer">Open resource ↗</a></div>${r.owner_id===state.user.id?`<button class="icon-btn" onclick="deleteV15Record('learning_resources','${r.id}')">×</button>`:""}</article>`).join(""):v15Empty("No resources shared yet","Add a trusted link to a worksheet, video or study document.");
  }catch(e){$("#resourceList").innerHTML=v15Empty("Resource library database not ready","Run the V15 Supabase migration. Visibility depends on class membership and database policies.");}
}
function openV15ResourceModal(){openModal(`<div class="modal-head"><h2>Add learning resource</h2></div><form class="v15-form" onsubmit="saveV15Resource(event)"><label>Title<input id="v15ResourceTitle" maxlength="140" required></label><div class="v15-form-row"><label>Type<select id="v15ResourceType"><option value="link">Website link</option><option value="document">Document</option><option value="video">Video</option><option value="worksheet">Worksheet</option></select></label><label>Class (optional)<select id="v15ResourceClass"><option value="">Personal resource</option>${v15ClassOptions()}</select></label></div><label>Resource URL<input id="v15ResourceUrl" type="url" placeholder="https://…" required></label><label>Description<textarea id="v15ResourceDescription" rows="3" maxlength="500"></textarea></label><button class="primary-btn" type="submit">Save resource</button></form>`)}
async function saveV15Resource(event){event.preventDefault();const url=$("#v15ResourceUrl").value.trim();if(!/^https:\/\//i.test(url))return showToast("Please use a secure https:// link.");const payload={owner_id:state.user.id,class_id:$("#v15ResourceClass").value||null,title:$("#v15ResourceTitle").value.trim(),resource_type:$("#v15ResourceType").value,resource_url:url,description:$("#v15ResourceDescription").value.trim()||null};const{error}=await supabaseClient.from(V15_TABLES.resources).insert(payload);if(error)return showToast(`Resource not saved: ${error.message}`);closeModal();showToast("Resource added");await renderResources()}

/* 5. STUDY PLANNER */
async function renderPlanner(){
  $("#content").innerHTML=v15PageHead("PERSONAL PRODUCTIVITY","Study Planner","Break your learning goals into manageable tasks.",`<button class="primary-btn" onclick="openV15TaskModal()">+ Add task</button>`)+`<div class="v15-stats-grid"><div class="panel"><small>TOTAL TASKS</small><h2 id="taskTotal">—</h2></div><div class="panel"><small>COMPLETED</small><h2 id="taskDone">—</h2></div><div class="panel"><small>OPEN</small><h2 id="taskOpen">—</h2></div></div><div class="panel"><div class="v15-panel-head"><h2>My study tasks</h2><button class="secondary-btn" onclick="renderPlanner()">Refresh</button></div><div id="taskList">Loading tasks…</div></div>`;
  try{const rows=await v15Fetch(V15_TABLES.tasks,supabaseClient.from(V15_TABLES.tasks).select("*").eq("user_id",state.user.id).order("due_at",{ascending:true}).limit(150));const done=rows.filter(x=>x.is_completed).length;$("#taskTotal").textContent=rows.length;$("#taskDone").textContent=done;$("#taskOpen").textContent=rows.length-done;$("#taskList").innerHTML=rows.length?rows.map(t=>`<article class="v15-record ${t.is_completed?"is-complete":""}"><input type="checkbox" aria-label="Mark task complete" ${t.is_completed?"checked":""} onchange="toggleV15Task('${t.id}',this.checked)"><div class="v15-record-main"><strong>${escapeHtml(t.title)}</strong><p>${t.due_at?"Due "+escapeHtml(v15Date(t.due_at)):"No due date"}${t.description?" · "+escapeHtml(t.description):""}</p></div><button class="icon-btn" onclick="deleteV15Record('study_tasks','${t.id}')">×</button></article>`).join(""):v15Empty("No study tasks yet","Add your first study task and set a target date.");}catch(e){$("#taskList").innerHTML=v15Empty("Study planner database not ready","Run the V15 Supabase migration to enable tasks.")}
}
function openV15TaskModal(){openModal(`<div class="modal-head"><h2>Create study task</h2></div><form class="v15-form" onsubmit="saveV15Task(event)"><label>Task title<input id="v15TaskTitle" maxlength="140" required placeholder="e.g. Revise Algebra"></label><label>Due date (optional)<input id="v15TaskDue" type="datetime-local"></label><label>Notes<textarea id="v15TaskDescription" rows="3" maxlength="500"></textarea></label><button class="primary-btn" type="submit">Create task</button></form>`)}
async function saveV15Task(event){event.preventDefault();const raw=$("#v15TaskDue").value;const payload={user_id:state.user.id,title:$("#v15TaskTitle").value.trim(),description:$("#v15TaskDescription").value.trim()||null,due_at:raw?new Date(raw).toISOString():null};const{error}=await supabaseClient.from(V15_TABLES.tasks).insert(payload);if(error)return showToast(`Task not saved: ${error.message}`);closeModal();showToast("Study task created");await renderPlanner()}
async function toggleV15Task(id,checked){const{error}=await supabaseClient.from(V15_TABLES.tasks).update({is_completed:checked}).eq("id",id).eq("user_id",state.user.id);if(error){showToast(`Could not update task: ${error.message}`);return}await renderPlanner()}

/* 6. REPORTS */
async function renderReports(){
  if(state.role==="parent"){
    $("#content").innerHTML=v15PageHead("ACADEMIC INSIGHTS","Family Analytics","A factual summary of records available for verified linked children.")+`<div class="panel"><div id="parentAnalytics">Loading…</div></div>`;
    try{const kids=await parentGetChildren(),ids=kids.map(x=>x.student_id);if(!ids.length){$("#parentAnalytics").innerHTML=v15Empty("No verified child linked","Approve a parent link request to enable monitoring.");return;}const[g,a]=await Promise.all([supabaseClient.from("grade_records").select("score,max_score").in("student_id",ids),supabaseClient.from("attendance_records").select("status").in("student_id",ids)]);if(g.error)throw g.error;if(a.error)throw a.error;const grades=g.data||[],attendance=a.data||[];const avg=grades.length?Math.round(grades.reduce((s,x)=>s+Number(x.score)/Number(x.max_score)*100,0)/grades.length):null;const rate=attendance.length?Math.round(attendance.filter(x=>["present","late"].includes(String(x.status).toLowerCase())).length/attendance.length*100):null;$("#parentAnalytics").innerHTML=`<div class="parent-stats"><article class="parent-stat"><small>ASSESSMENT AVERAGE</small><strong>${avg===null?"—":avg+"%"}</strong><span>${grades.length} records</span></article><article class="parent-stat"><small>ATTENDANCE RATE</small><strong>${rate===null?"—":rate+"%"}</strong><span>${attendance.length} records</span></article><article class="parent-stat"><small>LINKED CHILDREN</small><strong>${kids.length}</strong><span>Verified accounts</span></article></div><p class="parent-muted">No rankings or class comparisons are inferred. Figures use only records visible under current Supabase policies.</p>`;}catch(e){$("#parentAnalytics").innerHTML=v15Empty("Analytics unavailable",e.message||"Check the Parent Monitoring migration.");}return;
  }
  await v15LoadClasses();
  $("#content").innerHTML=v15PageHead("ACADEMIC INSIGHTS","Reports & Analytics","A summary of activity and academic records available to your account.")+`<div class="v15-stats-grid"><div class="panel"><small>CLASSES</small><h2 id="reportClasses">—</h2></div><div class="panel"><small>ATTENDANCE RECORDS</small><h2 id="reportAttendance">—</h2></div><div class="panel"><small>ASSESSMENTS</small><h2 id="reportGrades">—</h2></div><div class="panel"><small>STUDY TASKS</small><h2 id="reportTasks">—</h2></div></div><div class="panel"><h2>Report notes</h2><p class="v15-muted">Figures are based on records visible to your signed-in account and current Supabase Row Level Security policies. They are not an official transcript.</p><button class="secondary-btn" onclick="renderReports()">Refresh report</button></div>`;
  const queries=[supabaseClient.from("class_members").select("id",{count:"exact",head:true}).eq("student_id",state.user.id),supabaseClient.from(V15_TABLES.attendance).select("id",{count:"exact",head:true}).eq(state.role==="teacher"?"teacher_id":"student_id",state.user.id),supabaseClient.from(V15_TABLES.grades).select("id",{count:"exact",head:true}).eq(state.role==="teacher"?"teacher_id":"student_id",state.user.id),supabaseClient.from(V15_TABLES.tasks).select("id",{count:"exact",head:true}).eq("user_id",state.user.id)];
  const results=await Promise.all(queries.map(q=>q));
  $("#reportClasses").textContent=state.role==="teacher"?(state.classes?.length||"—"):results[0].count??"—";
  $("#reportAttendance").textContent=results[1].error?"—":results[1].count??0;
  $("#reportGrades").textContent=results[2].error?"—":results[2].count??0;
  $("#reportTasks").textContent=results[3].error?"—":results[3].count??0;
}

async function deleteV15Record(table,id){
  const ownerColumn=table==="calendar_events"||table==="study_tasks"?"user_id":table==="learning_resources"?"owner_id":null;
  if(!ownerColumn)return showToast("This record can only be changed by its authorised owner.");
  const{error}=await supabaseClient.from(table).delete().eq("id",id).eq(ownerColumn,state.user.id);
  if(error)return showToast(`Delete failed: ${error.message}`);
  showToast("Record deleted");await renderPage();
}

/* =========================================================
   PAGE ROUTER
========================================================= */

async function renderPage() {

  if(state.role==="parent" && !["home","classes","homework","grades","attendance","reports","notifications","profile"].includes(state.page)) state.page="home";

  renderNav();

  switch (state.page) {

    /* =========================
       HOME
    ========================= */

    case "home":

      if (state.role === "teacher") {

        await renderTeacherHome();

      }

      else if (state.role === "parent") {

        await renderParentHome();

      }

      else {

        await renderStudentHome();
        await renderIncomingParentRequests();

      }

      break;


    /* =========================
       CLASSES
    ========================= */

    case "classes":

      if (state.role === "parent") {
        await renderParentClasses();
      } else {
        await renderClasses();
      }

      break;

    case "live-classroom":

      await renderV19LiveClassroom();

      break;


    /* =========================
       CLASS PRICING
    ========================= */

    case "class-pricing":

      if (state.role === "teacher") {

        await renderClassPricing();

      }

      else {

        state.page = "home";

        await renderPage();

      }

      break;


    /* =========================
       REPLAY
    ========================= */

    case "replay":

      await renderReplay();

      break;


    /* =========================
       HOMEWORK
    ========================= */

    case "homework":

      if (state.role === "parent") {
        await renderParentHomework();
      } else {
        await renderHomework();
      }

      break;


    /* =========================
       NOTES
    ========================= */

    case "notes":

      await renderNotes();

      break;


    /* =========================
       QUIZ
    ========================= */

    case "quiz":

      await renderQuiz();

      break;


    /* =========================
       PROGRESS
    ========================= */

    case "progress":

      await renderProgress();

      break;


    /* =========================
       CHAT
    ========================= */

    case "chat":

      await renderChat();

      break;


    /* =========================
       NOTIFICATIONS
    ========================= */

    case "calendar":
      await renderCalendar();
      break;

    case "attendance":
      await renderAttendance();
      break;

    case "grades":
      await renderGrades();
      break;

    case "resources":
      await renderResources();
      break;

    case "planner":
      await renderPlanner();
      break;

    case "learning-path":
      await renderLearningPath();
      break;

    case "flashcards":
      await renderFlashcards();
      break;

    case "bookmarks":
      await renderV18Bookmarks();
      break;

    case "exam-center":
      await renderV18ExamCenter();
      break;

    case "reports":
      if (state.role === "parent") {
        await renderParentAnalytics();
      } else {
        await renderReports();
      }
      break;

    case "console":

      if (typeof window.renderSmartAcademyConsole === "function") {
        window.renderSmartAcademyConsole();
      } else {
        renderSimple("Console unavailable", "CONSOLE", "The Console module did not load. Refresh the page and check the browser console.");
      }

      break;

    case "notifications":

      await renderNotifications();

      break;


    /* =========================
       EARNINGS
    ========================= */

    case "earnings":

      if (state.role === "teacher") {

        await renderEarnings();

      }

      else {

        state.page = "home";

        await renderPage();

      }

      break;


    /* =========================
       PROFILE
    ========================= */

    case "profile":

      await renderProfile();

      break;


    /* =========================
       SETTINGS
    ========================= */

    case "settings":

      if (typeof renderSettings === "function") {

        await renderSettings();

      }

      else {

        renderSimple(
          "Settings",
          "SETTINGS",
          "Manage your account settings."
        );

      }

      break;


    /* =========================
       DEFAULT
    ========================= */

    default:

      state.page = "home";

      if (state.role === "teacher") {

        await renderTeacherHome();

      }

      else if (state.role === "parent") {

        await renderParentHome();

      }

      else {

        await renderStudentHome();

      }

      break;

  }

}


/* =========================================================
   NAVIGATION CLICK
========================================================= */

document.addEventListener(
  "click",
  async (event) => {

    const button =
      event.target.closest(
        "[data-page]"
      );

    if (!button) return;

    state.page =
      button.dataset.page;

    await renderPage();

  }
);

/* =========================================================
   MODAL
========================================================= */

$("#closeModal")
  ?.addEventListener(
    "click",
    closeModal
  );

$("#modal")
  ?.addEventListener(
    "click",
    (event) => {

      if (
        event.target.id ===
        "modal"
      ) {
        closeModal();
      }

    }
  );

/* =========================================================
   AUTH TOGGLE
========================================================= */

$("#toggleAuth")
  ?.addEventListener(
    "click",
    () => {

      const login =
        $("#loginForm");

      const signup =
        $("#signupForm");

      if (
        !login ||
        !signup
      ) {
        return;
      }

      const isSignup =
        !signup.classList.contains(
          "hidden"
        );

      login.classList.toggle(
        "hidden",
        !isSignup
      );

      signup.classList.toggle(
        "hidden",
        isSignup
      );

      $("#authTitle").textContent =
        isSignup
          ? "Welcome back"
          : "Create your account";

      $("#authSubtitle").textContent =
        isSignup
          ? "Sign in to continue learning."
          : "Join Smart Tuisyen.";

      $("#toggleAuth").textContent =
        isSignup
          ? "Create a new account"
          : "Already have an account? Sign in";
    }
  );

/* =========================================================
   LOGIN
========================================================= */

$("#loginForm")
  ?.addEventListener(
    "submit",
    async (event) => {

      event.preventDefault();

      $("#authMessage").textContent =
        "Signing in...";

      const email =
        $("#loginEmail")
          ?.value
          .trim();

      const password =
        $("#loginPassword")
          ?.value;

      if (
        !email ||
        !password
      ) {

        $("#authMessage").textContent =
          "Please enter your email and password.";

        return;
      }

      const {
        data,
        error
      } =
        await supabaseClient.auth
          .signInWithPassword({
            email,
            password
          });

      if (error) {

        $("#authMessage").textContent =
          error.message;

        return;
      }

      state.user =
        data.user;

      await loadProfile();

      await showApp();

      $("#authMessage").textContent =
        "";
    }
  );

/* =========================================================
   SIGNUP
========================================================= */

$("#signupForm")
  ?.addEventListener(
    "submit",
    async (event) => {
      event.preventDefault();

      const message = $("#authMessage");
      const submitButton = $("#signupForm button[type='submit']");
      if (submitButton) submitButton.disabled = true;

      if (message) message.textContent = "Creating account...";

      const full_name = $("#signupName")?.value.trim();
      const email = $("#signupEmail")?.value.trim();
      const password = $("#signupPassword")?.value;
      const accountType = document.querySelector(
        'input[name="signupAccountType"]:checked'
      )?.value;

      if (
        !full_name ||
        !email ||
        !password ||
        !["student", "teacher", "parent"].includes(accountType)
      ) {
        if (message) message.textContent = "Please complete all required fields.";
        if (submitButton) submitButton.disabled = false;
        return;
      }

      if (full_name.length > 120 || password.length < 6) {
        if (message) message.textContent =
          "Please check your name and password. Passwords must contain at least 6 characters.";
        if (submitButton) submitButton.disabled = false;
        return;
      }

      try {
        const { data, error } = await supabaseClient.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name,
              // Informational request only. Never use this as an authorization role.
              requested_account_type: accountType
            }
          }
        });

        if (error) {
          if (message) message.textContent = error.message;
          return;
        }

        if (data.user && data.session) {
          state.user = data.user;
          await loadProfile();

          const applicationSubmitted =
            accountType === "student"
              ? true
              : await ensureRoleApplication(data.user);

          if (accountType === "student") {
            if (message) message.textContent =
              "Student account created successfully. Opening your dashboard...";
          } else if (accountType === "parent") {
            if (message) message.textContent =
              "Parent account created successfully. Opening your Parent Dashboard. Link your child’s Student account to view academic records.";
          } else if (applicationSubmitted) {
            if (message) message.textContent =
              "Teacher access request submitted. Your account remains on Student access until an administrator approves it.";
          } else {
            if (message) message.textContent =
              "Account created, but the Teacher access request could not be saved. Please sign in again later or contact an administrator. Student access remains active.";
          }

          await showApp();
        } else {
          if (message) message.textContent =
            accountType === "student"
              ? "Account created. Check your email to confirm your account, then sign in."
              : accountType === "parent"
              ? "Account created. Check your email to confirm your account. Your Parent role will be activated by the database signup trigger after the account is created."
              : "Account created. Check your email to confirm your account. Your Teacher access request will be submitted after your first sign-in; Student access remains active until approval.";
        }

        $("#signupForm").reset();
      } catch (signupError) {
        console.error("SIGNUP ERROR:", signupError);
        if (message) message.textContent =
          "Unable to create your account right now. Please try again.";
      } finally {
        if (submitButton) submitButton.disabled = false;
      }
    }
  );

/* =========================================================
   LOGOUT
========================================================= */

$("#logout")
  ?.addEventListener(
    "click",
    async () => {

      await supabaseClient
        .auth
        .signOut();

      state.user = null;
      state.profile = null;
      state.role = "student";
      state.page = "home";

      location.reload();
    }
  );

/* =========================================================
   AUTH STATE
========================================================= */

supabaseClient.auth
  .onAuthStateChange(
    async (
      _event,
      session
    ) => {

      if (
        session &&
        !state.user
      ) {

        state.user =
          session.user;

        await loadProfile();

        await showApp();
      }

    }
  );

/* =========================================================
   START
========================================================= */

startApp();


/* =========================================================
   SMART ACADEMY V17 — FUTURE LEARNING MODULES
   New personal learning records are protected by RLS.
========================================================= */
const V17_TABLES = { flashcards: "study_flashcards", paths: "learning_path_items" };

function runV17Intro() {
  const splash = document.getElementById("splash");
  if (!splash) return Promise.resolve();
  let seen = false;
  try { seen = sessionStorage.getItem("sa-v17-intro-seen") === "1"; } catch (_) {}
  if (seen) { splash.classList.add("hidden"); return Promise.resolve(); }
  splash.classList.remove("hidden");
  return new Promise(resolve => {
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      splash.classList.add("intro-finished");
      window.setTimeout(() => splash.classList.add("hidden"), 260);
      try { sessionStorage.setItem("sa-v17-intro-seen", "1"); } catch (_) {}
      resolve();
    };
    const timer = window.setTimeout(finish, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 250 : 3400);
    document.getElementById("skipIntro")?.addEventListener("click", finish, { once: true });
  });
}

async function renderLearningPath() {
  const app = $("#content");
  if (!app || !state.user) return;
  app.innerHTML = `<div class="v17-page-head"><div><div class="eyebrow">YOUR LEARNING JOURNEY</div><h1>Learning Path</h1><p>Build a clear path, one topic at a time.</p></div><button class="primary-btn" onclick="openLearningPathItem()">＋ Add topic</button></div><div id="v17PathList" class="v17-path-list"><div class="panel v15-muted">Loading your learning path…</div></div>`;
  const { data, error } = await supabaseClient.from(V17_TABLES.paths).select("id,title,subject,notes,is_completed,created_at").eq("user_id", state.user.id).order("created_at", { ascending: true });
  const target = $("#v17PathList");
  if (!target) return;
  if (error) { target.innerHTML = `<div class="panel"><h3>Learning path setup required</h3><p class="v15-muted">${escapeHtml(error.message)}. Run the V17 Supabase migration, then refresh.</p></div>`; return; }
  const rows = data || [];
  const done = rows.filter(x => x.is_completed).length;
  target.innerHTML = `<div class="v17-progress-panel panel"><div><span class="eyebrow">YOUR PROGRESS</span><h2>${done} of ${rows.length} topics completed</h2></div><div class="v17-progress-track"><span style="width:${rows.length ? Math.round(done/rows.length*100) : 0}%"></span></div></div>` + (rows.length ? rows.map((item, i) => `<article class="v17-path-item ${item.is_completed ? "is-done" : ""}"><button class="v17-check" aria-label="Toggle ${escapeHtml(item.title)}" onclick="toggleLearningPathItem('${item.id}',${!item.is_completed})">${item.is_completed ? "✓" : i+1}</button><div class="v17-path-copy"><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.subject || "General")}</small>${item.notes ? `<p>${escapeHtml(item.notes)}</p>` : ""}</div><button class="v17-delete" onclick="deleteLearningPathItem('${item.id}')" aria-label="Delete topic">×</button></article>`).join("") : `<div class="panel v17-empty"><div class="v17-empty-icon">⌁</div><h3>Your path starts here</h3><p>Add your first subject topic. Your completion progress will be calculated from your saved topics.</p></div>`);
}

function openLearningPathItem() {
  openModal(`<div class="modal-head"><h2>Add learning topic</h2></div><form class="v15-form" onsubmit="saveLearningPathItem(event)"><label>Topic title<input id="v17PathTitle" maxlength="120" required placeholder="e.g. Linear equations"></label><label>Subject<input id="v17PathSubject" maxlength="80" placeholder="e.g. Mathematics"></label><label>Notes<textarea id="v17PathNotes" maxlength="500" rows="3" placeholder="What do you want to learn?"></textarea></label><button class="primary-btn" type="submit">Save topic</button></form>`);
}
async function saveLearningPathItem(event) {
  event.preventDefault();
  const payload = { user_id: state.user.id, title: $("#v17PathTitle").value.trim(), subject: $("#v17PathSubject").value.trim() || null, notes: $("#v17PathNotes").value.trim() || null };
  const { error } = await supabaseClient.from(V17_TABLES.paths).insert(payload);
  if (error) return showToast(`Topic not saved: ${error.message}`);
  closeModal(); showToast("Topic added to your path"); await renderLearningPath();
}
async function toggleLearningPathItem(id, is_completed) {
  const { error } = await supabaseClient.from(V17_TABLES.paths).update({ is_completed }).eq("id", id).eq("user_id", state.user.id);
  if (error) return showToast(`Could not update topic: ${error.message}`);
  await renderLearningPath();
}
async function deleteLearningPathItem(id) {
  if (!confirm("Delete this learning topic?")) return;
  const { error } = await supabaseClient.from(V17_TABLES.paths).delete().eq("id", id).eq("user_id", state.user.id);
  if (error) return showToast(`Could not delete topic: ${error.message}`);
  await renderLearningPath();
}

async function renderFlashcards() {
  const app = $("#content");
  if (!app || !state.user) return;
  app.innerHTML = `<div class="v17-page-head"><div><div class="eyebrow">ACTIVE RECALL WORKSPACE</div><h1>Flashcards</h1><p>Create, review and organize your own study cards.</p></div><button class="primary-btn" onclick="openFlashcardModal()">＋ Create card</button></div><div id="v17FlashcardList" class="v17-flash-grid"><div class="panel v15-muted">Loading your cards…</div></div>`;
  const { data, error } = await supabaseClient.from(V17_TABLES.flashcards).select("id,subject,question,answer,needs_revision,created_at").eq("user_id", state.user.id).order("created_at", { ascending: false });
  const target = $("#v17FlashcardList");
  if (!target) return;
  if (error) { target.innerHTML = `<div class="panel"><h3>Flashcards setup required</h3><p class="v15-muted">${escapeHtml(error.message)}. Run the V17 Supabase migration, then refresh.</p></div>`; return; }
  const cards = data || [];
  target.innerHTML = cards.length ? cards.map(card => `<article class="v17-flash-card"><div class="v17-flash-top"><span>${escapeHtml(card.subject || "General")}</span><span class="v17-card-status ${card.needs_revision ? "revise" : "known"}">${card.needs_revision ? "Review again" : "Saved"}</span></div><h3>${escapeHtml(card.question)}</h3><details><summary>Reveal answer</summary><p>${escapeHtml(card.answer)}</p></details><div class="v17-flash-actions"><button class="secondary-btn" onclick="markFlashcard('${card.id}',${!card.needs_revision})">${card.needs_revision ? "Mark as known" : "Needs revision"}</button><button class="v17-delete" onclick="deleteFlashcard('${card.id}')" aria-label="Delete card">×</button></div></article>`).join("") : `<div class="panel v17-empty"><div class="v17-empty-icon">▤</div><h3>No flashcards yet</h3><p>Create your first card from your own notes and start reviewing.</p></div>`;
}
function openFlashcardModal() {
  openModal(`<div class="modal-head"><h2>Create flashcard</h2></div><form class="v15-form" onsubmit="saveFlashcard(event)"><label>Subject<input id="v17CardSubject" maxlength="80" placeholder="e.g. Science"></label><label>Question / front<input id="v17CardQuestion" maxlength="500" required placeholder="Write a question"></label><label>Answer / back<textarea id="v17CardAnswer" maxlength="2000" rows="4" required placeholder="Write the answer"></textarea></label><button class="primary-btn" type="submit">Save flashcard</button></form>`);
}
async function saveFlashcard(event) {
  event.preventDefault();
  const payload = { user_id: state.user.id, subject: $("#v17CardSubject").value.trim() || null, question: $("#v17CardQuestion").value.trim(), answer: $("#v17CardAnswer").value.trim() };
  const { error } = await supabaseClient.from(V17_TABLES.flashcards).insert(payload);
  if (error) return showToast(`Flashcard not saved: ${error.message}`);
  closeModal(); showToast("Flashcard saved"); await renderFlashcards();
}
async function markFlashcard(id, needs_revision) {
  const { error } = await supabaseClient.from(V17_TABLES.flashcards).update({ needs_revision }).eq("id", id).eq("user_id", state.user.id);
  if (error) return showToast(`Could not update card: ${error.message}`);
  await renderFlashcards();
}
async function deleteFlashcard(id) {
  if (!confirm("Delete this flashcard?")) return;
  const { error } = await supabaseClient.from(V17_TABLES.flashcards).delete().eq("id", id).eq("user_id", state.user.id);
  if (error) return showToast(`Could not delete card: ${error.message}`);
  await renderFlashcards();
}

function replayV17Intro(){try{sessionStorage.removeItem("sa-v17-intro-seen");}catch(_){} location.reload();}


/* =========================================================
   SMART ACADEMY V18 — SMART LEARNING EXTENSION
   Requires V18-Smart-Learning-Migration.sql.
   Existing V17 modules and data remain intact.
========================================================= */
const V18_TABLES = {
  bookmarks: "sa_user_bookmarks",
  recent: "sa_recent_learning",
  decks: "sa_flashcard_decks",
  questions: "sa_exam_questions",
  answerKeys: "sa_exam_answer_keys",
  exams: "sa_assessments",
  examQuestions: "sa_assessment_questions",
  attempts: "sa_assessment_attempts"
};

function v18Date(value) {
  if (!value) return "Recently";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Recently" : date.toLocaleString();
}

function v18Notice(title, message) {
  return `<section class="panel v18-empty"><h3>${escapeHtml(title)}</h3><p>${escapeHtml(message)}</p></section>`;
}

async function v18TrackRecent({ content_type, content_id, title, subject = null, url = null }) {
  if (!state.user) return;
  const { error } = await supabaseClient.from(V18_TABLES.recent).upsert({
    user_id: state.user.id, content_type, content_id, title, subject, content_url: url,
    last_viewed_at: new Date().toISOString()
  }, { onConflict: "user_id,content_type,content_id" });
  if (error) console.warn("Recent learning activity was not saved:", error.message);
}
window.v18TrackRecent = v18TrackRecent;

async function v18ToggleBookmark(content_type, content_id, title, subject = null, content_url = null) {
  if (!state.user) return;
  const { data, error } = await supabaseClient.from(V18_TABLES.bookmarks)
    .select("id").eq("user_id", state.user.id)
    .eq("content_type", content_type).eq("content_id", content_id).maybeSingle();
  if (error) return showToast(`Bookmark error: ${error.message}`);
  if (data) {
    const result = await supabaseClient.from(V18_TABLES.bookmarks).delete().eq("id", data.id).eq("user_id", state.user.id);
    if (result.error) return showToast(result.error.message);
    showToast("Bookmark removed");
  } else {
    const result = await supabaseClient.from(V18_TABLES.bookmarks).insert({
      user_id: state.user.id, content_type, content_id, title, subject, content_url
    });
    if (result.error) return showToast(`Could not bookmark: ${result.error.message}`);
    showToast("Added to Smart Bookmarks");
  }
  if (state.page === "bookmarks") await renderV18Bookmarks();
}
window.v18ToggleBookmark = v18ToggleBookmark;

async function renderV18Bookmarks() {
  const app = $("#content");
  app.innerHTML = `<div class="v17-page-head"><div><div class="eyebrow">YOUR SAVED MATERIAL</div><h1>Smart Bookmarks</h1><p>Keep important learning resources within reach.</p></div></div><div id="v18Bookmarks" class="card-grid"><div class="panel">Loading bookmarks…</div></div><div class="panel" style="margin-top:18px"><h2>Recently Viewed</h2><div id="v18Recent">Loading activity…</div></div>`;
  const [bookmarks, recent] = await Promise.all([
    supabaseClient.from(V18_TABLES.bookmarks).select("*").eq("user_id", state.user.id).order("created_at", { ascending: false }),
    supabaseClient.from(V18_TABLES.recent).select("*").eq("user_id", state.user.id).order("last_viewed_at", { ascending: false }).limit(8)
  ]);
  const b = $("#v18Bookmarks"), r = $("#v18Recent");
  if (bookmarks.error) b.innerHTML = v18Notice("V18 database setup required", "Run V18-Smart-Learning-Migration.sql in your Supabase SQL Editor, then reload.");
  else b.innerHTML = (bookmarks.data || []).length ? bookmarks.data.map(item => `
    <article class="v17-flash-card">
      <div class="v17-flash-top"><span>${escapeHtml(item.subject || "General")}</span><span class="badge">${escapeHtml(item.content_type)}</span></div>
      <h3>${escapeHtml(item.title)}</h3>
      <small>${v18Date(item.created_at)}</small>
      <div class="v17-flash-actions">
        ${item.content_url ? `<a class="secondary-btn" href="${escapeHtml(item.content_url)}">Open resource</a>` : ""}
        <button class="v17-delete" onclick="v18RemoveBookmark('${item.id}')">Remove</button>
      </div>
    </article>`).join("") : v18Notice("No bookmarks yet", "Use the bookmark action on supported learning content to save it here.");
  if (recent.error) r.innerHTML = `<p class="v15-muted">${escapeHtml(recent.error.message)}</p>`;
  else r.innerHTML = (recent.data || []).length ? `<div class="v18-recent-list">${recent.data.map(item => `
    <div class="list-item"><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.subject || item.content_type)} · ${v18Date(item.last_viewed_at)}</small></div>`).join("")}</div>` : `<p class="v15-muted">Your learning activity will appear here after you open supported learning resources.</p>`;
}
async function v18RemoveBookmark(id) {
  const { error } = await supabaseClient.from(V18_TABLES.bookmarks).delete().eq("id", id).eq("user_id", state.user.id);
  if (error) return showToast(error.message);
  await renderV18Bookmarks();
}
window.v18RemoveBookmark = v18RemoveBookmark;

async function renderV18ExamCenter() {
  const app = $("#content");
  const isTeacher = state.role === "teacher" || state.role === "admin";
  app.innerHTML = `<div class="v17-page-head"><div><div class="eyebrow">SMART ASSESSMENT WORKSPACE</div><h1>${isTeacher ? "Exam Builder" : "Exam Center"}</h1><p>${isTeacher ? "Create assessments and manage your question bank." : "Take practice assessments and review your completed attempts."}</p></div>${isTeacher ? `<button class="primary-btn" onclick="v18OpenExamModal()">＋ Create assessment</button>` : ""}</div><div id="v18ExamList" class="card-grid"><div class="panel">Loading assessments…</div></div>`;
  const { data, error } = await supabaseClient.from(V18_TABLES.exams)
    .select("id,title,subject,description,duration_minutes,is_published,created_at")
    .eq("is_published", true).order("created_at", { ascending: false });
  const target = $("#v18ExamList");
  if (error) {
    target.innerHTML = v18Notice("Exam Center setup required", "Run the V18 migration first. If you have already run it, check your Supabase policies and refresh.");
    return;
  }
  const exams = data || [];
  target.innerHTML = exams.length ? exams.map(exam => `
    <article class="v17-flash-card">
      <div class="v17-flash-top"><span>${escapeHtml(exam.subject || "General")}</span><span class="badge">${exam.duration_minutes} min</span></div>
      <h3>${escapeHtml(exam.title)}</h3><p>${escapeHtml(exam.description || "Assessment")}</p>
      <button class="primary-btn" onclick="${isTeacher ? `v18ManageExam('${exam.id}')` : `v18StartExam('${exam.id}')`}">${isTeacher ? "Manage questions" : "Start assessment"}</button>
    </article>`).join("") : v18Notice("No published assessments", isTeacher ? "Create an assessment, add questions, then publish it for students." : "Your teacher has not published an assessment yet.");
  if (isTeacher) {
    const { data: drafts } = await supabaseClient.from(V18_TABLES.exams).select("id,title,subject,duration_minutes,is_published").eq("created_by", state.user.id).eq("is_published", false).order("created_at", { ascending: false });
    if (drafts?.length) target.insertAdjacentHTML("beforeend", drafts.map(exam => `
      <article class="v17-flash-card"><span class="badge">Draft</span><h3>${escapeHtml(exam.title)}</h3><p>${escapeHtml(exam.subject || "General")}</p><button class="secondary-btn" onclick="v18ManageExam('${exam.id}')">Manage draft</button></article>`).join(""));
  }
}

function v18OpenExamModal() {
  openModal(`<div class="modal-head"><h2>Create assessment</h2></div>
    <form class="v15-form" onsubmit="v18CreateExam(event)">
      <label>Assessment title<input id="v18ExamTitle" maxlength="140" required></label>
      <label>Subject<input id="v18ExamSubject" maxlength="80"></label>
      <label>Description<textarea id="v18ExamDescription" maxlength="600" rows="3"></textarea></label>
      <label>Duration (minutes)<input id="v18ExamDuration" type="number" min="1" max="240" value="30" required></label>
      <button class="primary-btn" type="submit">Create draft</button>
    </form>`);
}
async function v18CreateExam(event) {
  event.preventDefault();
  const payload = { created_by: state.user.id, title: $("#v18ExamTitle").value.trim(), subject: $("#v18ExamSubject").value.trim() || null, description: $("#v18ExamDescription").value.trim() || null, duration_minutes: Number($("#v18ExamDuration").value) };
  const { data, error } = await supabaseClient.from(V18_TABLES.exams).insert(payload).select("id").single();
  if (error) return showToast(`Assessment could not be created: ${error.message}`);
  closeModal(); showToast("Assessment draft created"); await v18ManageExam(data.id);
}
window.v18OpenExamModal = v18OpenExamModal;
window.v18CreateExam = v18CreateExam;

async function v18ManageExam(examId) {
  const { data: exam, error } = await supabaseClient.from(V18_TABLES.exams).select("*").eq("id", examId).single();
  if (error) return showToast(error.message);
  const { data: questions, error: qError } = await supabaseClient.from(V18_TABLES.examQuestions)
    .select("question_id,position,sa_exam_questions(id,question_text,options,question_type)")
    .eq("assessment_id", examId).order("position");
  if (qError) return showToast(qError.message);
  const rows = questions || [];
  openModal(`<div class="modal-head"><h2>${escapeHtml(exam.title)}</h2></div>
    <p>${rows.length} question(s) · ${exam.duration_minutes} minutes</p>
    <div class="v18-question-list">${rows.map((row, i) => `<div class="list-item"><strong>${i+1}. ${escapeHtml(row.sa_exam_questions?.question_text || "Question")}</strong><button class="v17-delete" onclick="v18RemoveExamQuestion('${examId}','${row.question_id}')">Remove</button></div>`).join("")}</div>
    <form class="v15-form" onsubmit="v18AddExamQuestion(event,'${examId}')">
      <label>Question<input id="v18QuestionText" maxlength="1000" required></label>
      <label>Option A<input id="v18OptionA" maxlength="300" required></label>
      <label>Option B<input id="v18OptionB" maxlength="300" required></label>
      <label>Option C<input id="v18OptionC" maxlength="300" required></label>
      <label>Option D<input id="v18OptionD" maxlength="300" required></label>
      <label>Correct option<select id="v18Correct"><option value="A">A</option><option value="B">B</option><option value="C">C</option><option value="D">D</option></select></label>
      <label>Explanation<textarea id="v18Explanation" maxlength="1000" rows="2"></textarea></label>
      <button class="primary-btn" type="submit">Add question</button>
    </form>
    <div class="v18-modal-actions">
      <button class="secondary-btn" onclick="v18TogglePublish('${examId}',${!exam.is_published})">${exam.is_published ? "Unpublish" : "Publish assessment"}</button>
    </div>`);
}
window.v18ManageExam = v18ManageExam;

async function v18AddExamQuestion(event, examId) {
  event.preventDefault();
  const options = { A: $("#v18OptionA").value.trim(), B: $("#v18OptionB").value.trim(), C: $("#v18OptionC").value.trim(), D: $("#v18OptionD").value.trim() };
  const { data: question, error } = await supabaseClient.from(V18_TABLES.questions).insert({
    created_by: state.user.id, question_text: $("#v18QuestionText").value.trim(), options, explanation: $("#v18Explanation").value.trim() || null
  }).select("id").single();
  if (error) return showToast(`Question not saved: ${error.message}`);
  const { error: keyError } = await supabaseClient.from(V18_TABLES.answerKeys).insert({ question_id: question.id, correct_option: $("#v18Correct").value });
  if (keyError) { await supabaseClient.from(V18_TABLES.questions).delete().eq("id", question.id); return showToast(`Answer key could not be saved: ${keyError.message}`); }
  const { error: linkError } = await supabaseClient.from(V18_TABLES.examQuestions).insert({ assessment_id: examId, question_id: question.id, position: Date.now() });
  if (linkError) return showToast(`Question saved but not linked: ${linkError.message}`);
  showToast("Question added"); await v18ManageExam(examId);
}
window.v18AddExamQuestion = v18AddExamQuestion;

async function v18RemoveExamQuestion(examId, questionId) {
  if (!confirm("Remove this question from the assessment?")) return;
  const { error } = await supabaseClient.from(V18_TABLES.examQuestions).delete().eq("assessment_id", examId).eq("question_id", questionId);
  if (error) return showToast(error.message);
  await v18ManageExam(examId);
}
window.v18RemoveExamQuestion = v18RemoveExamQuestion;

async function v18TogglePublish(examId, published) {
  const { error } = await supabaseClient.from(V18_TABLES.exams).update({ is_published: published }).eq("id", examId).eq("created_by", state.user.id);
  if (error) return showToast(error.message);
  showToast(published ? "Assessment published" : "Assessment unpublished");
  closeModal(); await renderV18ExamCenter();
}
window.v18TogglePublish = v18TogglePublish;

async function v18StartExam(examId) {
  const { data: exam, error } = await supabaseClient.from(V18_TABLES.exams).select("id,title,subject,description,duration_minutes").eq("id", examId).eq("is_published", true).single();
  if (error) return showToast(error.message);
  if (!confirm(`Start "${exam.title}"? The ${exam.duration_minutes}-minute timer starts when you continue.`)) return;
  const { data, error: startError } = await supabaseClient.rpc("sa_start_assessment", { p_assessment_id: examId });
  if (startError) return showToast(`Could not start: ${startError.message}`);
  const attempt = data?.[0] || data;
  if (!attempt?.attempt_id || !Array.isArray(attempt?.questions)) return showToast("The assessment response was incomplete. Please contact your teacher.");
  v18RenderAttempt(exam, attempt);
}
window.v18StartExam = v18StartExam;

function v18RenderAttempt(exam, attempt) {
  const endAt = new Date(attempt.expires_at).getTime();
  let secondsLeft = Math.max(0, Math.floor((endAt - Date.now()) / 1000));
  const questions = attempt.questions;
  const answers = {};
  const draw = () => {
    const app = $("#content");
    app.innerHTML = `<div class="v17-page-head"><div><div class="eyebrow">ASSESSMENT IN PROGRESS</div><h1>${escapeHtml(exam.title)}</h1><p>${escapeHtml(exam.subject || "General")}</p></div><div class="v18-timer" id="v18Timer">${Math.floor(secondsLeft/60)}:${String(secondsLeft%60).padStart(2,"0")}</div></div>
      <div class="panel"><div class="v18-progress-line">${questions.length} questions · ${Object.keys(answers).length} answered</div>
      ${questions.map((q,i)=>`<fieldset class="v18-exam-question"><legend>${i+1}. ${escapeHtml(q.question_text)}</legend>${Object.entries(q.options || {}).map(([key,value])=>`<label class="v18-option"><input type="radio" name="v18q${i}" value="${key}" ${answers[q.id]===key?"checked":""} onchange="v18SetAnswer('${q.id}',this.value)"><span><strong>${key}.</strong> ${escapeHtml(value)}</span></label>`).join("")}</fieldset>`).join("")}
      <button class="primary-btn" onclick="v18SubmitAttempt('${attempt.attempt_id}')">Submit assessment</button></div>`;
  };
  window.v18SetAnswer = (id,value) => { answers[id] = value; const label = $("#v18Timer"); };
  draw();
  const timer = setInterval(async () => {
    secondsLeft = Math.max(0, Math.floor((endAt - Date.now()) / 1000));
    const timerEl = $("#v18Timer");
    if (timerEl) timerEl.textContent = `${Math.floor(secondsLeft/60)}:${String(secondsLeft%60).padStart(2,"0")}`;
    if (secondsLeft <= 0) { clearInterval(timer); await v18SubmitAttempt(attempt.attempt_id, true, answers); }
  }, 1000);
  window.v18SubmitAttempt = async (attemptId, automatic = false, suppliedAnswers = answers) => {
    if (!automatic && !confirm("Submit your answers now? You cannot edit them afterwards.")) return;
    clearInterval(timer);
    const { data, error } = await supabaseClient.rpc("sa_submit_assessment", { p_attempt_id: attemptId, p_answers: suppliedAnswers });
    if (error) { showToast(`Submission failed: ${error.message}`); return; }
    const result = data?.[0] || data;
    $("#content").innerHTML = `<div class="panel v18-result"><div class="eyebrow">ASSESSMENT SUBMITTED</div><h1>Result</h1><div class="v18-score">${Number(result.score_percent).toFixed(0)}%</div><p>${result.correct_count} correct out of ${result.question_count}</p><p>${automatic ? "Time expired. Your saved answers were submitted." : "Your answers have been submitted successfully."}</p><button class="primary-btn" onclick="renderV18ExamCenter()">Back to Exam Center</button></div>`;
  };
}
window.v18RenderAttempt = v18RenderAttempt;



/* =========================================================
   V20.4 LIVE CLASS — AUTHORIZED LIVEKIT RUNTIME
   Uses the existing Cloudflare Worker and authenticated Supabase session.
========================================================= */
const SA_LIVE_DATA_TOPIC = "smart-academy-live-v204";
let saLiveClassContext = null;
let saLiveConnectionPromise = null;

async function saGetLiveCredentials(liveClassId) {
  if (!state.user?.id) throw new Error("You must be logged in.");
  const { data, error } = await supabaseClient.auth.getSession();
  const accessToken = data?.session?.access_token;
  if (error || !accessToken) throw new Error("Your login session has expired. Sign in again.");

  const response = await fetch(
    `${LIVEKIT_TOKEN_URL}?live_class_id=${encodeURIComponent(liveClassId)}`,
    { method: "GET", headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" }
  );
  let result;
  try { result = await response.json(); }
  catch { throw new Error(`LiveKit token service returned an invalid response (${response.status}).`); }

  if (!response.ok || result?.success === false || !result?.token) {
    throw new Error(result?.error || result?.message || `Unable to obtain LiveKit token (${response.status}).`);
  }
  if (!result.room || typeof result.room !== "string") {
    throw new Error("The Worker did not return the authorized LiveKit room name.");
  }
  if (result.role && result.role !== state.role) {
    throw new Error("Your account role does not match the role authorized by the LiveKit Worker.");
  }
  return result;
}

function saLiveStatus(connected, stateText) {
  window.dispatchEvent(new CustomEvent("sa-live-status", {
    detail: { connected, state: stateText }
  }));
}

function saSafeParticipantId(value) {
  return String(value || "participant").replace(/[^a-zA-Z0-9_-]/g, "_");
}

function saRemoveTrackElements(track) {
  try {
    const elements = track.detach();
    (Array.isArray(elements) ? elements : [elements]).filter(Boolean).forEach(el => el.remove());
  } catch (error) {
    console.warn("LiveKit track detach:", error);
  }
}

function saAttachLiveTrack(track, participant, local = false) {
  if (!track || !participant) return;
  const legacyGrid = document.getElementById("liveVideoGrid");
  const v19Area = document.getElementById("v19VideoArea");
  let grid = legacyGrid;

  if (!grid && v19Area) {
    grid = document.getElementById("saV19LiveTrackGrid");
    if (!grid) {
      grid = document.createElement("div");
      grid.id = "saV19LiveTrackGrid";
      Object.assign(grid.style, {
        position: "absolute", inset: "0", zIndex: "2", display: "grid",
        gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))",
        gridAutoRows: "minmax(120px,1fr)", gap: "10px", padding: "10px",
        boxSizing: "border-box", overflow: "auto"
      });
      v19Area.appendChild(grid);
    }
    const placeholder = v19Area.querySelector(".v19-video-grid");
    if (placeholder) placeholder.style.display = "none";
  }
  if (!grid) return;

  const key = `sa-live-${saSafeParticipantId(participant.identity)}-${saSafeParticipantId(track.sid || track.mediaStreamTrack?.id)}`;
  if (document.getElementById(key)) return;
  let element;
  try { element = track.attach(); } catch (error) {
    console.warn("Could not attach LiveKit track:", error); return;
  }
  if (!element) return;
  element.id = key;
  element.autoplay = true;
  element.playsInline = true;

  if (track.kind === "audio") {
    element.muted = false;
    element.style.display = "none";
    document.body.appendChild(element);
  } else {
    element.muted = !!local;
    Object.assign(element.style, {
      width: "100%", height: "100%", minHeight: "0", objectFit: "contain",
      background: "#050505", borderRadius: "12px"
    });
    grid.appendChild(element);
  }
  const play = element.play?.();
  if (play?.catch) play.catch(() => {});
}

function saDecodeLiveData(payload) {
  try {
    const bytes = payload instanceof Uint8Array ? payload : new Uint8Array(payload);
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch { return null; }
}

function saBindLiveRoomEvents(room) {
  const E = LivekitClient.RoomEvent;
  room.on(E.TrackSubscribed, (track, publication, participant) => {
    saAttachLiveTrack(track, participant, false);
    window.dispatchEvent(new CustomEvent("sa-live-participant", {
      detail: { type: "connected-track", identity: participant.identity }
    }));
  });
  if (E.LocalTrackPublished) room.on(E.LocalTrackPublished, (publication, participant) => {
    if (publication.track) saAttachLiveTrack(publication.track, participant || room.localParticipant, true);
  });
  if (E.LocalTrackUnpublished) room.on(E.LocalTrackUnpublished, publication => {
    if (publication.track) saRemoveTrackElements(publication.track);
  });
  room.on(E.TrackUnsubscribed, track => saRemoveTrackElements(track));
  room.on(E.ParticipantConnected, participant => {
    window.dispatchEvent(new CustomEvent("sa-live-participant", {
      detail: { type: "connected", identity: participant.identity }
    }));
  });
  room.on(E.ParticipantDisconnected, participant => {
    document.querySelectorAll(`[id^="sa-live-${saSafeParticipantId(participant.identity)}-"]`).forEach(el => el.remove());
    window.dispatchEvent(new CustomEvent("sa-live-participant", {
      detail: { type: "disconnected", identity: participant.identity }
    }));
  });
  if (E.DataReceived) room.on(E.DataReceived, (payload, participant, kind, topic) => {
    if (topic && topic !== SA_LIVE_DATA_TOPIC) return;
    const message = saDecodeLiveData(payload);
    if (message && typeof message.type === "string") {
      window.dispatchEvent(new CustomEvent("sa-live-data", {
        detail: { message, identity: participant?.identity || "participant" }
      }));
    }
  });
  if (E.Reconnecting) room.on(E.Reconnecting, () => saLiveStatus(false, "Reconnecting…"));
  if (E.Reconnected) room.on(E.Reconnected, () => {
    saLiveStatus(true, "Connected");
    saAttachExistingLiveTracks(room);
  });
  room.on(E.Disconnected, () => {
    if (liveRoom === room) {
      liveRoom = null;
      saLiveClassContext = null;
    }
    saLiveStatus(false, "Disconnected");
  });
}

function saAttachExistingLiveTracks(room) {
  room.remoteParticipants.forEach(participant => {
    participant.trackPublications.forEach(publication => {
      if (publication.isSubscribed && publication.track) {
        saAttachLiveTrack(publication.track, participant, false);
      }
    });
  });
  room.localParticipant.trackPublications.forEach(publication => {
    if (publication.track && publication.kind === LivekitClient.Track.Kind.Video) {
      saAttachLiveTrack(publication.track, room.localParticipant, true);
    }
  });
}

async function saConnectLiveClass(liveClassId) {
  if (typeof LivekitClient === "undefined") throw new Error("LiveKit SDK is not loaded.");
  if (saLiveConnectionPromise) return saLiveConnectionPromise;
  if (liveRoom?.state === "connected" && saLiveClassContext?.id === liveClassId) {
    return saLiveClassContext.credentials;
  }
  if (liveRoom) {
    try { await liveRoom.disconnect(); } catch (error) { console.warn(error); }
    liveRoom = null;
  }

  saLiveConnectionPromise = (async () => {
    const credentials = await saGetLiveCredentials(liveClassId);
    const room = new LivekitClient.Room({ adaptiveStream: true, dynacast: true });
    liveRoom = room;
    saBindLiveRoomEvents(room);
    try {
      // The room value returned by the Worker is authoritative. Never synthesize a room name.
      await room.connect(LIVEKIT_URL, credentials.token);
      if (room.name && room.name !== credentials.room) {
        throw new Error("LiveKit connected to a room that does not match the Worker authorization response.");
      }
      saLiveClassContext = { id: liveClassId, credentials };
      saLiveStatus(true, "Connected");
      try {
        await room.localParticipant.enableCameraAndMicrophone();
      } catch (mediaError) {
        console.warn("Camera/microphone permission unavailable:", mediaError);
        showToast("Connected. Camera or microphone permission was not granted.");
      }
      saAttachExistingLiveTracks(room);
      return credentials;
    } catch (error) {
      try { await room.disconnect(); } catch (_) {}
      if (liveRoom === room) liveRoom = null;
      saLiveClassContext = null;
      throw error;
    }
  })();

  try { return await saLiveConnectionPromise; }
  finally { saLiveConnectionPromise = null; }
}

window.saSendLiveData = async function(message) {
  if (!liveRoom || liveRoom.state !== "connected") throw new Error("Connect to a live class first.");
  const payload = {
    ...message,
    senderName: getDisplayName(),
    sentAt: new Date().toISOString()
  };
  await liveRoom.localParticipant.publishData(
    new TextEncoder().encode(JSON.stringify(payload)),
    { reliable: true, topic: SA_LIVE_DATA_TOPIC }
  );
  return payload;
};

window.saToggleLiveCamera = async function() {
  if (!liveRoom) throw new Error("You are not connected to a live class.");
  const enabled = !liveRoom.localParticipant.isCameraEnabled;
  await liveRoom.localParticipant.setCameraEnabled(enabled);
  return enabled;
};

window.saToggleLiveMicrophone = async function() {
  if (!liveRoom) throw new Error("You are not connected to a live class.");
  const enabled = !liveRoom.localParticipant.isMicrophoneEnabled;
  await liveRoom.localParticipant.setMicrophoneEnabled(enabled);
  return enabled;
};

window.saToggleLiveScreenShare = async function() {
  if (!liveRoom) throw new Error("You are not connected to a live class.");
  if (state.role !== "teacher") throw new Error("Only the teacher can share their screen.");
  const sharing = Array.from(liveRoom.localParticipant.trackPublications.values())
    .some(publication => publication.source === LivekitClient.Track.Source.ScreenShare);
  await liveRoom.localParticipant.setScreenShareEnabled(!sharing);
  return !sharing;
};

// Keep legacy API names working; all routes share the same LiveKit room.
async function getLiveKitToken(roomName, liveClassId) {
  return saGetLiveCredentials(liveClassId);
}

async function startLiveClass(classId) {
  let liveRecord = null;
  try {
    if (state.role !== "teacher") throw new Error("Only teacher accounts can start a live class.");
    if (!state.user?.id) throw new Error("You must be logged in.");
    const title = document.getElementById("liveTitleInput")?.value?.trim();
    if (!title) throw new Error("Please enter a live title.");

    const { data: ownedClass, error: classError } = await supabaseClient
      .from("classes").select("id,title,teacher_id")
      .eq("id", classId).eq("teacher_id", state.user.id).maybeSingle();
    if (classError) throw classError;
    if (!ownedClass) throw new Error("This class does not belong to your teacher account.");

    const { data, error: insertError } = await supabaseClient
      .from("live_classes")
      .insert({ class_id: classId, teacher_id: state.user.id, status: "live" })
      .select("id,class_id,teacher_id,status")
      .single();
    if (insertError) throw insertError;
    liveRecord = data;

    const credentials = await saConnectLiveClass(liveRecord.id);
    if (livePreviewStream) {
      livePreviewStream.getTracks().forEach(track => track.stop());
      livePreviewStream = null;
    }
    closeModal();
    if (state.page === "live-classroom" && document.getElementById("v19VideoArea")) {
      window.dispatchEvent(new CustomEvent("sa-live-started", {
        detail: { liveClass: liveRecord, title, room: credentials.room }
      }));
    } else {
      openTeacherLiveRoom({ ...liveRecord, title }, credentials.room);
      saAttachExistingLiveTracks(liveRoom);
    }
    showToast("Live class connected.");
    return liveRecord;
  } catch (error) {
    console.error("Start live class:", error);
    if (liveRecord?.id && state.user?.id) {
      const { error: statusError } = await supabaseClient.from("live_classes")
        .update({ status: "ended" })
        .eq("id", liveRecord.id).eq("teacher_id", state.user.id);
      if (statusError) console.error("Could not mark failed session ended:", statusError);
    }
    alert(error.message || "Unable to start live class.");
    return null;
  }
}

async function loadActiveLiveClasses() {
  if (!state.user?.id) return [];
  const enrolledClasses = await loadStudentClasses();
  const classIds = [...new Set((enrolledClasses || []).map(item => item.id).filter(Boolean))];
  if (!classIds.length) return [];

  const { data, error } = await supabaseClient
    .from("live_classes")
    .select("id,class_id,teacher_id,status")
    .in("class_id", classIds)
    .eq("status", "live")
    .order("id", { ascending: false });
  if (error) throw error;
  const rows = data || [];
  const titleById = new Map(enrolledClasses.map(item => [item.id, item.title]));
  return rows.map(row => ({ ...row, title: titleById.get(row.class_id) || "Live Class" }));
}

async function joinLiveClass(liveClassId) {
  try {
    if (state.role !== "student") throw new Error("Only student accounts can join as students.");
    const { data: liveClass, error } = await supabaseClient
      .from("live_classes").select("id,class_id,teacher_id,status")
      .eq("id", liveClassId).eq("status", "live").maybeSingle();
    if (error) throw error;
    if (!liveClass) throw new Error("This live class is no longer active.");

    const { data: classInfo, error: classError } = await supabaseClient
      .from("classes").select("id,title").eq("id", liveClass.class_id).maybeSingle();
    if (classError) throw classError;

    const credentials = await saConnectLiveClass(liveClass.id);
    closeModal();
    if (state.page === "live-classroom" && document.getElementById("v19VideoArea")) {
      window.dispatchEvent(new CustomEvent("sa-live-joined", {
        detail: { liveClass, title: classInfo?.title || "Live Class", room: credentials.room }
      }));
    } else {
      openStudentLiveRoom({
        ...liveClass, title: classInfo?.title || "Live Class",
        classes: { title: classInfo?.title || "Live Class" }
      });
      saAttachExistingLiveTracks(liveRoom);
    }
    showToast("Joined live class.");
    return liveClass;
  } catch (error) {
    console.error("Join live class:", error);
    alert(error.message || "Unable to join live class.");
    return null;
  }
}

async function leaveLiveClass(liveClassId) {
  const wasTeacher = state.role === "teacher";
  const room = liveRoom;
  try { if (room) await room.disconnect(); }
  catch (error) { console.warn("LiveKit disconnect:", error); }

  liveRoom = null;
  saLiveClassContext = null;
  saLiveConnectionPromise = null;
  if (livePreviewStream) {
    livePreviewStream.getTracks().forEach(track => track.stop());
    livePreviewStream = null;
  }

  if (wasTeacher && liveClassId) {
    const { error } = await supabaseClient.from("live_classes")
      .update({ status: "ended" })
      .eq("id", liveClassId).eq("teacher_id", state.user.id);
    if (error) {
      console.error("Could not mark live class as ended:", error);
      showToast(`Disconnected, but class status update failed: ${error.message}`);
    }
  }
  document.querySelectorAll('[id^="sa-live-"]').forEach(el => el.remove());
  document.getElementById("saV19LiveTrackGrid")?.remove();
  const placeholder = document.querySelector("#v19VideoArea .v19-video-grid");
  if (placeholder) placeholder.style.display = "";
  saLiveStatus(false, "Disconnected");
  closeModal();
  showToast(wasTeacher ? "Live class ended." : "You left the live class.");
}

window.getLiveKitToken = getLiveKitToken;
window.startLiveClass = startLiveClass;
window.loadActiveLiveClasses = loadActiveLiveClasses;
window.joinLiveClass = joinLiveClass;
window.leaveLiveClass = leaveLiveClass;
window.toggleScreenShare = window.saToggleLiveScreenShare;



async function showTeacherLiveClassPicker() {
  try {
    if (state.role !== "teacher") throw new Error("Only teacher accounts can start a live class.");
    const classes = await loadTeacherClasses();
    state.classes = classes || [];
    if (!state.classes.length) {
      showToast("No classes are assigned to this teacher account.");
      return;
    }
    openModal(`
      <div class="eyebrow">LIVE CLASS</div><h2>Select a class</h2>
      <p>Choose one of your classes to start a real-time session.</p>
      <div style="display:grid;gap:12px;margin-top:18px">
        ${state.classes.map(item => `
          <div class="class-card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
            <div><h3>${escapeHtml(item.title || "Class")}</h3></div>
            <button class="primary-btn" onclick="openStartLiveModal('${String(item.id).replace(/'/g, "\\'")}')">Start Live</button>
          </div>`).join("")}
      </div>`);
  } catch (error) {
    console.error("Load teacher classes:", error);
    alert(error.message || "Unable to load teacher classes.");
  }
}

async function showStudentLiveClasses() {
  try {
    if (state.role !== "student") throw new Error("Only student accounts can join as students.");
    const classes = await loadActiveLiveClasses();
    if (!classes.length) {
      showToast("No active live classes are available in your enrolled classes.");
      return;
    }
    openModal(`
      <div class="eyebrow">LIVE CLASSES</div><h2>Live Now</h2>
      <p>Join an active class using your enrolled student account.</p>
      <div style="display:grid;gap:14px;margin-top:20px">
        ${classes.map(item => `
          <div class="class-card" style="display:flex;align-items:center;justify-content:space-between;gap:15px;flex-wrap:wrap">
            <div><span class="badge" style="display:inline-block;margin-bottom:8px">LIVE NOW</span>
              <h3>${escapeHtml(item.title || "Live Class")}</h3>
            </div>
            <button class="primary-btn" onclick="joinLiveClass('${String(item.id).replace(/'/g, "\\'")}')">Join Live</button>
          </div>`).join("")}
      </div>`);
  } catch (error) {
    console.error("Load student live classes:", error);
    alert(error.message || "Unable to load active live classes.");
  }
}


window.saAttachExistingLiveTracks = saAttachExistingLiveTracks;

window.saLiveRoom = () => liveRoom;
window.saLiveContext = () => saLiveClassContext;
window.saLiveConnected = () => !!liveRoom && liveRoom.state === "connected";
