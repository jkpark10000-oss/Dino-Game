const gameEl = document.getElementById("game");
const dinoEl = document.getElementById("dino");
const obstacleLayerEl = document.getElementById("obstacleLayer");
const scoreEl = document.getElementById("score");
const highScoreEl = document.getElementById("highScore");
const overlayEl = document.getElementById("overlay");
const restartBtnEl = document.getElementById("restartBtn");
const hintEl = document.getElementById("hint");

const GAME_HEIGHT = 230;
const GROUND_HEIGHT = 28;
const DINO_X = 52;
const DINO_WIDTH = 38;
const DINO_HEIGHT = 42;

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function randomInt(min, max) {
  return Math.floor(randomBetween(min, max + 1));
}

const gravity = 2200;
const jumpForce = 760;
const initialSpeed = 290;
const maxSpeed = 760;
const speedRampPerSecond = 6.5;
const initialSpawnMin = 0.95;
const initialSpawnMax = 1.7;
const minSpawnFloor = 0.58;

let isRunning = false;
let isGameOver = false;
let started = false;
let rafId = null;
let lastTime = 0;

let dinoY = 0;
let velocityY = 0;

let score = 0;
let highScore = Number(localStorage.getItem("dinoHighScore")) || 0;
let speed = initialSpeed;

let obstacleTimer = 0;
let nextSpawn = randomBetween(initialSpawnMin, initialSpawnMax);
const obstacles = [];

highScoreEl.textContent = String(Math.floor(highScore));
renderDino();

function startGame() {
  if (isRunning || isGameOver) {
    return;
  }

  started = true;
  isRunning = true;
  hintEl.textContent = "";
  lastTime = 0;
  rafId = requestAnimationFrame(gameLoop);
}

function gameLoop(timestamp) {
  if (!isRunning) {
    return;
  }

  if (!lastTime) {
    lastTime = timestamp;
  }
  const dt = Math.min((timestamp - lastTime) / 1000, 0.033);
  lastTime = timestamp;

  updatePhysics(dt);
  updateObstacles(dt);
  updateScoreAndDifficulty(dt);
  checkCollisions();
  cleanupObstacles();

  rafId = requestAnimationFrame(gameLoop);
}

function updatePhysics(dt) {
  velocityY -= gravity * dt;
  dinoY += velocityY * dt;

  if (dinoY <= 0) {
    dinoY = 0;
    velocityY = 0;
  }

  renderDino();
}

function renderDino() {
  dinoEl.style.left = `${DINO_X}px`;
  dinoEl.style.bottom = `${GROUND_HEIGHT + dinoY}px`;
}

function jump() {
  if (isGameOver) {
    return;
  }

  if (!started) {
    startGame();
  }

  // Prevent mid-air jump spamming and keep jump timing readable.
  if (dinoY <= 1) {
    velocityY = jumpForce;
  }
}

function spawnObstacle() {
  const width = randomInt(20, 34);
  const height = randomInt(32, 64);
  const x = gameEl.clientWidth + randomInt(0, 40);

  const el = document.createElement("div");
  el.className = "obstacle";
  el.style.width = `${width}px`;
  el.style.height = `${height}px`;
  el.style.left = `${x}px`;

  obstacleLayerEl.appendChild(el);
  obstacles.push({
    el,
    x,
    width,
    height
  });
}

function updateObstacles(dt) {
  obstacleTimer += dt;

  if (obstacleTimer >= nextSpawn) {
    obstacleTimer = 0;
    spawnObstacle();
    const speedFactor = Math.min(speed / initialSpeed, 2.1);
    const minGap = Math.max(minSpawnFloor, initialSpawnMin - (speedFactor - 1) * 0.22);
    const maxGap = Math.max(minGap + 0.22, initialSpawnMax - (speedFactor - 1) * 0.35);
    nextSpawn = randomBetween(minGap, maxGap);
  }

  for (const obstacle of obstacles) {
    obstacle.x -= speed * dt;
    obstacle.el.style.left = `${obstacle.x}px`;
  }
}

function cleanupObstacles() {
  for (let i = obstacles.length - 1; i >= 0; i -= 1) {
    if (obstacles[i].x + obstacles[i].width < -10) {
      obstacles[i].el.remove();
      obstacles.splice(i, 1);
    }
  }
}

function checkCollisions() {
  const dinoBox = {
    x: DINO_X + 4,
    y: GROUND_HEIGHT + dinoY + 4,
    w: DINO_WIDTH - 8,
    h: DINO_HEIGHT - 8
  };

  for (const obstacle of obstacles) {
    const obstacleBox = {
      x: obstacle.x + 2,
      y: GROUND_HEIGHT,
      w: obstacle.width - 4,
      h: obstacle.height
    };

    if (rectsOverlap(dinoBox, obstacleBox)) {
      endGame();
      return;
    }
  }
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function updateScoreAndDifficulty(dt) {
  score += dt * 14;
  scoreEl.textContent = String(Math.floor(score));

  speed = Math.min(maxSpeed, speed + speedRampPerSecond * dt * 25);

  if (score > highScore) {
    highScore = score;
    highScoreEl.textContent = String(Math.floor(highScore));
    localStorage.setItem("dinoHighScore", String(Math.floor(highScore)));
  }
}

function endGame() {
  isRunning = false;
  isGameOver = true;
  overlayEl.classList.remove("hidden");
  hintEl.textContent = "Press R or Space to restart";

  if (rafId) {
    cancelAnimationFrame(rafId);
  }
}

function resetGame() {
  isRunning = false;
  isGameOver = false;
  started = false;
  score = 0;
  speed = initialSpeed;
  obstacleTimer = 0;
  nextSpawn = randomBetween(initialSpawnMin, initialSpawnMax);
  dinoY = 0;
  velocityY = 0;
  lastTime = 0;

  for (const obstacle of obstacles) {
    obstacle.el.remove();
  }
  obstacles.length = 0;

  overlayEl.classList.add("hidden");
  hintEl.textContent = "Press Space or Tap to Start";
  scoreEl.textContent = "0";
  renderDino();
}

function onPrimaryAction(event) {
  const isSpace = event.code === "Space" || event.key === " " || event.key === "Spacebar";
  const isArrowUp = event.code === "ArrowUp" || event.key === "ArrowUp";
  const isRestartKey = event.key?.toLowerCase() === "r";

  if (isSpace || isArrowUp) {
    event.preventDefault();
  }

  if (isGameOver && (isSpace || isArrowUp || isRestartKey)) {
    resetGame();
    startGame();
    jump();
    return;
  }

  if (!isGameOver && (isSpace || isArrowUp)) {
    jump();
  }
}

document.addEventListener("keydown", onPrimaryAction);

gameEl.addEventListener("pointerdown", () => {
  if (isGameOver) {
    resetGame();
    startGame();
    jump();
    return;
  }
  jump();
});

restartBtnEl.addEventListener("click", () => {
  resetGame();
  startGame();
});
