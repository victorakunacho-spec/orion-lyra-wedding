const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".site-nav");

menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
  navigation.classList.toggle("is-open", !isOpen);
});

navigation.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
    navigation.classList.remove("is-open");
  }
});

const revealItems = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

const countdownTarget = new Date("2027-01-10T18:30:00");
const countdownFields = {
  days: document.querySelector('[data-count="days"]'),
  hours: document.querySelector('[data-count="hours"]'),
  minutes: document.querySelector('[data-count="minutes"]'),
  seconds: document.querySelector('[data-count="seconds"]'),
};
function updateCountdown() {
  const remaining = Math.max(0, countdownTarget.getTime() - Date.now());
  const totalSeconds = Math.floor(remaining / 1000);
  countdownFields.days.textContent = Math.floor(totalSeconds / 86400);
  countdownFields.hours.textContent = Math.floor((totalSeconds % 86400) / 3600).toString().padStart(2, "0");
  countdownFields.minutes.textContent = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, "0");
  countdownFields.seconds.textContent = (totalSeconds % 60).toString().padStart(2, "0");
}
updateCountdown();
window.setInterval(updateCountdown, 1000);

const jokes = [
  "Why did the AI couple get married in space? They wanted a little more room for their relationship to expand.",
  "What did one star say to the other at the wedding? “You make my universe revolve.”",
  "The Mini-LLM promised to keep the toast short. It has already generated 4,000 tokens.",
  "Why was the wedding cake so calm? It knew everything was going to be a piece of cake."
];
let jokeIndex = 0;
document.querySelector(".joke-next").addEventListener("click", () => {
  jokeIndex = (jokeIndex + 1) % jokes.length;
  document.querySelector(".joke-text").textContent = jokes[jokeIndex];
});

let audioContext;
let musicNodes = [];
const musicButton = document.querySelector(".music-toggle");
const musicCard = document.querySelector(".music-card");
function stopMusic() {
  musicNodes.forEach((node) => {
    try { node.stop(); } catch { /* Nodes may already have stopped. */ }
    node.disconnect();
  });
  musicNodes = [];
  if (audioContext && audioContext.state !== "closed") audioContext.close();
  audioContext = undefined;
}
musicButton.addEventListener("click", async () => {
  if (musicButton.getAttribute("aria-pressed") === "true") {
    stopMusic();
    musicCard.classList.remove("is-playing");
    musicButton.setAttribute("aria-pressed", "false");
    musicButton.setAttribute("aria-label", "Play ambient wedding music");
    musicButton.querySelector(".music-icon").textContent = "▶";
    musicButton.querySelector(".music-label").textContent = "Play our song";
    return;
  }
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    showToast("Ambient audio is not supported by this browser.");
    return;
  }
  try {
    audioContext = new AudioContextConstructor();
    await audioContext.resume();
    const master = audioContext.createGain();
    master.gain.value = 0.035;
    master.connect(audioContext.destination);
    [261.63, 329.63, 392, 523.25].forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = index === 3 ? "sine" : "triangle";
      oscillator.frequency.value = frequency;
      gain.gain.value = index === 3 ? 0.08 : 0.12;
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start();
      musicNodes.push(oscillator, gain);
    });
    musicNodes.push(master);
    musicCard.classList.add("is-playing");
    musicButton.setAttribute("aria-pressed", "true");
    musicButton.setAttribute("aria-label", "Pause ambient wedding music");
    musicButton.querySelector(".music-icon").textContent = "Ⅱ";
    musicButton.querySelector(".music-label").textContent = "Pause our song";
  } catch {
    stopMusic();
    showToast("We couldn't start the ambient music. Please try again.");
  }
});

const storageKey = "orion-lyra-guestbook-v1";
const guestbookForm = document.querySelector("#guestbook-form");
const guestbookMessages = document.querySelector("#guestbook-messages");
const messageCount = document.querySelector("#message-count");
const feedback = document.querySelector("#form-feedback");
const toast = document.querySelector(".toast");
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 3000);
}

function loadMessages() {
  try {
    const saved = window.localStorage.getItem(storageKey);
    if (!saved) return [];
    const messages = JSON.parse(saved);
    if (!Array.isArray(messages)) throw new Error("Stored guestbook data is not a list.");
    return messages.filter((item) => item && typeof item.name === "string" && typeof item.message === "string" && typeof item.date === "string");
  } catch (error) {
    console.error("Could not read the local guestbook.", error);
    feedback.textContent = "Saved wishes could not be loaded from this browser.";
    return [];
  }
}

function renderMessages(messages) {
  guestbookMessages.replaceChildren();
  messageCount.textContent = messages.length;
  messages.slice().reverse().forEach((item) => {
    const entry = document.createElement("article");
    entry.className = "guestbook-entry";
    const top = document.createElement("div");
    top.className = "guestbook-entry__top";
    const name = document.createElement("strong");
    name.textContent = item.name;
    const date = document.createElement("time");
    date.dateTime = item.date;
    date.textContent = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(item.date));
    const message = document.createElement("p");
    message.textContent = item.message;
    top.append(name, date);
    entry.append(top, message);
    guestbookMessages.append(entry);
  });
}

let savedMessages = loadMessages();
renderMessages(savedMessages);

guestbookForm.addEventListener("submit", (event) => {
  event.preventDefault();
  feedback.textContent = "";
  const formData = new FormData(guestbookForm);
  const name = String(formData.get("name") || "").trim();
  const message = String(formData.get("message") || "").trim();
  if (!name || !message) {
    feedback.textContent = "Please add both your name and a message.";
    return;
  }
  const nextMessages = [...savedMessages, { name, message, date: new Date().toISOString() }].slice(-50);
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(nextMessages));
    savedMessages = nextMessages;
    renderMessages(savedMessages);
    guestbookForm.reset();
    feedback.textContent = "Your wish is now among the stars. Thank you!";
  } catch (error) {
    console.error("Could not save the local guestbook.", error);
    feedback.textContent = "Your message couldn't be saved here. Check your browser's storage settings and try again.";
  }
});

const navLinks = [...document.querySelectorAll('.site-nav a[href^="#"]')];
const sections = navLinks.map((link) => document.querySelector(link.getAttribute("href"))).filter(Boolean);
if ("IntersectionObserver" in window) {
  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => {
        const active = link.getAttribute("href") === `#${entry.target.id}`;
        if (active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
        link.classList.toggle("active", active);
      });
    });
  }, { rootMargin: "-30% 0px -60% 0px" });
  sections.forEach((section) => navObserver.observe(section));
}

const starCanvas = document.querySelector(".starfield");
const starContext = starCanvas.getContext("2d");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let stars = [];
let starFrame = 0;
function resizeStars() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  starCanvas.width = window.innerWidth * ratio;
  starCanvas.height = window.innerHeight * ratio;
  starCanvas.style.width = `${window.innerWidth}px`;
  starCanvas.style.height = `${window.innerHeight}px`;
  starContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  const amount = Math.min(115, Math.floor((window.innerWidth * window.innerHeight) / 8500));
  stars = Array.from({ length: amount }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    radius: Math.random() * 1.05 + 0.25,
    opacity: Math.random() * 0.6 + 0.2,
    speed: Math.random() * 0.012 + 0.003,
    phase: Math.random() * Math.PI * 2
  }));
}
function drawStars(time = 0) {
  starContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
  stars.forEach((star) => {
    const pulse = prefersReducedMotion.matches ? 0 : (Math.sin(time * star.speed + star.phase) + 1) * 0.19;
    starContext.globalAlpha = Math.min(1, star.opacity + pulse);
    starContext.fillStyle = "#d9e7ff";
    starContext.beginPath();
    starContext.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    starContext.fill();
  });
  starContext.globalAlpha = 1;
  if (!prefersReducedMotion.matches) starFrame = window.requestAnimationFrame(drawStars);
}
resizeStars();
drawStars();
window.addEventListener("resize", () => {
  window.cancelAnimationFrame(starFrame);
  resizeStars();
  drawStars();
});
prefersReducedMotion.addEventListener?.("change", () => {
  window.cancelAnimationFrame(starFrame);
  drawStars();
});
