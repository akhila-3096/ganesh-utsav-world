"use strict";
/* GANESH UTSAV WORLD — six playable festival games.
   Each game: start(container, api) where api = { setScore, addScore,
   complete(points, stars, message), toast, sfx, every, setTimer, onCleanup } */

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
};

/* ---------- shared Ganesh artwork (drawn in code, no external assets) ---------- */
function drawGanesh(ctx, cx, cy, s, opts) {
  opts = Object.assign({ skin: "#f8d0a8", dhoti: "#e63946", crown: "gold", garland: true, bg: null }, opts || {});
  ctx.save();
  if (opts.bg) {
    const g = ctx.createRadialGradient(cx, cy - 30 * s, 10, cx, cy, 190 * s);
    g.addColorStop(0, opts.bg[0]); g.addColorStop(1, opts.bg[1]);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy - 10 * s, 175 * s, 0, 6.29); ctx.fill();
  }
  ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.fillStyle = "rgba(40,10,30,0.25)";
  ctx.beginPath(); ctx.ellipse(0, 122, 94, 15, 0, 0, 6.29); ctx.fill();
  const halo = ctx.createRadialGradient(0, -44, 8, 0, -44, 122);
  halo.addColorStop(0, "rgba(255,214,64,0.8)"); halo.addColorStop(1, "rgba(255,214,64,0)");
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, -44, 122, 0, 6.29); ctx.fill();
  // ears
  ctx.fillStyle = "#f4a6b8";
  ctx.beginPath(); ctx.ellipse(-74, -52, 41, 55, 0.5, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(74, -52, 41, 55, -0.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#f8c8d4";
  ctx.beginPath(); ctx.ellipse(-72, -52, 25, 38, 0.5, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(72, -52, 25, 38, -0.5, 0, 6.29); ctx.fill();
  // belly + dhoti
  ctx.fillStyle = opts.skin; ctx.beginPath(); ctx.ellipse(0, 54, 67, 59, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = opts.dhoti; ctx.beginPath(); ctx.ellipse(0, 90, 63, 31, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = "#ffb703"; ctx.fillRect(-63, 86, 126, 7);
  // arms
  ctx.strokeStyle = opts.skin; ctx.lineWidth = 21; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-52, 22); ctx.quadraticCurveTo(-104, 34, -110, -10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(52, 22); ctx.quadraticCurveTo(104, 34, 110, -10); ctx.stroke();
  ctx.font = "31px serif"; ctx.textAlign = "center";
  ctx.fillText(opts.leftItem || "🪷", -114, -16);
  ctx.fillText(opts.rightItem || "🍡", 114, -16);
  // head + trunk
  ctx.fillStyle = opts.skin; ctx.beginPath(); ctx.ellipse(0, -56, 59, 57, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = opts.skin; ctx.lineWidth = 25;
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.quadraticCurveTo(4, 22, 45, 35); ctx.stroke();
  ctx.font = "26px serif"; ctx.fillText("🍡", 60, 46);
  ctx.fillStyle = "#fffdf5";
  ctx.beginPath(); ctx.moveTo(-27, -22); ctx.lineTo(-39, 9); ctx.lineTo(-16, -8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#5b3413"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(-24, -67, 9, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.beginPath(); ctx.arc(24, -67, 9, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.strokeStyle = "#e63946"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, -103); ctx.lineTo(0, -85); ctx.stroke();
  // crown styles
  if (opts.crown !== "none") {
    const crownColors = { gold: "#ffb703", silver: "#cfd8dc", peacock: "#2a9d8f", ruby: "#c9184a" };
    ctx.fillStyle = crownColors[opts.crown] || "#ffb703";
    ctx.beginPath();
    ctx.moveTo(-43, -101); ctx.lineTo(-31, -142); ctx.lineTo(-12, -109); ctx.lineTo(0, -152);
    ctx.lineTo(12, -109); ctx.lineTo(31, -142); ctx.lineTo(43, -101); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e63946"; ctx.beginPath(); ctx.arc(0, -113, 8, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#2a9d8f"; ctx.beginPath(); ctx.arc(-26, -107, 6, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(26, -107, 6, 0, 6.29); ctx.fill();
    if (opts.crown === "peacock") { ctx.font = "30px serif"; ctx.fillText("🦚", 0, -152); }
  }
  // necklace + thread
  ctx.strokeStyle = "#d4a017"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 6, 40, Math.PI * 0.18, Math.PI * 0.82); ctx.stroke();
  ctx.fillStyle = "#e63946"; ctx.beginPath(); ctx.arc(0, 44, 7, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "rgba(255,253,245,0.9)"; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(-38, 14); ctx.lineTo(36, 78); ctx.stroke();
  if (opts.garland) {
    ctx.font = "21px serif";
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.15 + i * 0.117);
      ctx.fillText(i % 2 ? "🌼" : "🌺", Math.cos(a) * 57, 6 + Math.sin(a) * 53);
    }
  }
  ctx.restore();
}

/* ---------- drag & drop helper (with click-to-place fallback) ---------- */
function makeDraggable(item, data, onSelect) {
  item.draggable = true;
  item.addEventListener("dragstart", (e) => {
    e.dataTransfer.setData("text/plain", JSON.stringify(data));
    e.dataTransfer.effectAllowed = "copy";
  });
  item.addEventListener("click", () => onSelect && onSelect(data, item));
}
function makeDropZone(zone, onDrop) {
  zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("over"); });
  zone.addEventListener("dragleave", () => zone.classList.remove("over"));
  zone.addEventListener("drop", (e) => {
    e.preventDefault(); zone.classList.remove("over");
    try { onDrop(JSON.parse(e.dataTransfer.getData("text/plain"))); } catch (err) {}
  });
  zone.addEventListener("click", () => onDrop(null)); // click = place selected
}

/* ================= GAME 1: Idol Customizer ================= */
function gameIdol(container, api) {
  const design = { skin: "#f8d0a8", dhoti: "#e63946", crown: "gold", garland: true,
                   leftItem: "🪷", rightItem: "🍡", bg: ["#ffe9b8", "#ffb3c6"] };
  const chosen = new Set();
  const wrap = el("div", "customizer");
  const left = el("div", "center");
  const canvas = el("canvas", "game-canvas"); canvas.width = 440; canvas.height = 420;
  left.appendChild(canvas);
  const nameInput = el("input"); nameInput.placeholder = "Name your idol… e.g. Eco Bappa";
  nameInput.maxLength = 30;
  nameInput.style.cssText = "width:86%;padding:12px;border:2px solid rgba(249,115,22,.5);border-radius:13px;font:inherit;margin-top:12px;text-align:center;font-weight:800";
  left.appendChild(nameInput);
  const finishBtn = el("button", "btn btn-primary btn-big", "🙏 Complete My Idol");
  finishBtn.style.marginTop = "14px";
  left.appendChild(el("div")).appendChild(finishBtn);
  const right = el("div");
  wrap.append(left, right);
  container.appendChild(wrap);
  const ctx = canvas.getContext("2d");
  function redraw() {
    ctx.clearRect(0, 0, 440, 420);
    const g = ctx.createLinearGradient(0, 0, 0, 420);
    g.addColorStop(0, "#fff3d9"); g.addColorStop(1, "#ffe0ec");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 440, 420);
    ctx.font = "26px serif"; ctx.textAlign = "center";
    ctx.fillText("🌼🌺🌼🌺🌼🌺🌼", 220, 36);
    drawGanesh(ctx, 220, 228, 1.18, design);
    ctx.font = "30px serif";
    ctx.fillText("🪔", 52, 392); ctx.fillText("🪔", 388, 392); ctx.fillText("🐭", 348, 356);
  }
  function group(title, build) {
    const g = el("div", "custom-group");
    g.appendChild(el("h4", null, title));
    const row = el("div", "option-row"); row.style.justifyContent = "flex-start";
    g.appendChild(row); right.appendChild(g); build(row);
  }
  function swatches(row, key, colors) {
    colors.forEach((c) => {
      const b = el("button", "swatch" + (design[key] === c ? " selected" : ""));
      b.style.background = c; b.title = c;
      b.onclick = () => {
        design[key] = c; chosen.add(key); api.sfx("pop");
        row.querySelectorAll(".swatch").forEach((x) => x.classList.toggle("selected", x === b));
        redraw();
      };
      row.appendChild(b);
    });
  }
  function options(row, key, list) {
    list.forEach(([val, label]) => {
      const b = el("button", "option-btn" + (design[key] === val ? " selected" : ""), label);
      b.onclick = () => {
        design[key] = val; chosen.add(key); api.sfx("pop");
        row.querySelectorAll(".option-btn").forEach((x) => x.classList.toggle("selected", x === b));
        redraw();
      };
      row.appendChild(b);
    });
  }
  group("🎨 Idol colour (eco clay shades)", (r) => swatches(r, "skin", ["#f8d0a8", "#e8b07d", "#c98a5a", "#f6c6d8", "#b8e0c8", "#f9e79f"]));
  group("👑 Crown", (r) => options(r, "crown", [["gold", "👑 Golden"], ["silver", "🤍 Silver"], ["peacock", "🦚 Peacock"], ["ruby", "❤️ Ruby"], ["none", "🌿 Natural"]]));
  group("🧣 Dhoti colour", (r) => swatches(r, "dhoti", ["#e63946", "#f97316", "#7b2cbf", "#2a9d8f", "#4361ee", "#ffb703"]));
  group("🌸 Garland", (r) => options(r, "garland", [[true, "🌼 Marigold garland"], [false, "No garland"]]));
  group("🪷 Left hand holds", (r) => options(r, "leftItem", [["🪷", "🪷 Lotus"], ["🌺", "🌺 Hibiscus"], ["🔔", "🔔 Bell"], ["🥥", "🥥 Coconut"]]));
  group("🍡 Right hand holds", (r) => options(r, "rightItem", [["🍡", "🍡 Modak"], ["🍌", "🍌 Banana"], ["🪔", "🪔 Diya"], ["🍬", "🍬 Sweets"]]));
  group("🌅 Backdrop", (r) => {
    [["#ffe9b8", "#ffb3c6"], ["#d8f3dc", "#95d5b2"], ["#caf0f8", "#90e0ef"], ["#e0aaff", "#9d4edd"]].forEach((bg) => {
      const b = el("button", "swatch");
      b.style.background = "linear-gradient(135deg," + bg[0] + "," + bg[1] + ")";
      b.onclick = () => { design.bg = bg; chosen.add("bg"); api.sfx("pop"); redraw(); };
      r.appendChild(b);
    });
  });
  redraw();
  finishBtn.onclick = () => {
    const name = nameInput.value.trim() || "My Eco Bappa";
    const points = 250 + chosen.size * 60 + (nameInput.value.trim() ? 50 : 0);
    api.saveDesign("idol", { name, design });
    api.complete(points, chosen.size >= 6 ? 3 : chosen.size >= 4 ? 2 : 1,
      "Your idol “" + name + "” is ready for the festival! 🏺");
  };
}

/* ================= GAME 2: Modak Making ================= */
function gameModak(container, api) {
  let score = 0, mistakes = 0, phase = 0, stepInPhase = 0, shapes = 0;
  const startedAt = Date.now();
  const PHASES = [
    { title: "🥣 Step 1: Prepare the dough", need: ["🌾 Rice flour", "💧 Warm water", "🧂 Pinch of salt", "🧈 Ghee"],
      tray: ["🌾 Rice flour", "💧 Warm water", "🧂 Pinch of salt", "🧈 Ghee", "🌶️ Chilli", "🧅 Onion"] },
    { title: "🍯 Step 2: Make the sweet filling", need: ["🍯 Jaggery", "🥥 Coconut", "🌿 Cardamom"],
      tray: ["🍯 Jaggery", "🥥 Coconut", "🌿 Cardamom", "🍋 Lemon", "🧄 Garlic", "🌶️ Chilli"] },
  ];
  function render() {
    container.innerHTML = "";
    if (phase < 2) {
      const ph = PHASES[phase];
      container.appendChild(el("h3", "center", ph.title));
      const strip = el("div", "step-strip");
      ph.need.forEach((n, i) => strip.appendChild(el("span",
        "step-chip" + (i < stepInPhase ? " done" : i === stepInPhase ? " current" : ""),
        (i < stepInPhase ? "✓ " : "") + n)));
      container.appendChild(strip);
      container.appendChild(el("p", "center", "Drag (or click) the next ingredient into the bowl: <b>" + ph.need[stepInPhase] + "</b>"));
      const bowl = el("div", "big-emoji", "🥣");
      bowl.style.cssText = "border:3px dashed rgba(249,115,22,.6);border-radius:22px;max-width:300px;margin:8px auto;padding:16px;background:#fff8ec";
      container.appendChild(bowl);
      let selected = null;
      const tray = el("div", "tray");
      [...ph.tray].sort(() => Math.random() - 0.5).forEach((item) => {
        const [icon, ...rest] = item.split(" ");
        const d = el("div", "drag-item", icon + "<small>" + rest.join(" ") + "</small>");
        makeDraggable(d, { item }, (data, node) => {
          tray.querySelectorAll(".drag-item").forEach((x) => x.classList.remove("selected"));
          node.classList.add("selected"); selected = data.item;
          api.toast("Selected " + data.item + " — now click the bowl!");
        });
        tray.appendChild(d);
      });
      container.appendChild(tray);
      makeDropZone(bowl, (data) => {
        const item = data ? data.item : selected;
        if (!item) { api.toast("First pick an ingredient!"); return; }
        if (item === ph.need[stepInPhase]) {
          score += 80; api.setScore(score); api.sfx("good");
          bowl.textContent = item.split(" ")[0] + "🥣";
          stepInPhase++;
          if (stepInPhase >= ph.need.length) { phase++; stepInPhase = 0; api.toast("✅ " + ph.title.split(":")[1] + " done!"); }
          setTimeout(render, 450);
        } else {
          mistakes++; score = Math.max(0, score - 40); api.setScore(score); api.sfx("bad");
          api.toast("❌ " + item + " doesn't go in now! Need " + ph.need[stepInPhase]);
        }
      });
    } else if (phase === 2) {
      container.appendChild(el("h3", "center", "🤲 Step 3: Shape the modaks"));
      container.appendChild(el("p", "center", "Click the dough to pinch and shape each modak. Make <b>5 modaks</b>!"));
      const plate = el("div", "center");
      plate.style.fontSize = "54px"; plate.style.letterSpacing = "10px";
      plate.textContent = "🍡".repeat(shapes) || "🍽️";
      container.appendChild(plate);
      const dough = el("button", "btn btn-gold btn-big", "🤲 Shape a modak (" + shapes + "/5)");
      dough.style.display = "block"; dough.style.margin = "16px auto";
      dough.onclick = () => {
        shapes++; score += 60; api.setScore(score); api.sfx("pop");
        plate.textContent = "🍡".repeat(shapes);
        dough.textContent = "🤲 Shape a modak (" + shapes + "/5)";
        if (shapes >= 5) { phase = 3; setTimeout(render, 500); }
      };
      container.appendChild(dough);
    } else {
      container.appendChild(el("h3", "center", "♨️ Step 4: Steam them perfectly"));
      container.appendChild(el("p", "center", "Stop the steam meter inside the <b>green zone</b> — not too little, not too much!"));
      const wrap = el("div", "meter-wrap", "Steam level");
      const meter = el("div", "meter");
      const target = el("div", "meter-target"); target.style.left = "58%"; target.style.width = "22%";
      const fill = el("div", "meter-fill");
      meter.append(target, fill); wrap.appendChild(meter);
      container.appendChild(wrap);
      container.appendChild(el("div", "big-emoji", "♨️🍡♨️"));
      let level = 0, dir = 1, stopped = false;
      const stopBtn = el("button", "btn btn-primary btn-big", "⏹ Stop Steaming!");
      stopBtn.style.display = "block"; stopBtn.style.margin = "14px auto";
      container.appendChild(stopBtn);
      const tick = api.every(30, () => {
        if (stopped) return;
        level += dir * 1.6;
        if (level >= 100) { level = 100; dir = -1; }
        if (level <= 0) { level = 0; dir = 1; }
        fill.style.width = level + "%";
      });
      stopBtn.onclick = () => {
        stopped = true; tick.stop();
        const perfect = level >= 58 && level <= 80;
        const near = level >= 45 && level <= 92;
        score += perfect ? 300 : near ? 150 : 50;
        const secs = Math.round((Date.now() - startedAt) / 1000);
        const timeBonus = Math.max(0, 180 - secs * 2);
        api.setScore(score + timeBonus);
        api.complete(score + timeBonus, perfect && mistakes === 0 ? 3 : near ? 2 : 1,
          (perfect ? "Perfectly steamed modaks! Bappa is delighted 🍡" :
           near ? "Tasty modaks, almost perfect! 🍡" : "Modaks are ready — practice makes perfect! 🍡") +
          " Time: " + secs + "s, mistakes: " + mistakes + ".");
      };
    }
  }
  render();
}

/* ================= GAME 3: Mandap Decoration ================= */
function gameMandap(container, api) {
  const DECOR = [
    ["🌼", "Garland"], ["🌺", "Flowers"], ["🪔", "Diya"], ["💡", "Lights"],
    ["🎊", "Confetti"], ["🍌", "Bananas"], ["🥥", "Coconut"], ["🔔", "Bells"],
    ["🪷", "Lotus"], ["🏮", "Lantern"], ["🎀", "Ribbon"], ["🍃", "Mango leaves"],
  ];
  const SPOTS = [
    [6, 8], [24, 4], [43, 2], [62, 4], [80, 8],
    [4, 34], [86, 34], [4, 62], [86, 62],
    [16, 84], [36, 88], [56, 88], [76, 84],
  ];
  let placed = 0, selected = null;
  const saved = api.loadDesign("mandap");
  const stage = el("div", "mandap-stage");
  const idolCanvas = el("canvas"); idolCanvas.width = 340; idolCanvas.height = 330;
  idolCanvas.style.cssText = "position:absolute;left:50%;top:52%;transform:translate(-50%,-50%);max-width:62%";
  stage.appendChild(idolCanvas);
  drawGanesh(idolCanvas.getContext("2d"), 170, 178, 0.98, {});
  const zones = SPOTS.map(([x, y], i) => {
    const z = el("div", "drop-zone", "<span class='zone-hint'>decorate</span>");
    z.style.left = x + "%"; z.style.top = y + "%";
    z.dataset.index = i;
    stage.appendChild(z);
    makeDropZone(z, (data) => place(z, data ? data.item : selected));
    return z;
  });
  container.appendChild(stage);
  const tray = el("div", "tray");
  DECOR.forEach(([icon, name]) => {
    const d = el("div", "drag-item", icon + "<small>" + name + "</small>");
    makeDraggable(d, { item: icon }, (data, node) => {
      tray.querySelectorAll(".drag-item").forEach((x) => x.classList.remove("selected"));
      node.classList.add("selected"); selected = data.item;
    });
    tray.appendChild(d);
  });
  container.appendChild(tray);
  const row = el("div", "option-row");
  const saveBtn = el("button", "btn btn-outline", "💾 Save My Mandap");
  const finishBtn = el("button", "btn btn-primary", "🙏 Finish Decoration");
  row.append(saveBtn, finishBtn);
  container.appendChild(row);
  container.appendChild(el("p", "center tiny", "Drag decorations onto the glowing spots (or click a decoration, then a spot). Fill at least 8 spots!"));
  function currentDesign() { return zones.map((z) => z.dataset.icon || ""); }
  function place(zone, icon) {
    if (!icon) { api.toast("Pick a decoration first!"); return; }
    const wasEmpty = !zone.dataset.icon;
    zone.dataset.icon = icon;
    zone.innerHTML = icon;
    zone.classList.add("filled");
    if (wasEmpty) { placed++; api.addScore(60); api.sfx("good"); }
    else api.sfx("pop");
  }
  if (saved && Array.isArray(saved)) {
    saved.forEach((icon, i) => { if (icon && zones[i]) place(zones[i], icon); });
    if (placed) api.toast("💾 Your saved mandap design was restored!");
  }
  saveBtn.onclick = () => { api.saveDesign("mandap", currentDesign()); api.toast("💾 Mandap design saved!"); api.sfx("good"); };
  finishBtn.onclick = () => {
    if (placed < 8) { api.toast("Decorate at least 8 spots first! (" + placed + "/13)"); api.sfx("bad"); return; }
    api.saveDesign("mandap", currentDesign());
    const points = placed * 60 + (placed === 13 ? 220 : 0);
    api.complete(points, placed >= 12 ? 3 : placed >= 10 ? 2 : 1,
      "Your mandap looks divine with " + placed + " decorations! 🌼");
  };
}

/* ================= GAME 4: Pooja Thali ================= */
function gameThali(container, api) {
  const ITEMS = [
    ["🪔", "Diya", 50, 50], ["🏺", "Kalash", 50, 16], ["🔴", "Kumkum", 27, 27],
    ["🟡", "Haldi", 73, 27], ["🌺", "Flowers", 16, 50], ["🥢", "Agarbatti", 84, 50],
    ["🤍", "Camphor", 31, 73], ["🍃", "Betel leaf", 69, 73], ["🥥", "Coconut", 22, 84],
    ["🍌", "Banana", 78, 84], ["🍬", "Sweets", 42, 88], ["🪙", "Coins", 58, 88],
  ];
  let placedCount = 0, mistakes = 0, selected = null, timeLeft = 90, finished = false;
  api.setTimer(timeLeft);
  const timer = api.every(1000, () => {
    timeLeft--; api.setTimer(timeLeft);
    if (timeLeft <= 0 && !finished) finish(false);
  });
  const stage = el("div", "thali-stage");
  const zones = ITEMS.map(([icon, name, x, y]) => {
    const z = el("div", "drop-zone", "<span class='zone-hint'>" + name + "</span>");
    z.style.left = x + "%"; z.style.top = y + "%";
    z.dataset.icon = icon; z.dataset.name = name;
    stage.appendChild(z);
    makeDropZone(z, (data) => place(z, data ? data.item : selected));
    return z;
  });
  container.appendChild(stage);
  const tray = el("div", "tray");
  [...ITEMS].sort(() => Math.random() - 0.5).forEach(([icon, name]) => {
    const d = el("div", "drag-item", icon + "<small>" + name + "</small>");
    d.dataset.icon = icon;
    makeDraggable(d, { item: icon }, (data, node) => {
      tray.querySelectorAll(".drag-item").forEach((x) => x.classList.remove("selected"));
      node.classList.add("selected"); selected = data.item;
    });
    tray.appendChild(d);
  });
  container.appendChild(tray);
  function place(zone, icon) {
    if (finished) return;
    if (!icon) { api.toast("Pick an item from the tray first!"); return; }
    if (zone.classList.contains("filled")) return;
    if (icon === zone.dataset.icon) {
      zone.innerHTML = icon; zone.classList.add("filled");
      placedCount++; api.addScore(70); api.sfx("good");
      const trayItem = tray.querySelector("[data-icon='" + icon + "']");
      if (trayItem) trayItem.classList.add("used");
      if (selected === icon) selected = null;
      if (placedCount >= ITEMS.length) finish(true);
    } else {
      mistakes++; api.addScore(-30); api.sfx("bad");
      api.toast("That spot is for " + zone.dataset.name + " " + zone.dataset.icon);
    }
  }
  function finish(won) {
    if (finished) return;
    finished = true; timer.stop();
    const points = Math.max(0, placedCount * 70 - mistakes * 30 + (won ? timeLeft * 5 : 0));
    api.complete(points, won && mistakes <= 2 ? 3 : placedCount >= 9 ? 2 : 1,
      won ? "Perfect pooja thali arranged with " + timeLeft + "s to spare! 🪔"
          : "Time up! You arranged " + placedCount + "/12 items on the thali.");
  }
}

/* ================= GAME 5: Mushak Treasure Hunt (maze) ================= */
function gameMushak(container, api) {
  let level = 1, score = 0, timeLeft = 90, finished = false;
  api.setTimer(timeLeft);
  const timer = api.every(1000, () => {
    timeLeft--; api.setTimer(timeLeft);
    if (timeLeft <= 0 && !finished) finish(false);
  });
  const info = el("p", "center");
  container.appendChild(info);
  const canvas = el("canvas", "game-canvas");
  container.appendChild(canvas);
  const pad = el("div", "touch-pad");
  pad.innerHTML = "<span></span><button data-dir='up'>⬆️</button><span></span>" +
    "<button data-dir='left'>⬅️</button><button data-dir='down'>⬇️</button><button data-dir='right'>➡️</button>";
  container.appendChild(pad);
  let cols, rows, cell, walls, player, modaks, treasure, collected, need;
  function buildMaze() {
    cols = 11 + level * 2; rows = 9 + level * 2; cell = Math.floor(620 / cols);
    canvas.width = cols * cell; canvas.height = rows * cell;
    // walls[r][c] = {n,e,s,w}
    walls = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => ({ n: 1, e: 1, s: 1, w: 1, seen: 0 })));
    const stack = [[0, 0]]; walls[0][0].seen = 1;
    while (stack.length) {
      const [r, c] = stack[stack.length - 1];
      const next = [];
      if (r > 0 && !walls[r - 1][c].seen) next.push([r - 1, c, "n", "s"]);
      if (r < rows - 1 && !walls[r + 1][c].seen) next.push([r + 1, c, "s", "n"]);
      if (c > 0 && !walls[r][c - 1].seen) next.push([r, c - 1, "w", "e"]);
      if (c < cols - 1 && !walls[r][c + 1].seen) next.push([r, c + 1, "e", "w"]);
      if (!next.length) { stack.pop(); continue; }
      const [nr, nc, dir, opp] = pick(next);
      walls[r][c][dir] = 0; walls[nr][nc][opp] = 0; walls[nr][nc].seen = 1;
      stack.push([nr, nc]);
    }
    player = { r: 0, c: 0 };
    need = 3 + level * 2; collected = 0;
    modaks = new Set();
    while (modaks.size < need) {
      const r = Math.floor(rand(0, rows)), c = Math.floor(rand(0, cols));
      if (r + c > 3) modaks.add(r + "," + c);
    }
    treasure = { r: rows - 1, c: cols - 1 };
    draw();
    updateInfo();
  }
  function updateInfo() {
    info.innerHTML = "🐭 <b>Level " + level + "</b> · Modaks collected: <b>" + collected + "/" + need +
      "</b> · Reach the treasure chest 💎 after collecting all modaks!";
  }
  function draw() {
    const ctx = canvas.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
    g.addColorStop(0, "#fff3d9"); g.addColorStop(1, "#ffe0c2");
    ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#7f1d3d"; ctx.lineWidth = Math.max(3, cell / 9); ctx.lineCap = "round";
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = c * cell, y = r * cell, w = walls[r][c];
      ctx.beginPath();
      if (w.n) { ctx.moveTo(x, y); ctx.lineTo(x + cell, y); }
      if (w.s) { ctx.moveTo(x, y + cell); ctx.lineTo(x + cell, y + cell); }
      if (w.w) { ctx.moveTo(x, y); ctx.lineTo(x, y + cell); }
      if (w.e) { ctx.moveTo(x + cell, y); ctx.lineTo(x + cell, y + cell); }
      ctx.stroke();
    }
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = Math.floor(cell * 0.62) + "px serif";
    modaks.forEach((key) => {
      const [r, c] = key.split(",").map(Number);
      ctx.fillText("🍡", c * cell + cell / 2, r * cell + cell / 2 + 2);
    });
    ctx.fillText(collected >= need ? "💎" : "🔒", treasure.c * cell + cell / 2, treasure.r * cell + cell / 2 + 2);
    ctx.font = Math.floor(cell * 0.78) + "px serif";
    ctx.fillText("🐭", player.c * cell + cell / 2, player.r * cell + cell / 2 + 2);
  }
  function move(dir) {
    if (finished || api.isPaused()) return;
    const w = walls[player.r][player.c];
    const d = { up: [-1, 0, "n"], down: [1, 0, "s"], left: [0, -1, "w"], right: [0, 1, "e"] }[dir];
    if (!d || w[d[2]]) { api.sfx("bad"); return; }
    player.r += d[0]; player.c += d[1];
    api.sfx("step");
    const key = player.r + "," + player.c;
    if (modaks.has(key)) {
      modaks.delete(key); collected++; score += 80; api.setScore(score); api.sfx("good");
      api.toast("🍡 Modak found! " + collected + "/" + need);
      updateInfo();
    }
    draw();
    if (player.r === treasure.r && player.c === treasure.c) {
      if (collected >= need) {
        score += 250; api.setScore(score);
        if (level < 2) {
          level++; timeLeft += 45; api.setTimer(timeLeft);
          api.toast("🎉 Level complete! +45s — Level 2 maze!");
          api.sfx("win"); buildMaze();
        } else finish(true);
      } else {
        api.toast("🔒 Collect all " + need + " modaks first! (" + collected + "/" + need + ")");
      }
    }
  }
  function onKey(e) {
    const map = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
                  w: "up", s: "down", a: "left", d: "right" };
    if (map[e.key]) { e.preventDefault(); move(map[e.key]); }
  }
  window.addEventListener("keydown", onKey);
  api.onCleanup(() => window.removeEventListener("keydown", onKey));
  pad.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => move(b.dataset.dir)));
  function finish(won) {
    if (finished) return;
    finished = true; timer.stop();
    const points = score + (won ? timeLeft * 5 : 0);
    api.complete(points, won ? (timeLeft > 40 ? 3 : 2) : 1,
      won ? "Mushak found the treasure! Bappa's blessings are yours 💎"
          : "Time up! Mushak collected " + collected + " modaks on level " + level + ".");
  }
  buildMaze();
}

/* ================= GAME 6: Eco Visarjan ================= */
function gameVisarjan(container, api) {
  let score = 0, phase = 0;
  const QUESTIONS = [
    { q: "Which idol should we choose for an eco-friendly festival?",
      options: [["🏺", "Clay (matti) idol", true], ["🧱", "Plaster of Paris idol", false], ["🧴", "Plastic idol", false]] },
    { q: "Which decorations are best for nature?",
      options: [["🌼", "Fresh flowers & leaves", true], ["🎈", "Plastic balloons", false], ["✨", "Thermocol & glitter", false]] },
    { q: "Where should visarjan be done?",
      options: [["🛁", "Artificial immersion tank", true], ["🏞️", "Directly in the river with plastic", false], ["🗑️", "Throw it in the dustbin", false]] },
  ];
  function render() {
    container.innerHTML = "";
    if (phase < QUESTIONS.length) {
      const item = QUESTIONS[phase];
      container.appendChild(el("h3", "center", "♻️ Eco Choice " + (phase + 1) + "/3"));
      container.appendChild(el("p", "center", "<b>" + item.q + "</b>"));
      const grid = el("div", "choice-grid");
      [...item.options].sort(() => Math.random() - 0.5).forEach(([icon, label, eco]) => {
        const card = el("button", "choice-card", "<span class='big'>" + icon + "</span>" + label);
        card.onclick = () => {
          if (eco) {
            card.classList.add("picked-eco"); score += 120; api.setScore(score); api.sfx("good");
            api.toast("✅ Eco-friendly choice! +120");
            phase++; setTimeout(render, 650);
          } else {
            card.classList.add("picked-bad"); score = Math.max(0, score - 50); api.setScore(score); api.sfx("bad");
            api.toast("❌ That harms nature. Choose the eco-friendly option!");
          }
        };
        grid.appendChild(card);
      });
      container.appendChild(grid);
    } else if (phase === 3) {
      container.appendChild(el("h3", "center", "🧹 Cleanliness Challenge"));
      container.appendChild(el("p", "center", "Click all the plastic waste around the immersion tank to clean the surroundings!"));
      const stage = el("div", "clean-stage");
      stage.innerHTML = "<div style='position:absolute;left:50%;top:16%;transform:translateX(-50%);font-size:64px'>🏺🪔</div>" +
        "<div style='position:absolute;left:50%;top:44%;transform:translateX(-50%);font-weight:900;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.5)'>Artificial Immersion Tank</div>";
      container.appendChild(stage);
      let remaining = 10;
      const counter = el("p", "center", "<b>Waste remaining: 10</b>");
      container.appendChild(counter);
      ["🧴", "🛍️", "🥤", "🍬", "🧃", "🍼", "🥡", "🧴", "🛍️", "🥤"].forEach((icon) => {
        const b = el("button", "waste-item", icon);
        b.style.left = rand(3, 90) + "%"; b.style.top = rand(52, 86) + "%";
        b.onclick = () => {
          b.remove(); remaining--; score += 40; api.setScore(score); api.sfx("pop");
          counter.innerHTML = "<b>Waste remaining: " + remaining + "</b>";
          if (remaining <= 0) { phase = 4; api.toast("✨ Surroundings are clean!"); setTimeout(render, 600); }
        };
        stage.appendChild(b);
      });
    } else {
      container.appendChild(el("h3", "center", "🌊 Virtual Immersion"));
      container.appendChild(el("p", "center", "Gently immerse Bappa in the artificial tank. Click the idol <b>8 times</b> to lower it slowly with love."));
      const stage = el("div", "clean-stage");
      const idol = el("div", null, "🐘");
      idol.style.cssText = "position:absolute;left:50%;top:6%;transform:translateX(-50%);font-size:92px;cursor:pointer;transition:top .45s ease, opacity .45s";
      const label = el("div", null, "🛁 Artificial Immersion Tank");
      label.style.cssText = "position:absolute;left:50%;bottom:12px;transform:translateX(-50%);font-weight:900;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.5)";
      stage.append(idol, label);
      container.appendChild(stage);
      let dips = 0;
      const counter = el("p", "center", "<b>Ganpati Bappa Morya! 🙏</b>");
      container.appendChild(counter);
      idol.onclick = () => {
        dips++; score += 30; api.setScore(score); api.sfx("splash");
        idol.style.top = (6 + dips * 7.5) + "%";
        idol.style.opacity = String(1 - dips * 0.09);
        counter.innerHTML = "<b>" + ["Ganpati Bappa Morya! 🙏", "Mangal Murti Morya! 🌼", "Pudhchya varshi lavkar ya! 🌊"][dips % 3] + "</b> (" + dips + "/8)";
        if (dips >= 8) {
          api.complete(score + 200, score >= 800 ? 3 : 2,
            "Eco-friendly visarjan complete! The clay idol dissolves safely and nature stays clean ♻️🌊");
        }
      };
    }
  }
  render();
}

/* ================= registry ================= */
window.GUW = {
  drawGanesh,
  GAMES: [
    { id: "idol", icon: "🏺", title: "Create Your Own Ganesh Idol", zone: "Ganesh Idol Making Zone",
      difficulty: "Easy", art: "linear-gradient(135deg,#ffe9b8,#ffb3c6)",
      desc: "Customize Bappa's colours, crown, ornaments and backdrop, then name your eco clay idol.",
      instructions: "🎨 Choose colours, crown, dhoti, garland and items for Bappa. Try many combinations — more variety earns more points. Name your idol and press Complete!",
      start: gameIdol },
    { id: "modak", icon: "🍡", title: "Modak Making Challenge", zone: "Modak Making Zone",
      difficulty: "Medium", art: "linear-gradient(135deg,#ffe3ef,#ffc2d4)",
      desc: "Prepare dough, add sweet filling, shape 5 modaks and steam them to perfection.",
      instructions: "🍳 Follow the recipe steps in order: drag or click ingredients into the bowl, shape 5 modaks, then stop the steam meter in the green zone. Wrong ingredients cost points!",
      start: gameModak },
    { id: "mandap", icon: "🌼", title: "Mandap Decoration", zone: "Mandap Decoration Zone",
      difficulty: "Easy", art: "linear-gradient(135deg,#e0aaff,#ff8fa3)",
      desc: "Decorate Bappa's mandap with garlands, diyas, lights and flowers. Save your design!",
      instructions: "🌼 Drag decorations onto the glowing spots (or click a decoration, then a spot). Fill at least 8 of 13 spots. You can save your mandap design and finish when it looks divine!",
      start: gameMandap },
    { id: "thali", icon: "🪔", title: "Pooja Thali Arrangement", zone: "Pooja Thali Arrangement Zone",
      difficulty: "Medium", art: "linear-gradient(135deg,#ffe8a3,#ffb703)",
      desc: "Arrange diya, kumkum, haldi, camphor and offerings on the golden thali before time runs out.",
      instructions: "🪔 Drag each item to its matching spot on the golden thali (or click item, then spot). You have 90 seconds — faster finishing earns a time bonus!",
      start: gameThali },
    { id: "mushak", icon: "🐭", title: "Mushak Treasure Hunt", zone: "Mushak Treasure Hunt Zone",
      difficulty: "Hard", art: "linear-gradient(135deg,#d8f3dc,#95d5b2)",
      desc: "Guide Mushak through the maze, collect every modak and unlock the treasure chest.",
      instructions: "🐭 Use arrow keys / WASD or the touch buttons to move Mushak. Collect all modaks 🍡 to unlock the treasure 💎. Two levels, 90 seconds — good luck!",
      start: gameMushak },
    { id: "visarjan", icon: "🌊", title: "Eco-Friendly Visarjan Challenge", zone: "Eco-Friendly Visarjan Zone",
      difficulty: "Easy", art: "linear-gradient(135deg,#caf0f8,#48cae4)",
      desc: "Make eco choices, clean plastic waste, and immerse Bappa in an artificial tank.",
      instructions: "♻️ Choose the eco-friendly option in each question, click all plastic waste to clean the surroundings, then gently immerse the clay idol in the artificial tank.",
      start: gameVisarjan },
  ],
};
