/* SMART ACADEMY V20 — PERSONAL STUDY PLANNER
   Local-only utility. Per-authenticated-user storage; no backend sync is implied. */
(() => {
  "use strict";
  if (document.getElementById("saStudyPlannerLauncher")) return;

  const $ = (selector, root=document) => root.querySelector(selector);
  const MAX_TASKS = 100;
  const getUserId = () => {
    try { return typeof window.smartAcademyGetUserId === "function" ? window.smartAcademyGetUserId() : null; }
    catch { return null; }
  };
  const storageKey = () => `smart-academy-study-planner-v20:${getUserId() || "guest"}`;
  const safeText = (value, max=120) => typeof value === "string" ? value.trim().slice(0,max) : "";
  const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00`));
  const normalize = value => {
    if (!Array.isArray(value)) return [];
    return value.slice(0, MAX_TASKS).map(item => ({
      id: typeof item?.id === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(item.id) ? item.id : `task-${Math.random().toString(36).slice(2,11)}`,
      title: safeText(item?.title, 120),
      subject: safeText(item?.subject, 60),
      dueDate: validDate(item?.dueDate) ? item.dueDate : "",
      priority: ["low","medium","high"].includes(item?.priority) ? item.priority : "medium",
      done: item?.done === true,
      createdAt: Number.isFinite(item?.createdAt) ? item.createdAt : Date.now()
    })).filter(item => item.title);
  };
  const load = () => {
    try { return normalize(JSON.parse(localStorage.getItem(storageKey()) || "[]")); }
    catch { return []; }
  };
  let tasks = load();
  let filter = "all";
  let storageWarning = "";

  const style = document.createElement("style");
  style.textContent = `
    #saStudyPlannerLauncher{position:fixed;right:22px;bottom:24px;z-index:9997;border:1px solid var(--border-strong,#31536e);border-radius:999px;padding:12px 17px;background:var(--surface,#0c1b2e);color:var(--text,#dce8f2);box-shadow:0 10px 30px #0003;font:600 13px/1.2 inherit;cursor:pointer}
    #saStudyPlannerPanel{position:fixed;right:22px;bottom:78px;z-index:9999;width:min(410px,calc(100vw - 28px));max-height:min(78vh,720px);overflow:auto;padding:20px;border:1px solid var(--border-strong,#31536e);border-radius:20px;background:var(--bg-secondary,#091626);color:var(--text,#dce8f2);box-shadow:0 22px 70px #0007;font-family:inherit}
    #saStudyPlannerPanel[hidden]{display:none}
    #saStudyPlannerPanel h2{font-size:18px;margin:0 0 4px}#saStudyPlannerPanel .sa-sp-muted{font-size:12px;color:var(--muted,#8da6bc);line-height:1.5;margin:0 0 14px}
    #saStudyPlannerPanel .sa-sp-local{padding:8px 10px;border:1px solid rgba(54,191,255,.25);border-radius:10px;background:rgba(54,191,255,.07);font-size:11px;color:var(--text-secondary,#b6c8d8);margin-bottom:13px}
    #saStudyPlannerPanel form{display:grid;gap:8px}#saStudyPlannerPanel input,#saStudyPlannerPanel select{width:100%;min-width:0;padding:10px 11px;border:1px solid var(--border,#203a53);border-radius:10px;background:var(--surface,#0c1b2e);color:inherit;font:inherit;font-size:12px}
    #saStudyPlannerPanel .sa-sp-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}#saStudyPlannerPanel button{cursor:pointer;font:600 12px inherit}
    #saStudyPlannerPanel .sa-sp-add{border:0;border-radius:10px;padding:11px;background:var(--primary,#36bfff);color:#04111e}
    #saStudyPlannerPanel .sa-sp-filters{display:flex;gap:6px;margin:14px 0 10px;flex-wrap:wrap}#saStudyPlannerPanel .sa-sp-filter{border:1px solid var(--border,#203a53);border-radius:999px;padding:7px 10px;background:transparent;color:inherit}#saStudyPlannerPanel .sa-sp-filter[aria-pressed=true]{background:var(--primary-soft,#12334b);border-color:var(--primary,#36bfff);color:var(--primary,#36bfff)}
    #saStudyPlannerPanel .sa-sp-list{display:grid;gap:8px}#saStudyPlannerPanel .sa-sp-task{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:9px;align-items:start;padding:11px;border:1px solid var(--border,#203a53);border-radius:12px;background:var(--surface,#0c1b2e)}
    #saStudyPlannerPanel .sa-sp-task input{width:16px;height:16px;margin:2px 0 0;accent-color:var(--primary,#36bfff)}#saStudyPlannerPanel .sa-sp-task strong{display:block;font-size:12px;overflow-wrap:anywhere}#saStudyPlannerPanel .sa-sp-task small{display:block;margin-top:4px;color:var(--muted,#8da6bc);font-size:10px;line-height:1.5}
    #saStudyPlannerPanel .sa-sp-task.is-done strong{text-decoration:line-through;opacity:.6}#saStudyPlannerPanel .sa-sp-delete{border:0;background:transparent;color:var(--muted,#8da6bc);padding:4px 6px;font-size:17px}
    #saStudyPlannerPanel .sa-sp-empty{padding:20px 10px;text-align:center;color:var(--muted,#8da6bc);font-size:12px;border:1px dashed var(--border-strong,#31536e);border-radius:12px}
    #saStudyPlannerPanel .sa-sp-status{min-height:16px;margin:8px 0 0;color:var(--muted,#8da6bc);font-size:11px}
    #saStudyPlannerPanel .sa-sp-head{display:flex;align-items:start;justify-content:space-between;gap:10px}#saStudyPlannerPanel .sa-sp-close{border:0;background:transparent;color:inherit;font-size:22px;padding:0 4px}
    @media(max-width:600px){#saStudyPlannerLauncher{right:14px;bottom:20px}#saStudyPlannerPanel{right:14px;bottom:72px}}
    @media(prefers-reduced-motion:reduce){#saStudyPlannerPanel *{scroll-behavior:auto!important;transition:none!important}}
  `;
  document.head.appendChild(style);

  const launcher = document.createElement("button");
  launcher.id = "saStudyPlannerLauncher"; launcher.type = "button"; launcher.textContent = "▤ Study Planner";
  launcher.setAttribute("aria-expanded","false"); launcher.setAttribute("aria-controls","saStudyPlannerPanel");
  const panel = document.createElement("section");
  panel.id = "saStudyPlannerPanel"; panel.hidden = true; panel.setAttribute("aria-label","Personal study planner");
  panel.innerHTML = `
    <div class="sa-sp-head"><div><h2>Study Planner</h2><p class="sa-sp-muted">Organise your next study sessions.</p></div><button class="sa-sp-close" type="button" aria-label="Close study planner">×</button></div>
    <div class="sa-sp-local">DEVICE ONLY · Tasks are saved in this browser for the current account. They are not synced to Supabase or other devices.</div>
    <form id="saStudyPlannerForm">
      <input id="saStudyTaskTitle" maxlength="120" required placeholder="What do you need to study?" aria-label="Study task" />
      <div class="sa-sp-row"><input id="saStudyTaskSubject" maxlength="60" placeholder="Subject (optional)" aria-label="Subject" /><input id="saStudyTaskDate" type="date" aria-label="Due date" /></div>
      <div class="sa-sp-row"><select id="saStudyTaskPriority" aria-label="Priority"><option value="medium">Medium priority</option><option value="high">High priority</option><option value="low">Low priority</option></select><button class="sa-sp-add" type="submit">Add task</button></div>
    </form>
    <div class="sa-sp-filters" role="group" aria-label="Filter study tasks"><button class="sa-sp-filter" type="button" data-filter="all" aria-pressed="true">All</button><button class="sa-sp-filter" type="button" data-filter="active" aria-pressed="false">Active</button><button class="sa-sp-filter" type="button" data-filter="done" aria-pressed="false">Completed</button></div>
    <div id="saStudyPlannerList" class="sa-sp-list" aria-live="polite"></div><p id="saStudyPlannerStatus" class="sa-sp-status" role="status"></p>`;
  document.body.append(launcher,panel);

  const list = $("#saStudyPlannerList",panel), status = $("#saStudyPlannerStatus",panel);
  const persist = () => {
    try { localStorage.setItem(storageKey(),JSON.stringify(tasks)); storageWarning=""; return true; }
    catch { storageWarning="Browser storage is unavailable or full. Your latest change may not persist."; return false; }
  };
  const make = (tag, className, text) => { const el=document.createElement(tag); if(className) el.className=className; if(text!==undefined) el.textContent=text; return el; };
  const render = () => {
    list.replaceChildren();
    const visible=tasks.filter(task=>filter==="all" || (filter==="active"&&!task.done) || (filter==="done"&&task.done)).sort((a,b)=>Number(a.done)-Number(b.done) || (a.dueDate||"9999").localeCompare(b.dueDate||"9999") || b.createdAt-a.createdAt);
    if(!visible.length){list.append(make("div","sa-sp-empty",filter==="all"?"No study tasks yet. Add your first task above.":"No tasks in this filter."));}
    visible.forEach(task=>{
      const item=make("article",`sa-sp-task${task.done?" is-done":""}`);
      const check=document.createElement("input");check.type="checkbox";check.checked=task.done;check.setAttribute("aria-label",`Mark ${task.title} ${task.done?"active":"completed"}`);
      check.addEventListener("change",()=>{task.done=check.checked;persist();render();});
      const copy=make("div");copy.append(make("strong","",task.title));
      const details=[task.subject,task.dueDate?`Due ${task.dueDate}`:"No due date",`${task.priority[0].toUpperCase()+task.priority.slice(1)} priority`].filter(Boolean).join(" · ");
      copy.append(make("small","",details));
      const del=make("button","sa-sp-delete","×");del.type="button";del.setAttribute("aria-label",`Delete ${task.title}`);del.addEventListener("click",()=>{tasks=tasks.filter(t=>t.id!==task.id);persist();render();});
      item.append(check,copy,del);list.append(item);
    });
    status.textContent=storageWarning || `${tasks.filter(t=>!t.done).length} active · ${tasks.filter(t=>t.done).length} completed · ${tasks.length}/${MAX_TASKS} tasks`;
    panel.querySelectorAll("[data-filter]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.filter===filter)));
  };
  $("#saStudyPlannerForm",panel).addEventListener("submit",event=>{
    event.preventDefault();
    if(tasks.length>=MAX_TASKS){status.textContent=`Task limit reached (${MAX_TASKS}). Delete a task before adding another.`;return;}
    const title=safeText($("#saStudyTaskTitle",panel).value,120);
    const subject=safeText($("#saStudyTaskSubject",panel).value,60);
    const dueDate=$("#saStudyTaskDate",panel).value;
    if(!title){status.textContent="Enter a task title first.";return;}
    if(dueDate&&!validDate(dueDate)){status.textContent="Choose a valid due date.";return;}
    tasks.push({id:`task-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,title,subject,dueDate,priority:$("#saStudyTaskPriority",panel).value,done:false,createdAt:Date.now()});
    const saved=persist();event.target.reset();$("#saStudyTaskPriority",panel).value="medium";render();
    if(!saved)status.textContent=storageWarning;
  });
  panel.querySelectorAll("[data-filter]").forEach(button=>button.addEventListener("click",()=>{filter=button.dataset.filter;render();}));
  const close=()=>{panel.hidden=true;launcher.setAttribute("aria-expanded","false");};
  launcher.addEventListener("click",()=>{panel.hidden=!panel.hidden;launcher.setAttribute("aria-expanded",String(!panel.hidden));if(!panel.hidden)$("#saStudyTaskTitle",panel).focus();});
  $(".sa-sp-close",panel).addEventListener("click",()=>{close();launcher.focus();});
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!panel.hidden)close();});
  window.addEventListener("storage",event=>{if(event.key===storageKey()){tasks=load();render();}});
  render();
})();
