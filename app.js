/* ============================================================
   ArusDuit — Main Application
   ============================================================ */

// Auth guard.
const storageKey = "arusduit-state-v1";
const db = window.ArusDuitDB || null;
const usingSupabase = !!(db && db.isSupabaseActive);
let activeStorageKey = storageKey;
let activeUser = null;

async function ensureAuthenticated() {
  if (usingSupabase) {
    const user = await db.getUser();
    if (!user) {
      window.location.href = "signin.html";
      return null;
    }
    return user;
  }

  try {
    const session = JSON.parse(localStorage.getItem("arusduit-auth"));
    if (session && session.expires_at > Date.now()) return session.user;

    window.location.href = "signin.html";
    return null;
  } catch {
    window.location.href = "signin.html";
    return null;
  }
}

const defaultState = {
  profile: {
    name: "Nadia",
    email: "nadia@arusduit.app",
  },
  categories: [
    { id: "cat-gaji", name: "Gaji Bersih", type: "income", color: "#0070d1" },
    { id: "cat-bonus", name: "Bonus", type: "income", color: "#00b894" },
    { id: "cat-freelance", name: "Freelance", type: "income", color: "#36a3ff" },
    { id: "cat-kuliah", name: "Biaya Kuliah", type: "expense", color: "#d53b00" },
    { id: "cat-hiburan", name: "Hiburan", type: "expense", color: "#8b5cf6" },
    { id: "cat-cicilan", name: "Cicilan HP", type: "expense", color: "#c81b3a" },
    { id: "cat-internet", name: "Internet", type: "expense", color: "#f5a623" },
    { id: "cat-makan", name: "Makan & Minum", type: "expense", color: "#00b894" },
    { id: "cat-ewallet", name: "E-wallet", type: "expense", color: "#004d8d" },
    { id: "cat-tabungan", name: "Tabungan", type: "expense", color: "#0f766e" },
  ],
  transactions: [
    {
      id: "trx-1",
      date: "2026-05-01",
      type: "income",
      categoryId: "cat-gaji",
      description: "Gaji Bersih",
      amount: 5500704,
      method: "Transfer",
      note: "Pemasukan utama",
    },
    {
      id: "trx-2",
      date: "2026-05-02",
      type: "expense",
      categoryId: "cat-kuliah",
      description: "Biaya Kuliah",
      amount: 600000,
      method: "Transfer",
      note: "",
    },
    {
      id: "trx-3",
      date: "2026-05-03",
      type: "expense",
      categoryId: "cat-hiburan",
      description: "Youtube Music",
      amount: 30525,
      method: "E-wallet",
      note: "Langganan bulanan",
    },
    {
      id: "trx-4",
      date: "2026-05-06",
      type: "expense",
      categoryId: "cat-ewallet",
      description: "Flazz",
      amount: 130000,
      method: "E-wallet",
      note: "Top up transportasi",
    },
    {
      id: "trx-5",
      date: "2026-05-10",
      type: "expense",
      categoryId: "cat-cicilan",
      description: "Cicilan HP",
      amount: 699000,
      method: "Transfer",
      note: "",
    },
    {
      id: "trx-6",
      date: "2026-05-12",
      type: "expense",
      categoryId: "cat-internet",
      description: "Internet rumah",
      amount: 259740,
      method: "Transfer",
      note: "",
    },
    {
      id: "trx-7",
      date: "2026-05-15",
      type: "income",
      categoryId: "cat-freelance",
      description: "Proyek freelance",
      amount: 850000,
      method: "Transfer",
      note: "",
    },
    {
      id: "trx-8",
      date: "2026-05-18",
      type: "expense",
      categoryId: "cat-makan",
      description: "Jajan ngopi makan",
      amount: 350000,
      method: "Cash",
      note: "",
    },
    {
      id: "trx-9",
      date: "2026-05-20",
      type: "expense",
      categoryId: "cat-tabungan",
      description: "Tabungan emas",
      amount: 500000,
      method: "Transfer",
      note: "",
    },
  ],
  budgets: [
    { categoryId: "cat-makan", amount: 500000 },
    { categoryId: "cat-internet", amount: 260000 },
    { categoryId: "cat-hiburan", amount: 150000 },
    { categoryId: "cat-cicilan", amount: 700000 },
    { categoryId: "cat-kuliah", amount: 600000 },
  ],
};

function profileFromUser(user) {
  if (!user || user === true) return { name: "User", email: "" };
  return {
    name:
      user.full_name ||
      user.user_metadata?.full_name ||
      user.email?.split("@")[0] ||
      "User",
    email: user.email || "",
  };
}

function emptyState(user) {
  return {
    profile: profileFromUser(user),
    categories: [],
    transactions: [],
    budgets: [],
  };
}

function isDemoUser(user) {
  return user?.id === "demo-user" || user?.email === "demo@arusduit.app";
}

function storageKeyForUser(user) {
  if (!user || isDemoUser(user)) return storageKey;
  return `${storageKey}:${user.id || user.email}`;
}

let state = emptyState();
let activeTypeFilter = "all";
let chartResizeTimer;
let pendingDeleteId = null;

const els = {
  monthFilter: document.querySelector("#monthFilter"),
  heroIncome: document.querySelector("#heroIncome"),
  heroExpense: document.querySelector("#heroExpense"),
  heroBalance: document.querySelector("#heroBalance"),
  heroCount: document.querySelector("#heroCount"),
  reportIncome: document.querySelector("#reportIncome"),
  reportExpense: document.querySelector("#reportExpense"),
  reportBalance: document.querySelector("#reportBalance"),
  expenseRatio: document.querySelector("#expenseRatio"),
  flowChart: document.querySelector("#flowChart"),
  transactionForm: document.querySelector("#transactionForm"),
  transactionFormTitle: document.querySelector("#transactionFormTitle"),
  transactionMessage: document.querySelector("#transactionMessage"),
  transactionRows: document.querySelector("#transactionRows"),
  transactionDate: document.querySelector("#transactionDate"),
  transactionType: document.querySelector("#transactionType"),
  transactionCategory: document.querySelector("#transactionCategory"),
  transactionAmount: document.querySelector("#transactionAmount"),
  transactionDescription: document.querySelector("#transactionDescription"),
  paymentMethod: document.querySelector("#paymentMethod"),
  transactionNote: document.querySelector("#transactionNote"),
  editId: document.querySelector("#editId"),
  cancelEdit: document.querySelector("#cancelEdit"),
  categoryFilter: document.querySelector("#categoryFilter"),
  searchFilter: document.querySelector("#searchFilter"),
  categoryForm: document.querySelector("#categoryForm"),
  categoryName: document.querySelector("#categoryName"),
  categoryType: document.querySelector("#categoryType"),
  categoryColor: document.querySelector("#categoryColor"),
  categoryList: document.querySelector("#categoryList"),
  budgetForm: document.querySelector("#budgetForm"),
  budgetCategory: document.querySelector("#budgetCategory"),
  budgetAmount: document.querySelector("#budgetAmount"),
  budgetRows: document.querySelector("#budgetRows"),
  breakdownList: document.querySelector("#breakdownList"),
  exportCsv: document.querySelector("#exportCsv"),
  printReport: document.querySelector("#printReport"),
  resetDemo: document.querySelector("#resetDemo"),
};

// ---- Toast Notifications ----

function showToast(message, type = "info", duration = 3000) {
  const container = document.getElementById("toastContainer");
  if (!container) return;
  const iconPaths = {
    success: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4 12 14.01l-3-3"/>',
    error: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  };
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${iconPaths[type] || iconPaths.info}</svg><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("toast-out");
    toast.addEventListener("animationend", () => toast.remove());
  }, duration);
}

// ---- User Menu ----

async function initUserMenu() {
  const toggle = document.getElementById("userMenuToggle");
  const dropdown = document.getElementById("userDropdown");
  const logoutBtn = document.getElementById("logoutButton");
  if (!toggle || !dropdown) return;

  // Load user info
  try {
    let profile = null;
    if (usingSupabase) {
      profile = state.profile;
    } else {
      const session = JSON.parse(localStorage.getItem("arusduit-auth"));
      if (session && session.user) {
        profile = {
          name: session.user.full_name || "User",
          email: session.user.email || "",
        };
      }
    }

    if (profile) {
      const name = profile.name || profile.full_name || "User";
      const email = profile.email || "";
      const avatar = document.getElementById("userAvatar");
      const displayName = document.getElementById("userDisplayName");
      const dName = document.getElementById("dropdownName");
      const dEmail = document.getElementById("dropdownEmail");
      if (avatar) avatar.textContent = name.charAt(0).toUpperCase();
      if (displayName) displayName.textContent = name.split(" ")[0];
      if (dName) dName.textContent = name;
      if (dEmail) dEmail.textContent = email;
    }
  } catch { /* use defaults */ }

  toggle.addEventListener("click", (e) => {
    e.stopPropagation();
    dropdown.classList.toggle("is-open");
  });

  document.addEventListener("click", () => {
    dropdown.classList.remove("is-open");
  });

  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      if (usingSupabase) {
        await db.signOut();
        return;
      }
      localStorage.removeItem("arusduit-auth");
      window.location.href = "signin.html";
    });
  }
}

// ---- Delete Modal ----

function showDeleteModal(description, id) {
  pendingDeleteId = id;
  const modal = document.getElementById("deleteModal");
  const msg = document.getElementById("deleteModalMessage");
  if (msg) msg.textContent = `Yakin ingin menghapus transaksi "${description}"?`;
  if (modal) modal.classList.add("is-open");
}

function hideDeleteModal() {
  pendingDeleteId = null;
  const modal = document.getElementById("deleteModal");
  if (modal) modal.classList.remove("is-open");
}

// ---- Scroll Spy ----

function initScrollSpy() {
  const sections = document.querySelectorAll(".chapter[id]");
  const navLinks = document.querySelectorAll(".nav-link[data-target]");
  if (!sections.length || !navLinks.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        navLinks.forEach((link) => {
          link.classList.toggle("is-active", link.dataset.target === "#" + id);
        });
      }
    });
  }, { rootMargin: "-20% 0px -70% 0px" });

  sections.forEach((section) => observer.observe(section));
}

function loadState(user) {
  if (usingSupabase) return emptyState(user);

  activeStorageKey = storageKeyForUser(user);
  const saved = localStorage.getItem(activeStorageKey);
  if (!saved) {
    return isDemoUser(user) ? structuredClone(defaultState) : emptyState(user);
  }

  try {
    return JSON.parse(saved);
  } catch {
    return isDemoUser(user) ? structuredClone(defaultState) : emptyState(user);
  }
}

function saveState() {
  if (usingSupabase) return;
  localStorage.setItem(activeStorageKey, JSON.stringify(state));
}

async function loadSupabaseState(user) {
  if (!usingSupabase) return;

  const currentUser = user || await db.getUser();
  if (!currentUser) return;

  const [profile, categories, transactions, budgets] = await Promise.all([
    db.getProfile(),
    db.getCategories(),
    db.getTransactions(),
    db.getBudgets(),
  ]);

  state = {
    profile: profileFromUser({
      ...currentUser,
      full_name: profile?.full_name,
    }),
    categories: categories || [],
    transactions: transactions || [],
    budgets: budgets || [],
  };
}

function rupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function formatDate(dateString) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${dateString}T00:00:00`));
}

function monthKey(dateString) {
  return dateString.slice(0, 7);
}

function latestMonth() {
  const months = state.transactions.map((item) => monthKey(item.date)).sort();
  return months.at(-1) || new Date().toISOString().slice(0, 7);
}

function parseMoney(value) {
  const normalized = String(value).replace(/[^\d]/g, "");
  return Number(normalized || 0);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return entities[char];
  });
}

function dateForMonth(month) {
  const [year, monthIndex] = month.split("-").map(Number);
  const lastDay = new Date(year, monthIndex, 0).getDate();
  const day = Math.min(new Date().getDate(), lastDay);
  return `${month}-${String(day).padStart(2, "0")}`;
}

function makeId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getCategory(id) {
  return state.categories.find((category) => category.id === id);
}

function selectedMonthTransactions() {
  const month = els.monthFilter.value;
  return state.transactions
    .filter((item) => monthKey(item.date) === month)
    .sort((a, b) => new Date(a.date) - new Date(b.date));
}

function summarize(transactions) {
  const income = transactions
    .filter((item) => item.type === "income")
    .reduce((total, item) => total + item.amount, 0);
  const expense = transactions
    .filter((item) => item.type === "expense")
    .reduce((total, item) => total + item.amount, 0);

  return {
    income,
    expense,
    balance: income - expense,
    count: transactions.length,
    ratio: income > 0 ? Math.round((expense / income) * 100) : 0,
  };
}

function setDefaultDates() {
  const month = latestMonth();
  els.monthFilter.value = month;
  els.transactionDate.value = dateForMonth(month);
}

function renderAll() {
  renderCategoryOptions();
  renderSummary();
  renderTransactions();
  renderCategories();
  renderBudgets();
  renderBreakdown();
  drawChart();
}

function renderSummary() {
  const summary = summarize(selectedMonthTransactions());

  els.heroIncome.textContent = rupiah(summary.income);
  els.heroExpense.textContent = rupiah(summary.expense);
  els.heroBalance.textContent = rupiah(summary.balance);
  els.heroCount.textContent = String(summary.count);
  els.reportIncome.textContent = rupiah(summary.income);
  els.reportExpense.textContent = rupiah(summary.expense);
  els.reportBalance.textContent = rupiah(summary.balance);
  els.expenseRatio.textContent = `${summary.ratio}%`;
}

function renderCategoryOptions() {
  const currentTransactionCategory = els.transactionCategory.value;
  const currentBudgetCategory = els.budgetCategory.value;
  const currentCategoryFilter = els.categoryFilter.value;
  const currentType = els.transactionType.value;

  const transactionCategories = state.categories.filter((category) => category.type === currentType);
  els.transactionCategory.innerHTML = transactionCategories
    .map((category) => `<option value="${category.id}">${escapeHtml(category.name)}</option>`)
    .join("");

  if (transactionCategories.some((category) => category.id === currentTransactionCategory)) {
    els.transactionCategory.value = currentTransactionCategory;
  }

  const expenseCategories = state.categories.filter((category) => category.type === "expense");
  els.budgetCategory.innerHTML = expenseCategories
    .map((category) => `<option value="${category.id}">${escapeHtml(category.name)}</option>`)
    .join("");

  if (expenseCategories.some((category) => category.id === currentBudgetCategory)) {
    els.budgetCategory.value = currentBudgetCategory;
  }

  els.categoryFilter.innerHTML = [
    `<option value="all">Semua kategori</option>`,
    ...state.categories.map((category) => `<option value="${category.id}">${escapeHtml(category.name)}</option>`),
  ].join("");

  if (currentCategoryFilter && state.categories.some((category) => category.id === currentCategoryFilter)) {
    els.categoryFilter.value = currentCategoryFilter;
  }
}

function transactionsWithRunningBalance(transactions) {
  let balance = 0;
  return transactions.map((item) => {
    balance += item.type === "income" ? item.amount : -item.amount;
    return { ...item, runningBalance: balance };
  });
}

function filteredTransactions() {
  const query = els.searchFilter.value.trim().toLowerCase();
  const categoryFilter = els.categoryFilter.value;

  return transactionsWithRunningBalance(selectedMonthTransactions()).filter((item) => {
    const category = getCategory(item.categoryId);
    const categoryName = category?.name.toLowerCase() || "";
    const matchesType = activeTypeFilter === "all" || item.type === activeTypeFilter;
    const matchesCategory = categoryFilter === "all" || item.categoryId === categoryFilter;
    const matchesQuery =
      !query ||
      item.description.toLowerCase().includes(query) ||
      categoryName.includes(query) ||
      item.method.toLowerCase().includes(query);

    return matchesType && matchesCategory && matchesQuery;
  });
}

function renderTransactions() {
  const rows = filteredTransactions().sort((a, b) => new Date(b.date) - new Date(a.date));

  if (!rows.length) {
    els.transactionRows.innerHTML = `
      <tr>
        <td colspan="7">
          <div class="empty-state">Belum ada transaksi sesuai filter.</div>
        </td>
      </tr>
    `;
    return;
  }

  els.transactionRows.innerHTML = rows
    .map((item) => {
      const category = getCategory(item.categoryId);
      const categoryName = escapeHtml(category?.name || "Tanpa kategori");
      const description = escapeHtml(item.description);
      const signedAmount = item.type === "income" ? item.amount : -item.amount;
      const typeLabel = item.type === "income" ? "Masuk" : "Keluar";
      const typeClass = item.type === "income" ? "type-income" : "type-expense";
      const amountClass = item.type === "income" ? "amount-income" : "amount-expense";

      return `
        <tr>
          <td>${formatDate(item.date)}</td>
          <td>${categoryName}</td>
          <td>${description}</td>
          <td><span class="type-badge ${typeClass}">${typeLabel}</span></td>
          <td class="${amountClass}">${rupiah(signedAmount)}</td>
          <td>${rupiah(item.runningBalance)}</td>
          <td class="table-actions">
            <div class="row-actions">
              <button class="icon-button icon-button-light" type="button" data-edit="${item.id}" aria-label="Edit transaksi ${description}" title="Edit">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
              </button>
              <button class="icon-button icon-button-light" type="button" data-delete="${item.id}" aria-label="Hapus transaksi ${description}" title="Hapus">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 6h18" />
                  <path d="M8 6V4h8v2" />
                  <path d="M19 6l-1 14H6L5 6" />
                </svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

function renderCategories() {
  els.categoryList.innerHTML = state.categories
    .map(
      (category) => `
        <div class="category-chip">
          <span class="category-dot" style="background:${category.color}"></span>
          <div>
            <strong>${escapeHtml(category.name)}</strong>
            <small>${category.type === "income" ? "Pemasukan" : "Pengeluaran"}</small>
          </div>
        </div>
      `,
    )
    .join("");
}

function renderBudgets() {
  const expenses = selectedMonthTransactions().filter((item) => item.type === "expense");
  const expenseCategories = state.categories.filter((category) => category.type === "expense");

  const rows = expenseCategories.map((category) => {
    const categoryName = escapeHtml(category.name);
    const budget = state.budgets.find((item) => item.categoryId === category.id)?.amount || 0;
    const spent = expenses
      .filter((item) => item.categoryId === category.id)
      .reduce((total, item) => total + item.amount, 0);
    const percent = budget > 0 ? Math.min(Math.round((spent / budget) * 100), 120) : 0;
    const remaining = budget - spent;
    const status =
      budget === 0 ? "Belum diatur" : spent > budget ? "Lewat batas" : percent >= 85 ? "Hampir habis" : "Aman";
    const statusClass =
      status === "Lewat batas" ? "status-over" : status === "Hampir habis" ? "status-warning" : "status-safe";
    const fillColor = status === "Lewat batas" ? "#c81b3a" : status === "Hampir habis" ? "#d53b00" : category.color;

    return `
      <article class="budget-item">
        <div class="budget-top">
          <div class="budget-title">
            <span class="category-dot" style="background:${category.color}"></span>
            <strong>${categoryName}</strong>
          </div>
          <span class="status-badge ${statusClass}">${status}</span>
        </div>
        <div class="progress-track" aria-label="Pemakaian budget ${categoryName}">
          <span class="progress-fill" style="width:${percent}%; background:${fillColor}"></span>
        </div>
        <div class="budget-bottom">
          <span class="budget-meta">Terpakai ${rupiah(spent)}</span>
          <span class="budget-meta">Sisa ${rupiah(Math.max(remaining, 0))}</span>
        </div>
      </article>
    `;
  });

  els.budgetRows.innerHTML = rows.join("");
}

function categoryBreakdown() {
  const expenses = selectedMonthTransactions().filter((item) => item.type === "expense");
  const totals = new Map();

  expenses.forEach((item) => {
    totals.set(item.categoryId, (totals.get(item.categoryId) || 0) + item.amount);
  });

  return Array.from(totals.entries())
    .map(([categoryId, total]) => ({
      category: getCategory(categoryId),
      total,
    }))
    .sort((a, b) => b.total - a.total);
}

function renderBreakdown() {
  const rows = categoryBreakdown();
  const total = rows.reduce((sum, item) => sum + item.total, 0);

  if (!rows.length) {
    els.breakdownList.innerHTML = `<div class="empty-state">Belum ada pengeluaran pada bulan ini.</div>`;
    return;
  }

  els.breakdownList.innerHTML = rows
    .map((item) => {
      const percent = total > 0 ? Math.round((item.total / total) * 100) : 0;
      const color = item.category?.color || "#0070d1";
      const categoryName = escapeHtml(item.category?.name || "Tanpa kategori");

      return `
        <div class="breakdown-row">
          <div class="breakdown-info">
            <strong>${categoryName}</strong>
            <span>${rupiah(item.total)} (${percent}%)</span>
          </div>
          <div class="breakdown-bar">
            <span class="breakdown-fill" style="width:${percent}%; background:${color}"></span>
          </div>
        </div>
      `;
    })
    .join("");
}

function drawChart() {
  const canvas = els.flowChart;
  const ctx = canvas.getContext("2d");
  const transactions = selectedMonthTransactions();
  const dayTotals = new Map();

  transactions.forEach((item) => {
    const day = Number(item.date.slice(-2));
    const current = dayTotals.get(day) || { income: 0, expense: 0 };
    current[item.type] += item.amount;
    dayTotals.set(day, current);
  });

  const points = Array.from(dayTotals.entries()).sort((a, b) => a[0] - b[0]);
  const width = canvas.width;
  const height = canvas.height;
  const padding = 44;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  const maxValue = Math.max(1, ...points.flatMap(([, value]) => [value.income, value.expense]));

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#181818";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(229,229,229,0.14)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i += 1) {
    const y = padding + (chartHeight / 4) * i;
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(width - padding, y);
    ctx.stroke();
  }

  if (!points.length) {
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.font = "24px Segoe UI, Arial";
    ctx.fillText("Belum ada data bulan ini", padding, height / 2);
    return;
  }

  points.forEach(([day, value], index) => {
    const slot = chartWidth / Math.max(points.length, 1);
    const x = padding + index * slot + slot / 2;
    const barWidth = Math.min(28, slot / 3);
    const incomeHeight = (value.income / maxValue) * chartHeight;
    const expenseHeight = (value.expense / maxValue) * chartHeight;

    ctx.fillStyle = "#00b894";
    ctx.fillRect(x - barWidth - 3, height - padding - incomeHeight, barWidth, incomeHeight);

    ctx.fillStyle = "#d53b00";
    ctx.fillRect(x + 3, height - padding - expenseHeight, barWidth, expenseHeight);

    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "13px Segoe UI, Arial";
    ctx.textAlign = "center";
    ctx.fillText(String(day), x, height - 16);
  });

  ctx.textAlign = "left";
  ctx.font = "14px Segoe UI, Arial";
  ctx.fillStyle = "#00b894";
  ctx.fillText("Pemasukan", padding, 24);
  ctx.fillStyle = "#d53b00";
  ctx.fillText("Pengeluaran", padding + 110, 24);
}

function resetTransactionForm() {
  els.editId.value = "";
  els.transactionFormTitle.textContent = "Tambah Transaksi";
  els.cancelEdit.classList.add("is-hidden");
  els.transactionForm.reset();
  els.transactionType.value = "income";
  els.transactionDate.value = dateForMonth(els.monthFilter.value);
  renderCategoryOptions();
  els.transactionMessage.textContent = "";
}

function fillEditForm(id) {
  const item = state.transactions.find((transaction) => transaction.id === id);
  if (!item) return;

  els.editId.value = item.id;
  els.transactionFormTitle.textContent = "Edit Transaksi";
  els.cancelEdit.classList.remove("is-hidden");
  els.transactionDate.value = item.date;
  els.transactionType.value = item.type;
  renderCategoryOptions();
  els.transactionCategory.value = item.categoryId;
  els.transactionAmount.value = rupiah(item.amount);
  els.transactionDescription.value = item.description;
  els.paymentMethod.value = item.method;
  els.transactionNote.value = item.note || "";
  els.transactionMessage.textContent = "";
  document.querySelector("#transaksi").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function handleTransactionSubmit(event) {
  event.preventDefault();

  const amount = parseMoney(els.transactionAmount.value);
  if (!amount || amount < 1) {
    els.transactionMessage.textContent = "Nominal harus lebih dari Rp 0.";
    return;
  }

  const payload = {
    id: els.editId.value || makeId("trx"),
    date: els.transactionDate.value,
    type: els.transactionType.value,
    categoryId: els.transactionCategory.value,
    description: els.transactionDescription.value.trim(),
    amount,
    method: els.paymentMethod.value,
    note: els.transactionNote.value.trim(),
  };

  if (!payload.date || !payload.categoryId || !payload.description) {
    els.transactionMessage.textContent = "Tanggal, kategori, dan deskripsi wajib diisi.";
    return;
  }

  const isEdit = !!els.editId.value;
  if (usingSupabase) {
    try {
      if (isEdit) {
        await db.updateTransaction(payload.id, payload);
      } else {
        await db.addTransaction(payload);
      }
      await loadSupabaseState();
    } catch (error) {
      els.transactionMessage.textContent = error.message || "Gagal menyimpan transaksi.";
      showToast("Gagal menyimpan transaksi.", "error");
      return;
    }
  } else {
    if (isEdit) {
      state.transactions = state.transactions.map((item) => (item.id === payload.id ? payload : item));
    } else {
      state.transactions.push(payload);
    }
    saveState();
  }

  els.monthFilter.value = monthKey(payload.date);
  resetTransactionForm();
  renderAll();
  showToast(isEdit ? "Transaksi berhasil diperbarui." : "Transaksi berhasil disimpan.", "success");
}

async function handleCategorySubmit(event) {
  event.preventDefault();
  const name = els.categoryName.value.trim();
  if (!name) return;

  const payload = {
    id: makeId("cat"),
    name,
    type: els.categoryType.value,
    color: els.categoryColor.value,
  };

  if (usingSupabase) {
    try {
      await db.addCategory(payload);
      await loadSupabaseState();
    } catch (error) {
      showToast(error.message || "Gagal menambahkan kategori.", "error");
      return;
    }
  } else {
    state.categories.push(payload);
    saveState();
  }

  els.categoryForm.reset();
  els.categoryColor.value = "#00b894";
  renderAll();
  showToast("Kategori berhasil ditambahkan.", "success");
}

async function handleBudgetSubmit(event) {
  event.preventDefault();
  const amount = parseMoney(els.budgetAmount.value);
  const categoryId = els.budgetCategory.value;

  if (!categoryId || amount < 1) return;

  if (usingSupabase) {
    try {
      await db.setBudget(categoryId, amount);
      await loadSupabaseState();
    } catch (error) {
      showToast(error.message || "Gagal menyimpan budget.", "error");
      return;
    }
  } else {
    const existing = state.budgets.find((item) => item.categoryId === categoryId);
    if (existing) {
      existing.amount = amount;
    } else {
      state.budgets.push({ categoryId, amount });
    }
    saveState();
  }

  els.budgetAmount.value = "";
  renderAll();
  showToast("Budget berhasil disimpan.", "success");
}

function exportCsv() {
  const month = els.monthFilter.value;
  const rows = selectedMonthTransactions().map((item) => {
    const category = getCategory(item.categoryId)?.name || "";
    return [
      item.date,
      item.type === "income" ? "Pemasukan" : "Pengeluaran",
      category,
      item.description,
      item.method,
      item.amount,
      item.note || "",
    ];
  });

  const header = ["Tanggal", "Tipe", "Kategori", "Deskripsi", "Metode", "Nominal", "Catatan"];
  const csv = [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `arusduit-laporan-${month}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function bindEvents() {
  document.querySelectorAll("[data-target]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelector(button.dataset.target)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  document.querySelectorAll(".nav-link").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".nav-link").forEach((item) => item.classList.remove("is-active"));
      button.classList.add("is-active");
    });
  });

  document.querySelectorAll("[data-filter-type]").forEach((button) => {
    button.addEventListener("click", () => {
      activeTypeFilter = button.dataset.filterType;
      document.querySelectorAll("[data-filter-type]").forEach((item) => item.classList.remove("is-active"));
      button.classList.add("is-active");
      renderTransactions();
    });
  });

  els.monthFilter.addEventListener("change", renderAll);
  els.categoryFilter.addEventListener("change", renderTransactions);
  els.searchFilter.addEventListener("input", renderTransactions);
  els.transactionType.addEventListener("change", renderCategoryOptions);
  els.transactionAmount.addEventListener("blur", () => {
    const amount = parseMoney(els.transactionAmount.value);
    els.transactionAmount.value = amount ? rupiah(amount) : "";
  });
  els.budgetAmount.addEventListener("blur", () => {
    const amount = parseMoney(els.budgetAmount.value);
    els.budgetAmount.value = amount ? rupiah(amount) : "";
  });

  els.transactionForm.addEventListener("submit", handleTransactionSubmit);
  els.categoryForm.addEventListener("submit", handleCategorySubmit);
  els.budgetForm.addEventListener("submit", handleBudgetSubmit);
  els.cancelEdit.addEventListener("click", resetTransactionForm);

  els.transactionRows.addEventListener("click", (event) => {
    const editButton = event.target.closest("[data-edit]");
    const deleteButton = event.target.closest("[data-delete]");

    if (editButton) {
      fillEditForm(editButton.dataset.edit);
    }

    if (deleteButton) {
      const item = state.transactions.find((transaction) => transaction.id === deleteButton.dataset.delete);
      if (!item) return;
      showDeleteModal(item.description, item.id);
    }
  });

  // Delete modal confirm/cancel
  const deleteConfirmBtn = document.getElementById("deleteConfirm");
  const deleteCancelBtn = document.getElementById("deleteCancel");
  if (deleteConfirmBtn) {
    deleteConfirmBtn.addEventListener("click", async () => {
      if (pendingDeleteId) {
        if (usingSupabase) {
          try {
            await db.deleteTransaction(pendingDeleteId);
            await loadSupabaseState();
          } catch (error) {
            showToast(error.message || "Gagal menghapus transaksi.", "error");
            return;
          }
        } else {
          state.transactions = state.transactions.filter((t) => t.id !== pendingDeleteId);
          saveState();
        }
        renderAll();
        showToast("Transaksi berhasil dihapus.", "success");
      }
      hideDeleteModal();
    });
  }
  if (deleteCancelBtn) {
    deleteCancelBtn.addEventListener("click", hideDeleteModal);
  }
  const deleteModal = document.getElementById("deleteModal");
  if (deleteModal) {
    deleteModal.addEventListener("click", (e) => {
      if (e.target === deleteModal) hideDeleteModal();
    });
  }

  els.exportCsv.addEventListener("click", exportCsv);
  els.printReport.addEventListener("click", () => window.print());
  els.resetDemo.addEventListener("click", () => {
    if (usingSupabase) {
      showToast("Reset demo hanya tersedia di mode lokal.", "info");
      return;
    }
    if (!isDemoUser(activeUser)) {
      showToast("Data demo tidak dipakai untuk akun ini.", "info");
      return;
    }
    const approved = confirm("Reset data demo ArusDuit?");
    if (!approved) return;
    state = structuredClone(defaultState);
    saveState();
    setDefaultDates();
    resetTransactionForm();
    renderAll();
    showToast("Data demo berhasil di-reset.", "info");
  });

  window.addEventListener("resize", () => {
    clearTimeout(chartResizeTimer);
    chartResizeTimer = setTimeout(drawChart, 120);
  });
}

async function initApp() {
  const user = await ensureAuthenticated();
  if (!user) return;

  activeUser = user;
  if (usingSupabase) {
    state = emptyState(user);
    try {
      await loadSupabaseState(user);
    } catch (error) {
      state = emptyState(user);
      showToast(error.message || "Gagal memuat data Supabase.", "error");
    }
  } else {
    state = loadState(user);
  }

  setDefaultDates();
  bindEvents();
  await initUserMenu();
  initScrollSpy();
  renderAll();
}

initApp();
