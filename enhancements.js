/* SMART ACADEMY V13 — additive UX enhancements */
(() => {
  "use strict";
  const $ = (selector, root=document) => root.querySelector(selector);
  const search = $("#globalSearch");
  const wrap = search?.closest(".search-wrap");
  if (!search || !wrap) return;

  const panel = document.createElement("div");
  panel.className = "command-results";
  panel.id = "smartCommandResults";
  panel.setAttribute("role", "listbox");
  panel.setAttribute("aria-label", "Navigation search results");
  wrap.appendChild(panel);

  const getPages = () => {
    const seen = new Set();
    return [...document.querySelectorAll("#sidebarNav [data-page]")]
      .map(el => ({page:el.dataset.page, label:el.textContent.trim().replace(/\s+/g," "), icon:el.querySelector(".nav-icon")?.textContent.trim() || "→"}))
      .filter(item => item.page && !seen.has(item.page) && seen.add(item.page));
  };
  const close = () => panel.classList.remove("is-open");
  const open = () => panel.classList.add("is-open");
  const run = (page) => {
    const target = document.querySelector(`#sidebarNav [data-page="${CSS.escape(page)}"]`);
    if (target) { target.click(); close(); search.value=""; search.blur(); }
  };
  const render = (term="") => {
    const q = term.trim().toLowerCase();
    const pages = getPages().filter(item => !q || item.label.toLowerCase().includes(q) || item.page.includes(q));
    panel.innerHTML = `<div class="command-results-head">${q ? "Matching sections" : "Quick navigation"}</div>` +
      (pages.length ? pages.map(item => `<button class="command-result" type="button" role="option" data-command-page="${item.page}"><span class="command-result-icon">${item.icon.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}</span><span class="command-result-copy"><strong>${item.label.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}</strong><small>Open ${item.label}</small></span><span aria-hidden="true">↗</span></button>`).join("") : `<div class="command-empty">No matching sections. Try another keyword.</div>`);
    open();
  };
  search.addEventListener("focus", () => render(search.value));
  search.addEventListener("input", () => render(search.value));
  search.addEventListener("keydown", event => {
    if (event.key === "Escape") { close(); search.value=""; search.blur(); }
    if (event.key === "Enter") {
      const first = $(".command-result", panel);
      if (first) { event.preventDefault(); run(first.dataset.commandPage); }
    }
    if (event.key === "ArrowDown") { const first=$(".command-result",panel); if(first){event.preventDefault();first.focus();} }
  });
  panel.addEventListener("click", event => {
    const button = event.target.closest("[data-command-page]");
    if (button) run(button.dataset.commandPage);
  });
  document.addEventListener("click", event => { if (!wrap.contains(event.target)) close(); });
  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); search.focus(); search.select(); }
    if (event.key === "Escape") close();
  });
  // Make the shortcut hint platform-neutral.
  const hint = $("kbd", wrap);
  if (hint) hint.textContent = "CTRL K";
})();
