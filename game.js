const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const livesEl = document.getElementById("lives");

const state = {
  bowl: {
    x: canvas.width / 2,
    y: canvas.height - 70,
    width: 170,
    height: 44,
    speed: 420,
  },
  ingredients: [],
  lastSpawn: 0,
  spawnInterval: 720,
  fallDuration: 3.0,
  score: 0,
  lives: 3,
  keys: new Set(),
  gameOver: false,
};

const ingredientTypes = [
  { name: "egg", kind: "good" },
  { name: "shrimp", kind: "good" },
  { name: "noodles", kind: "good" },
  { name: "peas", kind: "good" },
  { name: "screwdriver", kind: "bad" },
];

const badChance = 0.12;

const audioState = {
  started: false,
  ctx: null,
  master: null,
  intervalId: null,
  nextTime: 0,
  bpm: 112,
};

function resizeCanvas() {
  const ratio = window.devicePixelRatio || 1;
  const displayWidth = Math.min(900, window.innerWidth * 0.92);
  const displayHeight = displayWidth * (2 / 3);
  canvas.style.width = `${displayWidth}px`;
  canvas.style.height = `${displayHeight}px`;
  canvas.width = Math.floor(displayWidth * ratio);
  canvas.height = Math.floor(displayHeight * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  state.bowl.y = displayHeight - 70;
  state.bowl.x = Math.min(state.bowl.x, displayWidth - state.bowl.width / 2);
}

function chooseIngredient() {
  if (Math.random() < badChance) {
    return ingredientTypes.find((item) => item.name === "screwdriver");
  }

  const good = ingredientTypes.filter((item) => item.kind === "good");
  return good[Math.floor(Math.random() * good.length)];
}

function spawnIngredient(time) {
  const type = chooseIngredient();
  const size = 36 + Math.random() * 14;
  const x = 40 + Math.random() * (canvas.clientWidth - 80);
  state.ingredients.push({
    x,
    y: -size,
    size,
    type,
    fallSpeed: canvas.clientHeight / state.fallDuration,
    wobble: Math.random() * Math.PI * 2,
    spin: Math.random() * Math.PI,
  });
  state.lastSpawn = time;
}

function update(delta) {
  if (state.gameOver) return;

  const bowl = state.bowl;
  if (state.keys.has("ArrowLeft")) {
    bowl.x -= bowl.speed * delta;
  }
  if (state.keys.has("ArrowRight")) {
    bowl.x += bowl.speed * delta;
  }

  const maxX = canvas.clientWidth - bowl.width / 2;
  const minX = bowl.width / 2;
  bowl.x = Math.max(minX, Math.min(maxX, bowl.x));

  state.ingredients.forEach((item) => {
    item.y += item.fallSpeed * delta;
    item.wobble += delta * 3;
    item.spin += delta * 1.5;
  });

  const bowlTop = bowl.y - bowl.height / 2;
  const bowlLeft = bowl.x - bowl.width / 2;
  const bowlRight = bowl.x + bowl.width / 2;

  state.ingredients = state.ingredients.filter((item) => {
    const itemBottom = item.y + item.size / 2;
    const itemLeft = item.x - item.size / 2;
    const itemRight = item.x + item.size / 2;

    const caught =
      itemBottom >= bowlTop &&
      itemBottom <= bowlTop + 24 &&
      itemRight >= bowlLeft + 12 &&
      itemLeft <= bowlRight - 12;

    if (caught) {
      if (item.type.kind === "bad") {
        state.lives -= 1;
        livesEl.textContent = state.lives;
        if (state.lives <= 0) {
          endGame();
        }
      } else {
        state.score += 10;
        scoreEl.textContent = state.score;
      }
      return false;
    }

    if (item.y > canvas.clientHeight + 40) {
      return false;
    }

    return true;
  });
}

function drawBowl() {
  const bowl = state.bowl;
  ctx.save();
  ctx.translate(bowl.x, bowl.y);

  ctx.fillStyle = "#c9483b";
  ctx.beginPath();
  ctx.ellipse(0, 0, bowl.width / 2, bowl.height / 2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#a33b31";
  ctx.beginPath();
  ctx.ellipse(0, 7, bowl.width / 2.2, bowl.height / 2.6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f6efe6";
  ctx.beginPath();
  ctx.ellipse(0, -6, bowl.width / 2.3, bowl.height / 3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#6b2b24";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-bowl.width / 2.8, -4);
  ctx.quadraticCurveTo(0, -22, bowl.width / 2.8, -4);
  ctx.stroke();

  ctx.restore();
}

function drawEgg(item) {
  ctx.fillStyle = "#fff5e7";
  ctx.beginPath();
  ctx.ellipse(0, 0, item.size / 2.2, item.size / 2.6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f2b233";
  ctx.beginPath();
  ctx.arc(4, 2, item.size / 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawShrimp(item) {
  ctx.strokeStyle = "#f29b8b";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 0, item.size / 3, Math.PI * 0.1, Math.PI * 1.2);
  ctx.stroke();

  ctx.fillStyle = "#f7c3b9";
  ctx.beginPath();
  ctx.arc(item.size / 5, -item.size / 8, item.size / 8, 0, Math.PI * 2);
  ctx.fill();
}

function drawNoodles(item) {
  ctx.strokeStyle = "#f2d16b";
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-item.size / 2, i * 4);
    ctx.quadraticCurveTo(-item.size / 6, i * 6, item.size / 6, i * 2);
    ctx.quadraticCurveTo(item.size / 3, i * 0, item.size / 2, i * 4);
    ctx.stroke();
  }
}

function drawPeas(item) {
  ctx.fillStyle = "#61a85a";
  const offsets = [
    [-10, -4],
    [0, 2],
    [10, -6],
  ];
  offsets.forEach(([dx, dy]) => {
    ctx.beginPath();
    ctx.arc(dx, dy, item.size / 6, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawScrewdriver(item) {
  ctx.save();
  ctx.rotate(item.spin);

  ctx.fillStyle = "#51616c";
  drawRoundedRect(-item.size / 2, -6, item.size, 12, 5);

  ctx.fillStyle = "#d8963b";
  drawRoundedRect(-item.size / 3, -10, item.size / 2.4, 20, 6);

  ctx.restore();
}

function drawIngredient(item) {
  ctx.save();
  ctx.translate(item.x, item.y + Math.sin(item.wobble) * 4);

  switch (item.type.name) {
    case "egg":
      drawEgg(item);
      break;
    case "shrimp":
      drawShrimp(item);
      break;
    case "noodles":
      drawNoodles(item);
      break;
    case "peas":
      drawPeas(item);
      break;
    case "screwdriver":
      drawScrewdriver(item);
      break;
    default:
      break;
  }

  ctx.restore();
}

function drawRoundedRect(x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
}

function drawGameOver() {
  ctx.save();
  ctx.fillStyle = "rgba(20, 12, 8, 0.55)";
  ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);

  ctx.fillStyle = "#fff8ef";
  ctx.font = "bold 46px 'Fraunces', serif";
  ctx.textAlign = "center";
  ctx.fillText("Game Over", canvas.clientWidth / 2, canvas.clientHeight / 2 - 20);

  ctx.font = "28px 'Fraunces', serif";
  ctx.fillText(`Final Score: ${state.score}`, canvas.clientWidth / 2, canvas.clientHeight / 2 + 24);
  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);

  ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
  ctx.fillRect(24, 24, canvas.clientWidth - 48, canvas.clientHeight - 48);

  state.ingredients.forEach(drawIngredient);
  drawBowl();
}

function endGame() {
  state.gameOver = true;
  stopMusic();
}

function playNote(freq, startTime, duration, type, gainValue) {
  const osc = audioState.ctx.createOscillator();
  const gain = audioState.ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(gainValue, startTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  osc.connect(gain).connect(audioState.master);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

function scheduleMusic() {
  const ctxAudio = audioState.ctx;
  const beat = 60 / audioState.bpm;
  const lookAhead = 0.6;

  const chordProgression = [
    [261.63, 329.63, 392.0],
    [392.0, 493.88, 587.33],
    [329.63, 415.3, 493.88],
    [349.23, 440.0, 523.25],
  ];

  while (audioState.nextTime < ctxAudio.currentTime + lookAhead) {
    const step = Math.floor((audioState.nextTime / beat) % 16);
    const bar = Math.floor((audioState.nextTime / (beat * 4)) % chordProgression.length);
    const chord = chordProgression[bar];

    if (step % 4 === 0) {
      playNote(110, audioState.nextTime, beat * 0.4, "sine", 0.22);
    }

    if (step % 2 === 0) {
      playNote(220, audioState.nextTime, beat * 0.2, "triangle", 0.08);
    }

    const melodyIndex = [0, 1, 2, 1, 0, 2, 1, 0][step % 8];
    const melodyFreq = chord[melodyIndex];
    playNote(melodyFreq * 2, audioState.nextTime, beat * 0.3, "sawtooth", 0.06);

    audioState.nextTime += beat / 2;
  }
}

function startMusic() {
  if (audioState.started) return;
  audioState.started = true;
  audioState.ctx = new (window.AudioContext || window.webkitAudioContext)();
  audioState.master = audioState.ctx.createGain();
  audioState.master.gain.value = 0.12;
  audioState.master.connect(audioState.ctx.destination);
  audioState.nextTime = audioState.ctx.currentTime + 0.05;
  audioState.intervalId = window.setInterval(scheduleMusic, 120);
}

function stopMusic() {
  if (!audioState.started) return;
  window.clearInterval(audioState.intervalId);
  audioState.master.gain.exponentialRampToValueAtTime(
    0.0001,
    audioState.ctx.currentTime + 0.8
  );
}

let lastTime = performance.now();
function loop(time) {
  const delta = (time - lastTime) / 1000;
  lastTime = time;

  if (!state.gameOver && time - state.lastSpawn > state.spawnInterval) {
    spawnIngredient(time);
  }

  update(delta);
  draw();

  if (state.gameOver) {
    drawGameOver();
    return;
  }

  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    state.keys.add(event.key);
    startMusic();
  }
});

window.addEventListener("keyup", (event) => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    state.keys.delete(event.key);
  }
});

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
requestAnimationFrame(loop);
