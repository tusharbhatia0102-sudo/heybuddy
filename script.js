
document.addEventListener("DOMContentLoaded", () => {

  const $ = (selector) => document.querySelector(selector);

  const homeView = $("#homeView");
  const chatView = $("#chatView");
  const bottomNav = $("#bottomNav");
  const grid = $(".companion-grid");
  const chatForm = $("#chatForm");
  const messageInput = $("#messageInput");
  const messageList = $("#messageList");
  const suggestionArea = $("#suggestionArea");

  const BUDDY_KEY = "heybuddy_buddies";
  const CHAT_KEY = "heybuddy_chats";
  const MEMORY_KEY = "heybuddy_memories";
  const MOOD_KEY = "heybuddy_moods";

  // PROACTIVE AI STORAGE
  const LAST_ACTIVITY_KEY = "heybuddy_last_activity";
  const LAST_BUDDY_KEY = "heybuddy_last_buddy";
  const PROACTIVE_COOLDOWN_KEY = "heybuddy_proactive_cooldown";
  const PROACTIVE_MESSAGE_KEY = "heybuddy_proactive_message";

  const PROACTIVE_API_URL =
    "https://heybuddy-ai.tusharbhatia0102.workers.dev/proactive";

  const INACTIVITY_TIME = 30 * 60 * 1000;
  const PROACTIVE_COOLDOWN = 6 * 60 * 60 * 1000;

  let proactiveTimer = null;
  let proactiveRequestInProgress = false;

  const VALID_MOODS = [
    "neutral", "happy", "romantic", "jealous",
    "annoyed", "sad", "shy"
  ];

  const AI_API_URL =
    "https://heybuddy-ai.tusharbhatia0102.workers.dev/chat";

  let activeBuddy = null;
  let isSending = false;
  let lastError = "";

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
      personality: "Caring, loving and understanding"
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
      personality: "Funny, friendly and playful"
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
      personality: "Empathetic, calm and supportive"
    }
  };

  // EXTRA STYLING

  const extraStyle = document.createElement("style");

  extraStyle.textContent = `
    .hb-overlay {
      position: fixed;
      inset: 0;
      z-index: 9999;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: rgba(5,3,12,.88);
      backdrop-filter: blur(10px);
      overflow-y: auto;
    }

    .hb-modal {
      width: 100%;
      max-width: 420px;
      max-height: 90vh;
      overflow-y: auto;
      padding: 25px;
      position: relative;
      background: #0d0a18;
      border: 1px solid rgba(168,85,247,.45);
      border-radius: 22px;
      color: #f5f0ff;
      box-shadow: 0 0 35px rgba(168,85,247,.14);
    }

    .hb-modal h2 {
      margin-bottom: 12px;
    }

    .hb-modal p {
      color: #aaa5bd;
      font-size: 14px;
      line-height: 1.5;
      margin-bottom: 17px;
    }

    .hb-close {
      position: absolute;
      right: 17px;
      top: 12px;
      background: transparent;
      border: none;
      color: #00f5ff;
      font-size: 25px;
      cursor: pointer;
    }

    .hb-modal input,
    .hb-modal select,
    .hb-modal textarea {
      width: 100%;
      padding: 13px;
      margin-bottom: 13px;
      border-radius: 10px;
      border: 1px solid rgba(0,245,255,.25);
      background: #080610;
      color: white;
      font: inherit;
      box-sizing: border-box;
      outline: none;
    }

    .hb-modal input:focus,
    .hb-modal select:focus,
    .hb-modal textarea:focus {
      border-color: #00f5ff;
      box-shadow: 0 0 12px rgba(0,245,255,.15);
    }

    .hb-modal textarea {
      min-height: 150px;
      resize: vertical;
      line-height: 1.6;
    }

    .hb-primary {
      width: 100%;
      padding: 13px;
      background: linear-gradient(100deg,#a855f7,#00cfe8);
      color: #080610;
      border: none;
      border-radius: 10px;
      font-weight: bold;
      cursor: pointer;
      transition: .2s ease;
    }

    .hb-primary:hover {
      box-shadow: 0 0 18px rgba(0,245,255,.35);
      transform: translateY(-1px);
    }

    .hb-secondary {
      width: 100%;
      padding: 12px;
      margin-top: 9px;
      background: rgba(0,245,255,.07);
      color: #00f5ff;
      border: 1px solid rgba(0,245,255,.25);
      border-radius: 10px;
      cursor: pointer;
    }

    .hb-danger {
      width: 100%;
      padding: 12px;
      margin-top: 9px;
      background: rgba(255,56,184,.09);
      color: #ff65c7;
      border: 1px solid rgba(255,56,184,.3);
      border-radius: 10px;
      cursor: pointer;
    }

    .hb-primary:disabled,
    .hb-secondary:disabled {
      opacity: .45;
      cursor: not-allowed;
      transform: none;
    }

    .hb-error {
      color: #ff65c7 !important;
      font-size: 12px !important;
    }

    .system-note {
      align-self: center;
      max-width: 90%;
      padding: 10px 13px;
      margin: 5px 0;
      border-radius: 12px;
      background: rgba(168,85,247,.09);
      color: #bdb0d7;
      font-size: 11px;
      line-height: 1.5;
      text-align: center;
    }

    /* CHAT LAYOUT */

    #messageList {
      display: flex;
      flex-direction: column;
      gap: 9px;
    }

    .hb-message-wrap {
      display: flex;
      flex-direction: column;
      width: fit-content;
      max-width: min(78%, 720px);
      gap: 3px;
      margin: 0 0 5px;
      min-width: 0;
    }

    .hb-message-wrap.user-wrap {
      align-self: flex-end;
      align-items: flex-end;
    }

    .hb-message-wrap.assistant-wrap {
      align-self: flex-start;
      align-items: flex-start;
    }

    .message {
      box-sizing: border-box;
      max-width: 100%;
      width: fit-content;
      padding: 12px 15px;
      border-radius: 15px;
      line-height: 1.55;
      font-size: 14px;
    }

    .message.assistant {
      align-self: flex-start;
      background: rgba(168,85,247,.13);
      color: #f5f0ff;
      border: 1px solid rgba(168,85,247,.28);
      box-shadow: 0 0 14px rgba(168,85,247,.06);
      border-bottom-left-radius: 5px;
    }

    .message.user {
      background: linear-gradient(120deg,#7434c9,#4930a8);
      color: white;
      border: 1px solid rgba(190,130,255,.25);
      border-bottom-right-radius: 5px;
      box-shadow: 0 0 14px rgba(168,85,247,.12);
    }

    .hb-message-text {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      word-break: normal;
    }

    .hb-message-time {
      font-size: 10px;
      opacity: .55;
      padding: 1px 4px;
    }

    .hb-message-actions {
      display: flex;
      gap: 12px;
      margin-top: 1px;
    }

    .hb-message-actions button {
      border: none;
      background: transparent;
      color: #bba9dc;
      font-size: 11px;
      cursor: pointer;
      padding: 3px;
      transition: color .2s ease;
    }

    .hb-message-actions button:hover {
      color: #00f5ff;
    }

    .hb-typing {
      display: flex;
      align-items: center;
      gap: 5px;
      padding: 13px 16px;
      width: fit-content;
      border-radius: 15px;
      background: rgba(168,85,247,.10);
      border: 1px solid rgba(168,85,247,.25);
      margin: 4px 0 8px;
    }

    .hb-typing span {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #00f5ff;
      animation: hbTyping 1s infinite ease-in-out;
    }

    .hb-typing span:nth-child(2) {
      animation-delay: .15s;
    }

    .hb-typing span:nth-child(3) {
      animation-delay: .3s;
    }

    @keyframes hbTyping {
      0%, 60%, 100% {
        transform: translateY(0);
        opacity: .4;
      }
      30% {
        transform: translateY(-5px);
        opacity: 1;
      }
    }

    .hb-error-note {
      color: #ff65c7;
      font-size: 12px;
      text-align: center;
      padding: 10px;
    }

    /* CUSTOM BUDDY */

    .hb-custom-avatar {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 130px;
      gap: 8px;
      margin-bottom: 14px;
      border-radius: 14px;
      background: linear-gradient(145deg,#50345f,#30203e);
      color: #f3d5ff;
      font-size: 35px;
    }

    .hb-custom-avatar small {
      font-size: 9px;
      letter-spacing: 2px;
    }

    /* MEMORY */

    .hb-memory-card {
      padding: 14px;
      margin: 12px 0;
      background: rgba(168,85,247,.08);
      border: 1px solid rgba(168,85,247,.22);
      border-radius: 14px;
    }

    .hb-memory-card h3 {
      margin: 0 0 5px;
      font-size: 16px;
      color: #fff;
    }

    .hb-memory-card .hb-memory-preview {
      font-size: 12px;
      color: #aaa5bd;
      margin: 7px 0 12px;
      overflow-wrap: anywhere;
    }

    .hb-memory-empty {
      padding: 18px;
      text-align: center;
      border-radius: 14px;
      background: rgba(168,85,247,.07);
      color: #aaa5bd;
      font-size: 13px;
      margin: 12px 0;
    }

    .hb-memory-actions {
      display: flex;
      gap: 8px;
    }

    .hb-memory-actions button {
      flex: 1;
      padding: 10px;
      border-radius: 9px;
      border: 1px solid rgba(0,245,255,.2);
      background: rgba(0,245,255,.07);
      color: #00f5ff;
      cursor: pointer;
    }

    .hb-memory-actions .delete-memory {
      color: #ff65c7;
      background: rgba(255,56,184,.1);
      border-color: rgba(255,56,184,.25);
    }

    .hb-memory-label {
      display: block;
      font-size: 11px;
      letter-spacing: 1px;
      color: #00f5ff;
      margin-bottom: 8px;
      text-transform: uppercase;
    }

    /* BUDDY PHOTOS */

    .avatar.has-photo {
      position: relative;
      overflow: hidden;
    }

    .avatar-photo {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 30%;
      border-radius: inherit;
    }

    .avatar.has-photo > span {
      display: none;
    }

    .chat-avatar {
      overflow: hidden;
    }

    .chat-avatar-photo {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 30%;
      border-radius: inherit;
    }

    .chat-orb {
      overflow: hidden;
    }

    .chat-orb-photo {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 30%;
      border-radius: 50%;
    }

    /* MOBILE */

    @media (max-width: 600px) {
      .hb-message-wrap {
        max-width: 90%;
      }

      .message {
        font-size: 13px;
        padding: 11px 13px;
      }

      .hb-modal {
        padding: 20px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .hb-typing span {
        animation: none;
        opacity: 1;
      }
    }
  `;

  document.head.appendChild(extraStyle);

  // LOCAL STORAGE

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

  // LONG-TERM MEMORY

  function getMemories() {
    return readStorage(MEMORY_KEY, {});
  }

  function getBuddyMemory(buddyId) {
    const memories = getMemories();
    return String(memories[buddyId] || "");
  }

  function saveBuddyMemory(buddyId, memory) {
    if (typeof memory !== "string") return false;

    const memories = getMemories();
    memories[buddyId] = memory.slice(0, 3000);

    return saveStorage(MEMORY_KEY, memories);
  }

  function deleteBuddyMemory(buddyId) {
    const memories = getMemories();
    delete memories[buddyId];

    return saveStorage(MEMORY_KEY, memories);
  }

  // MOOD ENGINE

  function getMoods() {
    return readStorage(MOOD_KEY, {});
  }

  function getBuddyMood(buddyId) {
    const moods = getMoods();
    const mood = moods[buddyId];

    return VALID_MOODS.includes(mood) ? mood : "neutral";
  }

  function saveBuddyMood(buddyId, mood) {
    if (!VALID_MOODS.includes(mood)) return false;

    const moods = getMoods();
    moods[buddyId] = mood;

    return saveStorage(MOOD_KEY, moods);
  }

  function getAllBuddies() {
    return [...Object.values(presets), ...getBuddies()];
  }

  // SAFE TEXT

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  // MODAL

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
    overlay.querySelector(".hb-close").onclick = closeModal;

    overlay.addEventListener("click", event => {
      if (event.target === overlay) closeModal();
    });

    return overlay;
  }

  // FIND BUDDY

  function findBuddy(name) {
    if (presets[name]) return presets[name];

    return getBuddies().find(
      buddy => String(buddy.id) === String(name)
    ) || null;
  }

  function findBuddyById(id) {
    return getAllBuddies().find(
      buddy => String(buddy.id) === String(id)
    ) || null;
  }

  // PRESET PHOTO HELPERS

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
    const photoCards = [
      { name: "Alex", image: "alex.png" },
      { name: "Jordan", image: "jordan.png" },
      { name: "Mia", image: "mia.png" }
    ];

    photoCards.forEach(item => {
      const button = document.querySelector(
        `.chat-btn[data-buddy="${item.name}"]`
      );

      const card = button?.closest(".companion-card");
      const avatar = card?.querySelector(".avatar");

      if (!avatar) return;

      const image = document.createElement("img");

      image.className = "avatar-photo";
      image.alt = `${item.name} Buddy`;
      image.src = item.image;

      image.onerror = () => {
        image.remove();
        avatar.classList.remove("has-photo");
      };

      avatar.classList.add("has-photo");
      avatar.appendChild(image);
    });
  }

  // ================================
  // PROACTIVE AI SYSTEM
  // ================================

  function getLastActivity() {
    const value = Number(localStorage.getItem(LAST_ACTIVITY_KEY));
    return Number.isFinite(value) && value > 0 ? value : 0;
  }

  function saveLastActivity(time = Date.now()) {
    try {
      localStorage.setItem(LAST_ACTIVITY_KEY, String(time));
    } catch (error) {
      console.warn("Could not save activity time:", error);
    }
  }

  function getLastBuddyId() {
    return localStorage.getItem(LAST_BUDDY_KEY) || "alex";
  }

  function saveLastBuddyId(id) {
    try {
      localStorage.setItem(LAST_BUDDY_KEY, String(id));
    } catch (error) {
      console.warn("Could not save last Buddy:", error);
    }
  }

  function getProactiveCooldownTime() {
    const value = Number(
      localStorage.getItem(PROACTIVE_COOLDOWN_KEY)
    );

    return Number.isFinite(value) ? value : 0;
  }

  function getSavedProactiveMessage() {
    return readStorage(PROACTIVE_MESSAGE_KEY, null);
  }

  function saveProactiveMessage(data) {
    return saveStorage(PROACTIVE_MESSAGE_KEY, data);
  }

  function clearProactiveMessage() {
    try {
      localStorage.removeItem(PROACTIVE_MESSAGE_KEY);
    } catch (error) {
      console.warn("Could not clear proactive message:", error);
    }

    renderProactiveCard();
  }

  function renderProactiveCard() {
    const card = $("#proactiveCard");
    const nameElement = $("#proactiveBuddyName");
    const messageElement = $("#proactiveMessage");

    if (!card || !nameElement || !messageElement) return;

    const saved = getSavedProactiveMessage();

    if (
      !saved ||
      typeof saved.message !== "string" ||
      !saved.message.trim()
    ) {
      card.hidden = true;
      return;
    }

    nameElement.textContent = saved.buddyName || "Your Buddy";
    messageElement.textContent = saved.message;

    card.hidden = false;
  }

  async function generateProactiveMessage() {
    if (proactiveRequestInProgress) return;

    if (document.hidden || homeView.hidden) return;

    if (getSavedProactiveMessage()) {
      renderProactiveCard();
      return;
    }

    const lastActivity = getLastActivity();

    if (!lastActivity) return;

    const idleTime = Date.now() - lastActivity;

    if (idleTime < INACTIVITY_TIME) {
      scheduleProactiveCheck();
      return;
    }

    const cooldownRemaining =
      PROACTIVE_COOLDOWN -
      (Date.now() - getProactiveCooldownTime());

    if (cooldownRemaining > 0) {
      scheduleProactiveCheck();
      return;
    }

    const buddy = findBuddyById(getLastBuddyId()) || presets.Alex;

    const chats = getChats();
    const history = (chats[buddy.id] || [])
      .slice(-12)
      .map(message => ({
        role: message.role === "model" ? "model" : "user",
        text: message.text
      }));

    proactiveRequestInProgress = true;

    try {
      const response = await fetch(PROACTIVE_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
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

      const responseText = await response.text();

      let result;

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error("Invalid proactive AI response.");
      }

      if (!response.ok) {
        throw new Error(
          result.error || `Proactive request failed (${response.status}).`
        );
      }

      if (
        typeof result.message !== "string" ||
        !result.message.trim()
      ) {
        throw new Error("Proactive AI returned an empty message.");
      }

      // Save cooldown only after a successful response.
      localStorage.setItem(
        PROACTIVE_COOLDOWN_KEY,
        String(Date.now())
      );

      saveProactiveMessage({
        buddyId: buddy.id,
        buddyName: buddy.name,
        message: result.message.trim(),
        createdAt: Date.now()
      });

      renderProactiveCard();

    } catch (error) {
      console.error("HeyBuddy proactive AI error:", error);
    } finally {
      proactiveRequestInProgress = false;
    }
  }

  function scheduleProactiveCheck() {
    clearTimeout(proactiveTimer);

    if (document.hidden || chatView.hidden === false) return;

    if (getSavedProactiveMessage()) {
      renderProactiveCard();
      return;
    }

    const lastActivity = getLastActivity();

    if (!lastActivity) return;

    const idleRemaining = Math.max(
      0,
      INACTIVITY_TIME - (Date.now() - lastActivity)
    );

    const cooldownRemaining = Math.max(
      0,
      PROACTIVE_COOLDOWN -
      (Date.now() - getProactiveCooldownTime())
    );

    const waitTime = Math.max(
      idleRemaining,
      cooldownRemaining
    );

    proactiveTimer = setTimeout(() => {
      generateProactiveMessage();
    }, waitTime + 100);
  }

  function markUserActivity() {
    saveLastActivity();
    scheduleProactiveCheck();
  }

  // User activity resets the inactivity timer.
  [
    "pointerdown",
    "keydown",
    "touchstart",
    "scroll",
    "input"
  ].forEach(eventName => {
    document.addEventListener(
      eventName,
      markUserActivity,
      { passive: true }
    );
  });

  // If user returns to the tab, check the timer again.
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

  // Proactive message dismiss button.
  $("#proactiveDismiss")?.addEventListener("click", () => {
    clearProactiveMessage();
  });

  // Reply to the Buddy who initiated the message.
  $("#proactiveReply")?.addEventListener("click", () => {
    const saved = getSavedProactiveMessage();

    if (!saved) return;

    const buddy = findBuddyById(saved.buddyId);

    if (!buddy) {
      clearProactiveMessage();
      return;
    }

    const chats = getChats();

    if (!chats[buddy.id]) {
      chats[buddy.id] = [];
    }

    // Avoid adding the same proactive message twice.
    const alreadyExists = chats[buddy.id].some(message =>
      message.role === "model" &&
      message.proactive === true &&
      message.proactiveCreatedAt === saved.createdAt
    );

    if (!alreadyExists) {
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

  // ================================
  // END PROACTIVE AI SYSTEM
  // ================================

  // OPEN CHAT

  function openChat(buddy) {
    if (isSending) return;

    activeBuddy = buddy;
    lastError = "";

    // Remember the last Buddy the user opened.
    saveLastBuddyId(buddy.id);
    markUserActivity();

    homeView.hidden = true;
    chatView.hidden = false;
    bottomNav.hidden = true;

    $("#chatBuddyName").textContent = buddy.name;

    $("#chatBuddyStatus").textContent =
      buddy.description || buddy.personality || "Your AI companion";

    setBuddyChatPhoto(
      $("#chatAvatar"),
      buddy,
      "chat-avatar-photo"
    );

    $("#chatOrb").style.background =
      buddy.type === "Friend"
        ? "radial-gradient(circle at 35% 30%,#c5dcff,#557ec9 50%,#252044)"
        : buddy.type === "Support"
        ? "radial-gradient(circle at 35% 30%,#f0d2ff,#a46bc9 50%,#302044)"
        : "";

    setBuddyChatPhoto(
      $("#orbSymbol"),
      buddy,
      "chat-orb-photo"
    );

    $("#chatWelcome").textContent =
      buddy.welcome || `Hey, I'm ${buddy.name}.`;

    $("#chatDescription").textContent =
      buddy.intro || buddy.personality || "Let's get to know each other.";

    renderMessages();
    window.scrollTo(0, 0);
    messageInput.focus();
  }

  // GO HOME

  function goHome() {
    if (isSending) return;

    activeBuddy = null;
    chatView.hidden = true;
    homeView.hidden = false;
    bottomNav.hidden = false;

    window.scrollTo(0, 0);

    renderProactiveCard();
    scheduleProactiveCheck();
  }

  $("#backHome").addEventListener("click", goHome);

  $("#homeLogo").addEventListener("click", event => {
    event.preventDefault();
    goHome();
  });

  $("#homeNav").addEventListener("click", event => {
    event.preventDefault();
    goHome();
  });

  $("#companionsNav").addEventListener("click", event => {
    event.preventDefault();
    goHome();
    $("#companions").scrollIntoView({ behavior: "smooth" });
  });

  $("#profileNav").addEventListener("click", event => {
    event.preventDefault();
    showProfile();
  });

  $("#profileButton").addEventListener("click", showProfile);

  // MESSAGE TIME

  function formatMessageTime(time) {
    if (!time) return "";

    const date = new Date(time);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  // RENDER MESSAGES

  function renderMessages() {
    if (!activeBuddy) return;

    const chats = getChats();
    const messages = chats[activeBuddy.id] || [];

    messageList.innerHTML = `
      <div class="date-divider">
        <span>YOUR CONVERSATION</span>
      </div>
    `;

    messages.forEach((message, index) => {
      const isAssistant = message.role === "model";

      const wrapper = document.createElement("div");

      wrapper.className =
        `hb-message-wrap ${isAssistant ? "assistant-wrap" : "user-wrap"}`;

      const bubble = document.createElement("div");

      bubble.className =
        `message ${isAssistant ? "assistant" : "user"}`;

      bubble.setAttribute(
        "aria-label",
        isAssistant ? `${activeBuddy.name} message` : "Your message"
      );

      const text = document.createElement("div");
      text.className = "hb-message-text";
      text.textContent = message.text;

      bubble.appendChild(text);
      wrapper.appendChild(bubble);

      const time = document.createElement("div");
      time.className = "hb-message-time";
      time.textContent = formatMessageTime(message.time);

      wrapper.appendChild(time);

      if (isAssistant) {
        const actions = document.createElement("div");
        actions.className = "hb-message-actions";

        const copyButton = document.createElement("button");
        copyButton.type = "button";
        copyButton.textContent = "Copy";
        copyButton.setAttribute("aria-label", "Copy message");

        copyButton.addEventListener("click", () => {
          copyText(message.text, copyButton);
        });

        actions.appendChild(copyButton);

        if (index === messages.length - 1 && !isSending) {
          const regenerateButton = document.createElement("button");
          regenerateButton.type = "button";
          regenerateButton.textContent = "↻ Regenerate";

          regenerateButton.addEventListener("click", regenerateReply);

          actions.appendChild(regenerateButton);
        }

        wrapper.appendChild(actions);
      }

      messageList.appendChild(wrapper);
    });

    if (isSending) {
      const typing = document.createElement("div");

      typing.className = "hb-typing";
      typing.setAttribute("role", "status");
      typing.setAttribute("aria-label", `${activeBuddy.name} is typing`);

      typing.innerHTML = "<span></span><span></span><span></span>";

      messageList.appendChild(typing);
    }

    if (lastError) {
      const error = document.createElement("div");
      error.className = "hb-error-note";
      error.setAttribute("role", "alert");
      error.textContent = lastError;

      messageList.appendChild(error);
    }

    suggestionArea.hidden = messages.length > 0;

    scrollToLatest();
  }

  function scrollToLatest() {
    requestAnimationFrame(() => {
      messageList.lastElementChild?.scrollIntoView({
        behavior: "smooth",
        block: "end"
      });
    });
  }

  // COPY MESSAGE

  async function copyText(text, button) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error("Clipboard unavailable");
      }

      button.textContent = "Copied!";
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;

      textarea.style.position = "fixed";
      textarea.style.opacity = "0";

      document.body.appendChild(textarea);
      textarea.select();

      try {
        const copied = document.execCommand("copy");
        button.textContent = copied ? "Copied!" : "Copy failed";
      } catch {
        button.textContent = "Copy failed";
      }

      textarea.remove();
    }

    setTimeout(() => {
      if (button.isConnected) {
        button.textContent = "Copy";
      }
    }, 1500);
  }

  // LOADING STATE

  function setSending(value) {
    isSending = value;
    messageInput.disabled = value;

    const submitButton =
      chatForm.querySelector('button[type="submit"]');

    if (submitButton) {
      submitButton.disabled = value;
      submitButton.setAttribute("aria-busy", String(value));
      submitButton.setAttribute(
        "aria-label",
        value ? "Sending message" : "Send message"
      );
    }

    chatForm.setAttribute("aria-busy", String(value));

    messageInput.placeholder = value
      ? "Your Buddy is thinking..."
      : "Type your message...";

    messageInput.setAttribute("aria-disabled", String(value));
  }

  // API REQUEST + MEMORY + MOOD

  async function requestBuddyReply(buddy, buddyId, message, history) {
    const response = await fetch(AI_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message,
        buddy: {
          name: buddy.name,
          type: buddy.type,
          personality: buddy.personality || buddy.description
        },
        history,
        memory: getBuddyMemory(buddyId),
        mood: getBuddyMood(buddyId)
      })
    });

    const responseText = await response.text();

    let result;

    try {
      result = JSON.parse(responseText);
    } catch {
      throw new Error(
        response.ok
          ? "AI returned an invalid response. Please try again."
          : "Server error. Please try again in a moment."
      );
    }

    if (!response.ok) {
      throw new Error(
        result.error || `AI request failed (${response.status}).`
      );
    }

    if (!result.reply || typeof result.reply !== "string") {
      throw new Error("AI returned an empty reply.");
    }

    if (typeof result.memory === "string") {
      saveBuddyMemory(buddyId, result.memory);
    }

    if (VALID_MOODS.includes(result.mood)) {
      saveBuddyMood(buddyId, result.mood);
    }

    const latestChats = getChats();

    if (!latestChats[buddyId]) {
      latestChats[buddyId] = [];
    }

    latestChats[buddyId].push({
      role: "model",
      text: result.reply,
      time: new Date().toISOString()
    });

    saveStorage(CHAT_KEY, latestChats);
  }

  // SEND MESSAGE + AI + MEMORY + MOOD

  async function sendMessage(text) {
    if (!activeBuddy || isSending) return;

    const cleanText = text.trim();

    if (!cleanText) return;

    const buddy = activeBuddy;
    const buddyId = buddy.id;

    saveLastBuddyId(buddyId);
    markUserActivity();

    const chats = getChats();

    if (!chats[buddyId]) {
      chats[buddyId] = [];
    }

    const history = chats[buddyId].map(message => ({
      role: message.role === "model" ? "model" : "user",
      text: message.text
    })).slice(-12);

    chats[buddyId].push({
      role: "user",
      text: cleanText,
      time: new Date().toISOString()
    });

    if (!saveStorage(CHAT_KEY, chats)) return;

    lastError = "";
    messageInput.value = "";

    setSending(true);
    renderMessages();

    try {
      await requestBuddyReply(buddy, buddyId, cleanText, history);
    } catch (error) {
      console.error("HeyBuddy AI error:", error);

      lastError =
        error.message || "Something went wrong. Please try again.";
    } finally {
      setSending(false);

      if (activeBuddy && activeBuddy.id === buddyId) {
        renderMessages();
        messageInput.focus();
      }
    }
  }

  // REGENERATE LAST REPLY

  async function regenerateReply() {
    if (!activeBuddy || isSending) return;

    const buddy = activeBuddy;
    const buddyId = buddy.id;

    const chats = getChats();
    const messages = chats[buddyId] || [];

    if (messages.length < 2) return;

    const lastMessage = messages[messages.length - 1];
    const userMessage = messages[messages.length - 2];

    if (
      lastMessage.role !== "model" ||
      userMessage.role !== "user"
    ) {
      return;
    }

    const originalQuestion = userMessage.text;

    messages.pop();
    chats[buddyId] = messages;

    if (!saveStorage(CHAT_KEY, chats)) return;

    const history = messages.slice(0, -1).map(message => ({
      role: message.role === "model" ? "model" : "user",
      text: message.text
    })).slice(-12);

    lastError = "";

    setSending(true);
    renderMessages();

    try {
      await requestBuddyReply(
        buddy,
        buddyId,
        originalQuestion,
        history
      );
    } catch (error) {
      console.error("HeyBuddy regenerate error:", error);

      lastError =
        error.message || "Could not regenerate reply.";
    } finally {
      setSending(false);

      if (activeBuddy && activeBuddy.id === buddyId) {
        renderMessages();
      }
    }
  }

  chatForm.addEventListener("submit", event => {
    event.preventDefault();
    sendMessage(messageInput.value);
  });

  // SUGGESTED MESSAGES

  document.querySelectorAll(".suggestion-chip").forEach(button => {
    button.addEventListener("click", () => {
      sendMessage(button.dataset.message);
    });
  });

  // MEMORY MANAGER

  function openMemoryManager() {
    const buddies = getAllBuddies();
    const memories = getMemories();

    const overlay = showModal(
      "Buddy Memory Manager 🧠",
      `
        <p>Manage what each Buddy remembers about you.</p>
        <div id="memoryList"></div>
        <button class="hb-secondary" id="memoryDone">Close</button>
      `
    );

    const list = overlay.querySelector("#memoryList");

    buddies.forEach(buddy => {
      const memory = String(memories[buddy.id] || "").trim();

      const card = document.createElement("div");
      card.className = "hb-memory-card";

      card.innerHTML = `
        <h3>${escapeHTML(buddy.symbol || "✦")} ${escapeHTML(buddy.name)}</h3>

        <span class="hb-memory-label">
          ${memory ? "Memory saved" : "No saved memory yet"}
        </span>

        <div class="hb-memory-preview">
          ${
            memory
              ? escapeHTML(memory.slice(0, 130)) +
                (memory.length > 130 ? "..." : "")
              : "This Buddy hasn't saved anything about you yet."
          }
        </div>

        <div class="hb-memory-actions">
          <button class="edit-memory" type="button">
            ${memory ? "Edit" : "Add memory"}
          </button>

          <button
            class="delete-memory"
            type="button"
            ${memory ? "" : "disabled"}
            style="${memory ? "" : "opacity:.4;cursor:not-allowed;"}"
          >Delete</button>
        </div>
      `;

      card.querySelector(".edit-memory").addEventListener("click", () => {
        openMemoryEditor(buddy);
      });

      card.querySelector(".delete-memory").addEventListener("click", () => {
        if (!getBuddyMemory(buddy.id).trim()) return;

        openMemoryDeleteConfirmation(buddy);
      });

      list.appendChild(card);
    });

    if (buddies.length === 0) {
      list.innerHTML = `
        <div class="hb-memory-empty">No Buddies available.</div>
      `;
    }

    overlay.querySelector("#memoryDone").onclick = closeModal;
  }

  // EDIT MEMORY

  function openMemoryEditor(buddy) {
    const currentMemory = getBuddyMemory(buddy.id);

    const overlay = showModal(
      `Edit ${buddy.name}'s Memory`,
      `
        <p>Write or edit what ${escapeHTML(buddy.name)} should remember about you.</p>

        <label class="hb-memory-label" for="memoryEditor">
          Saved memory
        </label>

        <textarea
          id="memoryEditor"
          maxlength="3000"
          placeholder="Example: My favourite colour is blue. I love horror movies."
        >${escapeHTML(currentMemory)}</textarea>

        <p id="memoryCounter">${currentMemory.length}/3000 characters</p>
        <p id="memoryError" class="hb-error"></p>

        <button class="hb-primary" id="saveMemory">Save memory</button>
        <button class="hb-secondary" id="cancelMemory">Cancel</button>
      `
    );

    const editor = overlay.querySelector("#memoryEditor");
    const counter = overlay.querySelector("#memoryCounter");

    editor.addEventListener("input", () => {
      counter.textContent =
        `${editor.value.length}/3000 characters`;
    });

    overlay.querySelector("#saveMemory").addEventListener("click", () => {
      const updatedMemory = editor.value.trim();

      if (!saveBuddyMemory(buddy.id, updatedMemory)) {
        overlay.querySelector("#memoryError").textContent =
          "Could not save memory. Please try again.";

        return;
      }

      openMemoryManager();
    });

    overlay.querySelector("#cancelMemory").onclick =
      openMemoryManager;

    editor.focus();
  }

  // DELETE MEMORY CONFIRMATION

  function openMemoryDeleteConfirmation(buddy) {
    const overlay = showModal(
      "Delete saved memory?",
      `
        <p>This will permanently delete ${escapeHTML(buddy.name)}'s saved memory from this browser.</p>
        <p>Your actual chat conversation will remain untouched.</p>

        <button class="hb-danger" id="confirmDeleteMemory">
          Yes, delete memory
        </button>

        <button class="hb-secondary" id="cancelDeleteMemory">
          Cancel
        </button>
      `
    );

    overlay.querySelector("#confirmDeleteMemory").onclick = () => {
      if (deleteBuddyMemory(buddy.id)) {
        openMemoryManager();
      }
    };

    overlay.querySelector("#cancelDeleteMemory").onclick =
      openMemoryManager;
  }

  // CHAT MENU

  $("#chatMenu").addEventListener("click", () => {
    if (!activeBuddy || isSending) return;

    const buddyId = activeBuddy.id;
    const buddyName = activeBuddy.name;
    const buddy = activeBuddy;

    const overlay = showModal(
      "Chat options",
      `
        <p>Manage your conversation with ${escapeHTML(buddyName)}.</p>

        <button class="hb-primary" id="clearChat">
          Clear conversation
        </button>

        <button class="hb-secondary" id="manageChatMemory">
          Manage ${escapeHTML(buddyName)}'s memory 🧠
        </button>

        <p style="margin-top:14px;">
          Clearing a conversation does not erase saved memory.
        </p>
      `
    );

    overlay.querySelector("#clearChat").onclick = () => {
      const chats = getChats();
      delete chats[buddyId];

      if (saveStorage(CHAT_KEY, chats)) {
        lastError = "";
        closeModal();
        renderMessages();
      }
    };

    overlay.querySelector("#manageChatMemory").onclick = () => {
      openMemoryEditor(buddy);
    };
  });

  // COMPOSER PLUS

  $("#composerPlus").addEventListener("click", () => {
    const overlay = showModal(
      "More about HeyBuddy",
      `
        <p>Your conversations and memories are saved on this device.</p>
        <p>Your Buddies can remember useful details from previous conversations.</p>
        <p>Each Buddy has a separate memory. Clearing a conversation does not erase it.</p>

        <button class="hb-primary" id="moreInfoDone">
          Got it
        </button>

        <button class="hb-secondary" id="moreInfoMemory">
          Open Memory Manager 🧠
        </button>
      `
    );

    overlay.querySelector("#moreInfoDone").onclick = closeModal;
    overlay.querySelector("#moreInfoMemory").onclick = openMemoryManager;
  });

  // CATEGORY FILTER

  document.querySelectorAll(".category").forEach(button => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".category").forEach(item => {
        item.classList.remove("active");
      });

      button.classList.add("active");

      const selected = button.dataset.category;

      document.querySelectorAll(".companion-card").forEach(card => {
        card.style.display =
          selected === "All" || selected === card.dataset.type
            ? ""
            : "none";
      });
    });
  });

  // CREATE CUSTOM BUDDY

  function openCreateBuddy() {
    const overlay = showModal(
      "Create your Buddy ✨",
      `
        <p>Give your companion a name and personality.</p>

        <form id="buddyForm">
          <input
            type="text"
            id="buddyName"
            placeholder="Buddy name"
            maxlength="24"
            required
          >

          <select id="buddyType">
            <option value="Friend">Best Friend</option>
            <option value="Love">Love Companion</option>
            <option value="Support">Support Listener</option>
          </select>

          <input
            type="text"
            id="buddyPersonality"
            placeholder="Personality (funny, caring...)"
            maxlength="100"
            required
          >

          <p id="buddyError" class="hb-error"></p>

          <button class="hb-primary" type="submit">
            Create my Buddy
          </button>
        </form>
      `
    );

    overlay.querySelector("#buddyForm").addEventListener("submit", event => {
      event.preventDefault();

      const name =
        overlay.querySelector("#buddyName").value.trim();

      const type =
        overlay.querySelector("#buddyType").value;

      const personality =
        overlay.querySelector("#buddyPersonality").value.trim();

      const error =
        overlay.querySelector("#buddyError");

      if (!name || !personality) {
        error.textContent = "Please fill in all details.";
        return;
      }

      const buddies = getBuddies();

      if (buddies.length >= 20) {
        error.textContent =
          "Maximum 20 custom Buddies allowed.";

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

      const readyOverlay = showModal(
        "Your Buddy is ready! ✨",
        `
          <p>${escapeHTML(name)} has joined your Buddy list.</p>

          <button class="hb-primary" id="meetNewBuddy">
            Meet your Buddy
          </button>
        `
      );

      readyOverlay.querySelector("#meetNewBuddy").onclick = () => {
        closeModal();
        openChat(buddy);
      };
    });
  }

  $("#createBuddy").addEventListener("click", openCreateBuddy);

  // RENDER CUSTOM BUDDIES

  function renderCustomBuddies() {
    getBuddies().forEach(buddy => {
      if (document.getElementById("buddy-" + buddy.id)) return;

      const card = document.createElement("article");

      card.className = "companion-card";
      card.dataset.type = buddy.type;
      card.id = "buddy-" + buddy.id;

      card.innerHTML = `
        <div class="hb-custom-avatar">
          ✦
          <small>YOUR CUSTOM BUDDY</small>
        </div>

        <span class="online">● Your creation</span>
        <h3>${escapeHTML(buddy.name)}</h3>
        <p>${escapeHTML(buddy.personality)}</p>

        <button class="chat-btn" type="button">
          Meet ${escapeHTML(buddy.name)} →
        </button>
      `;

      card.querySelector(".chat-btn").addEventListener("click", () => {
        openChat(buddy);
      });

      grid.appendChild(card);
    });

    const selected =
      $(".category.active")?.dataset.category || "All";

    document.querySelectorAll(".companion-card").forEach(card => {
      card.style.display =
        selected === "All" || selected === card.dataset.type
          ? ""
          : "none";
    });
  }

  // PRESET BUDDY BUTTONS

  document.querySelectorAll(".chat-btn[data-buddy]").forEach(button => {
    button.addEventListener("click", () => {
      const buddy = findBuddy(button.dataset.buddy);

      if (buddy) openChat(buddy);
    });
  });

  // PROFILE

  function showProfile() {
    if (isSending) return;

    const memories = getMemories();

    const memoryCount = Object.values(memories).filter(
      memory => typeof memory === "string" && memory.trim()
    ).length;

    const overlay = showModal(
      "Your HeyBuddy profile",
      `
        <div class="hb-custom-avatar">J</div>

        <p>Welcome to your personal AI world.</p>
        <p>Custom Buddies: ${getBuddies().length}</p>
        <p>Saved Buddy memories: ${memoryCount}</p>
        <p>HeyBuddy AI is connected.</p>

        <button class="hb-primary" id="openMemoryManager">
          Manage Buddy Memories 🧠
        </button>

        <button class="hb-secondary" id="closeProfile">
          Close
        </button>
      `
    );

    overlay.querySelector("#openMemoryManager").onclick =
      openMemoryManager;

    overlay.querySelector("#closeProfile").onclick = closeModal;
  }

  // INITIALIZE

  applyPresetPhotos();
  renderCustomBuddies();

  // Restore any previously generated proactive message.
  renderProactiveCard();

  // First-ever visit starts the inactivity clock now.
  // Existing users retain their previously saved activity time.
  if (!getLastActivity()) {
    saveLastActivity();
  }

  // Start the proactive timer.
  scheduleProactiveCheck();

});
