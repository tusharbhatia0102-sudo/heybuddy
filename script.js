
document.addEventListener("DOMContentLoaded", () => {

  const grid = document.querySelector(".companion-grid");
  const categories = document.querySelectorAll(".category");
  const createButton = document.getElementById("createBuddy");

  // Modal styling
  const modalStyles = document.createElement("style");
  modalStyles.textContent = `
    .hb-modal {
      position: fixed;
      inset: 0;
      z-index: 999;
      background: rgba(0,0,0,.78);
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 20px;
      backdrop-filter: blur(8px);
    }
    .hb-dialog {
      width: 100%;
      max-width: 410px;
      background: #18231c;
      border: 1px solid #345343;
      border-radius: 20px;
      padding: 26px;
      color: #f4f8f5;
      position: relative;
    }
    .hb-dialog h2 { margin-bottom: 12px; }
    .hb-dialog p { color: #a8b8ae; line-height: 1.6; }
    .hb-dialog input, .hb-dialog select {
      width: 100%;
      padding: 13px;
      margin: 9px 0;
      border-radius: 9px;
      border: 1px solid #345343;
      background: #101713;
      color: white;
    }
    .hb-action {
      width: 100%;
      padding: 13px;
      margin-top: 14px;
      background: #83efb9;
      color: #102017;
      border: 0;
      border-radius: 9px;
      font-weight: 800;
    }
    .hb-close {
      position: absolute;
      right: 18px;
      top: 15px;
      background: transparent;
      border: 0;
      color: white;
      font-size: 24px;
      cursor: pointer;
    }
  `;
  document.head.appendChild(modalStyles);

  function openModal(content) {
    const modal = document.createElement("div");
    modal.className = "hb-modal";
    modal.innerHTML = `<div class="hb-dialog">${content}</div>`;

    document.body.appendChild(modal);

    modal.addEventListener("click", event => {
      if (event.target === modal) modal.remove();
    });

    modal.querySelector(".hb-close").addEventListener("click", () => {
      modal.remove();
    });

    return modal;
  }

  // Category filtering
  categories.forEach(button => {
    button.addEventListener("click", () => {
      categories.forEach(item => item.classList.remove("active"));
      button.classList.add("active");

      const selected = button.dataset.category;

      document.querySelectorAll(".companion-card").forEach(card => {
        card.style.display =
          selected === "All" || card.dataset.type === selected
            ? ""
            : "none";
      });
    });
  });

  // Companion selection
  grid.addEventListener("click", event => {
    const button = event.target.closest(".chat-btn");
    if (!button) return;

    const name = button.dataset.buddy;

    const modal = openModal(`
      <button class="hb-close" aria-label="Close">×</button>
      <p style="color:#83efb9;font-size:11px;letter-spacing:2px">
        YOUR AI COMPANION
      </p>
      <h2>Meet ${name} 👋</h2>
      <p>${name} is ready to become part of your HeyBuddy experience.</p>
      <button class="hb-action" id="confirmBuddy">Continue</button>
    `);

    modal.querySelector("#confirmBuddy").addEventListener("click", () => {
      modal.remove();
      openModal(`
        <button class="hb-close" aria-label="Close">×</button>
        <h2>${name}'s profile</h2>
        <p>Companion selected successfully.</p>
        <p style="margin-top:12px">
          AI conversation will be connected when the secure AI backend is ready.
        </p>
      `);
    });
  });

  // Restore custom companions
  function getCustomBuddies() {
    try {
      return JSON.parse(localStorage.getItem("heybuddy_buddies")) || [];
    } catch {
      return [];
    }
  }

  function saveBuddy(buddy) {
    const buddies = getCustomBuddies();
    buddies.push(buddy);
    localStorage.setItem("heybuddy_buddies", JSON.stringify(buddies));
  }

  function renderCustomBuddies() {
    getCustomBuddies().forEach(buddy => {
      addBuddyCard(buddy);
    });
  }

  function addBuddyCard(buddy) {
    const card = document.createElement("article");
    card.className = "companion-card";
    card.dataset.type = buddy.type;

    const avatar = document.createElement("div");
    avatar.className = "avatar avatar-one";
    avatar.textContent = buddy.name.charAt(0).toUpperCase();

    const status = document.createElement("span");
    status.className = "online";
    status.textContent = "● Your Buddy";

    const heading = document.createElement("h3");
    heading.textContent = buddy.name;

    const description = document.createElement("p");
    description.textContent = buddy.personality;

    const action = document.createElement("button");
    action.className = "chat-btn";
    action.textContent = "Meet " + buddy.name + " →";
    action.dataset.buddy = buddy.name;

    card.append(avatar, status, heading, description, action);
    grid.appendChild(card);
  }

  // Create custom companion
  createButton.addEventListener("click", () => {

    const modal = openModal(`
      <button class="hb-close" aria-label="Close">×</button>
      <h2>Create your Buddy ✨</h2>
      <p>Give your companion a name and personality.</p>

      <form id="buddyForm">
        <input name="name" placeholder="Buddy name" maxlength="24" required>

        <select name="type" required>
          <option value="Friend">Best Friend</option>
          <option value="Love">Love Companion</option>
          <option value="Support">Supportive Buddy</option>
        </select>

        <input name="personality"
          placeholder="Personality (e.g. Funny, caring)"
          maxlength="70" required>

        <button class="hb-action" type="submit">
          Create Buddy
        </button>
      </form>
    `);

    modal.querySelector("#buddyForm").addEventListener("submit", event => {
      event.preventDefault();

      const form = new FormData(event.target);

      const buddy = {
        name: form.get("name").trim(),
        type: form.get("type"),
        personality: form.get("personality").trim()
      };

      if (!buddy.name || !buddy.personality) return;

      saveBuddy(buddy);
      addBuddyCard(buddy);
      modal.remove();

      // Reset filter to show newly created Buddy
      categories.forEach(item => item.classList.remove("active"));
      categories[0].classList.add("active");

      document.querySelectorAll(".companion-card").forEach(card => {
        card.style.display = "";
      });
    });
  });

  renderCustomBuddies();

  console.log("HeyBuddy interactive interface initialized.");

});
