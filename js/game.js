document.addEventListener("DOMContentLoaded", () => {
    const canvas = document.querySelector("#bakery-game");
    if (!canvas) return;

    const context = canvas.getContext("2d");
    const stage = document.querySelector("#game-stage");
    const scoreOutput = document.querySelector("#game-score");
    const livesOutput = document.querySelector("#game-lives");
    const timeOutput = document.querySelector("#game-time");
    const overlay = document.querySelector("#game-overlay");
    const overlayTitle = document.querySelector("#overlay-title");
    const overlayText = document.querySelector("#overlay-text");
    const startButton = document.querySelector("#game-start");
    const leftButton = document.querySelector("#move-left");
    const rightButton = document.querySelector("#move-right");

    const treats = ["🥐", "🥖", "🥨", "🥯", "🧁", "🥧"];
    const gameDuration = 15;
    let width = 0;
    let height = 0;
    let basket;
    let items = [];
    let score = 0;
    let lives = 3;
    let timeLeft = gameDuration;
    let running = false;
    let lastFrame = 0;
    let spawnTimer = 0;
    let elapsed = 0;
    let animationId = 0;
    let moveLeft = false;
    let moveRight = false;
    let pointerTarget = null;

    function resizeCanvas() {
        const bounds = canvas.getBoundingClientRect();
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = bounds.width;
        height = bounds.height;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        basket = basket || { x: width / 2, y: height - 48, width: 76, height: 45 };
        basket.y = height - 48;
        basket.x = Math.max(basket.width / 2, Math.min(width - basket.width / 2, basket.x));
        draw();
    }

    function updateStats() {
        scoreOutput.textContent = String(score);
        livesOutput.textContent = "❤️".repeat(lives) + "♡".repeat(3 - lives);
        timeOutput.textContent = String(Math.max(0, Math.ceil(timeLeft)));
    }

    function drawBackground() {
        context.clearRect(0, 0, width, height);
        context.save();
        context.globalAlpha = 0.18;
        context.fillStyle = "#c18a5a";
        for (let x = 25; x < width; x += 70) {
            context.beginPath();
            context.arc(x, 35 + (x % 3) * 13, 2, 0, Math.PI * 2);
            context.fill();
        }
        context.restore();
    }

    function drawBasket() {
        const x = basket.x - basket.width / 2;
        const y = basket.y - basket.height / 2;

        context.save();
        context.fillStyle = "#a9653f";
        context.strokeStyle = "#80452e";
        context.lineWidth = 4;
        context.beginPath();
        context.moveTo(x + 10, y + 8);
        context.lineTo(x + basket.width - 10, y + 8);
        context.lineTo(x + basket.width - 17, y + basket.height);
        context.lineTo(x + 17, y + basket.height);
        context.closePath();
        context.fill();
        context.stroke();

        context.strokeStyle = "#e5b477";
        context.lineWidth = 3;
        for (let line = 1; line <= 3; line++) {
            const lineY = y + 14 + line * 7;
            context.beginPath();
            context.moveTo(x + 14, lineY);
            context.lineTo(x + basket.width - 14, lineY);
            context.stroke();
        }

        context.strokeStyle = "#80452e";
        context.lineWidth = 5;
        context.beginPath();
        context.arc(basket.x, y + 12, 27, Math.PI, 0);
        context.stroke();
        context.restore();
    }

    function draw() {
        if (!width || !height || !basket) return;
        drawBackground();

        context.textAlign = "center";
        context.textBaseline = "middle";
        items.forEach((item) => {
            context.font = `${item.size}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
            context.fillText(item.emoji, item.x, item.y);
        });

        drawBasket();
    }

    function spawnTreat() {
        const size = 30 + Math.random() * 8;
        items.push({
            x: 22 + Math.random() * Math.max(1, width - 44),
            y: -size,
            size,
            emoji: treats[Math.floor(Math.random() * treats.length)],
            speed: 115 + Math.random() * 65 + score * 0.35
        });
    }

    function finishGame(wonByTime = false) {
        running = false;
        cancelAnimationFrame(animationId);
        overlay.hidden = false;
        overlayTitle.textContent = wonByTime ? "Время вышло!" : "Игра окончена!";
        overlayText.textContent = `Ваш результат — ${score} очков. ${score >= 150 ? "Настоящий мастер выпечки!" : "Попробуйте ещё раз и побейте свой рекорд!"}`;
        startButton.textContent = "Играть ещё";
    }

    function update(delta) {
        elapsed += delta;
        timeLeft -= delta;
        spawnTimer += delta;

        if (spawnTimer >= Math.max(0.42, 0.9 - score / 700)) {
            spawnTreat();
            spawnTimer = 0;
        }

        const moveSpeed = 390;
        if (moveLeft) basket.x -= moveSpeed * delta;
        if (moveRight) basket.x += moveSpeed * delta;
        if (pointerTarget !== null) {
            basket.x += (pointerTarget - basket.x) * Math.min(1, delta * 12);
        }
        basket.x = Math.max(basket.width / 2, Math.min(width - basket.width / 2, basket.x));

        items = items.filter((item) => {
            item.y += item.speed * delta;
            const caught = item.y + item.size * 0.25 >= basket.y - basket.height / 2
                && item.y - item.size * 0.25 <= basket.y + basket.height / 2
                && item.x > basket.x - basket.width / 2
                && item.x < basket.x + basket.width / 2;

            if (caught) {
                score += 10;
                return false;
            }

            if (item.y - item.size / 2 > height) {
                lives -= 1;
                return false;
            }
            return true;
        });

        if (lives <= 0) {
            lives = 0;
            updateStats();
            finishGame(false);
        } else if (timeLeft <= 0) {
            timeLeft = 0;
            updateStats();
            finishGame(true);
        }

        updateStats();
    }

    function frame(timestamp) {
        if (!running) return;
        const delta = Math.min((timestamp - lastFrame) / 1000, 0.04);
        lastFrame = timestamp;
        update(delta);
        draw();
        if (running) animationId = requestAnimationFrame(frame);
    }

    function startGame() {
        cancelAnimationFrame(animationId);
        score = 0;
        lives = 3;
        timeLeft = gameDuration;
        items = [];
        spawnTimer = 0;
        elapsed = 0;
        moveLeft = false;
        moveRight = false;
        pointerTarget = null;
        basket.x = width / 2;
        running = true;
        overlay.hidden = true;
        updateStats();
        lastFrame = performance.now();
        animationId = requestAnimationFrame(frame);
    }

    function setMove(direction, active) {
        if (direction === "left") moveLeft = active;
        if (direction === "right") moveRight = active;
    }

    document.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
            event.preventDefault();
            setMove("left", true);
        }
        if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
            event.preventDefault();
            setMove("right", true);
        }
    });

    document.addEventListener("keyup", (event) => {
        if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") setMove("left", false);
        if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") setMove("right", false);
    });

    function bindMoveButton(button, direction) {
        button.addEventListener("pointerdown", (event) => {
            event.preventDefault();
            setMove(direction, true);
        });
        ["pointerup", "pointerleave", "pointercancel"].forEach((eventName) => {
            button.addEventListener(eventName, () => setMove(direction, false));
        });
    }

    bindMoveButton(leftButton, "left");
    bindMoveButton(rightButton, "right");

    canvas.addEventListener("pointerdown", (event) => {
        const bounds = canvas.getBoundingClientRect();
        pointerTarget = event.clientX - bounds.left;
        basket.x = Math.max(basket.width / 2, Math.min(width - basket.width / 2, pointerTarget));
        draw();
    });
    canvas.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch" && event.buttons) {
            const bounds = canvas.getBoundingClientRect();
            pointerTarget = event.clientX - bounds.left;
        }
    });
    canvas.addEventListener("pointerup", () => {
        pointerTarget = null;
    });
    canvas.addEventListener("pointercancel", () => {
        pointerTarget = null;
    });

    startButton.addEventListener("click", startGame);
    window.addEventListener("resize", resizeCanvas);

    resizeCanvas();
    updateStats();
});
