/* Core game controller & physics loop for Langit Al-Qamar */
(() => {
  const PHYSICS = {
    playerW: 30,
    playerH: 44,
    moveSpeed: 278,
    groundAccel: 2100,
    airAccel: 1450,
    groundFriction: 2200,
    airDrag: 420,
    gravity: 640,          // Dreamy low-gravity feel
    jumpVelocity: 392,     // Floaty generous jump (~120px apex, ~335px horizontal reach)
    flipKick: 115,         // Crisp initial push when flipping gravity
    maxFallSpeed: 465,
    coyoteTime: 0.13,
    jumpBuffer: 0.13,
    invulnDuration: 1.45,
    maxHearts: 3
  };

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  function formatTime(sec) {
    const total = Math.max(0, Math.floor(sec));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  class QamarGame {
    constructor() {
      this.canvas = document.getElementById("gameCanvas");
      this.renderer = new window.QamarRenderer(this.canvas);
      this.audio = window.QamarAudio;
      this.levels = window.QAMAR_LEVELS;

      this.mode = "menu"; // menu | playing | levelComplete | victory | gameOver
      this.selectedLevelIndex = 0;
      this.currentLevelIndex = 0;
      this.level = this.levels[0];

      this.time = 0;
      this.lastFrame = 0;
      this.levelTime = 0;
      this.hearts = PHYSICS.maxHearts;
      this.viewScale = 1;
      this.camera = { x: 0, y: 0 };
      this.shakeTimer = 0;
      this.shakePower = 0;

      // Cross-level totals for victory screen
      this.levelStats = this.levels.map(() => ({ orbs: 0, totalOrbs: 0, time: 0, hearts: PHYSICS.maxHearts }));

      // Input state
      this.keys = {
        left: false,
        right: false,
        jumpHeld: false
      };
      this.jumpBufferTimer = 0;
      this.flipBufferTimer = 0;

      // Entities
      this.player = this._createPlayer(this.level.spawn);
      this.orbs = [];
      this.shadows = [];
      this.checkpoints = [];
      this.particles = [];
      this.respawnPoint = { x: this.level.spawn.x, y: this.level.spawn.y, gravityDir: 1 };

      this._bindDOM();
      this._bindInputs();
      this._detectTouch();
      this._loadLevel(0, false);
      this._syncMuteUI();
      this._handleResize();

      window.addEventListener("resize", () => this._handleResize());
      this.lastFrame = performance.now();
      requestAnimationFrame((ts) => this._loop(ts));
    }

    _bindDOM() {
      this.ui = {
        hud: document.getElementById("hud"),
        menuCornerActions: document.getElementById("menuCornerActions"),
        bottomLegend: document.getElementById("bottomLegend"),
        touchControls: document.getElementById("touchControls"),

        heartsDisplay: document.getElementById("heartsDisplay"),
        orbCounter: document.getElementById("orbCounter"),
        gravityPill: document.querySelector(".hud-gravity"),
        gravityText: document.getElementById("gravityText"),
        levelBadge: document.getElementById("levelBadge"),

        btnMute: document.getElementById("btnMute"),
        btnMenuMute: document.getElementById("btnMenuMute"),
        iconSoundOn: document.getElementById("iconSoundOn"),
        iconSoundOff: document.getElementById("iconSoundOff"),
        iconMenuSoundOn: document.getElementById("iconMenuSoundOn"),
        iconMenuSoundOff: document.getElementById("iconMenuSoundOff"),
        btnRestart: document.getElementById("btnRestart"),

        titleOverlay: document.getElementById("titleOverlay"),
        levelCompleteOverlay: document.getElementById("levelCompleteOverlay"),
        victoryOverlay: document.getElementById("victoryOverlay"),
        gameOverOverlay: document.getElementById("gameOverOverlay"),

        levelChips: Array.from(document.querySelectorAll(".level-chip")),
        btnStart: document.getElementById("btnStart"),
        btnNextLevel: document.getElementById("btnNextLevel"),
        btnReplayLevel: document.getElementById("btnReplayLevel"),
        btnPlayAgain: document.getElementById("btnPlayAgain"),
        btnWinMenu: document.getElementById("btnWinMenu"),
        btnRetry: document.getElementById("btnRetry"),
        btnGoMenu: document.getElementById("btnGoMenu"),

        levelCompleteTitle: document.getElementById("levelCompleteTitle"),
        lcOrbs: document.getElementById("lcOrbs"),
        lcTime: document.getElementById("lcTime"),
        lcHearts: document.getElementById("lcHearts"),

        winOrbs: document.getElementById("winOrbs"),
        winTime: document.getElementById("winTime"),
        winScore: document.getElementById("winScore"),

        goLevel: document.getElementById("goLevel"),
        goOrbs: document.getElementById("goOrbs"),

        touchLeft: document.getElementById("touchLeft"),
        touchRight: document.getElementById("touchRight"),
        touchJump: document.getElementById("touchJump"),
        touchFlip: document.getElementById("touchFlip")
      };

      // Level selector chips
      this.ui.levelChips.forEach((chip) => {
        chip.addEventListener("click", () => {
          const idx = Number(chip.dataset.level) || 0;
          this.selectedLevelIndex = idx;
          this.ui.levelChips.forEach((c) => c.classList.toggle("active", c === chip));
          this._loadLevel(idx, false);
        });
      });

      this.ui.btnStart.addEventListener("click", () => {
        this.audio.unlock();
        this._startLevel(this.selectedLevelIndex);
      });

      this.ui.btnMute.addEventListener("click", () => this._toggleMute());
      this.ui.btnMenuMute.addEventListener("click", () => this._toggleMute());

      this.ui.btnRestart.addEventListener("click", () => {
        this.audio.unlock();
        this._startLevel(this.currentLevelIndex);
      });

      this.ui.btnNextLevel.addEventListener("click", () => {
        this.audio.unlock();
        if (this.currentLevelIndex + 1 < this.levels.length) {
          this._startLevel(this.currentLevelIndex + 1);
        } else {
          this._showVictory();
        }
      });

      this.ui.btnReplayLevel.addEventListener("click", () => {
        this.audio.unlock();
        this._startLevel(this.currentLevelIndex);
      });

      this.ui.btnPlayAgain.addEventListener("click", () => {
        this.audio.unlock();
        this.levelStats = this.levels.map(() => ({ orbs: 0, totalOrbs: 0, time: 0, hearts: PHYSICS.maxHearts }));
        this.selectedLevelIndex = 0;
        this._startLevel(0);
      });

      this.ui.btnWinMenu.addEventListener("click", () => this._showMenu());
      this.ui.btnGoMenu.addEventListener("click", () => this._showMenu());

      this.ui.btnRetry.addEventListener("click", () => {
        this.audio.unlock();
        this._startLevel(this.currentLevelIndex);
      });
    }

    _bindInputs() {
      const onKeyDown = (e) => {
        const code = e.code;

        if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) {
          e.preventDefault();
        }

        if (code === "KeyM" && !e.repeat) {
          this._toggleMute();
          return;
        }

        if (code === "KeyR" && !e.repeat && (this.mode === "playing" || this.mode === "gameOver")) {
          this.audio.unlock();
          this._startLevel(this.currentLevelIndex);
          return;
        }

        if (this.mode === "menu" && (code === "Enter" || code === "Space") && !e.repeat) {
          this.audio.unlock();
          this._startLevel(this.selectedLevelIndex);
          return;
        }

        if (this.mode === "levelComplete" && code === "Enter" && !e.repeat) {
          if (this.currentLevelIndex + 1 < this.levels.length) {
            this._startLevel(this.currentLevelIndex + 1);
          }
          return;
        }

        if (this.mode === "gameOver" && (code === "Enter" || code === "Space") && !e.repeat) {
          this._startLevel(this.currentLevelIndex);
          return;
        }

        if (code === "KeyA" || code === "ArrowLeft") this.keys.left = true;
        if (code === "KeyD" || code === "ArrowRight") this.keys.right = true;

        if ((code === "Space" || code === "KeyW" || code === "ArrowUp") && !e.repeat) {
          this.audio.unlock();
          this.keys.jumpHeld = true;
          this.jumpBufferTimer = PHYSICS.jumpBuffer;
        }

        if ((code === "KeyF" || code === "ShiftLeft" || code === "ShiftRight" || code === "KeyE") && !e.repeat) {
          this.audio.unlock();
          this.flipBufferTimer = PHYSICS.jumpBuffer;
        }
      };

      const onKeyUp = (e) => {
        const code = e.code;
        if (code === "KeyA" || code === "ArrowLeft") this.keys.left = false;
        if (code === "KeyD" || code === "ArrowRight") this.keys.right = false;
        if (code === "Space" || code === "KeyW" || code === "ArrowUp") this.keys.jumpHeld = false;
      };

      window.addEventListener("keydown", onKeyDown, { passive: false });
      window.addEventListener("keyup", onKeyUp);
      window.addEventListener("blur", () => {
        this.keys.left = false;
        this.keys.right = false;
        this.keys.jumpHeld = false;
      });

      // Touch controls helper
      const bindHold = (el, onDown, onUp) => {
        if (!el) return;
        const start = (ev) => {
          ev.preventDefault();
          this.audio.unlock();
          el.classList.add("pressed");
          onDown();
        };
        const end = (ev) => {
          ev.preventDefault();
          el.classList.remove("pressed");
          if (onUp) onUp();
        };
        el.addEventListener("pointerdown", start);
        el.addEventListener("pointerup", end);
        el.addEventListener("pointercancel", end);
        el.addEventListener("pointerleave", end);
      };

      bindHold(this.ui.touchLeft, () => { this.keys.left = true; }, () => { this.keys.left = false; });
      bindHold(this.ui.touchRight, () => { this.keys.right = true; }, () => { this.keys.right = false; });
      bindHold(this.ui.touchJump, () => {
        this.keys.jumpHeld = true;
        this.jumpBufferTimer = PHYSICS.jumpBuffer;
      }, () => {
        this.keys.jumpHeld = false;
      });
      bindHold(this.ui.touchFlip, () => {
        this.flipBufferTimer = PHYSICS.jumpBuffer;
      }, null);
    }

    _detectTouch() {
      this.isTouchDevice =
        window.matchMedia("(pointer: coarse)").matches ||
        "ontouchstart" in window ||
        navigator.maxTouchPoints > 0;
    }

    _handleResize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      this.renderer.resize(rect.width, rect.height);
      const scaleH = rect.height / 700;
      const scaleW = rect.width / 560;
      this.viewScale = clamp(Math.min(scaleH, Math.max(scaleW, 0.72)), 0.62, 1.38);
      this._snapCamera();
    }

    _toggleMute() {
      this.audio.toggleMute();
      this._syncMuteUI();
    }

    _syncMuteUI() {
      const muted = this.audio.muted;
      this.ui.iconSoundOn.classList.toggle("hidden", muted);
      this.ui.iconSoundOff.classList.toggle("hidden", !muted);
      this.ui.iconMenuSoundOn.classList.toggle("hidden", muted);
      this.ui.iconMenuSoundOff.classList.toggle("hidden", !muted);
      this.ui.btnMute.classList.toggle("muted", muted);
      this.ui.btnMenuMute.classList.toggle("muted", muted);
    }

    _createPlayer(spawn) {
      return {
        x: spawn.x,
        y: spawn.y,
        w: PHYSICS.playerW,
        h: PHYSICS.playerH,
        vx: 0,
        vy: 0,
        facing: 1,
        gravityDir: 1,       // 1 = normal down, -1 = inverted up
        visualFlip: 1,       // smoothly animated toward gravityDir
        grounded: false,
        coyoteTimer: 0,
        flipCharges: 1,
        invulnTimer: 0,
        runCycle: 0,
        squashX: 1,
        squashY: 1,
        trail: []
      };
    }

    _loadLevel(index, resetHearts = true) {
      this.currentLevelIndex = clamp(index, 0, this.levels.length - 1);
      this.level = this.levels[this.currentLevelIndex];
      this.levelTime = 0;
      if (resetHearts) this.hearts = PHYSICS.maxHearts;

      this.player = this._createPlayer(this.level.spawn);
      this.respawnPoint = { x: this.level.spawn.x, y: this.level.spawn.y, gravityDir: 1 };

      this.orbs = this.level.orbs.map((o, i) => ({
        x: o.x,
        y: o.y,
        phase: i * 0.72,
        collected: false
      }));

      this.shadows = this.level.shadows.map((s) => ({
        ...s,
        originX: s.x,
        originY: s.y,
        trail: []
      }));

      this.checkpoints = (this.level.checkpoints || []).map((c) => ({
        x: c.x,
        y: c.y,
        activated: false
      }));

      this.particles = [];
      this.jumpBufferTimer = 0;
      this.flipBufferTimer = 0;
      this.keys.left = false;
      this.keys.right = false;
      this.keys.jumpHeld = false;

      this._snapCamera();
      this._updateHUD();
    }

    _startLevel(index) {
      this._loadLevel(index, true);
      this.mode = "playing";
      this._setOverlays({
        title: false,
        levelComplete: false,
        victory: false,
        gameOver: false
      });
      this.ui.hud.classList.remove("hidden");
      this.ui.menuCornerActions.classList.add("hidden");
      this.ui.bottomLegend.classList.toggle("hidden", this.isTouchDevice);
      this.ui.touchControls.classList.toggle("hidden", !this.isTouchDevice);
      this.canvas.focus();
    }

    _showMenu() {
      this.mode = "menu";
      this.ui.levelChips.forEach((c) => {
        c.classList.toggle("active", Number(c.dataset.level) === this.selectedLevelIndex);
      });
      this._loadLevel(this.selectedLevelIndex, true);
      this._setOverlays({
        title: true,
        levelComplete: false,
        victory: false,
        gameOver: false
      });
      this.ui.hud.classList.add("hidden");
      this.ui.menuCornerActions.classList.remove("hidden");
      this.ui.bottomLegend.classList.add("hidden");
      this.ui.touchControls.classList.add("hidden");
    }

    _showLevelComplete() {
      const collected = this.orbs.filter((o) => o.collected).length;
      this.levelStats[this.currentLevelIndex] = {
        orbs: collected,
        totalOrbs: this.orbs.length,
        time: this.levelTime,
        hearts: this.hearts
      };

      if (this.currentLevelIndex + 1 >= this.levels.length) {
        this.audio.playVictory();
        this._spawnCelebration(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2);
        this._showVictory();
        return;
      }

      this.audio.playLevelComplete();
      this._spawnCelebration(this.level.gate.x, this.level.gate.y - 60);
      this.mode = "levelComplete";

      this.ui.levelCompleteTitle.textContent = `${this.level.name} Selesai`;
      this.ui.lcOrbs.textContent = `${collected} / ${this.orbs.length}`;
      this.ui.lcTime.textContent = formatTime(this.levelTime);
      this.ui.lcHearts.textContent = String(this.hearts);

      this._setOverlays({
        title: false,
        levelComplete: true,
        victory: false,
        gameOver: false
      });
      this.ui.touchControls.classList.add("hidden");
      this.ui.bottomLegend.classList.add("hidden");
    }

    _showVictory() {
      this.mode = "victory";
      let totalOrbs = 0;
      let possibleOrbs = 0;
      let totalTime = 0;
      let totalHearts = 0;

      this.levels.forEach((lvl, i) => {
        possibleOrbs += lvl.orbs.length;
        totalOrbs += this.levelStats[i].orbs;
        totalTime += this.levelStats[i].time;
        totalHearts += this.levelStats[i].hearts;
      });

      const speedBonus = Math.max(0, Math.round(1200 - totalTime * 8));
      const score = totalOrbs * 150 + totalHearts * 250 + speedBonus;

      this.ui.winOrbs.textContent = `${totalOrbs} / ${possibleOrbs}`;
      this.ui.winTime.textContent = formatTime(totalTime);
      this.ui.winScore.textContent = score.toLocaleString("id-ID");

      this._setOverlays({
        title: false,
        levelComplete: false,
        victory: true,
        gameOver: false
      });
      this.ui.hud.classList.add("hidden");
      this.ui.menuCornerActions.classList.remove("hidden");
      this.ui.touchControls.classList.add("hidden");
      this.ui.bottomLegend.classList.add("hidden");
    }

    _showGameOver() {
      this.mode = "gameOver";
      const collected = this.orbs.filter((o) => o.collected).length;
      this.ui.goLevel.textContent = `${this.level.id} · ${this.level.name}`;
      this.ui.goOrbs.textContent = `${collected} / ${this.orbs.length}`;

      this._setOverlays({
        title: false,
        levelComplete: false,
        victory: false,
        gameOver: true
      });
      this.ui.touchControls.classList.add("hidden");
      this.ui.bottomLegend.classList.add("hidden");
    }

    _setOverlays({ title, levelComplete, victory, gameOver }) {
      this.ui.titleOverlay.classList.toggle("visible", title);
      this.ui.levelCompleteOverlay.classList.toggle("visible", levelComplete);
      this.ui.victoryOverlay.classList.toggle("visible", victory);
      this.ui.gameOverOverlay.classList.toggle("visible", gameOver);
    }

    _updateHUD() {
      const collected = this.orbs.filter((o) => o.collected).length;
      this.ui.orbCounter.textContent = `${collected} / ${this.orbs.length}`;
      this.ui.levelBadge.textContent = `Level ${this.level.id} · ${this.level.name}`;

      // Hearts rendered as crisp golden geometric diamonds
      let heartsHTML = "";
      for (let i = 0; i < PHYSICS.maxHearts; i++) {
        const lost = i >= this.hearts;
        heartsHTML += `<svg class="heart-dot ${lost ? "lost" : ""}" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 21s-7.4-4.7-9.6-9.1C.8 8.7 2.8 5 6.4 5c2.1 0 3.7 1.1 4.6 2.5h2C13.9 6.1 15.5 5 17.6 5c3.6 0 5.6 3.7 4 6.9C19.4 16.3 12 21 12 21z" fill="${lost ? "#8c93aa" : "#f2a09a"}" />
        </svg>`;
      }
      this.ui.heartsDisplay.innerHTML = heartsHTML;

      const inverted = this.player.gravityDir < 0;
      this.ui.gravityPill.classList.toggle("inverted", inverted);
      this.ui.gravityPill.classList.toggle("spent", this.player.flipCharges <= 0);
      this.ui.gravityText.textContent = inverted ? "Gravitasi ↑" : "Gravitasi ↓";
    }

    _snapCamera() {
      const worldViewW = this.renderer.width / this.viewScale;
      const worldViewH = this.renderer.height / this.viewScale;
      const targetX = this.player.x + this.player.w / 2 - worldViewW * 0.38;
      const targetY = this.level.worldBottom * 0.52 - worldViewH * 0.5;
      this.camera.x = clamp(targetX, 0, Math.max(0, this.level.width - worldViewW));
      this.camera.y = clamp(targetY, -10, Math.max(0, this.level.worldBottom - worldViewH + 30));
    }

    _loop(timestamp) {
      const rawDt = (timestamp - this.lastFrame) / 1000;
      this.lastFrame = timestamp;
      const dt = Math.min(rawDt, 0.05);
      this.time += dt;

      this._update(dt);
      this._render();

      requestAnimationFrame((ts) => this._loop(ts));
    }

    _update(dt) {
      // Animate shadows & particles in all visible states so the world feels alive
      this._updateShadows(dt);
      this._updateParticles(dt);

      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      }

      if (this.mode !== "playing") {
        // Gentle idle camera drift on menu screen
        if (this.mode === "menu") {
          const worldViewW = this.renderer.width / this.viewScale;
          const maxPan = Math.max(0, this.level.width - worldViewW);
          const panTarget = Math.min(maxPan, Math.max(0, (Math.sin(this.time * 0.14) * 0.5 + 0.5) * Math.min(480, maxPan)));
          this.camera.x = lerp(this.camera.x, panTarget, dt * 1.4);
          this._updateTrail(dt);
        }
        return;
      }

      this.levelTime += dt;
      this._updatePlayer(dt);
      this._updateTrail(dt);
      this._checkInteractions();
      this._updateCamera(dt);
      this._updateHUD();
    }

    _updatePlayer(dt) {
      const p = this.player;

      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      if (this.flipBufferTimer > 0) this.flipBufferTimer = Math.max(0, this.flipBufferTimer - dt);

      if (p.grounded) {
        p.coyoteTimer = PHYSICS.coyoteTime;
      } else {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      }

      // Horizontal movement
      const inputDir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
      const accel = p.grounded ? PHYSICS.groundAccel : PHYSICS.airAccel;
      const decel = p.grounded ? PHYSICS.groundFriction : PHYSICS.airDrag;

      if (inputDir !== 0) {
        p.vx += inputDir * accel * dt;
        p.vx = clamp(p.vx, -PHYSICS.moveSpeed, PHYSICS.moveSpeed);
        p.facing = inputDir;
        if (p.grounded) {
          p.runCycle += dt * Math.abs(p.vx) * 0.048;
        }
      } else {
        if (Math.abs(p.vx) <= decel * dt) {
          p.vx = 0;
        } else {
          p.vx -= Math.sign(p.vx) * decel * dt;
        }
      }

      // Dedicated Gravity Flip key (F / Shift / E / touch flip)
      if (this.flipBufferTimer > 0 && p.flipCharges > 0) {
        this._performGravityFlip();
        this.flipBufferTimer = 0;
      }

      // Unified Spasi / W / Up mechanic:
      // 1) Grounded (or within coyote time) => low-gravity floaty jump
      // 2) Airborne with flip charge => flip gravity!
      if (this.jumpBufferTimer > 0) {
        if (p.coyoteTimer > 0) {
          p.vy = -PHYSICS.jumpVelocity * p.gravityDir;
          p.grounded = false;
          p.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          p.squashX = 0.84;
          p.squashY = 1.2;
          this.audio.playJump(p.gravityDir);
          this._spawnJumpDust(p.x + p.w / 2, p.gravityDir > 0 ? p.y + p.h : p.y, p.gravityDir);
        } else if (p.flipCharges > 0) {
          this._performGravityFlip();
          this.jumpBufferTimer = 0;
        }
      }

      // Low-gravity vertical acceleration
      p.vy += PHYSICS.gravity * p.gravityDir * dt;
      // Extra gentle float when near apex and holding jump
      if (this.keys.jumpHeld && Math.sign(p.vy) === -p.gravityDir && Math.abs(p.vy) < 120) {
        p.vy -= PHYSICS.gravity * 0.24 * p.gravityDir * dt;
      }
      p.vy = clamp(p.vy, -PHYSICS.maxFallSpeed, PHYSICS.maxFallSpeed);

      // Axis-separated movement & collision
      const wasGrounded = p.grounded;
      p.grounded = false;

      // X axis
      p.x += p.vx * dt;
      p.x = clamp(p.x, 12, this.level.width - p.w - 12);
      for (const plat of this.level.platforms) {
        if (this._rectsOverlap(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.w, plat.h)) {
          if (p.vx > 0) {
            p.x = plat.x - p.w;
          } else if (p.vx < 0) {
            p.x = plat.x + plat.w;
          }
          p.vx = 0;
        }
      }

      // Y axis
      p.y += p.vy * dt;
      for (const plat of this.level.platforms) {
        if (this._rectsOverlap(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.w, plat.h)) {
          if (p.vy > 0) {
            p.y = plat.y - p.h;
            if (p.gravityDir > 0) {
              p.grounded = true;
              p.flipCharges = 1;
            }
          } else if (p.vy < 0) {
            p.y = plat.y + plat.h;
            if (p.gravityDir < 0) {
              p.grounded = true;
              p.flipCharges = 1;
            }
          }
          p.vy = 0;
        }
      }

      if (p.grounded && !wasGrounded) {
        p.squashX = 1.22;
        p.squashY = 0.8;
        this.audio.playLand();
        this._spawnJumpDust(p.x + p.w / 2, p.gravityDir > 0 ? p.y + p.h : p.y, p.gravityDir);
      }

      // Smoothly interpolate visual flip & squash/stretch back to neutral
      p.visualFlip = lerp(p.visualFlip, p.gravityDir, Math.min(1, dt * 15));
      p.squashX = lerp(p.squashX, 1, Math.min(1, dt * 12));
      p.squashY = lerp(p.squashY, 1, Math.min(1, dt * 12));

      // Out-of-bounds sky/chasm check
      if (p.y > this.level.worldBottom + 55 || p.y + p.h < this.level.worldTop - 135) {
        this._damagePlayer(true);
      }
    }

    _performGravityFlip() {
      const p = this.player;
      p.gravityDir *= -1;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.flipCharges = Math.max(0, p.flipCharges - 1);
      p.vy = PHYSICS.flipKick * p.gravityDir;
      p.squashX = 0.82;
      p.squashY = 1.24;

      this.audio.playGravityFlip(p.gravityDir);
      this._triggerShake(0.11, 3.2);
      this._spawnFlipBurst(p.x + p.w / 2, p.y + p.h / 2, p.gravityDir);
    }

    _updateTrail(dt) {
      const p = this.player;
      const anchorX = p.x + p.w / 2 - p.facing * 6;
      const anchorY = p.y + p.h * 0.42;

      p.trail.push({ x: anchorX, y: anchorY });
      if (p.trail.length > 10) {
        p.trail.shift();
      }
      // Subtle wind drift on scarf trail
      for (const pt of p.trail) {
        pt.x -= p.facing * 18 * dt;
        pt.y += Math.sin(this.time * 5 + pt.x * 0.05) * 14 * dt;
      }
    }

    _updateShadows(dt) {
      for (const s of this.shadows) {
        const ang = this.time * s.speed + s.phase;
        if (s.type === "horizontal") {
          s.x = s.originX + Math.sin(ang) * s.range;
          s.y = s.originY;
        } else if (s.type === "vertical") {
          s.x = s.originX;
          s.y = s.originY + Math.sin(ang) * s.range;
        } else if (s.type === "orbit") {
          s.x = s.originX + Math.cos(ang) * s.rangeX;
          s.y = s.originY + Math.sin(ang) * s.rangeY;
        }

        if (!s.trail) s.trail = [];
        if (Math.random() < dt * 28) {
          s.trail.push({ x: s.x, y: s.y });
          if (s.trail.length > 7) s.trail.shift();
        }
      }
    }

    _checkInteractions() {
      const p = this.player;
      const pcx = p.x + p.w / 2;
      const pcy = p.y + p.h / 2;

      // Collect Light Orbs (Bola Cahaya)
      for (const orb of this.orbs) {
        if (orb.collected) continue;
        const bobY = orb.y + Math.sin(this.time * 3.1 + orb.phase) * 6;
        if (Math.hypot(pcx - orb.x, pcy - bobY) < 28) {
          orb.collected = true;
          p.flipCharges = 1; // Collecting an orb refreshes gravity flip!
          this.audio.playOrb();
          this._spawnOrbBurst(orb.x, bobY);
        }
      }

      // Checkpoints
      for (const cp of this.checkpoints) {
        if (cp.activated) continue;
        if (Math.abs(pcx - cp.x) < 34 && Math.abs(pcy - (cp.y - 36)) < 54) {
          cp.activated = true;
          this.respawnPoint = {
            x: cp.x - p.w / 2,
            y: cp.y - p.h - 2,
            gravityDir: 1
          };
          this.audio.playCheckpoint();
          this._spawnCheckpointBurst(cp.x, cp.y - 62);
        }
      }

      // Moving shadow hazard collision (forgiving inner radius)
      if (p.invulnTimer <= 0) {
        for (const s of this.shadows) {
          const hitDist = s.radius * 0.85 + 11;
          if (Math.hypot(pcx - s.x, pcy - s.y) < hitDist) {
            this._damagePlayer(false);
            break;
          }
        }
      }

      // Goal: Gerbang Qamar
      const gx = this.level.gate.x;
      const gy = this.level.gate.y;
      if (Math.abs(pcx - gx) < 38 && Math.abs(pcy - (gy - 60)) < 68) {
        this._showLevelComplete();
      }
    }

    _damagePlayer(fellOut) {
      if (this.mode !== "playing") return;

      this.hearts = Math.max(0, this.hearts - 1);
      this.audio.playHurt();
      this._triggerShake(0.28, 7.5);
      this._spawnShadowHit(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2);

      if (this.hearts <= 0) {
        this._showGameOver();
        return;
      }

      // Respawn gently at last checkpoint (or level spawn)
      const p = this.player;
      p.x = this.respawnPoint.x;
      p.y = this.respawnPoint.y;
      p.vx = 0;
      p.vy = 0;
      p.gravityDir = this.respawnPoint.gravityDir || 1;
      p.visualFlip = p.gravityDir;
      p.flipCharges = 1;
      p.grounded = false;
      p.invulnTimer = PHYSICS.invulnDuration;
      p.trail = [];

      if (fellOut) {
        this._snapCamera();
      }
    }

    _updateCamera(dt) {
      const worldViewW = this.renderer.width / this.viewScale;
      const worldViewH = this.renderer.height / this.viewScale;

      const lookAhead = this.player.facing * 68;
      const desiredX = this.player.x + this.player.w / 2 + lookAhead - worldViewW * 0.42;
      const clampedX = clamp(desiredX, 0, Math.max(0, this.level.width - worldViewW));

      // Keep vertical framing calm and stable so both floor & ceiling arches stay comfortably visible!
      const centerWorldY = (this.level.worldTop + this.level.worldBottom) * 0.5 + 14;
      const desiredY = centerWorldY - worldViewH * 0.5;
      const clampedY = clamp(desiredY, -12, Math.max(0, this.level.worldBottom - worldViewH + 34));

      this.camera.x = lerp(this.camera.x, clampedX, Math.min(1, dt * 4.8));
      this.camera.y = lerp(this.camera.y, clampedY, Math.min(1, dt * 4.2));
    }

    _triggerShake(duration, power) {
      this.shakeTimer = Math.max(this.shakeTimer, duration);
      this.shakePower = Math.max(this.shakePower, power);
    }

    _updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += (pt.gravity || 0) * dt;
      }
    }

    _spawnJumpDust(x, y, gravityDir) {
      for (let i = 0; i < 8; i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 20,
          y,
          vx: (Math.random() - 0.5) * 85,
          vy: -gravityDir * (18 + Math.random() * 48),
          size: 3 + Math.random() * 3.5,
          life: 0.36 + Math.random() * 0.2,
          maxLife: 0.56,
          alpha: 0.72,
          color: gravityDir < 0 ? "#9ff4ef" : "#f5d79b",
          shape: "circle"
        });
      }
    }

    _spawnFlipBurst(x, y, newDir) {
      this.particles.push({
        x, y, vx: 0, vy: 0,
        size: 34, life: 0.42, maxLife: 0.42, alpha: 0.85,
        color: newDir < 0 ? "#7ee3de" : "#f7d48c",
        shape: "ring"
      });
      for (let i = 0; i < 14; i++) {
        const a = (Math.PI * 2 * i) / 14;
        const sp = 55 + Math.random() * 75;
        this.particles.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          size: 4 + Math.random() * 3,
          life: 0.48 + Math.random() * 0.2,
          maxLife: 0.68,
          alpha: 0.9,
          color: newDir < 0 ? "#b8fff9" : "#ffe8b0",
          shape: i % 3 === 0 ? "star" : "circle"
        });
      }
    }

    _spawnOrbBurst(x, y) {
      this.particles.push({
        x, y, vx: 0, vy: 0,
        size: 28, life: 0.38, maxLife: 0.38, alpha: 0.85,
        color: "#ffe6a6",
        shape: "ring"
      });
      for (let i = 0; i < 14; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 45 + Math.random() * 95;
        this.particles.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 20,
          size: 4.5 + Math.random() * 3.5,
          life: 0.55 + Math.random() * 0.25,
          maxLife: 0.8,
          alpha: 0.95,
          color: i % 2 === 0 ? "#fff5cf" : "#f4c76f",
          shape: i % 2 === 0 ? "star" : "circle"
        });
      }
    }

    _spawnCheckpointBurst(x, y) {
      this.particles.push({
        x, y, vx: 0, vy: 0,
        size: 44, life: 0.62, maxLife: 0.62, alpha: 0.85,
        color: "#85ece5",
        shape: "ring"
      });
      for (let i = 0; i < 20; i++) {
        const a = -Math.PI * Math.random();
        const sp = 40 + Math.random() * 120;
        this.particles.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 35,
          gravity: 80,
          size: 4.5 + Math.random() * 4,
          life: 0.75 + Math.random() * 0.3,
          maxLife: 1.05,
          alpha: 0.95,
          color: i % 3 === 0 ? "#8cf2ec" : "#ffe7a3",
          shape: "star"
        });
      }
    }

    _spawnShadowHit(x, y) {
      for (let i = 0; i < 16; i++) {
        const a = (Math.PI * 2 * i) / 16;
        const sp = 60 + Math.random() * 100;
        this.particles.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          size: 4.5 + Math.random() * 4,
          life: 0.5 + Math.random() * 0.25,
          maxLife: 0.75,
          alpha: 0.92,
          color: i % 2 === 0 ? "#e07b9a" : "#441d58",
          shape: "circle"
        });
      }
    }

    _spawnCelebration(x, y) {
      for (let i = 0; i < 38; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 60 + Math.random() * 190;
        this.particles.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 60,
          gravity: 110,
          size: 5 + Math.random() * 5,
          life: 0.95 + Math.random() * 0.55,
          maxLife: 1.5,
          alpha: 1,
          color: i % 3 === 0 ? "#8ef2ec" : i % 3 === 1 ? "#fff2c6" : "#f0bc68",
          shape: i % 2 === 0 ? "star" : "circle"
        });
      }
    }

    _rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
      return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
    }

    _render() {
      let shakeX = 0;
      let shakeY = 0;
      if (this.shakeTimer > 0) {
        shakeX = (Math.random() - 0.5) * 2 * this.shakePower * (this.shakeTimer / 0.25);
        shakeY = (Math.random() - 0.5) * 2 * this.shakePower * (this.shakeTimer / 0.25);
      }

      this.renderer.render({
        level: this.level,
        camera: this.camera,
        viewScale: this.viewScale,
        player: this.player,
        orbs: this.orbs,
        shadows: this.shadows,
        checkpoints: this.checkpoints,
        particles: this.particles,
        time: this.time,
        shakeX,
        shakeY,
        showHints: this.mode === "playing"
      });
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    window.langitAlQamar = new QamarGame();
  });
})();
