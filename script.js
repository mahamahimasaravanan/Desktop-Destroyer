const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let currentTool = null;
let isPointerDown = false;
let lastPos = null;

// ------------------ Audio ------------------
const sounds = {
  hammer: new Audio('sounds/hammer.mp3'),
  bullet: new Audio('sounds/bullet.mp3'),
  chainsaw: new Audio('sounds/chainsaw.mp3'),
  flame: new Audio('sounds/flame.mp3'),
  color: new Audio('sounds/color.mp3')
};
Object.values(sounds).forEach(s => s.volume = 0.6);

// 🔊 Helper for overlapping sounds
function playSound(sound) {
  if (!sound) return;
  const clone = sound.cloneNode();
  clone.volume = sound.volume;
  clone.play().catch(() => {});
}

// ------------------ Floating Cursor ------------------
const cursorEl = document.createElement("img");
cursorEl.style.position = "absolute";
cursorEl.style.pointerEvents = "none";
cursorEl.style.display = "none";
cursorEl.style.zIndex = 1000;
cursorEl.style.transition = "transform 0.15s ease";
document.body.appendChild(cursorEl);

// Tool icons
const toolIcons = {
  hammer: "images/hammer.png",
  bullet: "images/bullet1.png",
  chainsaw: "images/chainsaw.png",
  flame: "images/flamegun.png",
  color: "images/colorgun.png",
  stamp: "images/stamp.png"
};

// Tool effect images
const crackImg = new Image(); crackImg.src = "images/crack.png";
const bulletImg = new Image(); bulletImg.src = "images/bullet.png";
const burnImg = new Image(); burnImg.src = "images/burn.png";

// Flame gif element
const flameEl = document.createElement("img");
flameEl.src = "images/flame.gif";
flameEl.style.position = "absolute";
flameEl.style.pointerEvents = "none";
flameEl.style.display = "none";
flameEl.style.transform = "translate(-50%,-50%)";
flameEl.style.zIndex = 999;
document.body.appendChild(flameEl);

let flameActive = false;

// ------------------ Toolbar ------------------
const buttons = document.querySelectorAll('#toolbar button');
buttons.forEach(btn => {
  btn.addEventListener('click', () => {
    currentTool = btn.dataset.tool;
    cursorEl.src = toolIcons[currentTool];
    cursorEl.style.display = "block";

    // adjust cursor sizes
    if (currentTool === "hammer") {
      cursorEl.style.width = "64px";
      cursorEl.style.height = "64px";
    } else if (currentTool === "chainsaw") {
      cursorEl.style.width = "70px";
      cursorEl.style.height = "70px";
    } else if (currentTool === "stamp") {
      cursorEl.style.width = "64px";
      cursorEl.style.height = "64px";
    } else {
      cursorEl.style.width = "48px";
      cursorEl.style.height = "48px";
    }

    buttons.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  });
});

// hide cursor when hovering toolbar
const toolbar = document.getElementById("toolbar");
toolbar.addEventListener("mouseenter", () => { cursorEl.style.display = "none"; });
toolbar.addEventListener("mouseleave", () => {
  if (currentTool) cursorEl.style.display = "block";
});

// ------------------ Cursor follow ------------------
document.addEventListener("mousemove", e => {
  if (cursorEl.style.display !== "none") {
    cursorEl.style.left = e.pageX - cursorEl.width / 2 + "px";
    cursorEl.style.top = e.pageY - cursorEl.height / 2 + "px";
  }
});

// ------------------ Cursor click animation ------------------
document.addEventListener("mousedown", () => {
  if (cursorEl.style.display !== "none") {
    cursorEl.style.transform = "scale(0.8)";
  }
});
document.addEventListener("mouseup", () => {
  cursorEl.style.transform = "scale(1)";
});

// ------------------ Helper ------------------
function getPos(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

// ------------------ Tools ------------------
function hammer(x, y) {
  playSound(sounds.hammer);
  if (crackImg.complete) ctx.drawImage(crackImg, x - crackImg.width / 2, y - crackImg.height / 2);
}

function bullet(x, y) {
  playSound(sounds.bullet);
  if (bulletImg.complete) ctx.drawImage(bulletImg, x - bulletImg.width / 2, y - bulletImg.height / 2);
}

function chainsaw(x1, y1, x2, y2) {
  if (isPointerDown && !sounds.chainsaw._looping) {
    sounds.chainsaw.loop = true;
    sounds.chainsaw.play();
    sounds.chainsaw._looping = true;
  }
  ctx.save();
  ctx.strokeStyle = "rgba(30,30,30,0.9)";
  ctx.lineWidth = 12;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  const segments = 5;
  for (let i = 1; i <= segments; i++) {
    const t = i / segments;
    const nx = x1 + (x2 - x1) * t + (Math.random() - 0.5) * 8;
    const ny = y1 + (y2 - y1) * t + (Math.random() - 0.5) * 8;
    ctx.lineTo(nx, ny);
  }
  ctx.stroke();
  ctx.restore();
}

function stopChainsaw() {
  sounds.chainsaw.pause();
  sounds.chainsaw.currentTime = 0;
  sounds.chainsaw._looping = false;
}

function flame(x, y, e) {
  if (flameActive) {
    playSound(sounds.flame);
  }
  const offsetX = -50;
  const offsetY = -50;
  flameEl.style.left = (e.clientX + offsetX) + "px";
  flameEl.style.top = (e.clientY + offsetY) + "px";
  flameEl.style.display = "block";

  const burnSize = 60;
  const burnX = x + offsetX;
  const burnY = y + offsetY;
  const gradient = ctx.createRadialGradient(burnX, burnY, 10, burnX, burnY, burnSize);
  gradient.addColorStop(0, "rgba(0,0,0,0.8)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(burnX, burnY, burnSize, 0, Math.PI * 2);
  ctx.fill();
}

// ------------------ COLOR THROWER ------------------
function drawStar(x, y, radius = 40, points = 5, color = '#FF4C4C') {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = (i % 2 === 0) ? radius : radius / 2;
    const angle = (i * Math.PI) / points;
    ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function colorThrower(x, y) {
  playSound(sounds.color);
  const colors = ['#FF4C4C', '#FFB84C', '#4CFF4C', '#4CFFFF', '#B84CFF', '#FFD24C', '#FF4CFF'];
  const color = colors[Math.floor(Math.random() * colors.length)];
  const offsetX = -30;
  const offsetY = -30;
  drawStar(x + offsetX, y + offsetY, 35, 5, color);
}

// ------------------ STAMP TOOL ------------------
const stampImg = new Image();
stampImg.src = "images/danger.png";
const STAMP_SIZE = 100;
const stampSound = new Audio("sounds/stamp.mp3");

canvas.addEventListener("pointerdown", (e) => {
  if (currentTool !== "stamp") return;

  const p = getPos(e);
  const pageX = e.pageX;
  const pageY = e.pageY;
  const size = STAMP_SIZE;

  playSound(stampSound);

  const el = document.createElement("img");
  el.src = stampImg.src;
  el.style.position = "absolute";
  el.style.left = (pageX - size / 2) + "px";
  el.style.top = (pageY - size / 2) + "px";
  el.style.width = size + "px";
  el.style.height = size + "px";
  el.style.pointerEvents = "none";
  el.style.zIndex = 3000;
  el.style.transform = "scale(0.7)";
  el.style.transition = "transform 0.25s cubic-bezier(.2,1.4,.3,1)";
  document.body.appendChild(el);

  requestAnimationFrame(() => { el.style.transform = "scale(1)"; });

  const cleanup = () => {
    try {
      ctx.drawImage(stampImg, p.x - size / 2, p.y - size / 2, size, size);
    } catch (err) {
      console.warn("Error drawing stamp:", err);
    }
    el.remove();
  };

  el.addEventListener("transitionend", cleanup);
  setTimeout(cleanup, 300);
});

// ------------------ Canvas Events ------------------
canvas.addEventListener('pointerdown', e => {
  isPointerDown = true;
  const p = getPos(e);
  if (currentTool === 'hammer') hammer(p.x, p.y);
  else if (currentTool === 'bullet') bullet(p.x, p.y);
  else if (currentTool === 'flame') { flameActive = true; flame(p.x, p.y, e); }
  else if (currentTool === 'color') colorThrower(p.x, p.y);
  else if (currentTool === 'chainsaw') lastPos = p;
});

canvas.addEventListener('pointermove', e => {
  if (!isPointerDown) return;
  const p = getPos(e);
  if (currentTool === 'hammer') hammer(p.x, p.y);
  else if (currentTool === 'bullet') bullet(p.x, p.y);
  else if (currentTool === 'flame' && flameActive) flame(p.x, p.y, e);
  else if (currentTool === 'chainsaw' && lastPos) {
    chainsaw(lastPos.x, lastPos.y, p.x, p.y);
    lastPos = p;
  }
  else if (currentTool === 'color') colorThrower(p.x, p.y);
});

canvas.addEventListener('pointerup', e => {
  isPointerDown = false;
  lastPos = null;
  stopChainsaw();
  if (currentTool === 'flame') {
    flameActive = false;
    flameEl.style.display = 'none';
  }
});

// ------------------ Resize ------------------
window.addEventListener("resize", () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
});
