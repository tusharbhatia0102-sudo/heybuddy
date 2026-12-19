
document.addEventListener("DOMContentLoaded", () => {

  const grid = document.querySelector(".companion-grid");
  const categoryButtons = document.querySelectorAll(".category");
  const createButton = document.getElementById("createBuddy");

  const STORAGE_KEY = "heybuddy_buddies";

  // Modal styling
  const modalStyle = document.createElement("style");

  modalStyle.textContent = `
    .hb-overlay {
      position: fixed;
      inset: 0;
      background: rgba(5, 3, 12, .82);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      z-index: 9999;
      backdrop-filter: blur(8px);
    }

    .hb-modal {
      width: 100%;
      max-width: 390px;
      background: #211936;
      border: 1px solid rgba(199,169,255,.2);
      border-radius: 22px;
      padding: 25px;
      color: #f4f0ff;
      position: relative;
    }

    .hb-modal h2 {
      margin-bottom: 10px;
      font-size: 23px;
    }

    .hb-modal p {
      color: #aaa1bf;
      font-size: 14px;
      line-height: 1.5;
      margin-bottom: 18px;
    }

    .hb-close {
      position: absolute;
      right: 17px;
      top: 15px;
      background: transparent;
      border: none;
      color: white;
      font-size: 24px;
      cursor: pointer;
    }

    .hb-modal input,
    .hb-modal select {
      width: 100%;
      padding: 13px;
      margin-bottom: 13px;
      border-radius: 10px;
      border: 1px solid rgba(199,169,255,.2);
      background: #100e1c;
      color: white;
      outline: none;
    }

    .hb-primary {
      width: 100%;
      padding: 13px;
      background: #a78bfa;
      color: #171020;
      border: none;
      border-radius: 10px;
      font-weight: bold;
      cursor: pointer;
    }

    .hb-avatar {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 130px;
      border-radius: 14px;
      background: linear-gradient(145deg,#50345f,#30203e);
      color: #f3d5ff;
      margin-bottom: 14px;
      gap: 8px;
      font-size: 35px;
    }

    .hb-avatar small {
      font-size: 9px;
      letter-spacing: 2px;
    }

    .hb-error {
      color: #ffaaaa !important;
      font-size: 12px !important;
      margin: -5px 0 10px !important;
    }
  `;

  document.head.appendChild(modalStyle);

  // Read saved buddies
  function getSavedBuddies() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveBuddies(buddies) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(buddies));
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

  // Modal system
  function showModal(title, content) {
    closeModal();

    const overlay = document.createElement("div");
    overlay.className = "hb-overlay";

    overlay.innerHTML = `
      <div class="hb-modal">
        <button class="hb-close" aria-label="Close">×</button>
        <h2>${title}</h2>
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

  function closeModal() {
    document.querySelector(".hb-overlay")?.remove();
  }

  // Meet companion
  function openChat(name) {
    showModal(
      `Meet ${escapeHTML(name)} ♡`,
      `
        <p>Your Buddy is ready to meet you.</p>
        <p>AI conversations are coming soon. Right now, this is a frontend preview.</p>
        <button class="hb-primary" onclick="this.closest('.hb-overlay').remove()">
          Got it
        </button>
      `
    );
  }

  // Category filtering
  categoryButtons.forEach(button => {
    button.addEventListener("click", () => {

      categoryButtons.forEach(item =>
        item.classList.remove("active")
      );

      button.classList.add("active");

      const selected = button.dataset.category;

      document.querySelectorAll(".companion-card").forEach(card => {
        const type = card.dataset.type;

        card.style.display =
          selected === "All" || selected === type
            ? ""
            : "none";
      });
    });
  });

  // Custom buddy creation
  function openCreateBuddy() {

    const overlay = showModal(
      "Create your Buddy ✨",
      `
        <p>Give your AI companion a name and personality.</p>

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
            placeholder="Personality (e.g. funny, caring)"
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

    overlay.querySelector("#buddyForm").addEventListener(
      "submit",
      event => {
        event.preventDefault();

        const name = overlay.querySelector("#buddyName").value.trim();
        const type = overlay.querySelector("#buddyType").value;
        const personality = overlay.querySelector("#buddyPersonality").value.trim();
        const error = overlay.querySelector("#buddyError");

        if (!name || !personality) {
          error.textContent = "Please fill in all details.";
          return;
        }

        const buddies = getSavedBuddies();

        if (buddies.length >= 20) {
          error.textContent = "You can create up to 20 Buddies.";
          return;
        }

        buddies.push({
          id: Date.now(),
          name,
          type,
          personality
        });

        saveBuddies(buddies);
        renderCustomBuddies();

        closeModal();

        showModal(
          "Your Buddy is ready! ✨",
          `
            <p>${escapeHTML(name)} has been added to your Buddy list.</p>
            <button class="hb-primary" onclick="this.closest('.hb-overlay').remove()">
              Awesome
            </button>
          `
        );
      }
    );
  }

  // Display saved buddies
  function renderCustomBuddies() {

    const buddies = getSavedBuddies();

    buddies.forEach(buddy => {

      if (document.getElementById(`buddy-${buddy.id}`)) return;

      const card = document.createElement("article");

      card.className = "companion-card";
      card.dataset.type = buddy.type;
      card.id = `buddy-${buddy.id}`;

      card.innerHTML = `
        <div class="hb-avatar">
          ✨
          <small>YOUR CUSTOM BUDDY</small>
        </div>

        <span class="online">● Your creation</span>

        <h3>${escapeHTML(buddy.name)}</h3>

        <p>${escapeHTML(buddy.personality)}</p>

        <button class="chat-btn" type="button">
          Meet ${escapeHTML(buddy.name)} →
        </button>
      `;

      card.querySelector(".chat-btn").addEventListener(
        "click",
        () => openChat(buddy.name)
      );

      grid.appendChild(card);
    });

    // Apply currently selected category
    const activeCategory =
      document.querySelector(".category.active")?.dataset.category || "All";

    document.querySelectorAll(".companion-card").forEach(card => {
      card.style.display =
        activeCategory === "All" ||
        activeCategory === card.dataset.type
          ? ""
          : "none";
    });
  }

  // Main buttons
  document.querySelectorAll(".chat-btn[data-buddy]").forEach(button => {
    button.addEventListener("click", () => {
      openChat(button.dataset.buddy);
    });
  });

  createButton?.addEventListener("click", openCreateBuddy);

  // Load previously created buddies
  renderCustomBuddies();

});
