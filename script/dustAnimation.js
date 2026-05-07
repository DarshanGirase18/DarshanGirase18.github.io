const canvas = document.getElementById("dustCanvas");

if (canvas) {
  const ctx = canvas.getContext("2d", { alpha: true });
  const particles = [];
  const sparks = [];
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = {
    x: window.innerWidth * 0.5,
    y: window.innerHeight * 0.3,
    active: false,
    lastEmit: 0,
  };

  let animationFrameId = 0;
  let isRunning = false;
  let particleCount = 0;
  let linkDistance = 0;
  let devicePixelRatio = 1;
  let animationIntensity = 1;
  let lastFrameTime = 0;
  let barsEnabled = true;
  let cornersEnabled = true;

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function getAnimationConfig() {
    const width = window.innerWidth;
    const isMobile = width < 768;
    const reducedMotion = motionPreference.matches;
    const connectionFactor = reducedMotion ? 0.5 : isMobile ? 0.72 : 1;
    const particleBase = reducedMotion ? 18 : isMobile ? 42 : 72;

    return {
      particleCount: particleBase,
      linkDistance: Math.round(135 * connectionFactor),
      pointerRadius: reducedMotion ? 90 : isMobile ? 120 : 165,
      pullRadius: reducedMotion ? 95 : isMobile ? 110 : 160,
      maxDpr: reducedMotion ? 1 : 1.5,
      intensity: reducedMotion ? 0.65 : isMobile ? 0.82 : 1,
      barsEnabled: !isMobile && !reducedMotion,
      cornersEnabled: !reducedMotion,
      sparkLimit: reducedMotion ? 14 : isMobile ? 24 : 34,
      lineOpacity: reducedMotion ? 0.18 : isMobile ? 0.24 : 0.34,
    };
  }

  function resizeCanvas() {
    const config = getAnimationConfig();
    devicePixelRatio = Math.min(window.devicePixelRatio || 1, config.maxDpr);
    particleCount = config.particleCount;
    linkDistance = config.linkDistance;
    animationIntensity = config.intensity;
    barsEnabled = config.barsEnabled;
    cornersEnabled = config.cornersEnabled;

    canvas.width = Math.floor(window.innerWidth * devicePixelRatio);
    canvas.height = Math.floor(window.innerHeight * devicePixelRatio);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;

    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  }

  class Particle {
    constructor() {
      this.reset(true);
    }

    reset(initial = false) {
      this.radius = (Math.random() * 1.6 + 0.8) * animationIntensity;
      this.speedX = (Math.random() - 0.5) * 0.28 * animationIntensity;
      this.speedY = (Math.random() - 0.5) * 0.28 * animationIntensity;
      this.glow = Math.random() * 0.34 + 0.22;

      if (initial) {
        this.x = Math.random() * window.innerWidth;
        this.y = Math.random() * window.innerHeight;
      }
    }

    update(config) {
      this.x += this.speedX;
      this.y += this.speedY;

      if (pointer.active) {
        const dx = pointer.x - this.x;
        const dy = pointer.y - this.y;
        const distance = Math.hypot(dx, dy);

        if (distance < config.pullRadius && distance > 0) {
          const pull = (1 - distance / config.pullRadius) * 0.008 * animationIntensity;
          this.x -= dx * pull;
          this.y -= dy * pull;
        }
      }

      if (this.x < -20) this.x = window.innerWidth + 20;
      if (this.x > window.innerWidth + 20) this.x = -20;
      if (this.y < -20) this.y = window.innerHeight + 20;
      if (this.y > window.innerHeight + 20) this.y = -20;
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(110, 231, 216, ${this.glow})`;
      ctx.fill();
    }
  }

  class Spark {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.vx = (Math.random() - 0.5) * 1.2;
      this.vy = (Math.random() - 0.5) * 1.2;
      this.radius = Math.random() * 1.8 + 0.8;
      this.life = 1;
      this.decay = Math.random() * 0.03 + 0.03;
      this.color = Math.random() > 0.25 ? "110, 231, 216" : "245, 190, 107";
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;
      this.vx *= 0.98;
      this.vy *= 0.98;
      this.life -= this.decay;
    }

    draw() {
      if (this.life <= 0) {
        return;
      }

      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${this.color}, ${this.life * 0.55})`;
      ctx.fill();
    }
  }

  function createParticles() {
    particles.length = 0;

    for (let i = 0; i < particleCount; i += 1) {
      particles.push(new Particle());
    }
  }

  function emitSparks(x, y, count, config) {
    if (sparks.length >= config.sparkLimit) {
      sparks.splice(0, sparks.length - config.sparkLimit + count);
    }

    for (let i = 0; i < count; i += 1) {
      sparks.push(new Spark(x, y));
    }
  }

  function drawConnections(config) {
    const total = particles.length;

    for (let i = 0; i < total; i += 1) {
      const particleA = particles[i];

      for (let j = i + 1; j < total; j += 1) {
        const particleB = particles[j];
        const distance = Math.hypot(particleA.x - particleB.x, particleA.y - particleB.y);

        if (distance < linkDistance) {
          const opacity = (1 - distance / linkDistance) * config.lineOpacity;
          ctx.beginPath();
          ctx.moveTo(particleA.x, particleA.y);
          ctx.lineTo(particleB.x, particleB.y);
          ctx.strokeStyle = `rgba(110, 231, 216, ${opacity})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      if (pointer.active) {
        const distance = Math.hypot(particleA.x - pointer.x, particleA.y - pointer.y);

        if (distance < config.pointerRadius) {
          const opacity = (1 - distance / config.pointerRadius) * 0.2;
          ctx.beginPath();
          ctx.moveTo(particleA.x, particleA.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.strokeStyle = `rgba(245, 190, 107, ${opacity})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }
  }

  function drawDataBars(timestamp) {
    if (!barsEnabled) {
      return;
    }

    const bars = 6;
    const startX = window.innerWidth - 200;
    const startY = 100;

    ctx.save();
    for (let i = 0; i < bars; i += 1) {
      const width = 56 + ((timestamp / 55 + i * 14) % 72);
      ctx.fillStyle = `rgba(245, 190, 107, ${0.08 + i * 0.012})`;
      ctx.fillRect(startX, startY + i * 20, width, 7);
    }
    ctx.restore();
  }

  function drawCircuitCorners() {
    if (!cornersEnabled) {
      return;
    }

    ctx.save();
    ctx.strokeStyle = "rgba(110, 231, 216, 0.16)";
    ctx.lineWidth = 1.2;

    const corners = [
      { x: 48, y: 68, flipX: 1, flipY: 1 },
      { x: window.innerWidth - 48, y: 68, flipX: -1, flipY: 1 },
      { x: 48, y: window.innerHeight - 68, flipX: 1, flipY: -1 },
      { x: window.innerWidth - 48, y: window.innerHeight - 68, flipX: -1, flipY: -1 },
    ];

    corners.forEach((corner) => {
      ctx.beginPath();
      ctx.moveTo(corner.x, corner.y);
      ctx.lineTo(corner.x + 56 * corner.flipX, corner.y);
      ctx.lineTo(corner.x + 56 * corner.flipX, corner.y + 16 * corner.flipY);
      ctx.lineTo(corner.x + 90 * corner.flipX, corner.y + 16 * corner.flipY);
      ctx.stroke();
    });

    ctx.restore();
  }

  function drawPointerAura(config) {
    if (!pointer.active || motionPreference.matches) {
      return;
    }

    const gradient = ctx.createRadialGradient(
      pointer.x,
      pointer.y,
      0,
      pointer.x,
      pointer.y,
      config.pointerRadius
    );

    gradient.addColorStop(0, "rgba(110, 231, 216, 0.16)");
    gradient.addColorStop(0.55, "rgba(110, 231, 216, 0.05)");
    gradient.addColorStop(1, "rgba(110, 231, 216, 0)");

    ctx.beginPath();
    ctx.fillStyle = gradient;
    ctx.arc(pointer.x, pointer.y, config.pointerRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  function updateSparks() {
    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      sparks[i].update();
      sparks[i].draw();

      if (sparks[i].life <= 0) {
        sparks.splice(i, 1);
      }
    }
  }

  function animate(timestamp) {
    if (!isRunning) {
      return;
    }

    if (lastFrameTime && timestamp - lastFrameTime < 1000 / 45) {
      animationFrameId = window.requestAnimationFrame(animate);
      return;
    }

    lastFrameTime = timestamp;
    const config = getAnimationConfig();

    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    drawPointerAura(config);
    drawCircuitCorners();
    drawDataBars(timestamp);
    drawConnections(config);

    particles.forEach((particle) => {
      particle.update(config);
      particle.draw();
    });

    updateSparks();
    animationFrameId = window.requestAnimationFrame(animate);
  }

  function startAnimation() {
    if (isRunning) {
      return;
    }

    isRunning = true;
    lastFrameTime = 0;
    animationFrameId = window.requestAnimationFrame(animate);
  }

  function stopAnimation() {
    isRunning = false;
    window.cancelAnimationFrame(animationFrameId);
  }

  function refreshScene() {
    resizeCanvas();
    createParticles();
    sparks.length = 0;
  }

  refreshScene();
  startAnimation();

  window.addEventListener("resize", () => {
    refreshScene();
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopAnimation();
    } else {
      refreshScene();
      startAnimation();
    }
  });

  if (typeof motionPreference.addEventListener === "function") {
    motionPreference.addEventListener("change", () => {
      refreshScene();
    });
  }

  window.addEventListener("pointermove", (event) => {
    const config = getAnimationConfig();
    pointer.x = clamp(event.clientX, 0, window.innerWidth);
    pointer.y = clamp(event.clientY, 0, window.innerHeight);
    pointer.active = true;

    const now = performance.now();
    if (!motionPreference.matches && now - pointer.lastEmit > 32) {
      emitSparks(pointer.x, pointer.y, config.sparkLimit > 24 ? 2 : 1, config);
      pointer.lastEmit = now;
    }
  }, { passive: true });

  window.addEventListener("pointerleave", () => {
    pointer.active = false;
  }, { passive: true });
}
