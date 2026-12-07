/* SMART ACADEMY V19 — LIVE CLASSROOM
 * Anti-slop: no seeded comments, fabricated audience counts, fake LIVE status,
 * or controls that imply connected media when no backend is configured.
 * Local interactions are labelled local; live media/chat require secure services.
 */
(() => {
  const esc = (value) => typeof escapeHtml === "function"
    ? escapeHtml(String(value))
    : String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
  const STORAGE_PREFIX = "smart_academy_v19_live_local:";
  const MAX_MESSAGES = 80;
  const MAX_NOTE_LENGTH = 5000;
  let activeTimers = new Set();

  const currentUserId = () => {
    try {
      const id = typeof state !== "undefined" ? state.user?.id : null;
      return typeof id === "string" && id.length > 0 ? id : "guest-preview";
    } catch { return "guest-preview"; }
  };
  const localKey = () => STORAGE_PREFIX + encodeURIComponent(currentUserId());

  const normalizeLocal = (value) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    const messages = Array.isArray(value.messages) ? value.messages.slice(-MAX_MESSAGES)
      .filter(m => m && typeof m === "object" && !Array.isArray(m))
      .map(m => ({
        name: typeof m.name === "string" ? m.name.slice(0, 48) : "You",
        text: typeof m.text === "string" ? m.text.slice(0, 240) : "",
        question: m.question === true,
        createdAt: typeof m.createdAt === "string" && !Number.isNaN(Date.parse(m.createdAt))
          ? m.createdAt : ""
      })).filter(m => m.text.trim()) : [];
    return {
      following: value.following === true,
      handRaised: value.handRaised === true,
      notes: typeof value.notes === "string" ? value.notes.slice(0, MAX_NOTE_LENGTH) : "",
      messages
    };
  };
  const readLocal = () => {
    try {
      const raw = localStorage.getItem(localKey());
      if (!raw) return normalizeLocal({});
      return normalizeLocal(JSON.parse(raw));
    } catch {
      return normalizeLocal({});
    }
  };
  const saveLocal = (data) => {
    try {
      localStorage.setItem(localKey(), JSON.stringify(normalizeLocal(data)));
      return true;
    } catch (error) {
      console.warn("Live Classroom local data could not be saved:", error);
      return false;
    }
  };
  const later = (callback, delay) => {
    const timer = window.setTimeout(() => {
      activeTimers.delete(timer);
      callback();
    }, delay);
    activeTimers.add(timer);
    return timer;
  };

  window.renderV19LiveClassroom = async function renderV19LiveClassroom() {
    const content = document.getElementById("content");
    if (!content) return;
    activeTimers.forEach(timer => window.clearTimeout(timer));
    activeTimers.clear();
    const local = readLocal();
    const displayName = typeof getDisplayName === "function" ? getDisplayName() : "You";
    content.innerHTML = `
      <section class="v19-live-page">
        <header class="v19-live-heading"><div><span class="v19-eyebrow">V19 · LIVE CLASSROOM</span><h1>Live Classroom</h1><p>Join or host a real-time class session.</p></div><span class="v19-preview-chip"><i></i> NOT CONNECTED</span></header>
        <div class="v19-live-layout">
          <section class="v19-live-stage" aria-label="Live classroom">
            <div class="v19-stage-top"><div class="v19-host"><div class="v19-host-avatar">SA</div><div><strong>Live Classroom</strong><span>No active session</span></div></div><div class="v19-stage-meta"><span class="v19-live-pill v19-preview-pill">NOT CONNECTED</span><span class="v19-viewers" title="Audience count appears when a live backend is connected">◉ <b>—</b></span><button class="v19-follow" id="v19FollowBtn">${local.following ? "✓ Following" : "＋ Follow class"}</button></div></div>
            <div class="v19-video-area" id="v19VideoArea"><div class="v19-video-grid"><div class="v19-video-glow"></div><div class="v19-video-logo">SA</div><span class="v19-video-label">SMART ACADEMY LIVE</span><strong>Waiting for live class</strong><small>Start a class or join an active session to connect video and audio.</small><button class="v19-primary-action" id="v19ConnectInfo">View connection requirements</button></div><div class="v19-live-comments" id="v19LiveComments" aria-live="polite"></div><div class="v19-floating-reactions" id="v19FloatingReactions" aria-hidden="true"></div><div class="v19-stage-bottom"><span class="v19-class-tag">BEYOND THE GRADE</span><span class="v19-stream-status">No stream · Not connected</span></div></div>
            <div class="v19-live-controls"><button class="v19-control-btn" id="v19MicBtn" disabled title="Connect to a live class to control your microphone">🎙 <span>Microphone</span></button><button class="v19-control-btn" id="v19RaiseHand" aria-pressed="${!!local.handRaised}">${local.handRaised ? "✋" : "✋"} <span>${local.handRaised ? "Hand raised" : "Raise hand"}</span></button><button class="v19-control-btn" id="v19ShareNotes">▤ <span>My notes</span></button><button class="v19-control-btn v19-react-btn" id="v19ReactBtn" aria-label="Send local reaction">♥ <span>React</span></button><button class="v19-control-btn v19-leave-btn" id="v19LeaveBtn">↗ <span>Exit page</span></button></div>
            <div class="v19-live-disclaimer">Live classroom controls are available when connected.</div>
          </section>
          <aside class="v19-live-chat-panel"><div class="v19-chat-header"><div><strong>Class chat</strong><span>LiveKit class messages</span></div><button id="v19ChatMore" aria-label="Chat information">ⓘ</button></div><div class="v19-chat-tabs"><button class="active" data-v19-chat-tab="all">All</button><button data-v19-chat-tab="questions">Questions</button></div><div class="v19-chat-feed" id="v19ChatFeed"><div class="v19-chat-system">No messages yet. Messages are shared with connected class participants.</div></div><form class="v19-chat-compose" id="v19ChatForm"><input id="v19ChatInput" maxlength="240" required autocomplete="off" placeholder="Write a comment…" aria-label="Write a comment"><button type="submit" aria-label="Add local comment">➤</button></form><label class="v19-question-toggle"><input type="checkbox" id="v19IsQuestion"> Mark as a question</label><div class="v19-chat-footer"><span>SMART ACADEMY</span><span>Live session</span></div></aside>
        </div>
        <section class="v19-live-below"><div class="v19-live-info"><span class="v19-eyebrow">CLASSROOM SESSION</span><h2>Start or join a live class</h2><p>Connect to an active class to use live video, audio and class chat.</p><div class="v19-session-tags"><span>Classroom</span><span>Live-style UI</span><span>Preview</span></div></div><div class="v19-live-side-actions"><button class="v19-secondary-action" id="v19CopyClass">▣ Copy class link</button><button class="v19-primary-action" id="v19JoinBtn">Start / Join Live <span>→</span></button></div></section>
      </section>`;

    const feed = document.getElementById("v19ChatFeed");
    const input = document.getElementById("v19ChatInput");
    const questionToggle = document.getElementById("v19IsQuestion");
    let activeTab = "all";
    const messages = [];
    const persist = () => saveLocal({ ...local, messages: [] });
    const renderFeed = () => {
      feed.replaceChildren();
      const shown = messages.filter(m => activeTab === "all" || m.question);
      if (!shown.length) {
        const empty = document.createElement("div"); empty.className = "v19-chat-system";
        empty.textContent = activeTab === "questions" ? "No local questions yet." : "No messages yet. Add a comment below.";
        feed.appendChild(empty);
      }
      shown.forEach(m => {
        const row = document.createElement("div"); row.className = "v19-chat-message";
        const name = document.createElement("span"); name.className = "v19-chat-name"; name.textContent = m.name;
        const body = document.createElement("span"); body.textContent = m.text;
        row.append(name, body);
        if (m.question) { const tag = document.createElement("small"); tag.className = "v19-local-question-tag"; tag.textContent = "QUESTION"; row.appendChild(tag); }
        feed.appendChild(row);
      });
      feed.scrollTop = feed.scrollHeight;
    };
    const addSystem = (text) => { const el=document.createElement("div"); el.className="v19-chat-system"; el.textContent=text; feed.appendChild(el); feed.scrollTop=feed.scrollHeight; };
    const addMessage = (text, question, sender = displayName) => {
      const item = {name:String(sender || "Participant").slice(0,48),text:String(text).slice(0,240),question:!!question,createdAt:new Date().toISOString()};
      messages.push(item);
      if (messages.length > 80) messages.splice(0, messages.length - 80);
      renderFeed();
      const overlay = document.getElementById("v19LiveComments");
      if (overlay) {
        const bubble=document.createElement("div"); bubble.className="v19-comment-bubble";
        const who=document.createElement("b"); who.textContent=item.name;
        const body=document.createElement("span"); body.textContent=item.text;
        bubble.append(who,body); overlay.appendChild(bubble);
        while(overlay.children.length>3) overlay.firstElementChild.remove();
        later(()=>bubble.classList.add("is-fading"),4000);
        later(()=>bubble.remove(),5500);
      }
    };

    renderFeed();
    document.getElementById("v19ChatForm").addEventListener("submit", async e => {
      e.preventDefault(); const text=input.value.trim(); if(!text) return;
      try {
        const payload = await window.saSendLiveData({type:"chat",text:text.slice(0,240),question:questionToggle.checked});
        addMessage(payload.text,payload.question,displayName);
        input.value=""; questionToggle.checked=false;
      } catch(error) { if(typeof showToast==="function") showToast(error.message || "Connect to a live class before chatting."); }
    });
    document.querySelectorAll("[data-v19-chat-tab]").forEach(btn=>btn.addEventListener("click",()=>{
      activeTab=btn.dataset.v19ChatTab;
      document.querySelectorAll("[data-v19-chat-tab]").forEach(b=>b.classList.toggle("active",b===btn));
      renderFeed();
    }));
    document.getElementById("v19ReactBtn").addEventListener("click",async()=>{
      const symbol=["♥","✨","👏"][Math.floor(Math.random()*3)];
      try { await window.saSendLiveData({type:"reaction",symbol}); }
      catch(error) { if(typeof showToast==="function") showToast(error.message || "Connect to a live class first."); }
    });
    document.getElementById("v19RaiseHand").addEventListener("click",async e=>{
      const raised=!local.handRaised;
      try {
        await window.saSendLiveData({type:"raise-hand",raised});
        local.handRaised=raised;
        e.currentTarget.classList.toggle("is-active",raised);
        e.currentTarget.setAttribute("aria-pressed",String(raised));
        e.currentTarget.querySelector("span").textContent=raised?"Hand raised":"Raise hand";
        addSystem(raised?"Your hand is raised.":"Your hand is lowered.");
      } catch(error) { if(typeof showToast==="function") showToast(error.message || "Connect to a live class first."); }
    });
    document.getElementById("v19MicBtn").addEventListener("click",async e=>{
      try {
        const enabled=await window.saToggleLiveMicrophone();
        e.currentTarget.classList.toggle("is-active",enabled);
        e.currentTarget.querySelector("span").textContent=enabled?"Mic on":"Mic muted";
      } catch(error) { if(typeof showToast==="function") showToast(error.message || "Microphone unavailable."); }
    });

    document.getElementById("v19ShareNotes").addEventListener("click",()=>{
      const saved=String(local.notes||"");
      if(typeof openModal === "function") {
        openModal(`<div class="modal-head"><h2>My lesson notes</h2></div><p class="v19-modal-note">Saved in this browser only. Not shared with the teacher or class.</p><textarea id="v19NoteDraft" rows="6" maxlength="5000" placeholder="Write notes for this lesson…">${esc(saved)}</textarea><button class="primary-btn" id="v19SaveNote">Save locally</button>`);
        later(()=>{const btn=document.getElementById("v19SaveNote");if(btn)btn.addEventListener("click",()=>{const area=document.getElementById("v19NoteDraft");local.notes=area?area.value.slice(0,MAX_NOTE_LENGTH):"";const saved=persist();if(typeof showToast==="function")showToast(saved?"Notes saved in this browser":"Unable to save notes. Check browser storage permissions.");if(saved&&typeof closeModal==="function")closeModal();});},0);
      } else { addSystem("Notes modal is unavailable in this page context."); }
    });
    document.getElementById("v19FollowBtn").addEventListener("click",e=>{
      local.following=!local.following; const saved=persist(); if(!saved&&typeof showToast==="function")showToast("Could not save this preference in browser storage."); e.currentTarget.classList.toggle("is-following",local.following);
      e.currentTarget.textContent=local.following?"✓ Following":"＋ Follow class";
    });
    const showSetup = () => {
      const msg="Live stream setup required: configure a teacher-hosted LiveKit room, a server-side token endpoint, participant authorization, and realtime chat storage. Never place LiveKit API secret or service-role keys in browser code.";
      if(typeof openModal === "function") openModal(`<div class="modal-head"><h2>Connect Live Classroom</h2></div><p class="v19-modal-note">${esc(msg)}</p><ul><li>LiveKit URL and room name</li><li>Backend-generated short-lived participant token</li><li>Teacher host controls and authorized student join</li><li>Realtime chat database with Supabase RLS</li></ul><p class="v19-modal-note">This project does not currently contain a verified token endpoint, so this screen remains in preview mode.</p>`);
      else if(typeof showToast === "function") showToast("Live stream requires secured LiveKit server configuration.");
    };
    document.getElementById("v19JoinBtn").addEventListener("click",()=>{
      if(state.role==="teacher") window.showTeacherLiveClassPicker();
      else if(state.role==="student") window.showStudentLiveClasses();
      else if(typeof showToast==="function") showToast("This account cannot join a live class.");
    });
    document.getElementById("v19ConnectInfo").addEventListener("click",()=>{
      const connected=!!window.saLiveConnected?.();
      if(typeof openModal==="function") openModal(`<div class="modal-head"><h2>Live connection</h2></div><p class="v19-modal-note">${connected?"Connected to the authenticated LiveKit room.":"No live class is connected."}</p>`);
    });
    document.getElementById("v19LeaveBtn").addEventListener("click",async()=>{
      const current=window.saLiveContext?.();
      try { if(current && typeof window.leaveLiveClass === "function") await window.leaveLiveClass(current.id); }
      catch(error) { console.error("Unable to leave live class cleanly:",error); }
      if(typeof navigateTo === "function") navigateTo("home");
      else { const home=document.querySelector('[data-page="home"]'); if(home)home.click(); }
    });
    document.getElementById("v19CopyClass").addEventListener("click",async()=>{
      const url=new URL(location.href); url.searchParams.set("page","live-classroom"); url.hash="";
      try { await navigator.clipboard.writeText(url.toString()); if(typeof showToast==="function")showToast("Class page link copied"); }
      catch { if(typeof showToast==="function")showToast("Clipboard permission unavailable. Copy the page URL manually."); }
    });
    if(window.__saV19DataHandler) window.removeEventListener("sa-live-data",window.__saV19DataHandler);
    window.__saV19DataHandler=event=>{
      const {message,identity}=event.detail||{};
      if(!message)return;
      if(message.type==="chat" && typeof message.text==="string") addMessage(message.text,message.question===true,message.senderName||identity||"Participant");
      else if(message.type==="raise-hand") addSystem(`${message.senderName||identity||"A participant"} ${message.raised?"raised a hand":"lowered a hand"}.`);
      else if(message.type==="reaction" && ["♥","✨","👏"].includes(message.symbol)){
        const holder=document.getElementById("v19FloatingReactions");
        if(holder){const item=document.createElement("span");item.textContent=message.symbol;item.className="v19-reaction";holder.appendChild(item);later(()=>item.remove(),1900);}
      }
    };
    window.addEventListener("sa-live-data",window.__saV19DataHandler);
    if(window.__saV19StatusHandler) window.removeEventListener("sa-live-status",window.__saV19StatusHandler);
    window.__saV19StatusHandler=event=>{
      const detail=event.detail||{};
      const chip=document.querySelector(".v19-preview-chip");
      const stream=document.querySelector(".v19-stream-status");
      const mic=document.getElementById("v19MicBtn");
      const stateText=String(detail.state|| (detail.connected?"Connected":"Disconnected"));
      const connected=detail.connected===true;
      const pill=document.querySelector(".v19-live-pill");
      if(chip) chip.textContent=stateText.toUpperCase();
      updateParticipantCount();
      if(pill){
        pill.textContent=connected?"LIVE":(/reconnect/i.test(stateText)?"RECONNECTING":"NOT CONNECTED");
        pill.classList.toggle("v19-preview-pill",!connected);
      }
      if(stream) stream.textContent=stateText;
      if(mic){mic.disabled=!connected;if(!connected)mic.querySelector("span").textContent="Microphone";}
      const note=document.querySelector(".v19-live-disclaimer");
      if(note) note.textContent=connected?"Connected to the live class. Audio, video and class chat are shared with participants.":"Live classroom controls are available when connected.";
    };
    window.addEventListener("sa-live-status",window.__saV19StatusHandler);
    const updateParticipantCount=()=>{
      const room=window.saLiveRoom?.();
      const count=room&&room.state==="connected"?1+(room.remoteParticipants?.size||0):0;
      const value=document.querySelector(".v19-viewers b");
      if(value)value.textContent=String(count);
    };
    if(window.__saLiveParticipantHandler)window.removeEventListener("sa-live-participant",window.__saLiveParticipantHandler);
    window.__saLiveParticipantHandler=()=>updateParticipantCount();
    window.addEventListener("sa-live-participant",window.__saLiveParticipantHandler);
    const current=window.saLiveContext?.();
    if(current) window.dispatchEvent(new CustomEvent("sa-live-status",{detail:{connected:true,state:"Connected"}}));


    const updateLiveClassUI=event=>{
      const detail=event.detail||{};
      const title=detail.title||detail.liveClass?.title||"Live Classroom";
      const host=document.querySelector(".v19-host strong");
      const subtitle=document.querySelector(".v19-host span");
      const heading=document.querySelector(".v19-live-info h2");
      const description=document.querySelector(".v19-live-info p");
      const tags=document.querySelector(".v19-session-tags");
      if(host)host.textContent=title;
      if(subtitle)subtitle.textContent=detail.room?`Connected room: ${detail.room}`:"Live session connected";
      if(heading)heading.textContent=title;
      if(description)description.textContent="LiveKit classroom is connected. Video, audio and class chat are active.";
      if(tags)tags.innerHTML="<span>Live session</span><span>LiveKit connected</span><span>Classroom</span>";
      updateParticipantCount();
      window.dispatchEvent(new CustomEvent("sa-live-status",{detail:{connected:true,state:"Connected"}}));
    };
    window.addEventListener("sa-live-started",updateLiveClassUI);
    window.addEventListener("sa-live-joined",updateLiveClassUI);

    // Keep the original screen layout unchanged; keyboard shortcuts expose camera/share controls.
    if(!window.__saLiveKeyboardShortcutsBound){
      window.__saLiveKeyboardShortcutsBound=true;
      document.addEventListener("keydown",async event=>{
        if(!event.altKey||!event.shiftKey||event.repeat)return;
        const target=event.target;
        if(target&&(target.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(target.tagName)))return;
        try{
          if(event.code==="KeyV"){
            event.preventDefault();
            const enabled=await window.saToggleLiveCamera();
            if(typeof showToast==="function")showToast(enabled?"Camera on":"Camera off");
          }else if(event.code==="KeyS"){
            event.preventDefault();
            const enabled=await window.saToggleLiveScreenShare();
            if(typeof showToast==="function")showToast(enabled?"Screen sharing started":"Screen sharing stopped");
          }
        }catch(error){if(typeof showToast==="function")showToast(error.message||"Live control unavailable");}
      });
    }

    document.getElementById("v19ChatMore").addEventListener("click",()=>{
      if(typeof openModal==="function")openModal(`<div class="modal-head"><h2>Chat privacy</h2></div><p class="v19-modal-note">Messages are sent through the authenticated LiveKit room to connected participants. Chat history is not stored by this client.</p>`);
      else addSystem("Local preview: messages are not broadcast.");
    });
  };
})();
