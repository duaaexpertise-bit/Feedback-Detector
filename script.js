const STORAGE_TOKEN_KEY = "fd_token";
const STORAGE_USER_KEY = "fd_user";
const STORAGE_API_BASE_URL = "fd_api_base_url";

function getApiBaseUrl() {
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get("api");
  if (fromQuery) {
    localStorage.setItem(STORAGE_API_BASE_URL, fromQuery);
    return fromQuery.replace(/\/+$/, "");
  }
  const fromStorage = localStorage.getItem(STORAGE_API_BASE_URL);
  if (fromStorage) return fromStorage.replace(/\/+$/, "");
  return window.location.origin;
}

const API_BASE_URL = getApiBaseUrl();

function $(id) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element: #${id}`);
  return el;
}

function getToken() {
  return localStorage.getItem(STORAGE_TOKEN_KEY);
}

function setSession(session) {
  localStorage.setItem(STORAGE_TOKEN_KEY, session.token);
  localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(session.user));
}

function clearSession() {
  localStorage.removeItem(STORAGE_TOKEN_KEY);
  localStorage.removeItem(STORAGE_USER_KEY);
}

function getUser() {
  const raw = localStorage.getItem(STORAGE_USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function apiFetch(path, init = {}) {
  const url = `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
  const headers = new Headers(init.headers || {});
  if (!headers.has("content-type") && init.body != null) {
    headers.set("content-type", "application/json");
  }

  const token = getToken();
  if (token && !headers.has("authorization")) {
    headers.set("authorization", `Bearer ${token}`);
  }

  const res = await fetch(url, { ...init, headers });

  if (res.status === 401) {
    clearSession();
    syncAuthUi();
  }

  let data = null;
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    data = await res.json().catch(() => null);
  } else {
    data = await res.text().catch(() => null);
  }

  if (!res.ok) {
    const message =
      (data && typeof data === "object" && "error" in data && typeof data.error === "string"
        ? data.error
        : null) || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

function show(el) {
  el.style.display = el.dataset.display || "block";
}

function hide(el) {
  el.style.display = "none";
}

function setLoading(isLoading, message) {
  const loadingBox = $("loading-box");
  const step = $("loading-step");
  if (isLoading) {
    step.textContent = message || "Working…";
    show(loadingBox);
  } else {
    hide(loadingBox);
  }
}

function showBanner(text) {
  const banner = $("success-banner");
  banner.textContent = text;
  show(banner);
  window.setTimeout(() => hide(banner), 2500);
}

function showAuthError(message) {
  const el = $("auth-error");
  el.textContent = message;
  show(el);
}

function hideAuthError() {
  hide($("auth-error"));
}

function openAuthModal(mode) {
  hideAuthError();
  setAuthMode(mode);
  show($("auth-modal"));
}

function closeAuthModal() {
  hide($("auth-modal"));
}

function setAuthMode(mode) {
  const tabLogin = $("tab-login");
  const tabRegister = $("tab-register");
  const regGroup = $("reg-name-group");
  const submit = $("auth-submit-btn");

  if (mode === "register") {
    tabLogin.classList.remove("active");
    tabRegister.classList.add("active");
    show(regGroup);
    submit.textContent = "Create Account";
    submit.dataset.mode = "register";
  } else {
    tabRegister.classList.remove("active");
    tabLogin.classList.add("active");
    hide(regGroup);
    submit.textContent = "Sign In";
    submit.dataset.mode = "login";
  }
}

function syncAuthUi() {
  const user = getUser();
  const authLinks = $("auth-links");
  const profile = $("user-profile");
  const name = $("user-display-name");

  if (getToken() && user) {
    hide(authLinks);
    name.textContent = user.name || user.email || "User";
    show(profile);
  } else {
    show(authLinks);
    hide(profile);
  }
}

function setSentimentBadge(sentiment) {
  const el = $("badge-sentiment");
  el.classList.remove("positive", "neutral", "negative");
  const label = sentiment ? sentiment[0].toUpperCase() + sentiment.slice(1) : "Neutral";
  el.textContent = label;
  el.classList.add(sentiment || "neutral");
}

function setUrgencyBadge(urgency) {
  const el = $("badge-urgency");
  el.classList.remove("urgency-high", "urgency-medium", "urgency-low");
  const label = urgency ? urgency[0].toUpperCase() + urgency.slice(1) : "Low";
  el.textContent = `Urgency: ${label}`;
  const cls =
    urgency === "high" ? "urgency-high" : urgency === "medium" ? "urgency-medium" : "urgency-low";
  el.classList.add(cls);
}

function renderIndicators(items) {
  const list = $("indicators-list");
  list.innerHTML = "";
  for (const item of items || []) {
    const li = document.createElement("li");
    li.textContent = item;
    list.appendChild(li);
  }
}

function setConfidence(value) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  $("confidence-percentage").textContent = `${pct}%`;
  $("confidence-bar").style.width = `${pct}%`;
}

function renderAnalysis(result) {
  setSentimentBadge(result.sentiment);
  setUrgencyBadge(result.urgency);
  setConfidence(result.confidence);
  renderIndicators(result.indicators || []);
  $("suggested-action-text").textContent = result.suggestedAction || "Review and respond promptly.";

  const replyLength = $("replyLength").value || "short";
  const reply = replyLength === "detailed" ? result.detailedReply : result.shortReply;
  $("reply-length-display").textContent = replyLength === "detailed" ? "Detailed" : "Short";
  $("reply-body-text").textContent = reply || "No reply generated.";

  show($("results-box"));
}

async function loadHistory() {
  const container = $("history-container");
  if (!getToken()) {
    container.innerHTML =
      '<div style="color: var(--text-muted); text-align: center; padding: 40px 0; font-size: 14px;">Log in to view your history.</div>';
    return;
  }

  try {
    const data = await apiFetch("/api/sentiment/history", { method: "GET" });
    const items = Array.isArray(data) ? data : [];
    if (items.length === 0) {
      container.innerHTML =
        '<div style="color: var(--text-muted); text-align: center; padding: 40px 0; font-size: 14px;">No history yet. Run an analysis to save it.</div>';
      return;
    }

    container.innerHTML = "";
    for (const item of items) {
      const card = document.createElement("div");
      card.className = "history-item";
      const createdAt = item.createdAt ? new Date(item.createdAt).toLocaleString() : "";
      card.innerHTML = `
        <div class="history-item-header">
          <div class="history-item-sender">${escapeHtml(item.sender || "Unknown")}</div>
          <div style="font-size: 12px; color: var(--text-muted);">${escapeHtml(createdAt)}</div>
        </div>
        <div class="history-item-subject">${escapeHtml(item.subject || "No subject")}</div>
        <div class="history-item-body">${escapeHtml(item.body || "")}</div>
      `;
      card.addEventListener("click", () => {
        const text = item.body || "";
        $("senderName").value = item.sender || "";
        $("subject").value = item.subject || "";
        $("feedbackText").value = text;
        navigate("/analyze");
      });
      container.appendChild(card);
    }
  } catch (e) {
    container.innerHTML =
      `<div style="color: var(--negative); text-align: center; padding: 40px 0; font-size: 14px;">Failed to load history: ${escapeHtml(e.message || "Error")}</div>`;
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function setActiveNav(pathname) {
  const links = [
    { id: "nav-home", path: "/" },
    { id: "nav-dashboard", path: "/dashboard" },
    { id: "nav-history", path: "/history" },
    { id: "nav-analyze", path: "/analyze" },
  ];

  for (const { id, path } of links) {
    const el = $(id);
    if (pathname === path) {
      el.style.color = "var(--accent)";
    } else {
      el.style.color = "";
    }
  }
}

function applyRoute(pathname) {
  const isAuthed = Boolean(getToken());

  const dashboard = $("page-dashboard");
  const hero = $("page-hero");

  const protectedRoutes = new Set(["/dashboard", "/history", "/analyze"]);
  if (protectedRoutes.has(pathname) && !isAuthed) {
    openAuthModal("login");
    pathname = "/";
    window.history.replaceState({}, "", pathname);
  }

  setActiveNav(pathname);

  if (pathname === "/") {
    show(hero);
    show(dashboard);
  } else if (pathname === "/dashboard") {
    hide(hero);
    show(dashboard);
  } else if (pathname === "/history") {
    hide(hero);
    show(dashboard);
    window.scrollTo({ top: $("history-container").offsetTop - 90, behavior: "smooth" });
  } else if (pathname === "/analyze") {
    hide(hero);
    show(dashboard);
    window.scrollTo({ top: $("analyzer-form").offsetTop - 90, behavior: "smooth" });
  } else {
    show(hero);
    show(dashboard);
  }

  if (pathname === "/history") {
    void loadHistory();
  }
}

function navigate(pathname) {
  window.history.pushState({}, "", pathname);
  applyRoute(pathname);
}

function installRouting() {
  document.body.addEventListener("click", (e) => {
    const a = e.target instanceof Element ? e.target.closest("a[data-link]") : null;
    if (!a) return;
    const href = a.getAttribute("href");
    if (!href) return;
    e.preventDefault();
    navigate(href);
  });

  window.addEventListener("popstate", () => {
    applyRoute(window.location.pathname);
  });
}

function installAuth() {
  $("login-btn").addEventListener("click", () => openAuthModal("login"));
  $("logout-btn").addEventListener("click", () => {
    clearSession();
    syncAuthUi();
    hide($("results-box"));
    navigate("/");
  });
  $("modal-close-btn").addEventListener("click", closeAuthModal);
  $("auth-modal").addEventListener("click", (e) => {
    if (e.target === $("auth-modal")) closeAuthModal();
  });

  $("tab-login").addEventListener("click", () => setAuthMode("login"));
  $("tab-register").addEventListener("click", () => setAuthMode("register"));

  $("auth-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAuthError();

    const mode = $("auth-submit-btn").dataset.mode || "login";
    const email = $("authEmail").value.trim();
    const password = $("authPassword").value;
    const name = $("authName").value.trim();

    try {
      const payload =
        mode === "register"
          ? { name, email, password }
          : { email, password };

      const data = await apiFetch(`/api/auth/${mode === "register" ? "register" : "login"}`, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (!data || typeof data !== "object" || !data.token || !data.user) {
        throw new Error("Unexpected auth response");
      }

      setSession({ token: data.token, user: data.user });
      syncAuthUi();
      closeAuthModal();
      void loadHistory();
      showBanner("Signed in successfully.");
      navigate("/dashboard");
    } catch (err) {
      showAuthError(err.message || "Authentication failed");
    }
  });
}

function installAnalyzer() {
  $("logo-btn").addEventListener("click", () => navigate("/"));

  $("analyzer-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!getToken()) {
      openAuthModal("login");
      return;
    }

    const senderName = $("senderName").value.trim();
    const subject = $("subject").value.trim();
    const text = $("feedbackText").value.trim();
    const replyTone = $("replyTone").value;
    const replyLength = $("replyLength").value;

    if (!senderName || !subject || !text) {
      return;
    }

    try {
      setLoading(true, "Analyzing sentiment…");
      hide($("results-box"));

      const result = await apiFetch("/api/sentiment/full", {
        method: "POST",
        body: JSON.stringify({ text, senderName, subject }),
      });

      if (!result || typeof result !== "object") {
        throw new Error("Unexpected analysis response");
      }

      const finalResult = {
        ...result,
        shortReply: result.shortReply,
        detailedReply: result.detailedReply,
      };

      renderAnalysis(finalResult);

      setLoading(true, "Generating reply…");
      try {
        const replyRes = await apiFetch("/api/sentiment/reply", {
          method: "POST",
          body: JSON.stringify({
            emailSubject: subject,
            emailBody: text,
            senderName,
            sentiment: finalResult.sentiment,
            tone: replyTone,
            length: replyLength,
          }),
        });
        if (replyRes && typeof replyRes === "object" && typeof replyRes.reply === "string") {
          if (replyLength === "detailed") {
            finalResult.detailedReply = replyRes.reply;
          } else {
            finalResult.shortReply = replyRes.reply;
          }
          renderAnalysis(finalResult);
        }
      } catch {}

      showBanner("Analysis processed successfully!");
      void loadHistory();
    } catch (err) {
      showBanner(err.message || "Failed to analyze.");
    } finally {
      setLoading(false);
    }
  });

  $("replyLength").addEventListener("change", () => {
    const current = $("reply-body-text").textContent || "";
    if (!current.trim()) return;
  });

  $("copy-reply-btn").addEventListener("click", async () => {
    const text = $("reply-body-text").textContent || "";
    try {
      await navigator.clipboard.writeText(text);
      showBanner("Copied to clipboard.");
    } catch {
      showBanner("Copy failed.");
    }
  });
}

function bootstrap() {
  hide($("results-box"));
  hide($("success-banner"));
  hide($("auth-modal"));
  setLoading(false);

  installRouting();
  installAuth();
  installAnalyzer();
  syncAuthUi();
  applyRoute(window.location.pathname);
}

bootstrap();
