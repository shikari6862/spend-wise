/* ==========================================================================
   SpendWise — Supabase-Integrated Frontend Application
   Plain HTML/CSS/JS with Supabase Auth & Row-Level-Secured Transactions CRUD
   ========================================================================== */

(() => {
  "use strict";

  /* ========================================================================
     Constants & Configuration
     ======================================================================== */

  const supabaseClient = window.spendwiseSupabase || null;
  const SCHEMA = window.SPENDWISE_SUPABASE_SCHEMA || {
    table: "transactions",
    columns: {
      id: "id",
      userId: "user_id",
      title: "title",
      amount: "amount",
      type: "type",
      category: "category",
      date: "transaction_date",
      createdAt: "created_at",
    },
  };

  const CURRENCY_CONFIG = {
    USD: { locale: "en-US", symbol: "$" },
    EUR: { locale: "de-DE", symbol: "€" },
    GBP: { locale: "en-GB", symbol: "£" },
    INR: { locale: "en-IN", symbol: "₹" },
  };

  const CATEGORY_META = {
    Housing: { color: "#7c3aed", bg: "#f5f3ff", icon: "🏠", type: "expense" },
    "Food & Dining": { color: "#8b5cf6", bg: "#ede9fe", icon: "🍽️", type: "expense" },
    Transportation: { color: "#06b6d4", bg: "#ecfeff", icon: "🚗", type: "expense" },
    Utilities: { color: "#f59e0b", bg: "#fffbeb", icon: "⚡", type: "expense" },
    Entertainment: { color: "#ec4899", bg: "#fdf2f8", icon: "🎬", type: "expense" },
    Shopping: { color: "#6366f1", bg: "#eef2ff", icon: "🛍️", type: "expense" },
    Healthcare: { color: "#14b8a6", bg: "#f0fdfa", icon: "🩺", type: "expense" },
    Salary: { color: "#10b981", bg: "#ecfdf5", icon: "💼", type: "income" },
    Freelance: { color: "#059669", bg: "#ecfdf5", icon: "💻", type: "income" },
    Investments: { color: "#0ea5e9", bg: "#f0f9ff", icon: "📈", type: "income" },
  };

  const VIEW_META = {
    dashboard: {
      title: "Dashboard",
      subtitle: "Track your balances, monthly expenses, and recent activity",
    },
    transactions: {
      title: "Transactions",
      subtitle: "Search, filter, and manage every recorded entry",
    },
    analytics: {
      title: "Analytics",
      subtitle: "Cash flow comparison and category spending insights",
    },
    settings: {
      title: "Settings",
      subtitle: "Personalize currency, budget target, and account settings",
    },
  };

  /* ========================================================================
     Application State
     ======================================================================== */

  const state = {
    user: null,
    authMode: "login",
    transactions: [],
    isLoadingTransactions: false,
    isSavingTransaction: false,
    editingId: null,
    lastDeleted: null,
    activeView: "dashboard",
    chartRange: 6,
    preferences: {
      name: "SpendWise User",
      currency: "USD",
      monthlyBudget: 3500,
    },
    chartGeometry: {
      monthlyBars: [],
      comparisonGroups: [],
    },
  };

  /* ========================================================================
     Cached DOM References
     ======================================================================== */

  const dom = {
    authLoadingView: document.getElementById("authLoadingView"),
    authView: document.getElementById("authView"),
    appShell: document.getElementById("appShell"),
    authTabLogin: document.getElementById("authTabLogin"),
    authTabRegister: document.getElementById("authTabRegister"),
    authAlert: document.getElementById("authAlert"),
    authForm: document.getElementById("authForm"),
    authNameGroup: document.getElementById("authNameGroup"),
    authName: document.getElementById("authName"),
    authNameError: document.getElementById("authNameError"),
    authEmail: document.getElementById("authEmail"),
    authEmailError: document.getElementById("authEmailError"),
    authPassword: document.getElementById("authPassword"),
    authPasswordError: document.getElementById("authPasswordError"),
    authSubmitBtn: document.getElementById("authSubmitBtn"),

    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebarBackdrop"),
    mobileMenuBtn: document.getElementById("mobileMenuBtn"),
    sidebarCloseBtn: document.getElementById("sidebarCloseBtn"),
    navItems: document.querySelectorAll(".nav-item[data-view]"),
    views: document.querySelectorAll(".view"),
    pageTitle: document.getElementById("pageTitle"),
    pageSubtitle: document.getElementById("pageSubtitle"),
    dbErrorBanner: document.getElementById("dbErrorBanner"),

    sidebarBudgetPct: document.getElementById("sidebarBudgetPct"),
    sidebarBudgetFill: document.getElementById("sidebarBudgetFill"),
    sidebarBudgetText: document.getElementById("sidebarBudgetText"),
    sidebarAvatar: document.getElementById("sidebarAvatar"),
    sidebarUserName: document.getElementById("sidebarUserName"),
    sidebarUserEmail: document.getElementById("sidebarUserEmail"),
    signOutBtn: document.getElementById("signOutBtn"),

    totalBalanceValue: document.getElementById("totalBalanceValue"),
    totalIncomeValue: document.getElementById("totalIncomeValue"),
    totalExpensesValue: document.getElementById("totalExpensesValue"),
    balanceSavingsBadge: document.getElementById("balanceSavingsBadge"),
    incomeCountBadge: document.getElementById("incomeCountBadge"),
    expenseCountBadge: document.getElementById("expenseCountBadge"),

    monthlyChart: document.getElementById("monthlyExpenseChart"),
    monthlyChartWrap: document.getElementById("monthlyChartWrap"),
    chartTooltip: document.getElementById("chartTooltip"),
    rangeButtons: document.querySelectorAll(".seg-btn[data-range]"),

    dashboardCategoryList: document.getElementById("dashboardCategoryList"),
    dashboardTypeFilter: document.getElementById("dashboardTypeFilter"),
    dashboardCategoryFilter: document.getElementById("dashboardCategoryFilter"),
    recentTransactionsBody: document.getElementById("recentTransactionsBody"),

    txSearchInput: document.getElementById("txSearchInput"),
    txTypeFilter: document.getElementById("txTypeFilter"),
    txCategoryFilter: document.getElementById("txCategoryFilter"),
    allTransactionsBody: document.getElementById("allTransactionsBody"),
    transactionsCountLabel: document.getElementById("transactionsCountLabel"),

    analyticsSavingsRate: document.getElementById("analyticsSavingsRate"),
    analyticsAvgExpense: document.getElementById("analyticsAvgExpense"),
    analyticsTopCategory: document.getElementById("analyticsTopCategory"),
    analyticsTopCategoryAmount: document.getElementById("analyticsTopCategoryAmount"),
    analyticsCategoryList: document.getElementById("analyticsCategoryList"),
    comparisonChart: document.getElementById("comparisonChart"),
    comparisonChartWrap: document.getElementById("comparisonChartWrap"),
    comparisonTooltip: document.getElementById("comparisonTooltip"),

    settingsForm: document.getElementById("settingsForm"),
    settingName: document.getElementById("settingName"),
    settingNameError: document.getElementById("settingNameError"),
    settingCurrency: document.getElementById("settingCurrency"),
    settingBudget: document.getElementById("settingBudget"),
    settingBudgetError: document.getElementById("settingBudgetError"),
    accountEmailDisplay: document.getElementById("accountEmailDisplay"),
    syncNowBtn: document.getElementById("syncNowBtn"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    settingsSignOutBtn: document.getElementById("settingsSignOutBtn"),

    refreshBtn: document.getElementById("refreshBtn"),
    openAddModalBtn: document.getElementById("openAddModalBtn"),
    transactionModal: document.getElementById("transactionModal"),
    modalTitle: document.getElementById("modalTitle"),
    modalSubtitle: document.getElementById("modalSubtitle"),
    modalSubmitBtn: document.getElementById("modalSubmitBtn"),
    closeModalBtn: document.getElementById("closeModalBtn"),
    cancelModalBtn: document.getElementById("cancelModalBtn"),
    transactionForm: document.getElementById("transactionForm"),
    txTypeRadios: document.querySelectorAll('input[name="txType"]'),
    txTitle: document.getElementById("txTitle"),
    txTitleError: document.getElementById("txTitleError"),
    txAmount: document.getElementById("txAmount"),
    txAmountError: document.getElementById("txAmountError"),
    txDate: document.getElementById("txDate"),
    txDateError: document.getElementById("txDateError"),
    txCategory: document.getElementById("txCategory"),
    txCategoryError: document.getElementById("txCategoryError"),

    toast: document.getElementById("toast"),
    toastMessage: document.getElementById("toastMessage"),
    toastActionBtn: document.getElementById("toastActionBtn"),
  };

  let toastTimer = null;
  let toastUndoCallback = null;

  /* ========================================================================
     Utilities & Error Translation
     ======================================================================== */

  function formatCurrency(amount, compact = false) {
    const { locale } = CURRENCY_CONFIG[state.preferences.currency] || CURRENCY_CONFIG.USD;
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: state.preferences.currency,
      notation: compact ? "compact" : "standard",
      maximumFractionDigits: compact ? 1 : 2,
    }).format(amount);
  }

  function formatDisplayDate(isoDate) {
    if (!isoDate) return "—";
    const [year, month, day] = String(isoDate).slice(0, 10).split("-").map(Number);
    const dateObj = new Date(year, month - 1, day);
    return dateObj.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function getLocalTodayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getInitials(name, email) {
    const source = (name || email || "SW").trim();
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }

  function getCategoryInfo(name) {
    return (
      CATEGORY_META[name] || {
        color: "#7c3aed",
        bg: "#f5f3ff",
        icon: "💳",
        type: "expense",
      }
    );
  }

  function showToast(message, onUndo = null) {
    dom.toastMessage.textContent = message;
    toastUndoCallback = onUndo;
    dom.toastActionBtn.hidden = typeof onUndo !== "function";
    dom.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dom.toast.hidden = true;
      toastUndoCallback = null;
    }, onUndo ? 4500 : 3200);
  }

  function showBanner(bannerEl, message, variant = "error") {
    bannerEl.textContent = message;
    bannerEl.classList.remove("alert-error", "alert-success");
    bannerEl.classList.add(variant === "success" ? "alert-success" : "alert-error");
    bannerEl.hidden = false;
  }

  function hideBanner(bannerEl) {
    bannerEl.hidden = true;
    bannerEl.textContent = "";
  }

  function formatSupabaseError(error, fallbackMessage) {
    if (!error) return fallbackMessage;
    const msg = String(error.message || "");
    const lowerMsg = msg.toLowerCase();
    const code = String(error.code || "");
    const status = Number(error.status || 0);

    if (
      status === 429 ||
      code === "over_email_send_rate_limit" ||
      lowerMsg.includes("rate limit")
    ) {
      return "Supabase email rate limit exceeded (default mailer allows only a few emails per hour). Wait and try again, sign in if the account was already created, or disable 'Confirm email' / configure Custom SMTP in your Supabase Dashboard.";
    }
    if (msg.includes("Invalid login credentials")) {
      return "Incorrect email or password. Please check your credentials and try again.";
    }
    if (msg.includes("Email not confirmed")) {
      return "Please confirm your email address from your inbox before signing in.";
    }
    if (msg.includes("User already registered")) {
      return "An account with this email already exists. Try signing in instead.";
    }
    if (code === "42501" || lowerMsg.includes("row-level security")) {
      return "Permission denied by Row Level Security policy. Please ensure you are signed in and own this record.";
    }
    if (code === "42P01" || msg.includes("does not exist")) {
      return `Database error: ${msg}`;
    }
    if (code === "PGRST204" || code === "42703") {
      return `Schema mismatch: ${msg}`;
    }
    return msg || fallbackMessage;
  }

  /* ========================================================================
     Schema Mapping (Row Level Security Safe)
     ======================================================================== */

  function fromDbRow(row) {
    const cols = SCHEMA.columns;
    return {
      id: row[cols.id],
      userId: row[cols.userId],
      title: String(row[cols.title] || ""),
      category: String(row[cols.category] || "Shopping"),
      type: row[cols.type] === "income" ? "income" : "expense",
      amount: Number(row[cols.amount]) || 0,
      date: String(row[cols.date] || getLocalTodayIso()).slice(0, 10),
      createdAt: String(row[cols.createdAt] || ""),
    };
  }

  function toDbInsertPayload(txData) {
    const cols = SCHEMA.columns;
    return {
      [cols.userId]: state.user.id,
      [cols.title]: txData.title,
      [cols.category]: txData.category,
      [cols.type]: txData.type,
      [cols.amount]: txData.amount,
      [cols.date]: txData.date,
    };
  }

  function toDbUpdatePayload(txData) {
    const cols = SCHEMA.columns;
    return {
      [cols.title]: txData.title,
      [cols.category]: txData.category,
      [cols.type]: txData.type,
      [cols.amount]: txData.amount,
      [cols.date]: txData.date,
    };
  }

  /* ========================================================================
     Preferences Persistence (Per-User Local Storage + User Metadata)
     ======================================================================== */

  function getPrefsStorageKey(userId) {
    return `spendwise_prefs_${userId}`;
  }

  function loadUserPreferences(user) {
    const metaName = user?.user_metadata?.full_name;
    const defaultName = metaName || (user?.email ? user.email.split("@")[0] : "SpendWise User");
    let saved = {};

    try {
      const raw = localStorage.getItem(getPrefsStorageKey(user.id));
      if (raw) saved = JSON.parse(raw);
    } catch {
      saved = {};
    }

    state.preferences = {
      name: saved.name || defaultName,
      currency: CURRENCY_CONFIG[saved.currency] ? saved.currency : "USD",
      monthlyBudget: Number(saved.monthlyBudget) >= 100 ? Number(saved.monthlyBudget) : 3500,
    };

    dom.settingName.value = state.preferences.name;
    dom.settingCurrency.value = state.preferences.currency;
    dom.settingBudget.value = state.preferences.monthlyBudget;
    dom.accountEmailDisplay.textContent = user.email || "Unknown";
  }

  function saveUserPreferences(userId, prefs) {
    try {
      localStorage.setItem(getPrefsStorageKey(userId), JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }

  /* ========================================================================
     Form Validation Helpers
     ======================================================================== */

  function setFieldError(inputEl, errorEl, message) {
    inputEl.classList.add("input-error");
    inputEl.setAttribute("aria-invalid", "true");
    errorEl.textContent = message;
  }

  function clearFieldError(inputEl, errorEl) {
    inputEl.classList.remove("input-error");
    inputEl.removeAttribute("aria-invalid");
    errorEl.textContent = "";
  }

  function clearAuthErrors() {
    clearFieldError(dom.authName, dom.authNameError);
    clearFieldError(dom.authEmail, dom.authEmailError);
    clearFieldError(dom.authPassword, dom.authPasswordError);
  }

  function validateAuthForm() {
    clearAuthErrors();
    hideBanner(dom.authAlert);

    let isValid = true;
    const name = dom.authName.value.trim();
    const email = dom.authEmail.value.trim();
    const password = dom.authPassword.value;

    if (state.authMode === "register" && name.length < 2) {
      setFieldError(dom.authName, dom.authNameError, "Enter your full name (at least 2 characters).");
      isValid = false;
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError(dom.authEmail, dom.authEmailError, "Enter a valid email address.");
      isValid = false;
    }

    if (!password || (state.authMode === "register" && password.length < 6)) {
      setFieldError(
        dom.authPassword,
        dom.authPasswordError,
        state.authMode === "register"
          ? "Password must be at least 6 characters."
          : "Enter your password."
      );
      isValid = false;
    }

    return { isValid, name, email, password };
  }

  function clearTransactionErrors() {
    clearFieldError(dom.txTitle, dom.txTitleError);
    clearFieldError(dom.txAmount, dom.txAmountError);
    clearFieldError(dom.txDate, dom.txDateError);
    clearFieldError(dom.txCategory, dom.txCategoryError);
  }

  function validateTransactionForm() {
    clearTransactionErrors();
    let isValid = true;

    const checkedType = document.querySelector('input[name="txType"]:checked');
    const type = checkedType ? checkedType.value : "expense";
    const title = dom.txTitle.value.trim();
    const rawAmount = dom.txAmount.value.trim();
    const amount = Number(rawAmount);
    const date = dom.txDate.value;
    const category = dom.txCategory.value;

    if (title.length < 2) {
      setFieldError(dom.txTitle, dom.txTitleError, "Enter a description of at least 2 characters.");
      isValid = false;
    } else if (title.length > 60) {
      setFieldError(dom.txTitle, dom.txTitleError, "Description cannot exceed 60 characters.");
      isValid = false;
    }

    if (!rawAmount || !Number.isFinite(amount) || amount <= 0) {
      setFieldError(dom.txAmount, dom.txAmountError, "Enter a valid amount greater than 0.");
      isValid = false;
    } else if (amount > 1000000000) {
      setFieldError(dom.txAmount, dom.txAmountError, "Amount is too large.");
      isValid = false;
    } else if (!/^\d+(\.\d{1,2})?$/.test(rawAmount)) {
      setFieldError(dom.txAmount, dom.txAmountError, "Use up to 2 decimal places.");
      isValid = false;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setFieldError(dom.txDate, dom.txDateError, "Choose a valid transaction date.");
      isValid = false;
    } else {
      const [y, m, d] = date.split("-").map(Number);
      const parsed = new Date(y, m - 1, d);
      if (parsed.getFullYear() !== y || parsed.getMonth() !== m - 1 || parsed.getDate() !== d) {
        setFieldError(dom.txDate, dom.txDateError, "Choose a valid calendar date.");
        isValid = false;
      }
    }

    const catMeta = CATEGORY_META[category];
    if (!catMeta || catMeta.type !== type) {
      setFieldError(dom.txCategory, dom.txCategoryError, "Select a valid category.");
      isValid = false;
    }

    return {
      isValid,
      data: {
        type,
        title,
        amount: Math.round(amount * 100) / 100,
        date,
        category,
      },
    };
  }

  function validateSettingsForm() {
    clearFieldError(dom.settingName, dom.settingNameError);
    clearFieldError(dom.settingBudget, dom.settingBudgetError);

    let isValid = true;
    const name = dom.settingName.value.trim();
    const budget = Number(dom.settingBudget.value);

    if (name.length < 2) {
      setFieldError(dom.settingName, dom.settingNameError, "Display name must be at least 2 characters.");
      isValid = false;
    }

    if (!Number.isFinite(budget) || budget < 100) {
      setFieldError(dom.settingBudget, dom.settingBudgetError, "Monthly budget must be at least 100.");
      isValid = false;
    }

    return { isValid, name, currency: dom.settingCurrency.value, budget };
  }

  /* ========================================================================
     Supabase Authentication
     ======================================================================== */

  function setAuthMode(mode) {
    state.authMode = mode;
    const isRegister = mode === "register";

    dom.authTabLogin.classList.toggle("active", !isRegister);
    dom.authTabLogin.setAttribute("aria-selected", String(!isRegister));
    dom.authTabRegister.classList.toggle("active", isRegister);
    dom.authTabRegister.setAttribute("aria-selected", String(isRegister));

    dom.authNameGroup.hidden = !isRegister;
    dom.authPassword.setAttribute("autocomplete", isRegister ? "new-password" : "current-password");
    dom.authSubmitBtn.textContent = isRegister ? "Create Account" : "Sign In";

    clearAuthErrors();
    hideBanner(dom.authAlert);
  }

  function showAuthView() {
    dom.authLoadingView.hidden = true;
    dom.appShell.hidden = true;
    dom.authView.hidden = false;
  }

  function showAppView() {
    dom.authLoadingView.hidden = true;
    dom.authView.hidden = true;
    dom.appShell.hidden = false;
  }

  async function handleAuthenticatedSession(session) {
    const incomingUser = session?.user || null;
    if (!incomingUser) {
      state.user = null;
      state.transactions = [];
      showAuthView();
      return;
    }

    const isNewUser = !state.user || state.user.id !== incomingUser.id;
    state.user = incomingUser;
    loadUserPreferences(incomingUser);
    showAppView();

    if (isNewUser) {
      await fetchTransactions();
    } else {
      renderAll();
    }
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    if (dom.authSubmitBtn.disabled) return;
    if (!supabaseClient) {
      showBanner(dom.authAlert, "Supabase client is not initialized. Check your network and configuration.");
      return;
    }

    const { isValid, name, email, password } = validateAuthForm();
    if (!isValid) return;

    dom.authSubmitBtn.disabled = true;
    dom.authSubmitBtn.textContent = state.authMode === "register" ? "Creating account..." : "Signing in...";

    try {
      if (state.authMode === "register") {
        const { data, error } = await supabaseClient.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name },
          },
        });

        if (error) throw error;

        if (data.session) {
          showToast("Account created! Welcome to SpendWise.");
          await handleAuthenticatedSession(data.session);
        } else {
          dom.authForm.reset();
          setAuthMode("login");
          dom.authEmail.value = email;
          showBanner(
            dom.authAlert,
            "Account created! Please check your email to confirm your account, then sign in.",
            "success"
          );
        }
      } else {
        const { data, error } = await supabaseClient.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        showToast("Signed in successfully");
        await handleAuthenticatedSession(data.session);
      }
    } catch (error) {
      showBanner(dom.authAlert, formatSupabaseError(error, "Authentication failed. Please try again."));
    } finally {
      dom.authSubmitBtn.disabled = false;
      dom.authSubmitBtn.textContent = state.authMode === "register" ? "Create Account" : "Sign In";
    }
  }

  async function handleSignOut() {
    if (!supabaseClient) return;
    try {
      const { error } = await supabaseClient.auth.signOut();
      if (error) throw error;
      state.user = null;
      state.transactions = [];
      state.lastDeleted = null;
      hideBanner(dom.dbErrorBanner);
      dom.authForm.reset();
      setAuthMode("login");
      showAuthView();
      showToast("Signed out");
    } catch (error) {
      showToast(formatSupabaseError(error, "Could not sign out."));
    }
  }

  async function initAuth() {
    if (!supabaseClient) {
      showAuthView();
      showBanner(
        dom.authAlert,
        "Unable to load Supabase SDK. Check your internet connection and reload."
      );
      return;
    }

    try {
      const { data, error } = await supabaseClient.auth.getSession();
      if (error) throw error;
      await handleAuthenticatedSession(data.session);
    } catch (error) {
      showAuthView();
      showBanner(dom.authAlert, formatSupabaseError(error, "Failed to restore session."));
    }

    supabaseClient.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        state.user = null;
        state.transactions = [];
        showAuthView();
      } else if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
        handleAuthenticatedSession(session);
      }
    });
  }

  /* ========================================================================
     Supabase Transactions CRUD (Row Level Security Compliant)
     ======================================================================== */

  function setSyncLoading(loading) {
    state.isLoadingTransactions = loading;
    dom.refreshBtn.classList.toggle("is-spinning", loading);
    dom.refreshBtn.disabled = loading;
    dom.syncNowBtn.disabled = loading;
  }

  let pendingFetchPromise = null;

  async function fetchTransactions() {
    if (!supabaseClient || !state.user) return;
    if (pendingFetchPromise) return pendingFetchPromise;

    setSyncLoading(true);
    hideBanner(dom.dbErrorBanner);

    pendingFetchPromise = (async () => {
      try {
        const cols = SCHEMA.columns;
        const { data, error } = await supabaseClient
          .from(SCHEMA.table)
          .select("*")
          .eq(cols.userId, state.user.id)
          .order(cols.date, { ascending: false })
          .order(cols.createdAt, { ascending: false });

        if (error) throw error;

        state.transactions = (data || []).map(fromDbRow);
        renderAll();
      } catch (error) {
        const message = formatSupabaseError(error, "Could not load transactions from Supabase.");
        showBanner(dom.dbErrorBanner, message, "error");
        showToast(message);
        renderAll();
      } finally {
        setSyncLoading(false);
        pendingFetchPromise = null;
      }
    })();

    return pendingFetchPromise;
  }

  async function createTransaction(txData) {
    if (!supabaseClient || !state.user) {
      throw new Error("You must be signed in to add transactions.");
    }

    const { data, error } = await supabaseClient
      .from(SCHEMA.table)
      .insert([toDbInsertPayload(txData)])
      .select()
      .single();

    if (error) throw error;
    if (!data) throw new Error("Transaction was not returned by Supabase.");

    const created = fromDbRow(data);
    state.transactions.unshift(created);
    return created;
  }

  async function updateTransaction(id, txData) {
    if (!supabaseClient || !state.user) {
      throw new Error("You must be signed in to update transactions.");
    }

    const cols = SCHEMA.columns;
    const { data, error } = await supabaseClient
      .from(SCHEMA.table)
      .update(toDbUpdatePayload(txData))
      .eq(cols.id, id)
      .eq(cols.userId, state.user.id)
      .select()
      .single();

    if (error) throw error;
    if (!data) {
      throw new Error("Transaction not found or blocked by Row Level Security policy.");
    }

    const updated = fromDbRow(data);
    const index = state.transactions.findIndex((tx) => String(tx.id) === String(id));
    if (index !== -1) {
      state.transactions[index] = updated;
    }
    return updated;
  }

  async function deleteTransaction(id) {
    if (!supabaseClient || !state.user) return;
    const existingIndex = state.transactions.findIndex((tx) => String(tx.id) === String(id));
    if (existingIndex === -1) return;
    const target = state.transactions[existingIndex];

    try {
      hideBanner(dom.dbErrorBanner);
      const cols = SCHEMA.columns;
      const { data, error } = await supabaseClient
        .from(SCHEMA.table)
        .delete()
        .eq(cols.id, target.id)
        .eq(cols.userId, state.user.id)
        .select();

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error("Delete blocked by Row Level Security or record no longer exists.");
      }

      state.transactions.splice(existingIndex, 1);
      state.lastDeleted = {
        title: target.title,
        category: target.category,
        type: target.type,
        amount: target.amount,
        date: target.date,
      };
      renderAll();

      showToast(`Deleted "${target.title}"`, async () => {
        if (!state.lastDeleted) return;
        const restoreData = state.lastDeleted;
        state.lastDeleted = null;
        try {
          await createTransaction(restoreData);
          renderAll();
          showToast(`Restored "${restoreData.title}"`);
        } catch (restoreErr) {
          showToast(formatSupabaseError(restoreErr, "Could not restore transaction."));
        }
      });
    } catch (error) {
      const msg = formatSupabaseError(error, "Failed to delete transaction.");
      showBanner(dom.dbErrorBanner, msg, "error");
      showToast(msg);
    }
  }

  /* ========================================================================
     Data Aggregation
     ======================================================================== */

  function computeMetrics() {
    let totalIncome = 0;
    let totalExpenses = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    let currentMonthExpenses = 0;

    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const categoryTotals = {};

    for (const tx of state.transactions) {
      if (tx.type === "income") {
        totalIncome += tx.amount;
        incomeCount += 1;
      } else {
        totalExpenses += tx.amount;
        expenseCount += 1;
        categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
        if (tx.date.startsWith(currentMonthKey)) {
          currentMonthExpenses += tx.amount;
        }
      }
    }

    const totalBalance = totalIncome - totalExpenses;
    const sortedCategories = Object.entries(categoryTotals)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);

    return {
      totalIncome,
      totalExpenses,
      totalBalance,
      incomeCount,
      expenseCount,
      currentMonthExpenses,
      sortedCategories,
    };
  }

  function computeMonthlySeries(monthCount) {
    const now = new Date();
    const buckets = [];
    const lookup = new Map();

    for (let i = monthCount - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", { month: "short" });
      const entry = { key, label, income: 0, expense: 0 };
      buckets.push(entry);
      lookup.set(key, entry);
    }

    for (const tx of state.transactions) {
      const monthKey = tx.date.slice(0, 7);
      const bucket = lookup.get(monthKey);
      if (!bucket) continue;
      if (tx.type === "income") {
        bucket.income += tx.amount;
      } else {
        bucket.expense += tx.amount;
      }
    }

    return buckets;
  }

  /* ========================================================================
     UI Rendering
     ======================================================================== */

  function renderKPIs(metrics) {
    dom.totalBalanceValue.textContent = formatCurrency(metrics.totalBalance);
    dom.totalIncomeValue.textContent = formatCurrency(metrics.totalIncome);
    dom.totalExpensesValue.textContent = formatCurrency(metrics.totalExpenses);

    dom.incomeCountBadge.textContent = `${metrics.incomeCount} ${metrics.incomeCount === 1 ? "entry" : "entries"}`;
    dom.expenseCountBadge.textContent = `${metrics.expenseCount} ${metrics.expenseCount === 1 ? "entry" : "entries"}`;

    const savingsRate =
      metrics.totalIncome > 0
        ? Math.round(((metrics.totalIncome - metrics.totalExpenses) / metrics.totalIncome) * 100)
        : 0;

    if (metrics.totalBalance < 0) {
      dom.balanceSavingsBadge.textContent = "Deficit";
      dom.balanceSavingsBadge.className = "trend-pill trend-negative";
    } else {
      dom.balanceSavingsBadge.textContent = `${savingsRate}% saved`;
      dom.balanceSavingsBadge.className = "trend-pill trend-purple";
    }
  }

  function renderSidebarProfileAndBudget(metrics) {
    const target = Math.max(1, Number(state.preferences.monthlyBudget) || 3500);
    const pct = Math.round((metrics.currentMonthExpenses / target) * 100);
    const clampedPct = Math.min(100, Math.max(0, pct));

    dom.sidebarBudgetPct.textContent = `${pct}%`;
    dom.sidebarBudgetFill.style.width = `${clampedPct}%`;
    dom.sidebarBudgetFill.classList.toggle("over-budget", pct > 100);
    dom.sidebarBudgetText.textContent = `${formatCurrency(metrics.currentMonthExpenses)} of ${formatCurrency(target)} spent`;

    const email = state.user?.email || "";
    dom.sidebarUserName.textContent = state.preferences.name;
    dom.sidebarUserEmail.textContent = email || "Personal Account";
    dom.sidebarAvatar.textContent = getInitials(state.preferences.name, email);
  }

  function renderCategoryBreakdown(container, categories, totalExpenses, limit = Infinity) {
    const items = categories.slice(0, limit);
    if (items.length === 0) {
      container.innerHTML = `<p class="empty-state">No expense categories recorded yet.</p>`;
      return;
    }

    container.innerHTML = items
      .map((item) => {
        const meta = getCategoryInfo(item.name);
        const pct = totalExpenses > 0 ? Math.round((item.amount / totalExpenses) * 100) : 0;
        return `
          <div class="category-row">
            <div class="category-row-top">
              <span class="category-name-wrap">
                <span class="category-dot" style="background-color: ${meta.color}"></span>
                <span>${escapeHtml(item.name)}</span>
              </span>
              <span class="category-amount">${formatCurrency(item.amount)} (${pct}%)</span>
            </div>
            <div class="category-bar-track">
              <div class="category-bar-fill" style="width: ${pct}%; background-color: ${meta.color}"></div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function createTransactionRowHtml(tx, includeTypeCol = false) {
    const meta = getCategoryInfo(tx.category);
    const isIncome = tx.type === "income";
    const sign = isIncome ? "+" : "-";
    const amountClass = isIncome ? "amount-positive" : "amount-negative";
    const safeId = escapeHtml(String(tx.id));

    return `
      <tr>
        <td>
          <div class="tx-desc-cell">
            <span class="tx-avatar" style="background-color: ${meta.bg}">${meta.icon}</span>
            <span class="tx-title">${escapeHtml(tx.title)}</span>
          </div>
        </td>
        <td><span class="badge badge-purple">${escapeHtml(tx.category)}</span></td>
        ${
          includeTypeCol
            ? `<td><span class="badge ${isIncome ? "badge-income" : "badge-expense"}">${isIncome ? "Income" : "Expense"}</span></td>`
            : ""
        }
        <td>${formatDisplayDate(tx.date)}</td>
        <td class="text-right ${amountClass}">${sign}${formatCurrency(tx.amount)}</td>
        <td class="text-right">
          <div class="row-actions">
            <button class="edit-btn" data-edit-id="${safeId}" title="Edit transaction" aria-label="Edit ${escapeHtml(tx.title)}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
              </svg>
            </button>
            <button class="delete-btn" data-delete-id="${safeId}" title="Delete transaction" aria-label="Delete ${escapeHtml(tx.title)}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6" />
                <path d="M14 11v6" />
                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
              </svg>
            </button>
          </div>
        </td>
      </tr>
    `;
  }

  function getSortedTransactions() {
    return [...state.transactions].sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      const createdCmp = (b.createdAt || "").localeCompare(a.createdAt || "");
      if (createdCmp !== 0) return createdCmp;
      return String(b.id).localeCompare(String(a.id));
    });
  }

  function renderRecentTransactions() {
    if (state.isLoadingTransactions && state.transactions.length === 0) {
      dom.recentTransactionsBody.innerHTML = `
        <tr><td colspan="5" class="empty-state">Loading transactions...</td></tr>
      `;
      return;
    }

    const typeFilter = dom.dashboardTypeFilter.value;
    const categoryFilter = dom.dashboardCategoryFilter.value;
    const filtered = getSortedTransactions()
      .filter((tx) => {
        const matchesType = typeFilter === "all" || tx.type === typeFilter;
        const matchesCategory = categoryFilter === "all" || tx.category === categoryFilter;
        return matchesType && matchesCategory;
      })
      .slice(0, 6);

    if (filtered.length === 0) {
      const emptyMsg =
        state.transactions.length === 0
          ? 'No transactions saved yet. Click "Add Transaction" to create your first entry.'
          : "No matching transactions found.";
      dom.recentTransactionsBody.innerHTML = `
        <tr><td colspan="5" class="empty-state">${emptyMsg}</td></tr>
      `;
      return;
    }

    dom.recentTransactionsBody.innerHTML = filtered
      .map((tx) => createTransactionRowHtml(tx, false))
      .join("");
  }

  function renderAllTransactions() {
    if (state.isLoadingTransactions && state.transactions.length === 0) {
      dom.transactionsCountLabel.textContent = "Loading transactions...";
      dom.allTransactionsBody.innerHTML = `
        <tr><td colspan="6" class="empty-state">Loading transactions...</td></tr>
      `;
      return;
    }

    const query = dom.txSearchInput.value.trim().toLowerCase();
    const typeFilter = dom.txTypeFilter.value;
    const categoryFilter = dom.txCategoryFilter.value;

    const filtered = getSortedTransactions().filter((tx) => {
      const matchesType = typeFilter === "all" || tx.type === typeFilter;
      const matchesCategory = categoryFilter === "all" || tx.category === categoryFilter;
      const matchesQuery =
        !query ||
        tx.title.toLowerCase().includes(query) ||
        tx.category.toLowerCase().includes(query);
      return matchesType && matchesCategory && matchesQuery;
    });

    dom.transactionsCountLabel.textContent = `Showing ${filtered.length} of ${state.transactions.length} transactions`;

    if (filtered.length === 0) {
      const emptyMsg =
        state.transactions.length === 0
          ? 'No transactions recorded yet. Click "Add Transaction" to add one.'
          : "No transactions match your current filters.";
      dom.allTransactionsBody.innerHTML = `
        <tr><td colspan="6" class="empty-state">${emptyMsg}</td></tr>
      `;
      return;
    }

    dom.allTransactionsBody.innerHTML = filtered
      .map((tx) => createTransactionRowHtml(tx, true))
      .join("");
  }

  function populateCategorySelect(selectEl, typeFilter = "all") {
    const categories = Object.entries(CATEGORY_META)
      .filter(([, meta]) => typeFilter === "all" || meta.type === typeFilter)
      .map(([name]) => name);
    const current = selectEl.value;
    selectEl.innerHTML =
      `<option value="all">All Categories</option>` +
      categories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
    selectEl.value = categories.includes(current) ? current : "all";
  }

  function populateCategoryFilters() {
    populateCategorySelect(dom.dashboardCategoryFilter, dom.dashboardTypeFilter.value);
    populateCategorySelect(dom.txCategoryFilter, dom.txTypeFilter.value);
  }

  function populateModalCategories(type) {
    const options = Object.entries(CATEGORY_META)
      .filter(([, meta]) => meta.type === type)
      .map(([name]) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`)
      .join("");
    dom.txCategory.innerHTML = options;
  }

  function renderAnalytics(metrics) {
    const savingsRate =
      metrics.totalIncome > 0
        ? Math.round(((metrics.totalIncome - metrics.totalExpenses) / metrics.totalIncome) * 100)
        : 0;
    const avgExpense =
      metrics.expenseCount > 0 ? metrics.totalExpenses / metrics.expenseCount : 0;
    const topCat = metrics.sortedCategories[0];

    dom.analyticsSavingsRate.textContent = `${savingsRate}%`;
    dom.analyticsAvgExpense.textContent = formatCurrency(avgExpense);
    dom.analyticsTopCategory.textContent = topCat ? topCat.name : "—";
    dom.analyticsTopCategoryAmount.textContent = topCat
      ? `${formatCurrency(topCat.amount)} total`
      : "No expenses yet";

    renderCategoryBreakdown(dom.analyticsCategoryList, metrics.sortedCategories, metrics.totalExpenses);
  }

  /* ========================================================================
     Canvas Charts (HiDPI Crisp Rendering + Hover Tooltips)
     ======================================================================== */

  function setupCanvas(canvas) {
    const rect = canvas.parentElement.getBoundingClientRect();
    const width = Math.max(260, Math.floor(rect.width));
    const height = Math.max(200, Math.floor(rect.height));
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height };
  }

  function drawRoundedTopRect(ctx, x, y, w, h, r) {
    if (h <= 0) return;
    const radius = Math.min(r, w / 2, h);
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
  }

  function drawMonthlyExpenseChart(hoveredIndex = -1) {
    if (!dom.monthlyChart || dom.monthlyChartWrap.offsetParent === null) return;
    const { ctx, width, height } = setupCanvas(dom.monthlyChart);
    const data = computeMonthlySeries(state.chartRange);

    const pad = { top: 20, right: 16, bottom: 34, left: 56 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const maxVal = Math.max(500, ...data.map((d) => d.expense)) * 1.15;
    const gridSteps = 4;

    ctx.clearRect(0, 0, width, height);
    ctx.font = '500 11px "Inter", sans-serif';

    for (let i = 0; i <= gridSteps; i++) {
      const ratio = i / gridSteps;
      const y = pad.top + plotH - ratio * plotH;
      const val = ratio * maxVal;

      ctx.strokeStyle = i === 0 ? "#e2e8f0" : "#f1f5f9";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(width - pad.right, y);
      ctx.stroke();

      ctx.fillStyle = "#64748b";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(formatCurrency(val, true), pad.left - 10, y);
    }

    const slotW = plotW / data.length;
    const barW = Math.min(38, Math.max(14, slotW * 0.52));
    state.chartGeometry.monthlyBars = [];

    data.forEach((item, index) => {
      const barH = (item.expense / maxVal) * plotH;
      const x = pad.left + index * slotW + (slotW - barW) / 2;
      const y = pad.top + plotH - barH;

      const isHovered = index === hoveredIndex;
      const grad = ctx.createLinearGradient(0, y, 0, pad.top + plotH);
      if (isHovered) {
        grad.addColorStop(0, "#6d28d9");
        grad.addColorStop(1, "#8b5cf6");
      } else {
        grad.addColorStop(0, "#7c3aed");
        grad.addColorStop(1, "#c4b5fd");
      }

      ctx.fillStyle = grad;
      drawRoundedTopRect(ctx, x, y, barW, barH, 8);

      ctx.fillStyle = isHovered ? "#6d28d9" : "#64748b";
      ctx.font = isHovered ? '600 11px "Inter", sans-serif' : '500 11px "Inter", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(item.label, x + barW / 2, pad.top + plotH + 10);

      state.chartGeometry.monthlyBars.push({
        x,
        y,
        w: barW,
        h: Math.max(barH, 16),
        bottom: pad.top + plotH,
        label: item.label,
        value: item.expense,
      });
    });
  }

  function drawComparisonChart(hoveredIndex = -1) {
    if (!dom.comparisonChart || dom.comparisonChartWrap.offsetParent === null) return;
    const { ctx, width, height } = setupCanvas(dom.comparisonChart);
    const data = computeMonthlySeries(6);

    const pad = { top: 20, right: 16, bottom: 34, left: 56 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const maxVal = Math.max(500, ...data.flatMap((d) => [d.income, d.expense])) * 1.15;
    const gridSteps = 4;

    ctx.clearRect(0, 0, width, height);
    ctx.font = '500 11px "Inter", sans-serif';

    for (let i = 0; i <= gridSteps; i++) {
      const ratio = i / gridSteps;
      const y = pad.top + plotH - ratio * plotH;
      const val = ratio * maxVal;

      ctx.strokeStyle = i === 0 ? "#e2e8f0" : "#f1f5f9";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(width - pad.right, y);
      ctx.stroke();

      ctx.fillStyle = "#64748b";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(formatCurrency(val, true), pad.left - 10, y);
    }

    const slotW = plotW / data.length;
    const barW = Math.min(22, Math.max(10, slotW * 0.28));
    const gap = 5;
    state.chartGeometry.comparisonGroups = [];

    data.forEach((item, index) => {
      const groupW = barW * 2 + gap;
      const startX = pad.left + index * slotW + (slotW - groupW) / 2;

      const incH = (item.income / maxVal) * plotH;
      const expH = (item.expense / maxVal) * plotH;

      if (index === hoveredIndex) {
        ctx.fillStyle = "rgba(124, 58, 237, 0.06)";
        ctx.fillRect(pad.left + index * slotW + 4, pad.top, slotW - 8, plotH);
      }

      ctx.fillStyle = "#10b981";
      drawRoundedTopRect(ctx, startX, pad.top + plotH - incH, barW, incH, 5);

      ctx.fillStyle = "#7c3aed";
      drawRoundedTopRect(ctx, startX + barW + gap, pad.top + plotH - expH, barW, expH, 5);

      ctx.fillStyle = index === hoveredIndex ? "#0f172a" : "#64748b";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(item.label, pad.left + index * slotW + slotW / 2, pad.top + plotH + 10);

      state.chartGeometry.comparisonGroups.push({
        x: pad.left + index * slotW,
        w: slotW,
        top: pad.top,
        bottom: pad.top + plotH,
        label: item.label,
        income: item.income,
        expense: item.expense,
      });
    });
  }

  function bindChartHover() {
    dom.monthlyChart.addEventListener("mousemove", (e) => {
      const rect = dom.monthlyChart.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const idx = state.chartGeometry.monthlyBars.findIndex(
        (b) => mx >= b.x - 8 && mx <= b.x + b.w + 8
      );

      if (idx === -1) {
        dom.chartTooltip.hidden = true;
        drawMonthlyExpenseChart(-1);
        return;
      }

      const bar = state.chartGeometry.monthlyBars[idx];
      drawMonthlyExpenseChart(idx);
      dom.chartTooltip.innerHTML = `<strong>${bar.label}</strong>: ${formatCurrency(bar.value)}`;
      dom.chartTooltip.style.left = `${bar.x + bar.w / 2}px`;
      dom.chartTooltip.style.top = `${Math.max(36, bar.y)}px`;
      dom.chartTooltip.hidden = false;
    });

    dom.monthlyChart.addEventListener("mouseleave", () => {
      dom.chartTooltip.hidden = true;
      drawMonthlyExpenseChart(-1);
    });

    dom.comparisonChart.addEventListener("mousemove", (e) => {
      const rect = dom.comparisonChart.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const idx = state.chartGeometry.comparisonGroups.findIndex(
        (g) => mx >= g.x && mx <= g.x + g.w
      );

      if (idx === -1) {
        dom.comparisonTooltip.hidden = true;
        drawComparisonChart(-1);
        return;
      }

      const grp = state.chartGeometry.comparisonGroups[idx];
      drawComparisonChart(idx);
      dom.comparisonTooltip.innerHTML = `<strong>${grp.label}</strong><br>Income: ${formatCurrency(grp.income)}<br>Expense: ${formatCurrency(grp.expense)}`;
      dom.comparisonTooltip.style.left = `${grp.x + grp.w / 2}px`;
      dom.comparisonTooltip.style.top = `48px`;
      dom.comparisonTooltip.hidden = false;
    });

    dom.comparisonChart.addEventListener("mouseleave", () => {
      dom.comparisonTooltip.hidden = true;
      drawComparisonChart(-1);
    });
  }

  /* ========================================================================
     Full App Refresh & Navigation
     ======================================================================== */

  function renderAll() {
    dom.chartTooltip.hidden = true;
    dom.comparisonTooltip.hidden = true;
    const metrics = computeMetrics();
    renderKPIs(metrics);
    renderSidebarProfileAndBudget(metrics);
    renderCategoryBreakdown(
      dom.dashboardCategoryList,
      metrics.sortedCategories,
      metrics.totalExpenses,
      5
    );
    renderRecentTransactions();
    renderAllTransactions();
    renderAnalytics(metrics);
    requestAnimationFrame(() => {
      drawMonthlyExpenseChart();
      drawComparisonChart();
    });
  }

  function switchView(viewName) {
    if (!VIEW_META[viewName]) return;
    state.activeView = viewName;

    dom.navItems.forEach((btn) => {
      const active = btn.dataset.view === viewName;
      btn.classList.toggle("active", active);
      if (active) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    dom.views.forEach((sec) => {
      sec.hidden = sec.id !== `view-${viewName}`;
    });

    dom.pageTitle.textContent = VIEW_META[viewName].title;
    dom.pageSubtitle.textContent = VIEW_META[viewName].subtitle;

    closeMobileSidebar();

    requestAnimationFrame(() => {
      drawMonthlyExpenseChart();
      drawComparisonChart();
    });
  }

  function openMobileSidebar() {
    dom.sidebar.classList.add("open");
    dom.sidebarBackdrop.classList.add("open");
  }

  function closeMobileSidebar() {
    dom.sidebar.classList.remove("open");
    dom.sidebarBackdrop.classList.remove("open");
  }

  /* ========================================================================
     Transaction Modal & Export
     ======================================================================== */

  function openTransactionModal(txId = null) {
    dom.transactionForm.reset();
    clearTransactionErrors();

    if (txId !== null) {
      const existing = state.transactions.find((tx) => String(tx.id) === String(txId));
      if (!existing) return;

      state.editingId = existing.id;
      dom.modalTitle.textContent = "Edit Transaction";
      dom.modalSubtitle.textContent = "Update transaction details";
      dom.modalSubmitBtn.textContent = "Update Transaction";

      const targetRadio = document.querySelector(`input[name="txType"][value="${existing.type}"]`);
      if (targetRadio) targetRadio.checked = true;
      populateModalCategories(existing.type);

      dom.txTitle.value = existing.title;
      dom.txAmount.value = existing.amount.toFixed(2);
      dom.txDate.value = existing.date;
      dom.txCategory.value = existing.category;
    } else {
      state.editingId = null;
      dom.modalTitle.textContent = "Add Transaction";
      dom.modalSubtitle.textContent = "Record a new income or expense entry";
      dom.modalSubmitBtn.textContent = "Save Transaction";

      const expenseRadio = document.querySelector('input[name="txType"][value="expense"]');
      if (expenseRadio) expenseRadio.checked = true;
      populateModalCategories("expense");
      dom.txDate.value = getLocalTodayIso();
    }

    dom.transactionModal.hidden = false;
    dom.txTitle.focus();
  }

  function closeTransactionModal() {
    state.editingId = null;
    clearTransactionErrors();
    dom.transactionModal.hidden = true;
  }

  function exportTransactionsToCsv() {
    if (state.transactions.length === 0) {
      showToast("No transactions to export");
      return;
    }

    const header = ["ID", "Description", "Category", "Type", "Amount", "Date"];
    const rows = getSortedTransactions().map((tx) => [
      `"${String(tx.id).replace(/"/g, '""')}"`,
      `"${tx.title.replace(/"/g, '""')}"`,
      `"${tx.category}"`,
      tx.type,
      tx.amount.toFixed(2),
      tx.date,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "spendwise-transactions.csv";
    link.click();
    URL.revokeObjectURL(url);
    showToast("Exported transactions to CSV");
  }

  /* ========================================================================
     Event Binding & Initialization
     ======================================================================== */

  function bindEvents() {
    // Auth tabs & form
    dom.authTabLogin.addEventListener("click", () => setAuthMode("login"));
    dom.authTabRegister.addEventListener("click", () => setAuthMode("register"));
    dom.authForm.addEventListener("submit", handleAuthSubmit);
    dom.authName.addEventListener("input", () => clearFieldError(dom.authName, dom.authNameError));
    dom.authEmail.addEventListener("input", () => clearFieldError(dom.authEmail, dom.authEmailError));
    dom.authPassword.addEventListener("input", () => clearFieldError(dom.authPassword, dom.authPasswordError));

    dom.signOutBtn.addEventListener("click", handleSignOut);
    dom.settingsSignOutBtn.addEventListener("click", handleSignOut);

    // Sidebar navigation
    dom.navItems.forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    document.querySelectorAll("[data-view-jump]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.viewJump));
    });

    document.querySelectorAll("[data-view-link]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        switchView(link.dataset.viewLink);
      });
    });

    // Mobile drawer
    dom.mobileMenuBtn.addEventListener("click", openMobileSidebar);
    dom.sidebarCloseBtn.addEventListener("click", closeMobileSidebar);
    dom.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

    // Chart range buttons
    dom.rangeButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        dom.rangeButtons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.chartRange = Number(btn.dataset.range);
        drawMonthlyExpenseChart();
      });
    });

    // Filters
    dom.dashboardTypeFilter.addEventListener("change", () => {
      populateCategorySelect(dom.dashboardCategoryFilter, dom.dashboardTypeFilter.value);
      renderRecentTransactions();
    });
    dom.dashboardCategoryFilter.addEventListener("change", renderRecentTransactions);
    dom.txSearchInput.addEventListener("input", renderAllTransactions);
    dom.txTypeFilter.addEventListener("change", () => {
      populateCategorySelect(dom.txCategoryFilter, dom.txTypeFilter.value);
      renderAllTransactions();
    });
    dom.txCategoryFilter.addEventListener("change", renderAllTransactions);

    // Edit & Delete delegation for both tables
    [dom.recentTransactionsBody, dom.allTransactionsBody].forEach((tbody) => {
      tbody.addEventListener("click", (e) => {
        const editBtn = e.target.closest("[data-edit-id]");
        if (editBtn) {
          openTransactionModal(editBtn.dataset.editId);
          return;
        }
        const deleteBtn = e.target.closest("[data-delete-id]");
        if (deleteBtn) {
          deleteTransaction(deleteBtn.dataset.deleteId);
        }
      });
    });

    // Refresh / Sync
    dom.refreshBtn.addEventListener("click", fetchTransactions);
    dom.syncNowBtn.addEventListener("click", async () => {
      await fetchTransactions();
      showToast("Transactions synced");
    });

    // Modal triggers
    dom.openAddModalBtn.addEventListener("click", () => openTransactionModal(null));
    dom.closeModalBtn.addEventListener("click", closeTransactionModal);
    dom.cancelModalBtn.addEventListener("click", closeTransactionModal);
    dom.transactionModal.addEventListener("click", (e) => {
      if (e.target === dom.transactionModal) closeTransactionModal();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!dom.transactionModal.hidden) closeTransactionModal();
        closeMobileSidebar();
      }
    });

    dom.txTypeRadios.forEach((radio) => {
      radio.addEventListener("change", () => {
        populateModalCategories(radio.value);
        clearFieldError(dom.txCategory, dom.txCategoryError);
      });
    });

    // Clear inline validation errors on input
    dom.txTitle.addEventListener("input", () => clearFieldError(dom.txTitle, dom.txTitleError));
    dom.txAmount.addEventListener("input", () => clearFieldError(dom.txAmount, dom.txAmountError));
    dom.txDate.addEventListener("change", () => clearFieldError(dom.txDate, dom.txDateError));
    dom.txCategory.addEventListener("change", () => clearFieldError(dom.txCategory, dom.txCategoryError));
    dom.settingName.addEventListener("input", () => clearFieldError(dom.settingName, dom.settingNameError));
    dom.settingBudget.addEventListener("input", () => clearFieldError(dom.settingBudget, dom.settingBudgetError));

    dom.transactionForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (state.isSavingTransaction) return;

      const { isValid, data } = validateTransactionForm();
      if (!isValid) return;

      state.isSavingTransaction = true;
      const isEditing = state.editingId !== null;
      dom.modalSubmitBtn.disabled = true;
      dom.modalSubmitBtn.textContent = isEditing ? "Updating..." : "Saving...";

      try {
        hideBanner(dom.dbErrorBanner);
        if (isEditing) {
          await updateTransaction(state.editingId, data);
          closeTransactionModal();
          renderAll();
          showToast(`Updated ${data.type}: ${data.title}`);
        } else {
          await createTransaction(data);
          closeTransactionModal();
          renderAll();
          showToast(`Saved ${data.type}: ${data.title}`);
        }
      } catch (error) {
        const msg = formatSupabaseError(error, "Could not save transaction.");
        showBanner(dom.dbErrorBanner, msg, "error");
        showToast(msg);
      } finally {
        state.isSavingTransaction = false;
        dom.modalSubmitBtn.disabled = false;
        dom.modalSubmitBtn.textContent = isEditing ? "Update Transaction" : "Save Transaction";
      }
    });

    // Toast Undo action
    dom.toastActionBtn.addEventListener("click", () => {
      if (typeof toastUndoCallback === "function") {
        const cb = toastUndoCallback;
        toastUndoCallback = null;
        dom.toast.hidden = true;
        cb();
      }
    });

    // Settings preferences
    dom.settingsForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const { isValid, name, currency, budget } = validateSettingsForm();
      if (!isValid || !state.user) return;

      state.preferences = { name, currency, monthlyBudget: budget };
      saveUserPreferences(state.user.id, state.preferences);
      renderAll();

      try {
        if (supabaseClient) {
          await supabaseClient.auth.updateUser({ data: { full_name: name } });
        }
        showToast("Preferences saved");
      } catch {
        showToast("Preferences saved locally");
      }
    });

    dom.exportCsvBtn.addEventListener("click", exportTransactionsToCsv);

    // Resize redraw
    let resizeRaf = null;
    window.addEventListener("resize", () => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        drawMonthlyExpenseChart();
        drawComparisonChart();
      });
    });

    bindChartHover();
  }

  function init() {
    populateCategoryFilters();
    populateModalCategories("expense");
    bindEvents();
    initAuth();
  }

  init();
})();
