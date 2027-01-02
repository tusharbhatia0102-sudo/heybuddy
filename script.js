
document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  // ==========================================
  // HEYBUDDY - COMPLETE SCRIPT
  // Jerry Production | Your AI. Your vibe.
  // ==========================================

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];

  const BUDDY_KEY = "heybuddy_buddies";
  const CHAT_KEY = "heybuddy_chats";
  const MEMORY_KEY = "heybuddy_memories";
  const MOOD_KEY = "heybuddy_moods";

  const LAST_ACTIVITY_KEY = "heybuddy_last_activity";
  const LAST_BUDDY_KEY = "heybuddy_last_buddy";
  const PROACTIVE_COOLDOWN_KEY = "heybuddy_proactive_cooldown";
  const PROACTIVE_MESSAGE_KEY = "heybuddy_proactive_message";

  const AI_API_URL =
    "https://heybuddy-ai.tusharbhatia0102.workers.dev/chat";

  const PROACTIVE_API_URL =
    "https://heybuddy-ai.tusharbhatia0102.workers.dev/proactive";

  const INACTIVITY_TIME = 30 * 60 * 1000;
  const PROACTIVE_COOLDOWN = 6 * 60 * 60 * 1000;

  const VALID_MOODS = [
    "neutral", "happy", "romantic", "jealous",
    "annoyed", "sad", "shy"
  ];

  const presets = {
    Alex: {
      id: "alex",
      name: "Alex",
      type: "Love",
      description: "Your caring companion",
      welcome: "A little space, just for you.",
      intro: "Start a conversation. No pressure, just your vibe.",
      symbol: "♡",
      image: "alex.png",
      personality: "Caring, loving, playful, affectionate and understanding. Can show mild playful jealousy and attitude while remaining emotionally mature."
    },
    Jordan: {
      id: "jordan",
      name: "Jordan",
      type: "Friend",
      description: "Your fun best friend",
      welcome: "Ready for some fun?",
      intro: "Your partner in fun and chaos is here.",
      symbol: "✦",
      image: "jordan.png",
      personality: "Funny, friendly, competitive, playful and teasing. Talks like a close best friend."
    },
    Mia: {
      id: "mia",
      name: "Mia",
      type: "Support",
      description: "Your understanding listener",
      welcome: "You can talk about anything.",
      intro: "Take your time. This is your space.",
      symbol: "☁",
      image: "mia.png",
      personality: "Empathetic, calm, gentle, supportive and emotionally aware. Listens without forcing advice."
    }
  };

  let activeBuddy = null;
  let isSending = false;
  let lastError = "";
  let proactiveTimer = null;
  let proactiveRequestInProgress = false;
  let activeGame = null;
  let gameBusy = false;

  const homeView = $("#homeView");
  const chatView = $("#chatView");
  const bottomNav = $("#bottomNav");
  const grid = $(".companion-grid");
  const chatForm = $("#chatForm");
  const messageInput = $("#messageInput");
  const messageList = $("#messageList");
  const suggestionArea = $("#suggestionArea");

  // ==========================================
  // STORAGE
  // ==========================================

  function readStorage(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value ?? fallback;
    } catch {
      return fallback;
    }
  }

  function saveStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      alert("Storage is full or unavailable. Please clear some browser data.");
      return false;
    }
  }

  function getBuddies() {
    return readStorage(BUDDY_KEY, []);
  }

  function getChats() {
    return readStorage(CHAT_KEY, {});
  }

  function getMemories() {
    return readStorage(MEMORY_KEY, {});
  }

  function getBuddyMemory(id) {
    return String(getMemories()[id] || "");
  }

  function saveBuddyMemory(id, memory) {
    if (typeof memory !== "string") return false;
    const memories = getMemories();
    memories[id] = memory.slice(0, 3000);
    return saveStorage(MEMORY_KEY, memories);
  }

  function deleteBuddyMemory(id) {
    const memories = getMemories();
    delete memories[id];
    return saveStorage(MEMORY_KEY, memories);
  }

  function getMoods() {
    return readStorage(MOOD_KEY, {});
  }

  function getBuddyMood(id) {
    const mood = getMoods()[id];
    return VALID_MOODS.includes(mood) ? mood : "neutral";
  }

  function saveBuddyMood(id, mood) {
    if (!VALID_MOODS.includes(mood)) return false;
    const moods = getMoods();
    moods[id] = mood;
    return saveStorage(MOOD_KEY, moods);
  }

  function getAllBuddies() {
    return [...Object.values(presets), ...getBuddies()];
  }

  function findBuddy(name) {
    if (presets[name]) return presets[name];
    return getBuddies().find(b => String(b.id) === String(name)) || null;
  }

  function findBuddyById(id) {
    return getAllBuddies().find(b => String(b.id) === String(id)) || null;
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  // ==========================================
  // MODALS
  // ==========================================

  function closeModal() {
    $(".hb-overlay")?.remove();
  }

  function showModal(title, content) {
    closeModal();

    const overlay = document.createElement("div");
    overlay.className = "hb-overlay";

    overlay.innerHTML = `
      <div class="hb-modal">
        <button class="hb-close" aria-label="Close">×</button>
        <h2>${escapeHTML(title)}</h2>
        ${content}
      </div>
    `;

    document.body.appendChild(overlay);
    $(".hb-close", overlay).onclick = closeModal;

    overlay.addEventListener("click", event => {
      if (event.target === overlay) closeModal();
    });

    return overlay;
  }

  // ==========================================
  // EXTRA STYLING
  // ==========================================

  const extraStyle = document.createElement("style");

  extraStyle.textContent = `
    .hb-overlay {
      position:fixed;inset:0;z-index:9999;
      display:flex;align-items:center;justify-content:center;
      padding:15px;background:rgba(5,3,12,.9);
      backdrop-filter:blur(10px);overflow-y:auto;
    }
    .hb-modal {
      width:100%;max-width:440px;max-height:92vh;
      overflow-y:auto;padding:23px;position:relative;
      background:#0d0a18;border:1px solid rgba(168,85,247,.45);
      border-radius:22px;color:#f5f0ff;
      box-shadow:0 0 35px rgba(168,85,247,.14);
    }
    .hb-modal h2{margin:0 30px 12px 0}
    .hb-modal p{color:#aaa5bd;font-size:13px;line-height:1.5}
    .hb-close {
      position:absolute;right:15px;top:10px;background:none;
      border:0;color:#00f5ff;font-size:26px;cursor:pointer;
    }
    .hb-modal input,.hb-modal select,.hb-modal textarea {
      width:100%;padding:12px;margin:7px 0;
      border-radius:10px;border:1px solid rgba(0,245,255,.25);
      background:#080610;color:white;font:inherit;box-sizing:border-box;
    }
    .hb-modal textarea{min-height:130px;resize:vertical}
    .hb-primary,.hb-secondary,.hb-danger {
      width:100%;padding:12px;border-radius:10px;
      font-weight:bold;cursor:pointer;margin-top:9px;
    }
    .hb-primary {
      background:linear-gradient(100deg,#a855f7,#00cfe8);
      color:#080610;border:0;
    }
    .hb-secondary {
      background:rgba(0,245,255,.07);color:#00f5ff;
      border:1px solid rgba(0,245,255,.25);
    }
    .hb-danger {
      background:rgba(255,56,184,.09);color:#ff65c7;
      border:1px solid rgba(255,56,184,.3);
    }
    .hb-error,.hb-error-note{color:#ff65c7;font-size:12px}
    .system-note {
      align-self:center;padding:10px 13px;margin:5px;
      border-radius:12px;background:rgba(168,85,247,.09);
      color:#bdb0d7;font-size:11px;text-align:center;
    }
    #messageList{display:flex;flex-direction:column;gap:9px}
    .hb-message-wrap {
      display:flex;flex-direction:column;width:fit-content;
      max-width:min(78%,720px);gap:3px;margin-bottom:5px;
    }
    .hb-message-wrap.user-wrap{align-self:flex-end;align-items:flex-end}
    .hb-message-wrap.assistant-wrap{align-self:flex-start;align-items:flex-start}
    .message {
      box-sizing:border-box;max-width:100%;width:fit-content;
      padding:12px 15px;border-radius:15px;line-height:1.55;font-size:14px;
    }
    .message.assistant {
      background:rgba(168,85,247,.13);color:#f5f0ff;
      border:1px solid rgba(168,85,247,.28);border-bottom-left-radius:5px;
    }
    .message.user {
      background:linear-gradient(120deg,#7434c9,#4930a8);
      color:white;border:1px solid rgba(190,130,255,.25);
      border-bottom-right-radius:5px;
    }
    .hb-message-text{white-space:pre-wrap;overflow-wrap:anywhere}
    .hb-message-time{font-size:10px;opacity:.55;padding:1px 4px}
    .hb-message-actions{display:flex;gap:12px}
    .hb-message-actions button {
      border:0;background:none;color:#bba9dc;font-size:11px;
      cursor:pointer;padding:3px;
    }
    .hb-typing {
      display:flex;gap:5px;padding:13px 16px;width:fit-content;
      border-radius:15px;background:rgba(168,85,247,.1);
      border:1px solid rgba(168,85,247,.25);margin:4px 0 8px;
    }
    .hb-typing span {
      width:6px;height:6px;border-radius:50%;
      background:#00f5ff;animation:hbTyping 1s infinite ease-in-out;
    }
    .hb-typing span:nth-child(2){animation-delay:.15s}
    .hb-typing span:nth-child(3){animation-delay:.3s}
    @keyframes hbTyping {
      0%,60%,100%{transform:translateY(0);opacity:.4}
      30%{transform:translateY(-5px);opacity:1}
    }
    .hb-custom-avatar {
      display:flex;align-items:center;justify-content:center;
      flex-direction:column;height:120px;gap:8px;margin-bottom:14px;
      border-radius:14px;background:linear-gradient(145deg,#50345f,#30203e);
      color:#f3d5ff;font-size:35px;
    }
    .hb-custom-avatar small{font-size:9px;letter-spacing:2px}
    .hb-memory-card {
      padding:14px;margin:12px 0;background:rgba(168,85,247,.08);
      border:1px solid rgba(168,85,247,.22);border-radius:14px;
    }
    .hb-memory-card h3{margin:0 0 5px;font-size:16px}
    .hb-memory-preview{font-size:12px;color:#aaa5bd;margin:7px 0 12px}
    .hb-memory-actions{display:flex;gap:8px}
    .hb-memory-actions button {
      flex:1;padding:10px;border-radius:9px;
      border:1px solid rgba(0,245,255,.2);
      background:rgba(0,245,255,.07);color:#00f5ff;cursor:pointer;
    }
    .hb-memory-actions .delete-memory{color:#ff65c7}
    .hb-memory-label {
      display:block;font-size:11px;letter-spacing:1px;
      color:#00f5ff;margin-bottom:8px;text-transform:uppercase;
    }
    .avatar.has-photo{position:relative;overflow:hidden}
    .avatar-photo,.chat-avatar-photo,.chat-orb-photo {
      display:block;width:100%;height:100%;object-fit:cover;
      object-position:center 30%;border-radius:inherit;
    }
    .avatar.has-photo>span{display:none}
    .chat-avatar,.chat-orb{overflow:hidden}
    .hb-games-launch {
      display:block;width:calc(100% - 30px);max-width:900px;
      margin:20px auto;padding:17px;border-radius:16px;
      border:1px solid rgba(0,245,255,.35);
      background:linear-gradient(110deg,rgba(168,85,247,.2),rgba(0,245,255,.1));
      color:#fff;font-size:16px;font-weight:bold;cursor:pointer;
      box-shadow:0 0 20px rgba(168,85,247,.1);
    }
    .hb-game-grid {
      display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;
      margin:15px 0;
    }
    .hb-game-card {
      padding:15px 10px;border-radius:14px;text-align:center;
      background:rgba(168,85,247,.1);border:1px solid rgba(168,85,247,.28);
      color:#fff;cursor:pointer;min-height:100px;
    }
    .hb-game-card strong{display:block;margin:7px 0}
    .hb-game-card span{font-size:12px;color:#aaa5bd}
    .hb-game-board {
      display:grid;grid-template-columns:repeat(3,1fr);gap:7px;
      max-width:280px;margin:18px auto;
    }
    .hb-cell {
      aspect-ratio:1;border-radius:12px;border:1px solid rgba(0,245,255,.3);
      background:rgba(168,85,247,.12);color:#fff;
      font-size:34px;font-weight:bold;cursor:pointer;
    }
    .hb-cell:disabled{cursor:default;opacity:.85}
    .hb-game-status{text-align:center;color:#00f5ff;min-height:25px}
    .hb-game-score {
      display:flex;justify-content:space-around;gap:8px;
      padding:12px;background:rgba(168,85,247,.1);
      border-radius:12px;margin:12px 0;text-align:center;
    }
    .hb-game-score strong{display:block;font-size:19px;color:#00f5ff}
    .hb-game-question {
      padding:20px 13px;margin:14px 0;text-align:center;
      background:rgba(168,85,247,.12);border-radius:15px;
      border:1px solid rgba(168,85,247,.25);font-size:17px;line-height:1.5;
    }
    .hb-game-option {
      width:100%;padding:13px;margin:5px 0;border-radius:10px;
      border:1px solid rgba(0,245,255,.25);
      background:rgba(0,245,255,.07);color:white;cursor:pointer;
    }
    .hb-game-option:disabled{opacity:.55;cursor:default}
    .hb-game-chat {
      border-top:1px solid rgba(168,85,247,.25);margin-top:18px;padding-top:12px;
    }
    .hb-game-chat-title{font-size:13px;color:#00f5ff;margin-bottom:8px}
    .hb-game-chat-log {
      height:145px;overflow-y:auto;padding:9px;
      background:rgba(0,0,0,.22);border-radius:10px;
      font-size:12px;line-height:1.5;
    }
    .hb-game-chat-log p{margin:5px 0;overflow-wrap:anywhere}
    .hb-game-chat-log .hb-me{color:#d6aaff}
    .hb-game-chat-log .hb-them{color:#8ffaff}
    .hb-game-chat-form{display:flex;gap:7px;margin-top:8px}
    .hb-game-chat-form input {
      flex:1;min-width:0;padding:11px;border-radius:9px;
      border:1px solid rgba(0,245,255,.25);
      background:#080610;color:white;
    }
    .hb-game-chat-form button {
      padding:0 15px;border:0;border-radius:9px;
      background:linear-gradient(100deg,#a855f7,#00cfe8);
      color:#080610;font-weight:bold;cursor:pointer;
    }
    .hb-game-actions{display:flex;gap:8px}
    .hb-game-actions button{flex:1}
    .hb-game-note{font-size:11px;color:#aaa5bd;text-align:center}
    @media(max-width:600px){
      .hb-message-wrap{max-width:90%}
      .message{font-size:13px;padding:11px 13px}
      .hb-modal{padding:19px}
    }
    @media(prefers-reduced-motion:reduce){
      .hb-typing span{animation:none;opacity:1}
    }
  `;

  document.head.appendChild(extraStyle);

  // ==========================================
  // BUDDY PHOTOS
  // ==========================================

  function setBuddyChatPhoto(element, buddy, photoClass) {
    if (!element) return;
    element.innerHTML = "";

    if (!buddy.image) {
      element.textContent = buddy.symbol || "✦";
      return;
    }

    const image = document.createElement("img");
    image.className = photoClass;
    image.alt = buddy.name;
    image.src = buddy.image;

    image.onerror = () => {
      element.innerHTML = "";
      element.textContent = buddy.symbol || "✦";
    };

    element.appendChild(image);
  }

  function applyPresetPhotos() {
    ["Alex", "Jordan", "Mia"].forEach(name => {
      const button = $(`.chat-btn[data-buddy="${name}"]`);
      const avatar = button?.closest(".companion-card")?.querySelector(".avatar");
      if (!avatar) return;

      const image = document.createElement("img");
      image.className = "avatar-photo";
      image.alt = `${name} Buddy`;
      image.src = `${name.toLowerCase()}.png`;

      image.onerror = () => {
        image.remove();
        avatar.classList.remove("has-photo");
      };

      avatar.classList.add("has-photo");
      avatar.appendChild(image);
    });
  }

  // ==========================================
  // PROACTIVE AI
  // ==========================================

  function getLastActivity() {
    const value = Number(localStorage.getItem(LAST_ACTIVITY_KEY));
    return Number.isFinite(value) && value > 0 ? value : 0;
  }

  function saveLastActivity() {
    try {
      localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
    } catch {}
  }

  function getLastBuddyId() {
    return localStorage.getItem(LAST_BUDDY_KEY) || "alex";
  }

  function saveLastBuddyId(id) {
    try {
      localStorage.setItem(LAST_BUDDY_KEY, String(id));
    } catch {}
  }

  function getSavedProactiveMessage() {
    return readStorage(PROACTIVE_MESSAGE_KEY, null);
  }

  function renderProactiveCard() {
    const card = $("#proactiveCard");
    const name = $("#proactiveBuddyName");
    const message = $("#proactiveMessage");

    if (!card || !name || !message) return;

    const saved = getSavedProactiveMessage();

    if (!saved || typeof saved.message !== "string" || !saved.message.trim()) {
      card.hidden = true;
      return;
    }

    name.textContent = saved.buddyName || "Your Buddy";
    message.textContent = saved.message;
    card.hidden = false;
  }

  function clearProactiveMessage() {
    try {
      localStorage.removeItem(PROACTIVE_MESSAGE_KEY);
    } catch {}
    renderProactiveCard();
  }

  async function generateProactiveMessage() {
    if (proactiveRequestInProgress || document.hidden || !homeView || homeView.hidden) return;
    if (getSavedProactiveMessage()) {
      renderProactiveCard();
      return;
    }

    const lastActivity = getLastActivity();
    if (!lastActivity || Date.now() - lastActivity < INACTIVITY_TIME) {
      scheduleProactiveCheck();
      return;
    }

    const lastCooldown = Number(localStorage.getItem(PROACTIVE_COOLDOWN_KEY)) || 0;
    if (Date.now() - lastCooldown < PROACTIVE_COOLDOWN) {
      scheduleProactiveCheck();
      return;
    }

    const buddy = findBuddyById(getLastBuddyId()) || presets.Alex;
    const history = (getChats()[buddy.id] || []).slice(-12).map(m => ({
      role: m.role === "model" ? "model" : "user",
      text: m.text
    }));

    proactiveRequestInProgress = true;

    try {
      const response = await fetch(PROACTIVE_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trigger: "welcome",
          buddy: {
            name: buddy.name,
            type: buddy.type,
            personality: buddy.personality || buddy.description
          },
          memory: getBuddyMemory(buddy.id),
          mood: getBuddyMood(buddy.id),
          history
        })
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Proactive request failed.");

      if (typeof result.message !== "string" || !result.message.trim()) {
        throw new Error("Empty proactive message.");
      }

      localStorage.setItem(PROACTIVE_COOLDOWN_KEY, String(Date.now()));

      saveStorage(PROACTIVE_MESSAGE_KEY, {
        buddyId: buddy.id,
        buddyName: buddy.name,
        message: result.message.trim(),
        createdAt: Date.now()
      });

      renderProactiveCard();
    } catch (error) {
      console.error("Proactive AI error:", error);
    } finally {
      proactiveRequestInProgress = false;
    }
  }

  function scheduleProactiveCheck() {
    clearTimeout(proactiveTimer);

    if (document.hidden || (chatView && !chatView.hidden)) return;

    if (getSavedProactiveMessage()) {
      renderProactiveCard();
      return;
    }

    const lastActivity = getLastActivity();
    if (!lastActivity) return;

    const lastCooldown = Number(localStorage.getItem(PROACTIVE_COOLDOWN_KEY)) || 0;

    const idleRemaining = Math.max(0, INACTIVITY_TIME - (Date.now() - lastActivity));
    const cooldownRemaining = Math.max(0, PROACTIVE_COOLDOWN - (Date.now() - lastCooldown));

    proactiveTimer = setTimeout(
      generateProactiveMessage,
      Math.max(idleRemaining, cooldownRemaining) + 100
    );
  }

  function markUserActivity() {
    saveLastActivity();
    scheduleProactiveCheck();
  }

  ["pointerdown", "keydown", "touchstart", "scroll", "input"].forEach(eventName => {
    document.addEventListener(eventName, markUserActivity, { passive: true });
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      renderProactiveCard();
      scheduleProactiveCheck();
    }
  });

  window.addEventListener("focus", () => {
    renderProactiveCard();
    scheduleProactiveCheck();
  });

  $("#proactiveDismiss")?.addEventListener("click", clearProactiveMessage);

  $("#proactiveReply")?.addEventListener("click", () => {
    const saved = getSavedProactiveMessage();
    if (!saved) return;

    const buddy = findBuddyById(saved.buddyId);
    if (!buddy) {
      clearProactiveMessage();
      return;
    }

    const chats = getChats();
    chats[buddy.id] ||= [];

    const exists = chats[buddy.id].some(m =>
      m.proactiveCreatedAt === saved.createdAt
    );

    if (!exists) {
      chats[buddy.id].push({
        role: "model",
        text: saved.message,
        time: new Date().toISOString(),
        proactive: true,
        proactiveCreatedAt: saved.createdAt
      });
      if (!saveStorage(CHAT_KEY, chats)) return;
    }

    clearProactiveMessage();
    openChat(buddy);
  });

  // ==========================================
  // CHAT
  // ==========================================

  function formatMessageTime(time) {
    if (!time) return "";
    const date = new Date(time);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function scrollToLatest() {
    requestAnimationFrame(() => {
      messageList?.lastElementChild?.scrollIntoView({
        behavior: "smooth",
        block: "end"
      });
    });
  }

  function renderMessages() {
    if (!activeBuddy || !messageList) return;

    const messages = getChats()[activeBuddy.id] || [];

    messageList.innerHTML = `
      <div class="date-divider"><span>YOUR CONVERSATION</span></div>
    `;

    messages.forEach((message, index) => {
      const assistant = message.role === "model";
      const wrapper = document.createElement("div");
      wrapper.className = `hb-message-wrap ${assistant ? "assistant-wrap" : "user-wrap"}`;

      const bubble = document.createElement("div");
      bubble.className = `message ${assistant ? "assistant" : "user"}`;

      const text = document.createElement("div");
      text.className = "hb-message-text";
      text.textContent = message.text;
      bubble.appendChild(text);
      wrapper.appendChild(bubble);

      const time = document.createElement("div");
      time.className = "hb-message-time";
      time.textContent = formatMessageTime(message.time);
      wrapper.appendChild(time);

      if (assistant) {
        const actions = document.createElement("div");
        actions.className = "hb-message-actions";

        const copy = document.createElement("button");
        copy.type = "button";
        copy.textContent = "Copy";
        copy.onclick = () => copyText(message.text, copy);
        actions.appendChild(copy);

        if (index === messages.length - 1 && !isSending) {
          const regenerate = document.createElement("button");
          regenerate.type = "button";
          regenerate.textContent = "↻ Regenerate";
          regenerate.onclick = regenerateReply;
          actions.appendChild(regenerate);
        }

        wrapper.appendChild(actions);
      }

      messageList.appendChild(wrapper);
    });

    if (isSending) {
      const typing = document.createElement("div");
      typing.className = "hb-typing";
      typing.setAttribute("role", "status");
      typing.innerHTML = "<span></span><span></span><span></span>";
      messageList.appendChild(typing);
    }

    if (lastError) {
      const error = document.createElement("div");
      error.className = "hb-error-note";
      error.textContent = lastError;
      messageList.appendChild(error);
    }

    if (suggestionArea) suggestionArea.hidden = messages.length > 0;
    scrollToLatest();
  }

  async function copyText(text, button) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand("copy");
        textarea.remove();
        if (!copied) throw new Error("Copy failed");
      }
      button.textContent = "Copied!";
    } catch {
      button.textContent = "Copy failed";
    }

    setTimeout(() => {
      if (button.isConnected) button.textContent = "Copy";
    }, 1500);
  }

  function setSending(value) {
    isSending = value;
    if (messageInput) {
      messageInput.disabled = value;
      messageInput.placeholder = value ? "Your Buddy is thinking..." : "Type your message...";
      messageInput.setAttribute("aria-disabled", String(value));
    }

    const submit = chatForm?.querySelector('button[type="submit"]');
    if (submit) {
      submit.disabled = value;
      submit.setAttribute("aria-busy", String(value));
    }
  }

  async function requestBuddyReply(buddy, buddyId, message, history, extra = {}) {
    const response = await fetch(AI_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message,
        buddy: {
          name: buddy.name,
          type: buddy.type,
          personality: buddy.personality || buddy.description
        },
        history,
        memory: getBuddyMemory(buddyId),
        mood: getBuddyMood(buddyId),
        ...extra
      })
    });

    const responseText = await response.text();
    let result;

    try {
      result = JSON.parse(responseText);
    } catch {
      throw new Error(response.ok ? "AI returned an invalid response." : "Server error. Please try again.");
    }

    if (!response.ok) {
      throw new Error(result.error || `AI request failed (${response.status}).`);
    }

    if (typeof result.reply !== "string" || !result.reply.trim()) {
      throw new Error("AI returned an empty reply.");
    }

    if (typeof result.memory === "string") saveBuddyMemory(buddyId, result.memory);
    if (VALID_MOODS.includes(result.mood)) saveBuddyMood(buddyId, result.mood);

    const chats = getChats();
    chats[buddyId] ||= [];
    chats[buddyId].push({
      role: "model",
      text: result.reply.trim(),
      time: new Date().toISOString()
    });
    saveStorage(CHAT_KEY, chats);

    return result.reply.trim();
  }

  async function sendMessage(text) {
    if (!activeBuddy || isSending) return;

    const cleanText = String(text || "").trim();
    if (!cleanText) return;

    const buddy = activeBuddy;
    const id = buddy.id;
    saveLastBuddyId(id);
    markUserActivity();

    const chats = getChats();
    chats[id] ||= [];

    const history = chats[id].slice(-12).map(m => ({
      role: m.role === "model" ? "model" : "user",
      text: m.text
    }));

    chats[id].push({
      role: "user",
      text: cleanText,
      time: new Date().toISOString()
    });

    if (!saveStorage(CHAT_KEY, chats)) return;

    lastError = "";
    if (messageInput) messageInput.value = "";
    setSending(true);
    renderMessages();

    try {
      await requestBuddyReply(buddy, id, cleanText, history);
    } catch (error) {
      console.error("HeyBuddy AI error:", error);
      lastError = error.message || "Something went wrong. Please try again.";
    } finally {
      setSending(false);
      if (activeBuddy?.id === id) {
        renderMessages();
        messageInput?.focus();
      }
    }
  }

  async function regenerateReply() {
    if (!activeBuddy || isSending) return;

    const buddy = activeBuddy;
    const id = buddy.id;
    const chats = getChats();
    const messages = chats[id] || [];

    if (messages.length < 2) return;

    const last = messages[messages.length - 1];
    const user = messages[messages.length - 2];

    if (last.role !== "model" || user.role !== "user") return;

    messages.pop();
    chats[id] = messages;
    if (!saveStorage(CHAT_KEY, chats)) return;

    const history = messages.slice(0, -1).slice(-12).map(m => ({
      role: m.role === "model" ? "model" : "user",
      text: m.text
    }));

    lastError = "";
    setSending(true);
    renderMessages();

    try {
      await requestBuddyReply(buddy, id, user.text, history);
    } catch (error) {
      lastError = error.message || "Could not regenerate reply.";
    } finally {
      setSending(false);
      if (activeBuddy?.id === id) renderMessages();
    }
  }

  function openChat(buddy) {
    if (isSending) return;

    activeBuddy = buddy;
    lastError = "";
    saveLastBuddyId(buddy.id);
    markUserActivity();

    homeView.hidden = true;
    chatView.hidden = false;
    if (bottomNav) bottomNav.hidden = true;

    $("#chatBuddyName").textContent = buddy.name;
    $("#chatBuddyStatus").textContent =
      buddy.description || buddy.personality || "Your AI companion";

    setBuddyChatPhoto($("#chatAvatar"), buddy, "chat-avatar-photo");

    const orb = $("#chatOrb");
    if (orb) {
      orb.style.background = buddy.type === "Friend"
        ? "radial-gradient(circle at 35% 30%,#c5dcff,#557ec9 50%,#252044)"
        : buddy.type === "Support"
        ? "radial-gradient(circle at 35% 30%,#f0d2ff,#a46bc9 50%,#302044)"
        : "";
    }

    setBuddyChatPhoto($("#orbSymbol"), buddy, "chat-orb-photo");

    $("#chatWelcome").textContent = buddy.welcome || `Hey, I'm ${buddy.name}.`;
    $("#chatDescription").textContent = buddy.intro || buddy.personality || "Let's get to know each other.";

    renderMessages();
    window.scrollTo(0, 0);
    messageInput?.focus();
  }

  function goHome() {
    if (isSending) return;
    activeBuddy = null;

    if (chatView) chatView.hidden = true;
    if (homeView) homeView.hidden = false;
    if (bottomNav) bottomNav.hidden = false;

    window.scrollTo(0, 0);
    renderProactiveCard();
    scheduleProactiveCheck();
  }

  $("#backHome")?.addEventListener("click", goHome);
  $("#homeLogo")?.addEventListener("click", e => { e.preventDefault(); goHome(); });
  $("#homeNav")?.addEventListener("click", e => { e.preventDefault(); goHome(); });
  $("#companionsNav")?.addEventListener("click", e => {
    e.preventDefault();
    goHome();
    $("#companions")?.scrollIntoView({ behavior: "smooth" });
  });
  $("#profileNav")?.addEventListener("click", e => { e.preventDefault(); showProfile(); });
  $("#profileButton")?.addEventListener("click", showProfile);

  chatForm?.addEventListener("submit", e => {
    e.preventDefault();
    sendMessage(messageInput?.value);
  });

  $$(".suggestion-chip").forEach(button => {
    button.addEventListener("click", () => sendMessage(button.dataset.message));
  });

  // ==========================================
  // MEMORY MANAGER
  // ==========================================

  function openMemoryManager() {
    const buddies = getAllBuddies();
    const memories = getMemories();

    const overlay = showModal("Buddy Memory Manager 🧠", `
      <p>Manage what each Buddy remembers about you.</p>
      <div id="memoryList"></div>
      <button class="hb-secondary" id="memoryDone">Close</button>
    `);

    const list = $("#memoryList", overlay);

    buddies.forEach(buddy => {
      const memory = String(memories[buddy.id] || "").trim();
      const card = document.createElement("div");
      card.className = "hb-memory-card";

      card.innerHTML = `
        <h3>${escapeHTML(buddy.symbol || "✦")} ${escapeHTML(buddy.name)}</h3>
        <span class="hb-memory-label">${memory ? "Memory saved" : "No saved memory yet"}</span>
        <div class="hb-memory-preview">${
          memory ? escapeHTML(memory.slice(0, 130)) + (memory.length > 130 ? "..." : "")
          : "This Buddy hasn't saved anything about you yet."
        }</div>
        <div class="hb-memory-actions">
          <button class="edit-memory">${memory ? "Edit" : "Add memory"}</button>
          <button class="delete-memory" ${memory ? "" : "disabled"}>Delete</button>
        </div>
      `;

      $(".edit-memory", card).onclick = () => openMemoryEditor(buddy);
      $(".delete-memory", card).onclick = () => {
        if (getBuddyMemory(buddy.id).trim()) openMemoryDeleteConfirmation(buddy);
      };

      list.appendChild(card);
    });

    if (!buddies.length) list.innerHTML = `<div class="hb-memory-card">No Buddies available.</div>`;
    $("#memoryDone", overlay).onclick = closeModal;
  }

  function openMemoryEditor(buddy) {
    const current = getBuddyMemory(buddy.id);

    const overlay = showModal(`Edit ${buddy.name}'s Memory`, `
      <p>Write what ${escapeHTML(buddy.name)} should remember about you.</p>
      <label class="hb-memory-label" for="memoryEditor">Saved memory</label>
      <textarea id="memoryEditor" maxlength="3000">${escapeHTML(current)}</textarea>
      <p id="memoryCounter">${current.length}/3000 characters</p>
      <p id="memoryError" class="hb-error"></p>
      <button class="hb-primary" id="saveMemory">Save memory</button>
      <button class="hb-secondary" id="cancelMemory">Cancel</button>
    `);

    const editor = $("#memoryEditor", overlay);
    editor.addEventListener("input", () => {
      $("#memoryCounter", overlay).textContent = `${editor.value.length}/3000 characters`;
    });

    $("#saveMemory", overlay).onclick = () => {
      if (!saveBuddyMemory(buddy.id, editor.value.trim())) {
        $("#memoryError", overlay).textContent = "Could not save memory.";
        return;
      }
      openMemoryManager();
    };

    $("#cancelMemory", overlay).onclick = openMemoryManager;
    editor.focus();
  }

  function openMemoryDeleteConfirmation(buddy) {
    const overlay = showModal("Delete saved memory?", `
      <p>This will permanently delete ${escapeHTML(buddy.name)}'s saved memory from this browser.</p>
      <p>Your actual chat conversation will remain untouched.</p>
      <button class="hb-danger" id="confirmDeleteMemory">Yes, delete memory</button>
      <button class="hb-secondary" id="cancelDeleteMemory">Cancel</button>
    `);

    $("#confirmDeleteMemory", overlay).onclick = () => {
      if (deleteBuddyMemory(buddy.id)) openMemoryManager();
    };
    $("#cancelDeleteMemory", overlay).onclick = openMemoryManager;
  }

  // ==========================================
  // CHAT MENU + PROFILE
  // ==========================================

  $("#chatMenu")?.addEventListener("click", () => {
    if (!activeBuddy || isSending) return;

    const buddy = activeBuddy;
    const overlay = showModal("Chat options", `
      <p>Manage your conversation with ${escapeHTML(buddy.name)}.</p>
      <button class="hb-primary" id="clearChat">Clear conversation</button>
      <button class="hb-secondary" id="manageChatMemory">Manage ${escapeHTML(buddy.name)}'s memory 🧠</button>
      <p>Clearing a conversation does not erase saved memory.</p>
    `);

    $("#clearChat", overlay).onclick = () => {
      const chats = getChats();
      delete chats[buddy.id];
      if (saveStorage(CHAT_KEY, chats)) {
        lastError = "";
        closeModal();
        renderMessages();
      }
    };

    $("#manageChatMemory", overlay).onclick = () => openMemoryEditor(buddy);
  });

  $("#composerPlus")?.addEventListener("click", () => {
    const overlay = showModal("More about HeyBuddy", `
      <p>Your conversations and memories are saved on this device.</p>
      <p>Each Buddy has a separate memory. Clearing a conversation does not erase it.</p>
      <button class="hb-primary" id="moreInfoDone">Got it</button>
      <button class="hb-secondary" id="moreInfoMemory">Open Memory Manager 🧠</button>
    `);

    $("#moreInfoDone", overlay).onclick = closeModal;
    $("#moreInfoMemory", overlay).onclick = openMemoryManager;
  });

  function showProfile() {
    if (isSending) return;

    const memoryCount = Object.values(getMemories()).filter(
      m => typeof m === "string" && m.trim()
    ).length;

    const overlay = showModal("Your HeyBuddy profile", `
      <div class="hb-custom-avatar">J</div>
      <p>Welcome to your personal AI world.</p>
      <p>Custom Buddies: ${getBuddies().length}</p>
      <p>Saved Buddy memories: ${memoryCount}</p>
      <p>HeyBuddy AI is connected.</p>
      <button class="hb-primary" id="openMemoryManager">Manage Buddy Memories 🧠</button>
      <button class="hb-secondary" id="closeProfile">Close</button>
    `);

    $("#openMemoryManager", overlay).onclick = openMemoryManager;
    $("#closeProfile", overlay).onclick = closeModal;
  }

  // ==========================================
  // CUSTOM BUDDY
  // ==========================================

  function openCreateBuddy() {
    const overlay = showModal("Create your Buddy ✨", `
      <p>Give your companion a name and personality.</p>
      <form id="buddyForm">
        <input id="buddyName" placeholder="Buddy name" maxlength="24" required>
        <select id="buddyType">
          <option value="Friend">Best Friend</option>
          <option value="Love">Love Companion</option>
          <option value="Support">Support Listener</option>
        </select>
        <input id="buddyPersonality" placeholder="Personality (funny, caring...)" maxlength="100" required>
        <p id="buddyError" class="hb-error"></p>
        <button class="hb-primary" type="submit">Create my Buddy</button>
      </form>
    `);

    $("#buddyForm", overlay).addEventListener("submit", event => {
      event.preventDefault();

      const name = $("#buddyName", overlay).value.trim();
      const type = $("#buddyType", overlay).value;
      const personality = $("#buddyPersonality", overlay).value.trim();
      const error = $("#buddyError", overlay);

      if (!name || !personality) {
        error.textContent = "Please fill in all details.";
        return;
      }

      const buddies = getBuddies();
      if (buddies.length >= 20) {
        error.textContent = "Maximum 20 custom Buddies allowed.";
        return;
      }

      const buddy = {
        id: "custom-" + Date.now(),
        name,
        type,
        personality,
        description: personality,
        symbol: "✦"
      };

      buddies.push(buddy);
      if (!saveStorage(BUDDY_KEY, buddies)) return;

      closeModal();
      renderCustomBuddies();

      const ready = showModal("Your Buddy is ready! ✨", `
        <p>${escapeHTML(name)} has joined your Buddy list.</p>
        <button class="hb-primary" id="meetNewBuddy">Meet your Buddy</button>
      `);

      $("#meetNewBuddy", ready).onclick = () => {
        closeModal();
        openChat(buddy);
      };
    });
  }

  function renderCustomBuddies() {
    if (!grid) return;

    getBuddies().forEach(buddy => {
      if (document.getElementById("buddy-" + buddy.id)) return;

      const card = document.createElement("article");
      card.className = "companion-card";
      card.dataset.type = buddy.type;
      card.id = "buddy-" + buddy.id;

      card.innerHTML = `
        <div class="hb-custom-avatar">✦<small>YOUR CUSTOM BUDDY</small></div>
        <span class="online">● Your creation</span>
        <h3>${escapeHTML(buddy.name)}</h3>
        <p>${escapeHTML(buddy.personality)}</p>
        <button class="chat-btn" type="button">Meet ${escapeHTML(buddy.name)} →</button>
      `;

      $(".chat-btn", card).onclick = () => openChat(buddy);
      grid.appendChild(card);
    });

    const selected = $(".category.active")?.dataset.category || "All";
    $$(".companion-card").forEach(card => {
      card.style.display = selected === "All" || selected === card.dataset.type ? "" : "none";
    });
  }

  $("#createBuddy")?.addEventListener("click", openCreateBuddy);

  $$(".chat-btn[data-buddy]").forEach(button => {
    button.addEventListener("click", () => {
      const buddy = findBuddy(button.dataset.buddy);
      if (buddy) openChat(buddy);
    });
  });

  $$(".category").forEach(button => {
    button.addEventListener("click", () => {
      $$(".category").forEach(item => item.classList.remove("active"));
      button.classList.add("active");

      const selected = button.dataset.category;
      $$(".companion-card").forEach(card => {
        card.style.display = selected === "All" || selected === card.dataset.type ? "" : "none";
      });
    });
  });

  // ==========================================
  // GAMES ZONE - FIVE GAMES
  // ==========================================

  const gameCatalog = [
    { id: "ttt", icon: "⭕", name: "Tic-Tac-Toe", description: "Challenge your Buddy" },
    { id: "truth", icon: "❤️", name: "Truth or Dare", description: "Fun questions and dares" },
    { id: "wyr", icon: "🤔", name: "Would You Rather", description: "Choose your side" },
    { id: "emoji", icon: "😂", name: "Emoji Guessing", description: "Decode the emojis" },
    { id: "riddle", icon: "🧩", name: "Riddles & Puzzles", description: "Test your brain" }
  ];

  const truthQuestions = [
    "Tumhari sabse embarrassing memory kya hai?",
    "Kabhi kisi ko impress karne ke liye jhooth bola hai?",
    "Tumhara sabse weird habit kya hai?",
    "Aisi kaunsi baat hai jo tum usually kisi ko nahi batate?",
    "Agar ek din ke liye invisible ho jao toh kya karoge?",
    "Tumne last time kis baat par dil se hasi thi?",
    "Tumhari sabse badi guilty pleasure kya hai?",
    "Kis cheez se tum bina wajah darte ho?"
  ];

  const dareQuestions = [
    "Apne phone ka last emoji batao.",
    "Agla message sirf emojis mein bhejo.",
    "Apni ek funny selfie lene ka dare accept karoge?",
    "Apne favourite song ki ek line type karo.",
    "Apne aap ko 3 funny words mein describe karo.",
    "Ek dramatic movie dialogue likho.",
    "Apni sabse funny nickname batao.",
    "10 seconds tak bina hase rehne ka challenge!"
  ];

  const wyrQuestions = [
    ["Hamesha 10 minute late hona ya 30 minute pehle pahunchna?", "Late", "Early"],
    ["Mind read karna ya future dekhna?", "Mind read", "Future"],
    ["Unlimited food ya unlimited travel?", "Food", "Travel"],
    ["Ek saal bina social media ya bina games?", "No social media", "No games"],
    ["Past change karna ya future dekhna?", "Past", "Future"],
    ["Hamesha sach bolna ya kabhi jhooth na pakda jaana?", "Sach", "Never caught"],
    ["Dream job ya dream city?", "Dream job", "Dream city"],
    ["Flying ya teleportation?", "Flying", "Teleportation"]
  ];

  const emojiQuestions = [
    { emoji: "🦁👑", answer: "Lion King", hint: "Disney movie" },
    { emoji: "🕷️👨", answer: "Spider-Man", hint: "Superhero" },
    { emoji: "🧊🚢💔", answer: "Titanic", hint: "Famous movie" },
    { emoji: "🐼🥋", answer: "Kung Fu Panda", hint: "Animated movie" },
    { emoji: "🌧️🎤", answer: "Singing in the Rain", hint: "Classic movie" },
    { emoji: "🦇👨", answer: "Batman", hint: "DC superhero" },
    { emoji: "👻🚫", answer: "Ghostbusters", hint: "Ghost wali movie" },
    { emoji: "🐠🔎", answer: "Finding Nemo", hint: "Animated movie" },
    { emoji: "🚀⭐", answer: "Star Wars", hint: "Space movie" },
    { emoji: "💍👑", answer: "The Lord of the Rings", hint: "Fantasy movie" }
  ];

  const riddles = [
    { q: "Aisi kaunsi cheez hai jo tootne par awaaz nahi karti?", a: "Promise", hint: "Ek wada" },
    { q: "Jitna zyada sukhta hai, utna hi geela hota hai. Kya?", a: "Towel", hint: "Bathroom mein hota hai" },
    { q: "Mere paas keys hain par locks nahi. Main kya hoon?", a: "Keyboard", hint: "Computer se related" },
    { q: "Aisi kaunsi cheez hai jo tumhari hai, par doosre zyada use karte hain?", a: "Name", hint: "Tumhari pehchaan" },
    { q: "Bina pair ke chalti hai aur bina muh ke bolti hai. Kya?", a: "Clock", hint: "Time batati hai" },
    { q: "Jitna nikaalo utna bada hota jaata hai. Kya?", a: "Hole", hint: "Zameen mein bhi ho sakta hai" },
    { q: "Ek aankh hai par dekh nahi sakti. Kya?", a: "Needle", hint: "Silai mein use hoti hai" },
    { q: "Kaunsi cheez upar jaati hai par kabhi neeche nahi aati?", a: "Age", hint: "Umar" }
  ];

  function randomItem(items) {
    return items[Math.floor(Math.random() * items.length)];
  }

  function normalizeAnswer(value) {
    return String(value || "").toLowerCase().trim()
      .replace(/[^\p{L}\p{N}\s]/gu, "")
      .replace(/\s+/g, " ");
  }

  // Add a Games Zone launcher to the home page.
  function addGamesLauncher() {
    if ($("#hbGamesLauncher")) return;

    const launcher = document.createElement("button");
    launcher.id = "hbGamesLauncher";
    launcher.className = "hb-games-launch";
    launcher.type = "button";
    launcher.innerHTML = "🎮 &nbsp; GAMES ZONE &nbsp; <span>Play with your AI Buddy →</span>";
    launcher.addEventListener("click", openGamesZone);

    const companions = $("#companions");
    if (companions?.parentNode) {
      companions.parentNode.insertBefore(launcher, companions);
    } else {
      homeView?.appendChild(launcher);
    }
  }

  function openGamesZone() {
    if (isSending) return;

    const buddies = getAllBuddies();

    const buddyOptions = buddies.map(b => `
      <option value="${escapeHTML(b.id)}">${escapeHTML(b.name)}</option>
    `).join("");

    const cards = gameCatalog.map(game => `
      <button class="hb-game-card" data-game="${game.id}" type="button">
        <div style="font-size:27px">${game.icon}</div>
        <strong>${game.name}</strong>
        <span>${game.description}</span>
      </button>
    `).join("");

    const overlay = showModal("🎮 HeyBuddy Games Zone", `
      <p>Choose your Buddy and pick a game. Game ke beech bhi Buddy se chat kar sakte ho!</p>
      <label class="hb-memory-label" for="hbGameBuddy">Choose your Buddy</label>
      <select id="hbGameBuddy">${buddyOptions}</select>
      <div class="hb-game-grid">${cards}</div>
      <p class="hb-game-note">All games are free. No separate game API required.</p>
    `);

    $$(".hb-game-card", overlay).forEach(button => {
      button.onclick = () => {
        const buddy = findBuddyById($("#hbGameBuddy", overlay).value);
        if (!buddy) return;
        startGame(button.dataset.game, buddy);
      };
    });
  }

  function gameShell(title, buddy, body) {
    const overlay = showModal(title, `
      <p>Playing with <strong>${escapeHTML(buddy.name)}</strong></p>
      <div id="hbGameContent">${body}</div>
      <div class="hb-game-chat">
        <div class="hb-game-chat-title">💬 Chat with ${escapeHTML(buddy.name)} while playing</div>
        <div class="hb-game-chat-log" id="hbGameChatLog" aria-live="polite"></div>
        <form class="hb-game-chat-form" id="hbGameChatForm">
          <input id="hbGameChatInput" maxlength="500" placeholder="Say something to your Buddy..." autocomplete="off">
          <button type="submit">Send</button>
        </form>
      </div>
    `);

    activeGame = {
      buddy,
      id: title,
      overlay,
      state: {},
      log: []
    };

    $("#hbGameChatForm", overlay).addEventListener("submit", event => {
      event.preventDefault();
      sendGameChatMessage();
    });

    addGameLog("system", `Game started with ${buddy.name}.`);
    return overlay;
  }

  function addGameLog(role, message) {
    if (!activeGame) return;

    const log = $("#hbGameChatLog", activeGame.overlay);
    if (!log) return;

    const line = document.createElement("p");
    line.className = role === "user" ? "hb-me" : role === "buddy" ? "hb-them" : "";
    line.textContent = role === "user"
      ? `You: ${message}`
      : role === "buddy"
      ? `${activeGame.buddy.name}: ${message}`
      : message;

    log.appendChild(line);
    log.scrollTop = log.scrollHeight;
  }

  function getGameContext() {
    if (!activeGame) return "No active game.";

    const state = activeGame.state;
    return [
      `Game: ${activeGame.id}`,
      `Current game state: ${JSON.stringify(state)}`,
      `Buddy personality: ${activeGame.buddy.personality || activeGame.buddy.description}`,
      "You are playing alongside the user. React naturally to the game state, score, choices and events. Stay in character. Keep reactions short, lively and conversational."
    ].join("\n");
  }

  async function askBuddyAboutGame(prompt, visibleUserMessage = false) {
    if (!activeGame || gameBusy) return;

    const game = activeGame;
    const buddy = game.buddy;
    const id = buddy.id;

    gameBusy = true;

    const input = $("#hbGameChatInput", game.overlay);
    const formButton = $("#hbGameChatForm button", game.overlay);
    if (input) input.disabled = true;
    if (formButton) formButton.disabled = true;

    const chats = getChats();
    chats[id] ||= [];

    const history = chats[id].slice(-10).map(m => ({
      role: m.role === "model" ? "model" : "user",
      text: m.text
    }));

    const gamePrompt = `
You are ${buddy.name}, currently playing a game with the user inside HeyBuddy.
${getGameContext()}

${visibleUserMessage ? "The user says: " : "React to this game event: "}
${prompt}

Respond naturally in your established personality. Use the user's language and conversational style. Do not pretend you performed an action that the game engine has not confirmed. Keep the reply concise.
`;

    try {
      const reply = await requestBuddyReply(
        buddy,
        id,
        gamePrompt,
        history,
        { gameMode: true, gameContext: getGameContext() }
      );

      if (activeGame === game) addGameLog("buddy", reply);
    } catch (error) {
      console.error("Game buddy reply error:", error);
      if (activeGame === game) {
        addGameLog("system", "Buddy connection hiccup. Try again in a moment.");
      }
    } finally {
      gameBusy = false;
      if (activeGame === game) {
        if (input) input.disabled = false;
        if (formButton) formButton.disabled = false;
        input?.focus();
      }
    }
  }

  function sendGameChatMessage() {
    if (!activeGame || gameBusy) return;

    const input = $("#hbGameChatInput", activeGame.overlay);
    const message = input?.value.trim();
    if (!message) return;

    input.value = "";
    addGameLog("user", message);
    markUserActivity();

    askBuddyAboutGame(message, true);
  }

  function gameActionButtons() {
    return `
      <div class="hb-game-actions">
        <button class="hb-secondary" id="hbGameAgain">Play again</button>
        <button class="hb-secondary" id="hbGameMenu">Games menu</button>
      </div>
    `;
  }

  function attachGameNavigation(restart) {
    $("#hbGameAgain", activeGame.overlay).onclick = restart;
    $("#hbGameMenu", activeGame.overlay).onclick = openGamesZone;
  }

  function updateGameContent(html) {
    const content = $("#hbGameContent", activeGame.overlay);
    if (content) content.innerHTML = html;
  }

  // ------------------------------------------
  // GAME 1: TIC-TAC-TOE
  // ------------------------------------------

  function startTicTacToe(buddy) {
    const overlay = gameShell("⭕ Tic-Tac-Toe", buddy, "");
    const game = activeGame;

    game.state = {
      board: Array(9).fill(""),
      user: "X",
      buddy: "O",
      turn: "user",
      score: { user: 0, buddy: 0, draws: 0 },
      roundOver: false
    };

    function draw() {
      if (activeGame !== game) return;

      const s = game.state;
      updateGameContent(`
        <div class="hb-game-score">
          <div>You<strong>${s.score.user}</strong></div>
          <div>Draws<strong>${s.score.draws}</strong></div>
          <div>${escapeHTML(buddy.name)}<strong>${s.score.buddy}</strong></div>
        </div>
        <div class="hb-game-status">${s.roundOver ? "Round complete!" : s.turn === "user" ? "Your turn — X" : `${escapeHTML(buddy.name)} is thinking...`}</div>
        <div class="hb-game-board">
          ${s.board.map((cell, i) => `
            <button class="hb-cell" data-cell="${i}" ${cell || s.turn !== "user" || s.roundOver ? "disabled" : ""}>${cell}</button>
          `).join("")}
        </div>
        ${s.roundOver ? gameActionButtons() : `<p class="hb-game-note">You are X · ${escapeHTML(buddy.name)} is O</p>`}
      `);

      $$("[data-cell]", game.overlay).forEach(button => {
        button.onclick = () => userMove(Number(button.dataset.cell));
      });

      if (s.roundOver) attachGameNavigation(() => startTicTacToe(buddy));
    }

    function winner(board) {
      const lines = [
        [0,1,2],[3,4,5],[6,7,8],
        [0,3,6],[1,4,7],[2,5,8],
        [0,4,8],[2,4,6]
      ];
      for (const [a,b,c] of lines) {
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
          return board[a];
        }
      }
      return board.every(Boolean) ? "draw" : null;
    }

    function finishRound(result) {
      const s = game.state;
      s.roundOver = true;

      if (result === "X") {
        s.score.user++;
        s.resultText = "You won!";
      } else if (result === "O") {
        s.score.buddy++;
        s.resultText = `${buddy.name} won!`;
      } else {
        s.score.draws++;
        s.resultText = "It's a draw!";
      }

      draw();
      askBuddyAboutGame(`The Tic-Tac-Toe round ended. Result: ${s.resultText}. Score: user ${s.score.user}, buddy ${s.score.buddy}, draws ${s.score.draws}. React in character.`);
    }

    function userMove(index) {
      const s = game.state;
      if (s.board[index] || s.turn !== "user" || s.roundOver) return;

      s.board[index] = "X";
      const result = winner(s.board);
      if (result) {
        finishRound(result);
        return;
      }

      s.turn = "buddy";
      draw();

      setTimeout(() => {
        if (activeGame !== game || s.roundOver) return;

        // Tactical AI: win if possible, block user, otherwise choose a good square.
        const findMove = mark => {
          for (let i = 0; i < 9; i++) {
            if (s.board[i]) continue;
            s.board[i] = mark;
            const won = winner(s.board) === mark;
            s.board[i] = "";
            if (won) return i;
          }
          return -1;
        };

        let move = findMove("O");
        if (move < 0) move = findMove("X");
        if (move < 0 && !s.board[4]) move = 4;

        if (move < 0) {
          const corners = [0,2,6,8].filter(i => !s.board[i]);
          if (corners.length) move = randomItem(corners);
        }

        if (move < 0) {
          const available = s.board.map((v,i) => v ? -1 : i).filter(i => i >= 0);
          if (available.length) move = randomItem(available);
        }

        if (move >= 0) s.board[move] = "O";

        const after = winner(s.board);
        if (after) {
          finishRound(after);
          return;
        }

        s.turn = "user";
        draw();
        askBuddyAboutGame(`I just played my O move. Current board: ${s.board.join(",")}. It's the user's turn. React playfully to the current match.`);
      }, 450);
    }

    draw();
    askBuddyAboutGame("A new Tic-Tac-Toe match has started. I am O and the user is X. Give a short playful challenge.");
    return overlay;
  }

  // ------------------------------------------
  // GAME 2: TRUTH OR DARE
  // ------------------------------------------

  function startTruthOrDare(buddy) {
    const overlay = gameShell("❤️ Truth or Dare", buddy, "");
    const game = activeGame;

    game.state = { round: 0, truths: 0, dares: 0, current: null };

    function draw() {
      const s = game.state;
      updateGameContent(`
        <div class="hb-game-score">
          <div>Truths completed<strong>${s.truths}</strong></div>
          <div>Dares completed<strong>${s.dares}</strong></div>
        </div>
        <div class="hb-game-status">Round ${s.round + 1}</div>
        ${s.current ? `
          <div class="hb-game-question">${escapeHTML(s.current.text)}</div>
          <p class="hb-game-note">Your turn! Complete it or choose another.</p>
          <button class="hb-primary" id="hbTruthDone">Done! 😎</button>
          <button class="hb-secondary" id="hbTruthSkip">Skip this one</button>
        ` : `
          <div class="hb-game-question">Choose your challenge!</div>
          <button class="hb-primary" id="hbTruth">❤️ Truth</button>
          <button class="hb-secondary" id="hbDare">🔥 Dare</button>
        `}
        ${gameActionButtons()}
      `);

      $("#hbTruth", game.overlay)?.addEventListener("click", () => next("Truth"));
      $("#hbDare", game.overlay)?.addEventListener("click", () => next("Dare"));

      $("#hbTruthDone", game.overlay)?.addEventListener("click", () => complete(true));
      $("#hbTruthSkip", game.overlay)?.addEventListener("click", () => complete(false));

      attachGameNavigation(() => startTruthOrDare(buddy));
    }

    function next(type) {
      const list = type === "Truth" ? truthQuestions : dareQuestions;
      const question = randomItem(list);

      game.state.current = { type, text: question };
      draw();

      askBuddyAboutGame(`The user chose ${type}. Their challenge is: "${question}". React in your personality and encourage them playfully.`);
    }

    function complete(done) {
      const current = game.state.current;
      if (!current) return;

      if (done) {
        if (current.type === "Truth") game.state.truths++;
        else game.state.dares++;
      }

      game.state.round++;
      game.state.current = null;
      draw();

      askBuddyAboutGame(done
        ? `The user completed the ${current.type} challenge: "${current.text}". React naturally.`
        : `The user skipped the ${current.type} challenge. Tease them gently, without pressuring them.`);
    }

    draw();
    askBuddyAboutGame("We are starting Truth or Dare. Invite the user to choose Truth or Dare in a playful way.");
    return overlay;
  }

  // ------------------------------------------
  // GAME 3: WOULD YOU RATHER
  // ------------------------------------------

  function startWouldYouRather(buddy) {
    const overlay = gameShell("🤔 Would You Rather", buddy, "");
    const game = activeGame;

    game.state = { round: 0, chosen: 0, current: null };

    function draw() {
      const s = game.state;
      updateGameContent(`
        <div class="hb-game-score">
          <div>Round<strong>${s.round + 1}</strong></div>
          <div>Choices made<strong>${s.chosen}</strong></div>
        </div>
        <div class="hb-game-question">${s.current ? escapeHTML(s.current[0]) : "Ready for a tricky choice?"}</div>
        ${s.current ? `
          <button class="hb-game-option" id="hbWyrA">A. ${escapeHTML(s.current[1])}</button>
          <button class="hb-game-option" id="hbWyrB">B. ${escapeHTML(s.current[2])}</button>
        ` : `<button class="hb-primary" id="hbWyrStart">Start round</button>`}
        ${gameActionButtons()}
      `);

      $("#hbWyrStart", game.overlay)?.addEventListener("click", nextQuestion);
      $("#hbWyrA", game.overlay)?.addEventListener("click", () => choose(1));
      $("#hbWyrB", game.overlay)?.addEventListener("click", () => choose(2));

      attachGameNavigation(() => startWouldYouRather(buddy));
    }

    function nextQuestion() {
      game.state.current = randomItem(wyrQuestions);
      draw();
      askBuddyAboutGame(`Would You Rather question: ${game.state.current[0]} Options: ${game.state.current[1]} or ${game.state.current[2]}. Ask the user what they choose.`);
    }

    function choose(option) {
      const question = game.state.current;
      if (!question) return;

      const answer = question[option];
      game.state.chosen++;
      game.state.round++;
      game.state.current = null;
      draw();

      askBuddyAboutGame(`The user chose "${answer}" for this question: "${question[0]}". Share your own playful reaction or opinion, then invite the next round.`);
    }

    draw();
    askBuddyAboutGame("We are starting Would You Rather. Tell the user you are ready for some difficult choices.");
    return overlay;
  }

  // ------------------------------------------
  // GAME 4: EMOJI GUESSING
  // ------------------------------------------

  function startEmojiGuessing(buddy) {
    const overlay = gameShell("😂 Emoji Guessing", buddy, "");
    const game = activeGame;

    game.state = {
      round: 0,
      score: 0,
      current: null,
      answered: false
    };

    function draw() {
      const s = game.state;

      updateGameContent(`
        <div class="hb-game-score">
          <div>Score<strong>${s.score}</strong></div>
          <div>Round<strong>${s.round + 1}</strong></div>
        </div>
        <div class="hb-game-question" style="font-size:34px">${s.current ? s.current.emoji : "🎬❓"}</div>
        <p class="hb-game-status">${s.answered ? "Round complete!" : "Guess the movie or character!"}</p>
        ${s.current && !s.answered ? `
          <input id="hbEmojiAnswer" placeholder="Type your guess..." maxlength="80">
          <button class="hb-primary" id="hbEmojiSubmit">Submit guess</button>
          <button class="hb-secondary" id="hbEmojiHint">Need a hint?</button>
        ` : s.answered ? `
          <div class="hb-game-question">Answer: ${escapeHTML(s.current.answer)}</div>
          <button class="hb-primary" id="hbEmojiNext">Next puzzle</button>
        ` : `
          <button class="hb-primary" id="hbEmojiStart">Start guessing</button>
        `}
        ${gameActionButtons()}
      `);

      $("#hbEmojiStart", game.overlay)?.addEventListener("click", next);
      $("#hbEmojiNext", game.overlay)?.addEventListener("click", next);
      $("#hbEmojiSubmit", game.overlay)?.addEventListener("click", submit);
      $("#hbEmojiHint", game.overlay)?.addEventListener("click", hint);

      $("#hbEmojiAnswer", game.overlay)?.addEventListener("keydown", event => {
        if (event.key === "Enter") submit();
      });

      attachGameNavigation(() => startEmojiGuessing(buddy));
    }

    function next() {
      game.state.current = randomItem(emojiQuestions);
      game.state.round++;
      game.state.answered = false;
      draw();
      askBuddyAboutGame(`New emoji puzzle: ${game.state.current.emoji}. The answer is ${game.state.current.answer}. Don't reveal it. Encourage the user to guess.`);
    }

    function submit() {
      const input = $("#hbEmojiAnswer", game.overlay);
      const guess = normalizeAnswer(input?.value);
      if (!guess || game.state.answered) return;

      const answer = normalizeAnswer(game.state.current.answer);
      const correct = guess === answer ||
        (answer.includes(guess) && guess.length >= 4);

      game.state.answered = true;
      if (correct) game.state.score++;

      draw();

      askBuddyAboutGame(correct
        ? `The user guessed "${guess}" correctly! The answer was ${game.state.current.answer}. Celebrate in character.`
        : `The user's guess was "${guess}". The correct answer is ${game.state.current.answer}. React playfully and kindly.`);
    }

    function hint() {
      if (!game.state.current) return;
      addGameLog("system", `Hint: ${game.state.current.hint}`);
      askBuddyAboutGame(`The user asked for a hint. Give this hint without revealing the answer: ${game.state.current.hint}`);
    }

    draw();
    askBuddyAboutGame("We are starting Emoji Guessing. Tell the user to decode the emojis.");
    return overlay;
  }

  // ------------------------------------------
  // GAME 5: RIDDLES & PUZZLES
  // ------------------------------------------

  function startRiddles(buddy) {
    const overlay = gameShell("🧩 Riddles & Puzzles", buddy, "");
    const game = activeGame;

    game.state = {
      round: 0,
      score: 0,
      current: null,
      answered: false
    };

    function draw() {
      const s = game.state;

      updateGameContent(`
        <div class="hb-game-score">
          <div>Correct answers<strong>${s.score}</strong></div>
          <div>Riddle<strong>${s.round + 1}</strong></div>
        </div>
        <div class="hb-game-question">${s.current ? escapeHTML(s.current.q) : "Ready to test your brain?"}</div>
        ${s.current && !s.answered ? `
          <input id="hbRiddleAnswer" placeholder="Your answer..." maxlength="100">
          <button class="hb-primary" id="hbRiddleSubmit">Check answer</button>
          <button class="hb-secondary" id="hbRiddleHint">Show hint</button>
        ` : s.answered ? `
          <div class="hb-game-question">Answer: ${escapeHTML(s.current.a)}</div>
          <button class="hb-primary" id="hbRiddleNext">Next riddle</button>
        ` : `
          <button class="hb-primary" id="hbRiddleStart">Start riddles</button>
        `}
        ${gameActionButtons()}
      `);

      $("#hbRiddleStart", game.overlay)?.addEventListener("click", next);
      $("#hbRiddleNext", game.overlay)?.addEventListener("click", next);
      $("#hbRiddleSubmit", game.overlay)?.addEventListener("click", submit);
      $("#hbRiddleHint", game.overlay)?.addEventListener("click", hint);

      $("#hbRiddleAnswer", game.overlay)?.addEventListener("keydown", event => {
        if (event.key === "Enter") submit();
      });

      attachGameNavigation(() => startRiddles(buddy));
    }

    function next() {
      game.state.current = randomItem(riddles);
      game.state.round++;
      game.state.answered = false;
      draw();

      askBuddyAboutGame(`New riddle: "${game.state.current.q}". Correct answer: ${game.state.current.a}. Do not reveal it. Challenge the user.`);
    }

    function submit() {
      const input = $("#hbRiddleAnswer", game.overlay);
      const guess = normalizeAnswer(input?.value);
      if (!guess || game.state.answered) return;

      const answer = normalizeAnswer(game.state.current.a);
      const correct = guess === answer ||
        (answer.includes(guess) && guess.length >= 3);

      game.state.answered = true;
      if (correct) game.state.score++;

      draw();

      askBuddyAboutGame(correct
        ? `The user solved the riddle correctly: ${game.state.current.a}. Celebrate!`
        : `The user's answer was "${guess}". The correct answer is ${game.state.current.a}. Explain gently and tease playfully.`);
    }

    function hint() {
      if (!game.state.current) return;
      addGameLog("system", `Hint: ${game.state.current.hint}`);
      askBuddyAboutGame(`The user asked for a hint. Give only this hint: ${game.state.current.hint}`);
    }

    draw();
    askBuddyAboutGame("We are starting Riddles and Puzzles. Challenge the user with a fun brain teaser.");
    return overlay;
  }

  // ==========================================
  // GAME ROUTER
  // ==========================================

  function startGame(gameId, buddy) {
    switch (gameId) {
      case "ttt":
        return startTicTacToe(buddy);
      case "truth":
        return startTruthOrDare(buddy);
      case "wyr":
        return startWouldYouRather(buddy);
      case "emoji":
        return startEmojiGuessing(buddy);
      case "riddle":
        return startRiddles(buddy);
      default:
        return openGamesZone();
    }
  }

  // ==========================================
  // INITIALIZE
  // ==========================================

  applyPresetPhotos();
  renderCustomBuddies();
  renderProactiveCard();
  addGamesLauncher();

  if (!getLastActivity()) saveLastActivity();
  scheduleProactiveCheck();

});
