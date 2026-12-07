/* SMART ACADEMY V16 — Focus Mode
   Lightweight, local-only study timer. Does not change Supabase data. */
(() => {
  "use strict";
  if (document.getElementById("saFocusLauncher")) return;

  const storageKey = () => {
    try { const id = typeof window.smartAcademyGetUserId === "function" ? window.smartAcademyGetUserId() : null; return `smart-academy-focus-v20:${id || "guest"}`; }
    catch { return "smart-academy-focus-v20:guest"; }
  };
  const readSaved = () => {
    try {
      const v = JSON.parse(localStorage.getItem(storageKey()) || "{}");
      return { completed: Number.isFinite(v.completed) ? v.completed : 0 };
    } catch { return { completed: 0 }; }
  };
  let completed = readSaved().completed;
  let duration = 25 * 60;
  let remaining = duration;
  let running = false;
  let interval = null;

  const style = document.createElement("style");
  style.textContent = `
    #saFocusLauncher{position:fixed;right:22px;bottom:88px;z-index:9998;border:1px solid var(--border-color,rgba(255,255,255,.16));border-radius:999px;padding:12px 17px;background:var(--card-bg,#111827);color:var(--text-color,#fff);box-shadow:0 10px 30px #0003;font:600 13px/1.2 inherit;cursor:pointer}
    #saFocusPanel{position:fixed;right:22px;bottom:145px;z-index:9999;width:min(330px,calc(100vw - 32px));padding:22px;border:1px solid var(--border-color,rgba(255,255,255,.16));border-radius:22px;background:var(--card-bg,#111827);color:var(--text-color,#fff);box-shadow:0 20px 60px #0005;font-family:inherit}
    #saFocusPanel[hidden]{display:none}#saFocusPanel h2{margin:0 0 6px;font-size:18px}#saFocusPanel p{margin:0;color:var(--muted-color,#9ca3af);font-size:13px}
    #saFocusTime{font-size:48px;font-weight:750;letter-spacing:-2px;text-align:center;margin:22px 0 8px;font-variant-numeric:tabular-nums}
    #saFocusCount{text-align:center;font-size:12px;color:var(--muted-color,#9ca3af);margin-bottom:18px}
    .sa-focus-actions{display:flex;gap:8px}.sa-focus-actions button{flex:1;border:1px solid var(--border-color,rgba(255,255,255,.16));border-radius:12px;padding:11px;background:transparent;color:inherit;font:600 13px inherit;cursor:pointer}
    .sa-focus-actions .sa-focus-primary{background:var(--primary-color,#398bff);border-color:transparent;color:white}
    #saFocusPanel select{margin-top:15px;width:100%;padding:10px;border-radius:10px;border:1px solid var(--border-color,rgba(255,255,255,.16));background:transparent;color:inherit}
    #saFocusPanel select option{color:#111}#saFocusClose{position:absolute;right:14px;top:12px;background:none;border:0;color:inherit;font-size:22px;cursor:pointer}
    @media(max-width:600px){#saFocusLauncher{right:14px;bottom:78px}#saFocusPanel{right:16px;bottom:135px}}
  `;
  document.head.appendChild(style);

  const launcher = document.createElement("button");
  launcher.id = "saFocusLauncher";
  launcher.type = "button";
  launcher.textContent = "◷ Focus";
  launcher.setAttribute("aria-expanded", "false");
  launcher.setAttribute("aria-controls", "saFocusPanel");

  const panel = document.createElement("section");
  panel.id = "saFocusPanel";
  panel.hidden = true;
  panel.setAttribute("aria-label", "Study focus timer");
  panel.innerHTML = `
    <button id="saFocusClose" type="button" aria-label="Close focus timer">×</button>
    <h2>Focus Mode</h2><p>One task at a time. You've got this.</p>
    <select id="saFocusLength" aria-label="Focus session length">
      <option value="15">15-minute focus</option><option value="25" selected>25-minute focus</option><option value="45">45-minute focus</option>
    </select>
    <div id="saFocusTime" role="timer" aria-live="off">25:00</div>
    <div id="saFocusCount" aria-live="polite">Completed sessions: ${completed}</div>
    <div class="sa-focus-actions">
      <button id="saFocusStart" class="sa-focus-primary" type="button">Start</button>
      <button id="saFocusReset" type="button">Reset</button>
    </div>`;
  document.body.append(launcher, panel);

  const timeEl = panel.querySelector("#saFocusTime");
  const countEl = panel.querySelector("#saFocusCount");
  const startBtn = panel.querySelector("#saFocusStart");
  const format = n => `${String(Math.floor(n / 60)).padStart(2,"0")}:${String(n % 60).padStart(2,"0")}`;
  const render = () => {
    timeEl.textContent = format(remaining);
    countEl.textContent = `Completed sessions: ${completed}`;
    startBtn.textContent = running ? "Pause" : "Start";
  };
  const stop = () => { running = false; clearInterval(interval); interval = null; render(); };
  const save = () => { try { localStorage.setItem(storageKey(), JSON.stringify({completed})); } catch {} };
  const finish = () => {
    stop(); completed++; save(); remaining = duration; render();
    countEl.textContent = `Session complete! Total completed: ${completed}`;
    try { document.dispatchEvent(new CustomEvent("smartacademy:focus-complete", {detail:{completed}})); } catch {}
  };

  launcher.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    launcher.setAttribute("aria-expanded", String(!panel.hidden));
    if (!panel.hidden) startBtn.focus();
  });
  panel.querySelector("#saFocusClose").addEventListener("click", () => {
    panel.hidden = true; launcher.setAttribute("aria-expanded","false"); launcher.focus();
  });
  panel.querySelector("#saFocusLength").addEventListener("change", e => {
    stop(); duration = Number(e.target.value) * 60; remaining = duration; render();
  });
  startBtn.addEventListener("click", () => {
    if (running) { stop(); return; }
    running = true; render();
    interval = setInterval(() => {
      remaining--;
      if (remaining <= 0) { finish(); return; }
      render();
    }, 1000);
  });
  panel.querySelector("#saFocusReset").addEventListener("click", () => {
    stop(); remaining = duration; render();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !panel.hidden) {
      panel.hidden = true; launcher.setAttribute("aria-expanded","false");
    }
  });
  render();
})();
