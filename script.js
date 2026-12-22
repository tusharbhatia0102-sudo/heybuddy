
document.addEventListener("DOMContentLoaded", () => {

  const $ = (selector) => document.querySelector(selector);

  const AI_API_URL = "https://heybuddy-ai.tusharbhatia0102.workers.dev/chat";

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
      image: "alex.png"
    },
    Jordan: {
      id: "jordan",
      name: "Jordan",
      type: "Friend",
      description: "Your fun best friend",
      welcome: "Ready for some fun?",
      intro: "Your partner in fun and chaos is here.",
      symbol: "✦",
      image: "jordan.png"
    },
    Mia: {
      id: "mia",
      name: "Mia",
      type: "Support",
      description: "Your understanding listener",
      welcome: "You can talk about anything.",
      intro: "Take your time. This is your space.",
      symbol: "☁",
      image: "mia.png"
    }
  };

  // PRESET BUDDY PHOTOS

  function applyPresetPhotos() {
    document.querySelectorAll(".companion-card").forEach(card => {
      const button = card.querySelector(".chat-btn[data-buddy]");
      if (!button) return;

      const buddy = findBuddy(button.dataset.buddy);
      if (!buddy || !buddy.image) return;

      const avatar = card.querySelector(".avatar");
      if (!avatar || avatar.querySelector(".avatar-photo")) return;

      const photo = document.createElement("img");
      photo.className = "avatar-photo";
      photo.src = buddy.image;
      photo.alt = buddy.name;
      photo.onerror = () => {
        photo.remove();
        avatar.classList.remove("has-photo");
      };

      avatar.classList.add("has-photo");
      avatar.appendChild(photo);
    });
  }

  function setBuddyChatPhoto(element, buddy, className) {
    if (!element) return;

    element.textContent = "";

    if (!buddy.image) {
      element.textContent = buddy.symbol || "✦";
      return;
    }

    const photo = document.createElement("img");
    photo.className = className;
    photo.src = buddy.image;
    photo.alt = buddy.name;
    photo.onerror = () => {
      photo.remove();
      element.textContent = buddy.symbol || "✦";
    };

    element.appendChild(photo);
  }

  // OPEN CHAT

  function openChat(buddy) {
    if (isSending) return;

    activeBuddy = buddy;
    lastError = "";

    homeView.hidden = true;
    chatView.hidden = false;
    bottomNav.hidden = true;

    $("#chatBuddyName").textContent = buddy.name;

    $("#chatBuddyStatus").textContent =
      buddy.description || buddy.personality || "Your AI companion";

    setBuddyChatPhoto($("#chatAvatar"), buddy, "chat-avatar-photo");

    $("#chatOrb").style.background =
      buddy.type === "Friend"
        ? "radial-gradient(circle at 35% 30%,#c5dcff,#557ec9 50%,#252044)"
        : buddy.type === "Support"
        ? "radial-gradient(circle at 35% 30%,#f0d2ff,#a46bc9 50%,#302044)"
        : "";

    const orbSymbol = $("#orbSymbol");
    setBuddyChatPhoto(orbSymbol, buddy, "chat-orb-photo");

    $("#chatWelcome").textContent =
      buddy.welcome || `Hey, I'm ${buddy.name}.`;

    $("#chatDescription").textContent =
      buddy.intro || buddy.personality || "Let's get to know each other.";

    renderMessages();
    window.scrollTo(0, 0);
    messageInput.focus();
  }

  // INITIALIZE

  applyPresetPhotos();
  renderCustomBuddies();

});
