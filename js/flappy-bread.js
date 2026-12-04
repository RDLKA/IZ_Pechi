document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.querySelector("#flappy-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const scoreOutput = document.querySelector("#flappy-score");
  const bestOutput = document.querySelector("#flappy-best");
  const overlay = document.querySelector("#flappy-overlay");
  const overlayTitle = document.querySelector("#flappy-overlay-title");
  const overlayText = document.querySelector("#flappy-overlay-text");
  const startButton = document.querySelector("#flappy-start");

  const gap = 158;
  const pipeWidth = 66;
  const gravity = 1050;
  const flapPower = -350;
  let width = 0;
  let height = 0;
  let bread;
  let pipes = [];
  let score = 0;
  let best = Number(localStorage.getItem("flappyBreadBest") || 0);
  let running = false;
  let started = false;
  let lastTime = 0;
  let animationId = 0;
  let spawnClock = 0;

  bestOutput.textContent = String(best);

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (!bread) resetWorld();
    draw();
  }

  function resetWorld() {
    bread = { x: width * 0.28, y: height * 0.48, velocity: 0, rotation: 0 };
    pipes = [];
    score = 0;
    spawnClock = 0;
    scoreOutput.textContent = "0";
  }

  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#eaf3df");
    sky.addColorStop(1, "#c9dfbd");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "rgba(255,255,255,.55)";
    [[width*.18, height*.18, 24], [width*.72, height*.12, 31], [width*.9, height*.34, 18]].forEach(([x,y,r]) => {
      ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
    });

    ctx.fillStyle = "#b5cf9f";
    ctx.beginPath();
    ctx.moveTo(0, height - 38);
    ctx.quadraticCurveTo(width*.25, height - 95, width*.52, height - 38);
    ctx.quadraticCurveTo(width*.78, height - 88, width, height - 40);
    ctx.lineTo(width, height); ctx.lineTo(0, height); ctx.fill();
  }

  function drawPipe(pipe) {
    ctx.save();
    ctx.fillStyle = "#a86a43";
    ctx.strokeStyle = "#75462f";
    ctx.lineWidth = 4;
    ctx.fillRect(pipe.x, 0, pipeWidth, pipe.top);
    ctx.strokeRect(pipe.x, -2, pipeWidth, pipe.top + 2);
    ctx.fillRect(pipe.x - 7, pipe.top - 23, pipeWidth + 14, 23);
    ctx.strokeRect(pipe.x - 7, pipe.top - 23, pipeWidth + 14, 23);

    const bottomY = pipe.top + gap;
    ctx.fillRect(pipe.x, bottomY, pipeWidth, height - bottomY);
    ctx.strokeRect(pipe.x, bottomY, pipeWidth, height - bottomY + 2);
    ctx.fillRect(pipe.x - 7, bottomY, pipeWidth + 14, 23);
    ctx.strokeRect(pipe.x - 7, bottomY, pipeWidth + 14, 23);

    ctx.fillStyle = "rgba(255,220,170,.35)";
    ctx.fillRect(pipe.x + 10, 0, 7, Math.max(0, pipe.top - 25));
    ctx.fillRect(pipe.x + 10, bottomY + 24, 7, Math.max(0, height - bottomY - 24));
    ctx.restore();
  }

  function drawBread() {
    ctx.save();
    ctx.translate(bread.x, bread.y);
    ctx.rotate(bread.rotation);
    ctx.font = '43px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🍞", 0, 0);
    ctx.restore();
  }

  function draw() {
    if (!width || !height || !bread) return;
    drawBackground();
    pipes.forEach(drawPipe);
    drawBread();
    ctx.fillStyle = "rgba(80,65,48,.65)";
    ctx.font = "12px Arial, sans-serif";
    ctx.textAlign = "left";
  }

  function addPipe() {
    const margin = 72;
    const top = margin + Math.random() * Math.max(1, height - gap - margin * 2);
    pipes.push({ x: width + 10, top, passed: false });
  }

  function endGame() {
    running = false;
    cancelAnimationFrame(animationId);
    if (score > best) {
      best = score;
      localStorage.setItem("flappyBreadBest", String(best));
      bestOutput.textContent = String(best);
    }
    overlay.hidden = false;
    overlayTitle.textContent = "Хлебушек приземлился!";
    overlayText.textContent = `Результат: ${score}. ${score > 10 ? "Вот это полёт! Пекарня гордится тобой." : "Попробуй ещё раз — хлеб не должен сдаваться!"}`;
    startButton.textContent = "Попробовать ещё";
    draw();
  }

  function flap() {
    if (!running) return;
    bread.velocity = flapPower;
  }

  function update(delta) {
    bread.velocity += gravity * delta;
    bread.y += bread.velocity * delta;
    bread.rotation = Math.min(0.85, Math.max(-0.45, bread.velocity / 650));

    spawnClock += delta;
    if (spawnClock > 1.55) {
      addPipe();
      spawnClock = 0;
    }

    const pipeSpeed = 190 + Math.min(score * 3, 90);
    pipes.forEach(pipe => {
      pipe.x -= pipeSpeed * delta;
      if (!pipe.passed && pipe.x + pipeWidth < bread.x) {
        pipe.passed = true;
        score += 1;
        scoreOutput.textContent = String(score);
      }
    });
    pipes = pipes.filter(pipe => pipe.x + pipeWidth + 10 > 0);

    const breadRadius = 17;
    if (bread.y - breadRadius < 0 || bread.y + breadRadius > height - 22) {
      endGame();
      return;
    }

    for (const pipe of pipes) {
      const overlapsX = bread.x + breadRadius > pipe.x - 5 && bread.x - breadRadius < pipe.x + pipeWidth + 5;
      const outsideGap = bread.y - breadRadius < pipe.top || bread.y + breadRadius > pipe.top + gap;
      if (overlapsX && outsideGap) {
        endGame();
        return;
      }
    }
  }

  function frame(timestamp) {
    if (!running) return;
    const delta = Math.min((timestamp - lastTime) / 1000, 0.035);
    lastTime = timestamp;
    update(delta);
    draw();
    if (running) animationId = requestAnimationFrame(frame);
  }

  function startGame() {
    cancelAnimationFrame(animationId);
    resetWorld();
    started = true;
    running = true;
    overlay.hidden = true;
    bread.velocity = flapPower;
    lastTime = performance.now();
    animationId = requestAnimationFrame(frame);
  }

  function handleInput(event) {
    if (event) event.preventDefault();
    if (!running) {
      if (!started || !overlay.hidden) startGame();
      return;
    }
    flap();
  }

  startButton.addEventListener("click", startGame);
  canvas.addEventListener("pointerdown", handleInput);
  document.addEventListener("keydown", event => {
    if (event.code === "Space" || event.code === "ArrowUp") {
      if (event.target === startButton) return;
      handleInput(event);
    }
  });
  window.addEventListener("resize", resize);

  resize();
});
