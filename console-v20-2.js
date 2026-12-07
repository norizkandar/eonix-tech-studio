(() => {
  "use strict";

  const DEFAULT_API_BASE = "https://vulora-ai-2.onrender.com";
  const ENDPOINT_KEY = "smart-academy-vulora-endpoint";
  const STORE_PREFIX = "smart-academy-console-v202";
  const MAX_CONVERSATIONS = 40;
  const MAX_MESSAGES = 80;
  const MAX_INPUT = 6000;
  const REQUEST_TIMEOUT_MS = 45000;
  const $ = (id) => document.getElementById(id);

  let activeSection = "overview";
  let busy = false;
  let statusSnapshot = null;
  let lastError = "";
  let lastSuccessAt = null;
  let retryText = "";
  let conversations = [];
  let activeConversationId = null;
  let loadedScope = null;
  let apiBase = DEFAULT_API_BASE;
  let requestController = null;

  function userScope() {
    try {
      const id = window.smartAcademyGetUserId?.();
      return id ? String(id) : "guest";
    } catch (_) { return "guest"; }
  }
  function storageKey() { return `${STORE_PREFIX}:${userScope()}`; }
  function safeRead(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; }
    catch (_) { return fallback; }
  }
  function loadEndpoint() {
    try {
      const saved = localStorage.getItem(ENDPOINT_KEY);
      if (saved) apiBase = normalizeEndpoint(saved);
    } catch (_) {}
  }
  function normalizeEndpoint(value) {
    const url = new URL(value);
    if (!["https:", "http:"].includes(url.protocol)) throw new Error("Use an HTTPS endpoint.");
    if (url.protocol === "http:" && !["localhost", "127.0.0.1"].includes(url.hostname)) {
      throw new Error("Public VULORA endpoints must use HTTPS.");
    }
    return url.origin + url.pathname.replace(/\/+$/, "");
  }
  function loadConversations() {
    loadedScope = userScope();
    const data = safeRead(storageKey(), []);
    conversations = Array.isArray(data) ? data.filter(c =>
      c && typeof c.id === "string" && typeof c.title === "string" &&
      Array.isArray(c.messages)
    ).slice(0, MAX_CONVERSATIONS) : [];
    conversations.forEach(c => {
      c.messages = c.messages.filter(m =>
        m && ["user", "assistant"].includes(m.role) && typeof m.content === "string"
      ).slice(-MAX_MESSAGES);
    });
    activeConversationId = conversations[0]?.id || null;
  }
  function persist() {
    try {
      conversations = conversations.slice(0, MAX_CONVERSATIONS);
      localStorage.setItem(storageKey(), JSON.stringify(conversations));
    } catch (_) { setNotice("Conversation history could not be saved in this browser.", "error"); }
  }
  function activeConversation() {
    return conversations.find(c => c.id === activeConversationId) || null;
  }
  function makeId() {
    return (window.crypto?.randomUUID?.() || `c-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, ch => ({
      "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
    })[ch]);
  }
  function setNotice(message, type = "info") {
    const el = $("sa-console-notice");
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
    el.hidden = !message;
  }
  function currentMode() {
    return $("sa-console-mode")?.value === "quality" ? "quality" : "fast";
  }
  function createConversation() {
    const item = { id: makeId(), title: "New conversation", mode: currentMode(), updatedAt: new Date().toISOString(), messages: [] };
    conversations.unshift(item);
    activeConversationId = item.id;
    persist();
    renderConversationList();
    renderMessages();
    setNotice("New conversation created.", "success");
  }
  function updateTitleFromPrompt(conversation, prompt) {
    if (conversation.title !== "New conversation") return;
    conversation.title = prompt.replace(/\s+/g, " ").slice(0, 42) || "New conversation";
  }
  function renderConversationList() {
    const list = $("sa-console-history");
    if (!list) return;
    if (!conversations.length) {
      list.innerHTML = '<div class="sa-console-empty-history">No conversations yet. Start a new chat.</div>';
      return;
    }
    list.innerHTML = conversations.map(c => `
      <div class="sa-console-history-item ${c.id === activeConversationId ? "active" : ""}">
        <button type="button" class="sa-console-history-open" data-open-conversation="${escapeHTML(c.id)}">
          <strong>${escapeHTML(c.title)}</strong>
          <small>${c.messages.length} messages</small>
        </button>
        <button type="button" class="sa-console-history-menu" data-rename-conversation="${escapeHTML(c.id)}" aria-label="Rename conversation" title="Rename">✎</button>
        <button type="button" class="sa-console-history-menu danger" data-delete-conversation="${escapeHTML(c.id)}" aria-label="Delete conversation" title="Delete">×</button>
      </div>`).join("");
  }
  function renderMessages() {
    const list = $("sa-console-messages");
    if (!list) return;
    const conversation = activeConversation();
    list.replaceChildren();
    if (!conversation || !conversation.messages.length) {
      const empty = document.createElement("div");
      empty.className = "sa-console-welcome";
      empty.innerHTML = '<span class="sa-console-orb">V</span><p class="eyebrow">VULORA AI · STUDY INTELLIGENCE</p><h2>What would you like to understand?</h2><p>Ask a question, explore a concept or work through a learning challenge.</p>';
      list.append(empty);
      return;
    }
    conversation.messages.forEach((message, index) => {
      const article = document.createElement("article");
      article.className = `sa-console-message ${message.role}`;
      const header = document.createElement("header");
      const who = document.createElement("strong");
      who.textContent = message.role === "user" ? "YOU" : "VULORA AI";
      header.append(who);
      if (message.role === "assistant") {
        const copy = document.createElement("button");
        copy.type = "button"; copy.className = "sa-console-copy";
        copy.textContent = "Copy"; copy.dataset.copyMessage = String(index);
        header.append(copy);
      }
      const body = document.createElement("div");
      body.className = "sa-console-message-body";
      body.textContent = message.content;
      article.append(header, body);
      if (message.meta) {
        const meta = document.createElement("small");
        meta.className = "sa-console-message-meta";
        meta.textContent = message.meta;
        article.append(meta);
      }
      list.append(article);
    });
    list.scrollTop = list.scrollHeight;
  }
  function renderOverview() {
    const provider = statusSnapshot?.provider || "Not reported by API";
    const model = statusSnapshot?.model || statusSnapshot?.model_name || statusSnapshot?.active_model || "Not reported by API";
    const connected = statusSnapshot?.ok === true;
    const statusText = connected ? "Connected" : lastError ? "Connection unavailable" : "Not checked";
    const section = $("sa-console-page");
    section.innerHTML = `
      <div class="sa-console-page-head"><div><p class="eyebrow">CONSOLE / OVERVIEW</p><h1>AI Command Center</h1><p>One workspace for VULORA AI connectivity, conversations and preferences.</p></div><button class="sa-console-primary" data-console-section="assistant">Open VULORA AI ↗</button></div>
      <div class="sa-console-overview-grid">
        <article class="sa-console-stat"><span>AI SERVICE</span><strong class="${connected ? "good" : "neutral"}">${escapeHTML(statusText)}</strong><small>${escapeHTML(apiBase)}</small></article>
        <article class="sa-console-stat"><span>ACTIVE PROVIDER</span><strong>${escapeHTML(provider)}</strong><small>Reported by VULORA status API</small></article>
        <article class="sa-console-stat"><span>MODEL INFORMATION</span><strong>${escapeHTML(model)}</strong><small>Only shown when reported by the API</small></article>
        <article class="sa-console-stat"><span>SELECTED MODE</span><strong>${escapeHTML(localStorage.getItem("sa-console-mode") || "fast").toUpperCase()}</strong><small>Mode is sent with each chat request</small></article>
      </div>
      <div class="sa-console-overview-bottom">
        <article class="sa-console-panel"><p class="eyebrow">RECENT ACTIVITY</p><h2>Conversation activity</h2><p>${conversations.length} saved conversation${conversations.length === 1 ? "" : "s"} on this device.</p><p class="muted">${lastSuccessAt ? `Last successful status check: ${new Date(lastSuccessAt).toLocaleString()}` : "No successful status check recorded in this browser."}</p><button class="sa-console-secondary" data-console-section="history">View history</button></article>
        <article class="sa-console-panel"><p class="eyebrow">VULORA AI</p><h2>Independent intelligence service</h2><p>Smart Academy connects to the configured VULORA AI service. Provider credentials remain on the AI server.</p><p class="powered">POWERED BY VULORA AI</p></article>
      </div>`;
  }
  function renderConnection() {
    const provider = statusSnapshot?.provider || "Not reported";
    const model = statusSnapshot?.model || statusSnapshot?.model_name || statusSnapshot?.active_model || "Not reported";
    const stateText = statusSnapshot?.ok === true ? "Online" : lastError ? "Unavailable" : "Not checked";
    $("sa-console-page").innerHTML = `
      <div class="sa-console-page-head"><div><p class="eyebrow">CONSOLE / AI CONNECTION</p><h1>Connection Center</h1><p>Configure the VULORA AI endpoint and verify its live status.</p></div></div>
      <article class="sa-console-panel sa-console-connection">
        <label for="sa-console-endpoint">VULORA AI API base URL</label>
        <input id="sa-console-endpoint" type="url" spellcheck="false" value="${escapeHTML(apiBase)}" autocomplete="url">
        <div class="sa-console-connection-actions"><button class="sa-console-secondary" id="sa-console-save-endpoint">Save endpoint</button><button class="sa-console-primary" id="sa-console-test">Test connection</button><button class="sa-console-secondary" id="sa-console-refresh">Refresh status</button></div>
        <div class="sa-console-detail-grid">
          <div><span>CONNECTION</span><strong>${escapeHTML(stateText)}</strong></div>
          <div><span>PROVIDER</span><strong>${escapeHTML(provider)}</strong></div>
          <div><span>MODEL</span><strong>${escapeHTML(model)}</strong></div>
          <div><span>LAST SUCCESS</span><strong>${lastSuccessAt ? escapeHTML(new Date(lastSuccessAt).toLocaleString()) : "Not available"}</strong></div>
        </div>
        <div class="sa-console-error" ${lastError ? "" : "hidden"}><strong>Connection details</strong><p>${escapeHTML(lastError)}</p></div>
        <p class="muted">Endpoint is stored in this browser. No API key is requested or stored here. Configure provider secrets only in the VULORA server environment.</p>
      </article>`;
  }
  function renderProviderStatus() {
    const provider = statusSnapshot?.provider || "Not reported by VULORA AI";
    const stateText = statusSnapshot?.ok === true ? "Available" : "Not confirmed";
    $("sa-console-page").innerHTML = `
      <div class="sa-console-page-head"><div><p class="eyebrow">CONSOLE / AI PROVIDER STATUS</p><h1>Provider Status</h1><p>Live provider information returned by the VULORA AI status endpoint.</p></div><button class="sa-console-secondary" id="sa-console-refresh">Refresh status</button></div>
      <article class="sa-console-panel sa-console-connection">
        <div class="sa-console-detail-grid">
          <div><span>SERVICE STATUS</span><strong>${escapeHTML(stateText)}</strong></div>
          <div><span>ACTIVE PROVIDER</span><strong>${escapeHTML(provider)}</strong></div>
          <div><span>STATUS CHECK</span><strong>${lastSuccessAt ? escapeHTML(new Date(lastSuccessAt).toLocaleString()) : "Not available"}</strong></div>
          <div><span>ENDPOINT</span><strong>${escapeHTML(apiBase)}</strong></div>
        </div>
        <p class="muted">Only the active provider field returned by VULORA AI is displayed. This project archive does not include a provider-discovery endpoint or a complete provider inventory.</p>
        ${lastError ? `<div class="sa-console-error"><strong>Latest connection error</strong><p>${escapeHTML(lastError)}</p></div>` : ""}
      </article>`;
  }
  function renderModelInformation() {
    const model = statusSnapshot?.model || statusSnapshot?.model_name || statusSnapshot?.active_model || "";
    $("sa-console-page").innerHTML = `
      <div class="sa-console-page-head"><div><p class="eyebrow">CONSOLE / MODEL INFORMATION</p><h1>Model Information</h1><p>Model metadata is shown only when VULORA AI reports it.</p></div><button class="sa-console-secondary" id="sa-console-refresh">Refresh status</button></div>
      <article class="sa-console-panel sa-console-connection">
        <div class="sa-console-detail-grid">
          <div><span>REPORTED MODEL</span><strong>${escapeHTML(model || "Not reported by API")}</strong></div>
          <div><span>ACTIVE PROVIDER</span><strong>${escapeHTML(statusSnapshot?.provider || "Not reported by API")}</strong></div>
          <div><span>FAST MODE</span><strong>API mode value</strong></div>
          <div><span>QUALITY MODE</span><strong>API mode value</strong></div>
        </div>
        <p class="muted">The existing V20.1 API accepts the fast and quality mode values. Exact model IDs and routing rules are not included in the supplied VULORA documentation, so this screen does not guess them.</p>
      </article>`;
  }
  function renderPreferences() {
    $("sa-console-page").innerHTML = `
      <div class="sa-console-page-head"><div><p class="eyebrow">CONSOLE / AI PREFERENCES</p><h1>AI Preferences</h1><p>Choose the default response mode used for new conversations.</p></div></div>
      <article class="sa-console-panel sa-console-preferences">
        <label for="sa-console-default-mode">Default AI mode</label>
        <select id="sa-console-default-mode"><option value="fast">Fast mode</option><option value="quality">Quality mode</option></select>
        <p class="muted">Fast and Quality are the VULORA API mode values already used by V20.1. Provider/model selection remains controlled by VULORA AI.</p>
        <button class="sa-console-primary" id="sa-console-save-preferences">Save preferences</button>
      </article>`;
    $("sa-console-default-mode").value = localStorage.getItem("sa-console-mode") || "fast";
  }
  function renderHistoryPage() {
    $("sa-console-page").innerHTML = `
      <div class="sa-console-page-head"><div><p class="eyebrow">CONSOLE / CONVERSATION HISTORY</p><h1>Conversation History</h1><p>Saved locally in this browser and separated by Smart Academy account.</p></div><button class="sa-console-primary" data-console-section="assistant">Go to assistant</button></div>
      <div class="sa-console-history-page">${conversations.length ? conversations.map(c => `<article class="sa-console-history-card"><div><strong>${escapeHTML(c.title)}</strong><small>${c.messages.length} messages · ${escapeHTML(new Date(c.updatedAt).toLocaleString())}</small></div><div><button class="sa-console-secondary" data-open-conversation="${escapeHTML(c.id)}">Open</button><button class="sa-console-secondary" data-rename-conversation="${escapeHTML(c.id)}">Rename</button><button class="sa-console-danger" data-delete-conversation="${escapeHTML(c.id)}">Delete</button></div></article>`).join("") : '<p class="muted">No saved conversations yet.</p>'}</div>`;
  }
  function renderAssistant() {
    $("sa-console-page").innerHTML = `
      <div class="sa-console-chat-shell">
        <aside class="sa-console-chat-sidebar">
          <div class="sa-console-sidebar-head"><div><p class="eyebrow">VULORA AI</p><strong>Conversations</strong></div><button class="sa-console-primary compact" id="sa-console-new-chat">+ New</button></div>
          <div id="sa-console-history" class="sa-console-history"></div>
          <div class="sa-console-sidebar-foot">POWERED BY VULORA AI</div>
        </aside>
        <section class="sa-console-chat-main">
          <header class="sa-console-chat-head"><div class="sa-console-identity"><span class="sa-console-orb small">V</span><div><strong>VULORA AI Assistant</strong><small id="sa-console-live-status">${statusSnapshot?.ok === true ? "Connected" : "Connection not verified"}</small></div></div><div class="sa-console-chat-tools"><label>Mode <select id="sa-console-mode"><option value="fast">Fast</option><option value="quality">Quality</option></select></label><button class="sa-console-secondary" id="sa-console-clear">Clear chat</button></div></header>
          <div id="sa-console-notice" class="sa-console-notice" role="status" hidden></div>
          <div id="sa-console-messages" class="sa-console-messages" aria-live="polite"></div>
          <form id="sa-console-form" class="sa-console-composer"><textarea id="sa-console-input" maxlength="${MAX_INPUT}" rows="2" placeholder="Message VULORA AI…" aria-label="Message VULORA AI"></textarea><div class="sa-console-compose-foot"><span>Enter to send · Shift + Enter for a new line · ${MAX_INPUT.toLocaleString()} character limit</span><button class="sa-console-primary" id="sa-console-send" type="submit">Send ↑</button></div></form>
          <footer class="sa-console-chat-footer">POWERED BY VULORA AI <span>·</span> BEYOND THE GRADE</footer>
        </section>
      </div>`;
    renderConversationList();
    renderMessages();
    $("sa-console-mode").value = activeConversation()?.mode || localStorage.getItem("sa-console-mode") || "fast";
  }
  function renderSection() {
    document.querySelectorAll("[data-console-section]").forEach(el => el.classList.toggle("active", el.dataset.consoleSection === activeSection));
    if (activeSection === "overview") renderOverview();
    else if (activeSection === "assistant") renderAssistant();
    else if (activeSection === "connection") renderConnection();
    else if (activeSection === "provider") renderProviderStatus();
    else if (activeSection === "model") renderModelInformation();
    else if (activeSection === "history") renderHistoryPage();
    else if (activeSection === "preferences") renderPreferences();
  }
  function shellHTML() {
    return `<div class="sa-console">
      <aside class="sa-console-nav"><div class="sa-console-brand"><span class="sa-console-orb">⌘</span><div><strong>CONSOLE</strong><small>SMART ACADEMY</small></div></div>
        <p class="eyebrow nav-label">WORKSPACE</p>
        <nav aria-label="Console navigation">
          <button data-console-section="overview">◫ <span>Overview</span></button>
          <button data-console-section="assistant">✦ <span>VULORA AI Assistant</span></button>
          <button data-console-section="connection">⌁ <span>AI Connection</span></button>
          <button data-console-section="provider">◉ <span>AI Provider Status</span></button>
          <button data-console-section="model">▤ <span>Model Information</span></button>
          <button data-console-section="history">◷ <span>Conversation History</span></button>
          <button data-console-section="preferences">⚙ <span>AI Preferences</span></button>
        </nav>
        <div class="sa-console-nav-bottom"><span>BEYOND THE GRADE</span><strong>POWERED BY VULORA AI</strong></div>
      </aside>
      <main class="sa-console-main"><div id="sa-console-page"></div></main>
    </div>`;
  }
  function render() {
    if (loadedScope !== userScope()) loadConversations();
    const target = document.getElementById("content");
    if (!target) return;
    target.innerHTML = shellHTML();
    renderSection();
    checkStatus(false);
  }
  async function checkStatus(showMessage = true) {
    const statusEl = $("sa-console-live-status");
    if (statusEl) statusEl.textContent = "Checking VULORA AI…";
    try {
      const response = await fetch(`${apiBase}/api/status`, {
        method: "GET", cache: "no-store", headers: { "Accept": "application/json" },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      });
      let data = {};
      try { data = await response.json(); } catch (_) { throw new Error(`Status endpoint returned invalid JSON (${response.status}).`); }
      if (!response.ok || data.ok !== true) throw new Error(data.error || `VULORA status check failed (${response.status}).`);
      statusSnapshot = data;
      lastError = "";
      lastSuccessAt = new Date().toISOString();
      try { localStorage.setItem(`${STORE_PREFIX}:last-success`, lastSuccessAt); } catch (_) {}
      if (statusEl) statusEl.textContent = `Connected${data.provider ? ` · ${data.provider}` : ""}`;
      if (showMessage) setNotice("VULORA AI connection verified.", "success");
    } catch (error) {
      statusSnapshot = null;
      lastError = error.name === "TimeoutError" ? "Connection timed out. Check the endpoint and server availability." : (error.message || "Unable to reach VULORA AI.");
      if (statusEl) statusEl.textContent = "Connection unavailable";
      if (showMessage) setNotice(lastError, "error");
    }
    if (activeSection === "overview") renderOverview();
    if (activeSection === "connection") renderConnection();
    if (activeSection === "provider") renderProviderStatus();
    if (activeSection === "model") renderModelInformation();
  }
  async function sendMessage(text) {
    const prompt = String(text || "").trim();
    if (!prompt || busy) return;
    if (prompt.length > MAX_INPUT) return setNotice(`Message exceeds ${MAX_INPUT} characters.`, "error");
    let conversation = activeConversation();
    if (!conversation) { createConversation(); conversation = activeConversation(); }
    updateTitleFromPrompt(conversation, prompt);
    conversation.mode = currentMode();
    conversation.messages.push({ role: "user", content: prompt });
    conversation.updatedAt = new Date().toISOString();
    persist();
    renderConversationList();
    renderMessages();
    const input = $("sa-console-input");
    if (input) input.value = "";
    busy = true;
    retryText = prompt;
    const send = $("sa-console-send");
    if (send) { send.disabled = true; send.textContent = "Thinking…"; }
    setNotice("VULORA AI is generating a response…", "info");
    const pending = { role: "assistant", content: "VULORA AI is thinking…" };
    conversation.messages.push(pending);
    renderMessages();
    requestController = new AbortController();
    const timeout = setTimeout(() => requestController?.abort("timeout"), REQUEST_TIMEOUT_MS);
    try {
      const prior = conversation.messages.slice(0, -2).slice(-MAX_MESSAGES);
      const response = await fetch(`${apiBase}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "text/event-stream" },
        signal: requestController.signal,
        body: JSON.stringify({
          message: prompt,
          history: prior,
          mode: conversation.mode,
          assistant_type: "study",
          provider: "auto",
          document_context: ""
        })
      });
      if (!response.ok) {
        let detail = {};
        try { detail = await response.json(); } catch (_) {}
        throw new Error(detail.error || `VULORA AI request failed (${response.status}).`);
      }
      if (!response.body) throw new Error("This browser does not support streamed responses.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "", answer = "", meta = "";
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        buffer += decoder.decode(part.value, { stream: true });
        const events = buffer.split(/\r?\n\r?\n/);
        buffer = events.pop() || "";
        for (const event of events) {
          const line = event.split(/\r?\n/).find(x => x.startsWith("data:"));
          if (!line) continue;
          let data;
          try { data = JSON.parse(line.slice(5).trim()); } catch (_) { continue; }
          if (data.error) throw new Error(data.error);
          if (data.notice) setNotice(String(data.notice), "info");
          if (data.token) {
            answer += String(data.token);
            pending.content = answer;
            renderMessages();
          }
          if (data.done) meta = [data.provider, data.model].filter(Boolean).join(" · ");
        }
      }
      if (!answer.trim()) throw new Error("VULORA AI returned an empty response.");
      pending.content = answer;
      if (meta) pending.meta = meta;
      renderMessages();
      retryText = "";
      lastError = "";
      conversation.updatedAt = new Date().toISOString();
      persist();
      setNotice("Response received from VULORA AI.", "success");
    } catch (error) {
      conversation.messages.pop();
      renderMessages();
      retryText = prompt;
      const reason = error.name === "AbortError" ? "The request timed out or was cancelled. Check VULORA AI and retry." : (error.message || "Request failed.");
      lastError = reason;
      setNotice(`Unable to get a VULORA AI response. ${reason}`, "error");
      const failed = document.createElement("div");
      failed.className = "sa-console-retry";
      failed.innerHTML = `<span>Response failed. Your prompt is retained.</span><button type="button" id="sa-console-retry">Retry request</button>`;
      $("sa-console-messages")?.append(failed);
    } finally {
      clearTimeout(timeout);
      busy = false;
      requestController = null;
      const currentSend = $("sa-console-send");
      if (currentSend) { currentSend.disabled = false; currentSend.textContent = "Send ↑"; }
      renderConversationList();
      if (activeSection === "assistant") $("sa-console-messages")?.scrollTo({ top: $("sa-console-messages").scrollHeight, behavior: "smooth" });
    }
  }
  function changeSection(section) {
    if (!["overview", "assistant", "connection", "provider", "model", "history", "preferences"].includes(section)) return;
    activeSection = section;
    renderSection();
  }
  function deleteConversation(id) {
    const item = conversations.find(c => c.id === id);
    if (!item || !confirm(`Delete “${item.title}”? This cannot be undone.`)) return;
    conversations = conversations.filter(c => c.id !== id);
    if (activeConversationId === id) activeConversationId = conversations[0]?.id || null;
    persist();
    renderSection();
  }
  function renameConversation(id) {
    const item = conversations.find(c => c.id === id);
    if (!item) return;
    const next = prompt("Rename conversation:", item.title);
    if (next === null) return;
    const title = next.trim().slice(0, 64);
    if (!title) return setNotice("Conversation name cannot be empty.", "error");
    item.title = title;
    item.updatedAt = new Date().toISOString();
    persist();
    renderSection();
  }
  function bindEvents() {
    document.addEventListener("click", async event => {
      const section = event.target.closest("[data-console-section]");
      if (section) return changeSection(section.dataset.consoleSection);
      const open = event.target.closest("[data-open-conversation]");
      if (open) {
        activeConversationId = open.dataset.openConversation;
        if (activeSection === "history") activeSection = "assistant";
        renderSection(); return;
      }
      const rename = event.target.closest("[data-rename-conversation]");
      if (rename) return renameConversation(rename.dataset.renameConversation);
      const del = event.target.closest("[data-delete-conversation]");
      if (del) return deleteConversation(del.dataset.deleteConversation);
      if (event.target.closest("#sa-console-new-chat")) return createConversation();
      if (event.target.closest("#sa-console-clear")) {
        const c = activeConversation();
        if (!c || !c.messages.length) return setNotice("This conversation is already empty.", "info");
        if (!confirm("Clear all messages in this conversation?")) return;
        c.messages = []; c.updatedAt = new Date().toISOString(); persist(); renderMessages(); setNotice("Conversation cleared.", "success"); return;
      }
      const copy = event.target.closest("[data-copy-message]");
      if (copy) {
        const message = activeConversation()?.messages[Number(copy.dataset.copyMessage)];
        if (!message) return;
        try { await navigator.clipboard.writeText(message.content); setNotice("Response copied.", "success"); }
        catch (_) { setNotice("Clipboard access is unavailable in this browser.", "error"); }
        return;
      }
      if (event.target.closest("#sa-console-retry")) {
        if (retryText) {
          const c = activeConversation();
          const last = c?.messages[c.messages.length - 1];
          if (last?.role === "user" && last.content === retryText) c.messages.pop();
          persist();
          sendMessage(retryText);
        }
        return;
      }
      if (event.target.closest("#sa-console-test") || event.target.closest("#sa-console-refresh")) {
        const field = $("sa-console-endpoint");
        if (field) {
          try { apiBase = normalizeEndpoint(field.value.trim()); localStorage.setItem(ENDPOINT_KEY, apiBase); }
          catch (error) { return setNotice(error.message, "error"); }
        }
        return checkStatus(true);
      }
      if (event.target.closest("#sa-console-save-endpoint")) {
        try {
          apiBase = normalizeEndpoint($("sa-console-endpoint").value.trim());
          localStorage.setItem(ENDPOINT_KEY, apiBase);
          setNotice("Endpoint saved in this browser.", "success");
          return checkStatus(true);
        } catch (error) { setNotice(error.message, "error"); }
      }
      if (event.target.closest("#sa-console-save-preferences")) {
        const mode = $("sa-console-default-mode").value;
        localStorage.setItem("sa-console-mode", mode);
        setNotice("Default mode saved.", "success");
      }
    });
    document.addEventListener("submit", event => {
      if (event.target.id !== "sa-console-form") return;
      event.preventDefault();
      sendMessage($("sa-console-input")?.value || "");
    });
    document.addEventListener("keydown", event => {
      if (event.target.id === "sa-console-input" && event.key === "Enter" && !event.shiftKey) {
        event.preventDefault(); $("sa-console-form")?.requestSubmit();
      }
    });
    document.addEventListener("change", event => {
      if (event.target.id === "sa-console-mode") {
        const c = activeConversation(); if (c) { c.mode = event.target.value; persist(); }
      }
    });
  }
  function init() {
    loadEndpoint();
    loadConversations();
    try { lastSuccessAt = localStorage.getItem(`${STORE_PREFIX}:last-success`) || null; } catch (_) { lastSuccessAt = null; }
    bindEvents();
  }
  window.renderSmartAcademyConsole = render;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();