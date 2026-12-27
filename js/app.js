"use strict";
/* GANESH UTSAV WORLD — app shell: auth, village, rewards, leaderboard,
   profile, admin. Works standalone with localStorage; when the Flask
   backend (backend/app.py) is running, set API_BASE to sync with MySQL. */
const API_BASE = ""; // e.g. "http://localhost:5000" when backend is running
const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem("guw_" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("guw_" + k, JSON.stringify(v)); } catch (e) {} },
};
function hash(str) { // demo-grade hashing for the standalone build; backend uses werkzeug hashes
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  return "h" + h.toString(16);
}
const today = () => new Date().toISOString().slice(0, 10);

/* ---------- seed data ---------- */
function seedUsers() {
  let users = store.get("users", null);
  if (!users) {
    users = [
      { name: "Admin", email: "admin@ganeshutsav.world", pass: hash("admin123"), admin: true,
        points: 0, coins: 0, stars: 0, badges: [], completed: {}, history: [], daily: {} },
      { name: "Priya Sharma", email: "priya@demo.in", pass: hash("demo123"), points: 2840, coins: 340, stars: 15,
        badges: ["first", "modak", "eco"], completed: { idol: 3, modak: 3, mandap: 2, thali: 3, mushak: 2, visarjan: 2 },
        history: [], daily: { [today()]: 420 } },
      { name: "Rohan Patil", email: "rohan@demo.in", pass: hash("demo123"), points: 2310, coins: 265, stars: 12,
        badges: ["first", "maze"], completed: { idol: 2, modak: 2, mandap: 3, thali: 2, mushak: 3 },
        history: [], daily: { [today()]: 310 } },
      { name: "Sneha Kulkarni", email: "sneha@demo.in", pass: hash("demo123"), points: 1985, coins: 210, stars: 10,
        badges: ["first", "eco"], completed: { idol: 3, mandap: 2, thali: 2, visarjan: 3 },
        history: [], daily: { [today()]: 260 } },
      { name: "Arjun Desai", email: "arjun@demo.in", pass: hash("demo123"), points: 1540, coins: 160, stars: 8,
        badges: ["first"], completed: { modak: 2, mushak: 2, visarjan: 2 },
        history: [], daily: { [today()]: 180 } },
    ];
    store.set("users", users);
  }
  return users;
}
let users = seedUsers();
let sessionEmail = store.get("session", null);
const currentUser = () => users.find((u) => u.email === sessionEmail) || null;
function saveUsers() { store.set("users", users); }

/* ---------- badges ---------- */
const BADGES = {
  first:  { icon: "🎉", name: "First Celebration", desc: "Complete your first game" },
  idol:   { icon: "🏺", name: "Idol Artist", desc: "Earn 3 stars in Idol Making" },
  modak:  { icon: "🍡", name: "Modak Master", desc: "Earn 3 stars in Modak Making" },
  mandap: { icon: "🌼", name: "Mandap Decorator", desc: "Earn 3 stars in Mandap Decoration" },
  thali:  { icon: "🪔", name: "Thali Expert", desc: "Earn 3 stars in Pooja Thali" },
  maze:   { icon: "🐭", name: "Mushak Hero", desc: "Earn 3 stars in Treasure Hunt" },
  eco:    { icon: "♻️", name: "Eco Warrior", desc: "Earn 3 stars in Eco Visarjan" },
  all:    { icon: "👑", name: "Utsav Champion", desc: "Complete all 6 games" },
  rich:   { icon: "🪙", name: "Coin Collector", desc: "Earn 500 coins" },
};
const GAME_BADGE = { idol: "idol", modak: "modak", mandap: "mandap", thali: "thali", mushak: "maze", visarjan: "eco" };

/* ---------- audio ---------- */
let audioCtx = null, musicOn = true, musicTimer = null, noteIdx = 0;
const MELODY = [392, 440, 494, 587, 494, 440, 392, 330, 392, 440, 494, 440, 392, 0, 330, 0];
function ensureAudio() {
  if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
}
function tone(freq, dur, type, vol, delay) {
  if (!musicOn || !audioCtx || !freq) return;
  const t = audioCtx.currentTime + (delay || 0);
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = type || "sine"; o.frequency.value = freq;
  g.gain.setValueAtTime(vol || 0.07, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audioCtx.destination);
  o.start(t); o.stop(t + dur);
}
function sfx(kind) {
  ensureAudio();
  if (kind === "good") { tone(880, 0.15, "triangle", 0.09); tone(1320, 0.2, "sine", 0.06, 0.06); }
  else if (kind === "bad") tone(196, 0.22, "square", 0.045);
  else if (kind === "pop") tone(660, 0.09, "sine", 0.06);
  else if (kind === "step") tone(440, 0.05, "sine", 0.025);
  else if (kind === "splash") { tone(330, 0.25, "sine", 0.07); tone(262, 0.3, "sine", 0.06, 0.1); }
  else if (kind === "win") [392, 494, 587, 784, 988].forEach((f, i) => tone(f, 0.32, "triangle", 0.1, i * 0.12));
}
function startMusic() {
  ensureAudio();
  if (musicTimer) return;
  musicTimer = setInterval(() => {
    if (!musicOn) return;
    tone(MELODY[noteIdx % MELODY.length], 0.4, "triangle", 0.032);
    if (noteIdx % 4 === 0) tone(196, 0.5, "sine", 0.035);
    noteIdx++;
  }, 420);
}
$("musicBtn").addEventListener("click", () => {
  musicOn = !musicOn;
  $("musicBtn").textContent = musicOn ? "🔊" : "🔇";
  if (musicOn) startMusic();
  toast(musicOn ? "🎵 Music on" : "🔇 Music muted");
});

/* ---------- toast / loading ---------- */
let toastTimer = null;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("hidden"), 3200);
}
function loading(show) { $("loading").classList.toggle("hidden", !show); }

/* ---------- falling flowers ---------- */
(function petals() {
  const wrap = $("petals");
  const icons = ["🌸", "🌼", "🌺", "🍃"];
  for (let i = 0; i < 22; i++) {
    const p = document.createElement("span");
    p.className = "petal";
    p.textContent = icons[i % icons.length];
    p.style.left = Math.random() * 100 + "vw";
    p.style.fontSize = 15 + Math.random() * 17 + "px";
    p.style.animationDuration = 9 + Math.random() * 10 + "s";
    p.style.animationDelay = -Math.random() * 14 + "s";
    wrap.appendChild(p);
  }
})();

/* ---------- hero artwork ---------- */
(function hero() {
  const c = $("heroCanvas");
  if (c) window.GUW.drawGanesh(c.getContext("2d"), 210, 196, 1.12, { bg: ["#ffe9b8", "#ffb3c6"] });
})();

/* ---------- navigation ---------- */
const VIEWS = ["home", "auth", "village", "game", "leaderboard", "profile", "admin"];
function show(view) {
  if (view !== "game") stopGame();
  VIEWS.forEach((v) => $("view-" + v).classList.toggle("hidden", v !== view));
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (view === "village") renderVillage();
  if (view === "leaderboard") renderLeaderboard(lbMode);
  if (view === "profile") renderProfile();
  if (view === "admin") renderAdmin();
}
document.querySelectorAll("[data-nav]").forEach((b) =>
  b.addEventListener("click", () => { ensureAudio(); show(b.dataset.nav); }));
$("startCelebration").addEventListener("click", () => {
  ensureAudio(); startMusic();
  if (currentUser()) show("village");
  else { toast("🙏 Login or continue as guest to start!"); show("auth"); }
});

/* ---------- auth ---------- */
function refreshAuthUI() {
  const u = currentUser();
  $("authBtn").textContent = u ? "Logout (" + u.name.split(" ")[0] + ")" : "Login";
  $("wallet").classList.toggle("hidden", !u);
  if (u) { $("coinCount").textContent = u.coins; $("starCount").textContent = u.stars; }
  $("adminNav").classList.toggle("hidden", !(u && u.admin));
}
$("authBtn").addEventListener("click", () => {
  if (currentUser()) {
    sessionEmail = null; store.set("session", null);
    refreshAuthUI(); toast("👋 Logged out. Bappa bless you!");
    show("home");
  } else show("auth");
});
$("tabLogin").addEventListener("click", () => switchAuthTab(true));
$("tabRegister").addEventListener("click", () => switchAuthTab(false));
function switchAuthTab(login) {
  $("tabLogin").classList.toggle("selected", login);
  $("tabRegister").classList.toggle("selected", !login);
  $("loginForm").classList.toggle("hidden", !login);
  $("registerForm").classList.toggle("hidden", login);
}
function loginAs(user, msg) {
  sessionEmail = user.email;
  store.set("session", sessionEmail);
  refreshAuthUI();
  toast(msg || ("🙏 Welcome, " + user.name + "!"));
  show("village");
}
$("loginForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const email = $("loginEmail").value.trim().toLowerCase();
  const pass = $("loginPassword").value;
  const user = users.find((u) => u.email === email);
  const err = $("loginError");
  if (!user || user.pass !== hash(pass)) {
    err.textContent = "❌ Invalid email or password. Please try again or register.";
    err.classList.remove("hidden"); sfx("bad"); return;
  }
  err.classList.add("hidden");
  loading(true);
  setTimeout(() => { loading(false); loginAs(user); }, 450);
});
$("registerForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("regName").value.trim();
  const email = $("regEmail").value.trim().toLowerCase();
  const pass = $("regPassword").value;
  const err = $("regError");
  if (name.length < 2) { err.textContent = "❌ Please enter your name."; err.classList.remove("hidden"); return; }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { err.textContent = "❌ Please enter a valid email."; err.classList.remove("hidden"); return; }
  if (pass.length < 6) { err.textContent = "❌ Password must be at least 6 characters."; err.classList.remove("hidden"); return; }
  if (users.some((u) => u.email === email)) {
    err.textContent = "❌ An account with this email already exists. Please login.";
    err.classList.remove("hidden"); return;
  }
  err.classList.add("hidden");
  const user = { name, email, pass: hash(pass), points: 0, coins: 50, stars: 0,
                 badges: [], completed: {}, history: [], daily: {} };
  users.push(user); saveUsers();
  loading(true);
  setTimeout(() => { loading(false); loginAs(user, "🎉 Account created! Welcome to Ganesh Utsav World, " + name + "! +50 bonus coins 🪙"); }, 450);
});
$("guestBtn").addEventListener("click", () => {
  let guest = users.find((u) => u.email === "guest@ganeshutsav.world");
  if (!guest) {
    guest = { name: "Guest Devotee", email: "guest@ganeshutsav.world", pass: hash("guest"),
              points: 0, coins: 0, stars: 0, badges: [], completed: {}, history: [], daily: {} };
    users.push(guest); saveUsers();
  }
  loginAs(guest, "🙏 Welcome, Guest Devotee!");
});

/* ---------- village ---------- */
function renderVillage() {
  const u = currentUser();
  $("villageGreeting").textContent = u
    ? "Namaste, " + u.name + "! 🙏 You have " + u.points + " points, " + u.coins + " coins and " + u.stars + " stars."
    : "Welcome! Login to save your scores, coins and badges — or explore the zones below.";
  const done = u ? Object.keys(u.completed).length : 0;
  $("progressText").textContent = done + " / 6 games";
  $("progressFill").style.width = (done / 6 * 100) + "%";
  const grid = $("zoneGrid");
  grid.innerHTML = "";
  window.GUW.GAMES.forEach((game) => {
    const stars = u && u.completed[game.id] ? u.completed[game.id] : 0;
    const card = document.createElement("div");
    card.className = "zone-card";
    card.innerHTML =
      "<div class='zone-art' style='background:" + game.art + "'>" + game.icon +
      (stars ? "<span class='zone-badge'>" + "⭐".repeat(stars) + "</span>" : "") + "</div>" +
      "<div class='zone-body'><h3>" + game.zone + "</h3><p>" + game.desc + "</p>" +
      "<div class='zone-meta'><span class='chip'>🎯 " + game.difficulty + "</span>" +
      (stars ? "<span class='chip done'>✅ Completed</span>" : "<span class='chip'>🆕 Not played</span>") +
      "</div></div>";
    const btn = document.createElement("button");
    btn.className = "btn btn-primary";
    btn.textContent = "▶ Play Now";
    btn.addEventListener("click", () => startGame(game));
    card.querySelector(".zone-body").appendChild(btn);
    grid.appendChild(card);
  });
}

/* ---------- game runner ---------- */
let activeGame = null, gameScore = 0, paused = false, cleanups = [], intervals = [];
function stopGame() {
  cleanups.forEach((fn) => { try { fn(); } catch (e) {} });
  intervals.forEach(clearInterval);
  cleanups = []; intervals = []; activeGame = null; paused = false;
  $("pauseGame").textContent = "⏸ Pause";
}
function startGame(game) {
  ensureAudio(); startMusic();
  stopGame();
  activeGame = game; gameScore = 0; paused = false;
  $("gameTitle").textContent = game.icon + " " + game.title;
  $("gameScore").textContent = "0";
  $("gameTimer").classList.add("hidden");
  $("gameInstructions").innerHTML = "<b>How to play:</b> " + game.instructions;
  $("gameResult").classList.add("hidden");
  $("gameArea").innerHTML = "";
  show("game");
  const api = {
    setScore(v) { gameScore = v; $("gameScore").textContent = v; },
    addScore(v) { gameScore = Math.max(0, gameScore + v); $("gameScore").textContent = gameScore; },
    setTimer(sec) {
      const t = $("gameTimer");
      t.classList.remove("hidden");
      t.textContent = "⏱ " + Math.max(0, sec) + "s";
      t.style.background = sec <= 10 ? "#ffe3e3" : "";
    },
    every(ms, fn) {
      const id = setInterval(() => { if (!paused) fn(); }, ms);
      intervals.push(id);
      return { stop() { clearInterval(id); } };
    },
    isPaused: () => paused,
    onCleanup(fn) { cleanups.push(fn); },
    toast, sfx,
    saveDesign(kind, data) { store.set("design_" + kind + "_" + (sessionEmail || "guest"), data); },
    loadDesign(kind) { return store.get("design_" + kind + "_" + (sessionEmail || "guest"), null); },
    complete(points, stars, message) { finishGame(game, points, stars, message); },
  };
  game.start($("gameArea"), api);
}
$("exitGame").addEventListener("click", () => show("village"));
$("restartGame").addEventListener("click", () => { if (activeGame) startGame(activeGame); });
$("pauseGame").addEventListener("click", () => {
  paused = !paused;
  $("pauseGame").textContent = paused ? "▶ Resume" : "⏸ Pause";
  toast(paused ? "⏸ Game paused" : "▶ Game resumed");
});
function finishGame(game, points, stars, message) {
  sfx("win");
  const coins = Math.round(points / 10) + stars * 10;
  const u = currentUser();
  let newBadges = [];
  if (u) {
    const prevStars = u.completed[game.id] || 0;
    u.points += points;
    u.coins += coins;
    if (stars > prevStars) { u.stars += stars - prevStars; u.completed[game.id] = stars; }
    u.daily[today()] = (u.daily[today()] || 0) + points;
    u.history.unshift({ game: game.title, points, stars, date: new Date().toLocaleString() });
    u.history = u.history.slice(0, 30);
    const award = (id) => { if (!u.badges.includes(id)) { u.badges.push(id); newBadges.push(id); } };
    award("first");
    if (stars >= 3) award(GAME_BADGE[game.id]);
    if (Object.keys(u.completed).length >= 6) award("all");
    if (u.coins >= 500) award("rich");
    saveUsers(); refreshAuthUI();
    if (API_BASE) syncScoreToBackend(game, points, stars);
  }
  const result = $("gameResult");
  result.innerHTML =
    "<div class='result-stars'>" + "⭐".repeat(stars) + "☆".repeat(3 - stars) + "</div>" +
    "<h3>" + (stars === 3 ? "🏆 Outstanding!" : stars === 2 ? "🎉 Great job!" : "🙏 Well played!") + "</h3>" +
    "<p>" + message + "</p>" +
    "<p><b>+" + points + " points</b> · <b>+" + coins + " coins 🪙</b>" +
    (u ? "" : "<br><span class='tiny'>Login to save your rewards!</span>") + "</p>" +
    (newBadges.length ? "<p>🏅 New badge" + (newBadges.length > 1 ? "s" : "") + ": " +
      newBadges.map((b) => BADGES[b].icon + " " + BADGES[b].name).join(", ") + "</p>" : "");
  const row = document.createElement("div");
  row.className = "option-row";
  const again = document.createElement("button");
  again.className = "btn btn-outline"; again.textContent = "↻ Play Again";
  again.onclick = () => startGame(game);
  const village = document.createElement("button");
  village.className = "btn btn-primary"; village.textContent = "🎪 Back to Village";
  village.onclick = () => show("village");
  const lb = document.createElement("button");
  lb.className = "btn btn-gold"; lb.textContent = "🏆 Leaderboard";
  lb.onclick = () => show("leaderboard");
  row.append(again, village, lb);
  result.appendChild(row);
  result.classList.remove("hidden");
  result.scrollIntoView({ behavior: "smooth", block: "center" });
}
function syncScoreToBackend(game, points, stars) {
  fetch(API_BASE + "/api/scores", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: sessionEmail, game: game.id, points, stars }),
  }).catch(() => {});
}

/* ---------- leaderboard ---------- */
let lbMode = "overall";
$("lbOverall").addEventListener("click", () => renderLeaderboard("overall"));
$("lbDaily").addEventListener("click", () => renderLeaderboard("daily"));
function renderLeaderboard(mode) {
  lbMode = mode;
  $("lbOverall").classList.toggle("selected", mode === "overall");
  $("lbDaily").classList.toggle("selected", mode === "daily");
  const rows = users
    .filter((u) => !u.admin)
    .map((u) => ({ u, pts: mode === "daily" ? (u.daily[today()] || 0) : u.points }))
    .sort((a, b) => b.pts - a.pts);
  $("lbBody").innerHTML = rows.map(({ u, pts }, i) =>
    "<tr class='" + (u.email === sessionEmail ? "me" : "") + "'><td>" +
    (["🥇", "🥈", "🥉"][i] || "#" + (i + 1)) + "</td><td>" + escapeHtml(u.name) +
    (u.email === sessionEmail ? " (you)" : "") + "</td><td>" + pts + "</td><td>" +
    (u.badges.map((b) => BADGES[b] ? BADGES[b].icon : "").join(" ") || "—") + "</td></tr>"
  ).join("") || "<tr><td colspan='4'>No players yet — be the first!</td></tr>";
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* ---------- profile ---------- */
function renderProfile() {
  const u = currentUser();
  const box = $("profileContent");
  if (!u) {
    box.innerHTML = "<div class='section-card center'><div class='big-emoji'>🙏</div>" +
      "<h3>Login to see your profile</h3><p>Your scores, coins, badges and history will appear here.</p></div>";
    const btn = document.createElement("button");
    btn.className = "btn btn-primary"; btn.textContent = "Login / Register";
    btn.onclick = () => show("auth");
    box.querySelector(".section-card").appendChild(btn);
    return;
  }
  const done = Object.keys(u.completed).length;
  box.innerHTML =
    "<div class='profile-grid'>" +
    stat("👤", escapeHtml(u.name), u.email) +
    stat("🏆", u.points, "Total points") +
    stat("🪙", u.coins, "Coins") +
    stat("⭐", u.stars, "Stars") +
    stat("🎮", done + " / 6", "Games completed") +
    "</div>" +
    "<div class='section-card'><h3>🏅 My Badges</h3><div class='badge-row'>" +
    Object.entries(BADGES).map(([id, b]) =>
      "<span class='badge" + (u.badges.includes(id) ? "" : " locked") + "' title='" + b.desc + "'>" +
      b.icon + " " + b.name + "</span>").join("") +
    "</div></div>" +
    "<div class='section-card'><h3>🎮 Game Progress</h3><ul class='history-list'>" +
    window.GUW.GAMES.map((g) => {
      const s = u.completed[g.id] || 0;
      return "<li><span>" + g.icon + " " + g.title + "</span><span>" +
        (s ? "⭐".repeat(s) + " Completed" : "⏳ Pending") + "</span></li>";
    }).join("") + "</ul></div>" +
    "<div class='section-card'><h3>🕘 Gaming History</h3>" +
    (u.history.length
      ? "<ul class='history-list'>" + u.history.map((h) =>
          "<li><span>" + escapeHtml(h.game) + " · " + "⭐".repeat(h.stars) + "</span><span>+" +
          h.points + " pts · " + escapeHtml(h.date) + "</span></li>").join("") + "</ul>"
      : "<p>No games played yet. Visit the Festival Village! 🎪</p>") +
    "</div>";
  function stat(icon, num, lbl) {
    return "<div class='stat-card'><div style='font-size:34px'>" + icon + "</div>" +
      "<div class='num'>" + num + "</div><div class='lbl'>" + lbl + "</div></div>";
  }
}

/* ---------- admin ---------- */
function renderAdmin() {
  const u = currentUser();
  const box = $("adminContent");
  if (!u || !u.admin) {
    box.innerHTML = "<div class='section-card center'><div class='big-emoji'>🔐</div>" +
      "<h3>Admin access only</h3><p>Login with the admin account to manage users, games and rewards.</p>" +
      "<p class='tiny'>Demo admin: admin@ganeshutsav.world / admin123</p></div>";
    return;
  }
  const players = users.filter((x) => !x.admin);
  const totalPoints = players.reduce((a, x) => a + x.points, 0);
  const totalGames = players.reduce((a, x) => a + x.history.length, 0);
  const completions = {};
  window.GUW.GAMES.forEach((g) => {
    completions[g.id] = players.filter((x) => x.completed[g.id]).length;
  });
  box.innerHTML =
    "<div class='profile-grid'>" +
    "<div class='stat-card'><div class='num'>" + players.length + "</div><div class='lbl'>Registered players</div></div>" +
    "<div class='stat-card'><div class='num'>" + totalGames + "</div><div class='lbl'>Games played</div></div>" +
    "<div class='stat-card'><div class='num'>" + totalPoints + "</div><div class='lbl'>Total points awarded</div></div>" +
    "<div class='stat-card'><div class='num'>6</div><div class='lbl'>Active games</div></div></div>" +
    "<div class='section-card'><h3>🎮 Game Participation</h3><ul class='history-list'>" +
    window.GUW.GAMES.map((g) =>
      "<li><span>" + g.icon + " " + g.title + " (" + g.difficulty + ")</span><span>" +
      completions[g.id] + " completions</span></li>").join("") + "</ul></div>" +
    "<div class='section-card'><h3>👥 Manage Users</h3><div class='table-card' style='box-shadow:none'>" +
    "<table class='lb-table'><thead><tr><th>Player</th><th>Email</th><th>Points</th><th>Coins</th><th>Badges</th><th>Action</th></tr></thead><tbody>" +
    players.map((x) =>
      "<tr><td>" + escapeHtml(x.name) + "</td><td>" + escapeHtml(x.email) + "</td><td>" + x.points +
      "</td><td>" + x.coins + "</td><td>" + x.badges.length + "</td>" +
      "<td><button class='danger-btn' data-del='" + escapeHtml(x.email) + "'>Delete</button></td></tr>").join("") +
    "</tbody></table></div>" +
    "<div class='option-row'><button class='btn btn-outline' id='resetScores'>↻ Reset All Scores</button>" +
    "<button class='btn btn-gold' id='bonusCoins'>🪙 Give Everyone +100 Coins</button></div></div>";
  box.querySelectorAll("[data-del]").forEach((btn) => btn.addEventListener("click", () => {
    users = users.filter((x) => x.email !== btn.dataset.del);
    saveUsers(); toast("🗑️ User deleted"); renderAdmin();
  }));
  $("resetScores").addEventListener("click", () => {
    players.forEach((x) => { x.points = 0; x.coins = 0; x.stars = 0; x.badges = []; x.completed = {}; x.history = []; x.daily = {}; });
    saveUsers(); refreshAuthUI(); toast("↻ All scores reset"); renderAdmin();
  });
  $("bonusCoins").addEventListener("click", () => {
    players.forEach((x) => { x.coins += 100; });
    saveUsers(); refreshAuthUI(); toast("🪙 +100 coins given to all players!"); renderAdmin();
  });
}

/* ---------- boot ---------- */
refreshAuthUI();
show("home");
