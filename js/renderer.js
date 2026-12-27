/* HTML5 Canvas 2D renderer for Langit Al-Qamar
   Warm Islamic geometric dusk aesthetic: turquoise zellige tiles, crescent lanterns,
   golden dust motes, layered parallax arches/domes/minarets, tasteful stylized musafir. */
(() => {
  const SKY_PRESETS = {
    dusk: ["#141b3d", "#2c2856", "#6c3f63", "#c46d5f", "#f2b06d"],
    amber: ["#191b3a", "#3a2952", "#87435b", "#cf7b58", "#f7c980"],
    twilight: ["#0e1635", "#1e2755", "#4c366b", "#9d576e", "#eaa873"]
  };

  class QamarRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = 1280;
      this.height = 720;
      this.dpr = 1;

      this.tilePatternCanvas = this._createTilePattern();
      this.moonCanvas = this._createCrescentMoon(156);
      this.stars = this._createStars(96);
      this.motes = this._createAmbientMotes(54);
      this.bgDomes = this._createParallaxSkyline();
    }

    resize(cssWidth, cssHeight) {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, cssWidth);
      this.height = Math.max(320, cssHeight);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    _createTilePattern() {
      const c = document.createElement("canvas");
      c.width = 48;
      c.height = 48;
      const g = c.getContext("2d");

      // Deep turquoise glaze base
      g.fillStyle = "#16676b";
      g.fillRect(0, 0, 48, 48);

      // Subtle diamond lattice
      g.strokeStyle = "rgba(126, 227, 222, 0.24)";
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(24, 0);
      g.lineTo(48, 24);
      g.lineTo(24, 48);
      g.lineTo(0, 24);
      g.closePath();
      g.stroke();

      // Inner zellige 8-pointed star (Khatam motif)
      g.save();
      g.translate(24, 24);
      g.fillStyle = "#229194";
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? 11 : 6.5;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fill();

      g.strokeStyle = "rgba(245, 209, 138, 0.32)";
      g.lineWidth = 0.9;
      g.strokeRect(-7, -7, 14, 14);
      g.rotate(Math.PI / 4);
      g.strokeRect(-7, -7, 14, 14);

      g.fillStyle = "rgba(255, 232, 184, 0.42)";
      g.beginPath();
      g.arc(0, 0, 2.2, 0, Math.PI * 2);
      g.fill();
      g.restore();

      return c;
    }

    _createCrescentMoon(size) {
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      const g = c.getContext("2d");

      const cx = size * 0.5;
      const cy = size * 0.5;
      const r = size * 0.33;

      const grad = g.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
      grad.addColorStop(0, "#fff8e1");
      grad.addColorStop(0.55, "#f8dfa0");
      grad.addColorStop(1, "#e2b262");

      g.fillStyle = grad;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fill();

      // Carve crisp transparent crescent
      g.globalCompositeOperation = "destination-out";
      g.beginPath();
      g.arc(cx + r * 0.44, cy - r * 0.22, r * 0.86, 0, Math.PI * 2);
      g.fill();
      g.globalCompositeOperation = "source-over";

      return c;
    }

    _createStars(count) {
      const list = [];
      for (let i = 0; i < count; i++) {
        list.push({
          x: Math.random(),
          y: Math.random() * 0.62,
          size: 0.9 + Math.random() * 2.1,
          phase: Math.random() * Math.PI * 2,
          speed: 0.8 + Math.random() * 1.9,
          isDiamond: i % 9 === 0
        });
      }
      return list;
    }

    _createAmbientMotes(count) {
      const list = [];
      for (let i = 0; i < count; i++) {
        list.push({
          x: Math.random(),
          y: Math.random(),
          r: 1.1 + Math.random() * 2.3,
          vx: (Math.random() - 0.5) * 0.008,
          vy: -0.006 - Math.random() * 0.012,
          alpha: 0.2 + Math.random() * 0.48,
          phase: Math.random() * Math.PI * 2
        });
      }
      return list;
    }

    _createParallaxSkyline() {
      // Deterministic silhouettes of domes, slender minarets, and courtyard arches
      return [
        { x: 0.06, type: "dome", w: 120, h: 125 },
        { x: 0.14, type: "minaret", w: 22, h: 215 },
        { x: 0.22, type: "archWall", w: 160, h: 98 },
        { x: 0.37, type: "dome", w: 145, h: 145 },
        { x: 0.47, type: "minaret", w: 26, h: 240 },
        { x: 0.56, type: "dome", w: 96, h: 108 },
        { x: 0.66, type: "archWall", w: 190, h: 106 },
        { x: 0.80, type: "minaret", w: 22, h: 220 },
        { x: 0.87, type: "dome", w: 132, h: 132 },
        { x: 0.96, type: "minaret", w: 20, h: 190 }
      ];
    }

    render(state) {
      const ctx = this.ctx;
      const { width: w, height: h } = this;
      const { level, camera, player, orbs, shadows, checkpoints, particles, time, shakeX, shakeY, showHints } = state;

      // 1. Warm dusk sky backdrop
      this._drawSky(ctx, w, h, level.skyPreset, time);

      // 2. Luminous Al-Qamar crescent moon
      this._drawMoon(ctx, w, h, camera.x, time);

      // 3. Soft geometric starfield
      this._drawStars(ctx, w, h, camera.x, time);

      // 4. Layered distant dunes & Islamic architectural silhouettes
      this._drawParallaxLayers(ctx, w, h, camera.x, time);

      // 5. Drifting soft golden dust motes (background layer)
      this._drawAmbientMotes(ctx, w, h, time, 0.55);

      // 6. World space transformation (scaled nicely to viewport height so 3 levels always frame cleanly)
      const viewScale = state.viewScale;
      ctx.save();
      ctx.translate(shakeX, shakeY);
      ctx.scale(viewScale, viewScale);
      ctx.translate(-camera.x, -camera.y);

      // World boundary twilight mist hint (top & bottom)
      this._drawWorldMist(ctx, level, camera, time);

      // Gravity flip shimmer zones (clear visual telegraph for flip corridors)
      if (level.gravityZones) {
        for (const z of level.gravityZones) {
          this._drawGravityZone(ctx, z, time);
        }
      }

      // Floating geometric ruin platforms
      for (const p of level.platforms) {
        this._drawPlatform(ctx, p, time);
      }

      // Decorative courtyard & hanging crescent lanterns
      if (level.lanterns) {
        for (const l of level.lanterns) {
          this._drawLantern(ctx, l, time);
        }
      }

      // Checkpoints
      for (const cp of checkpoints) {
        this._drawCheckpoint(ctx, cp, time);
      }

      // Goal: Gerbang Qamar
      this._drawGate(ctx, level.gate, time, player);

      // Floating canvas hints (Level 1 & 2 gentle tutorial glyphs)
      if (showHints && level.hints) {
        for (const hint of level.hints) {
          this._drawHint(ctx, hint, player, time);
        }
      }

      // Light orbs (Bola Cahaya)
      for (const orb of orbs) {
        if (!orb.collected) {
          this._drawOrb(ctx, orb, time);
        }
      }

      // Moving shadow obstacles (patrol path + eclipse core)
      for (const s of shadows) {
        this._drawShadow(ctx, s, time);
      }

      // Musafir (player)
      this._drawPlayer(ctx, player, time);

      // Active gameplay particles
      this._drawParticles(ctx, particles);

      ctx.restore();

      // 7. Foreground golden motes & soft warm vignette
      this._drawAmbientMotes(ctx, w, h, time + 10, 0.32);
      this._drawVignette(ctx, w, h);
    }

    _drawSky(ctx, w, h, preset, time) {
      const stops = SKY_PRESETS[preset] || SKY_PRESETS.dusk;
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0.0, stops[0]);
      grad.addColorStop(0.28, stops[1]);
      grad.addColorStop(0.56, stops[2]);
      grad.addColorStop(0.80, stops[3]);
      grad.addColorStop(1.0, stops[4]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Soft horizon solar glow
      const glowY = h * 0.88 + Math.sin(time * 0.3) * 6;
      const glow = ctx.createRadialGradient(w * 0.52, glowY, 10, w * 0.52, glowY, Math.max(w, h) * 0.6);
      glow.addColorStop(0, "rgba(255, 224, 158, 0.32)");
      glow.addColorStop(0.45, "rgba(235, 148, 96, 0.12)");
      glow.addColorStop(1, "rgba(235, 148, 96, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Very subtle giant geometric khatam watermark in the deep sky
      ctx.save();
      ctx.translate(w * 0.72, h * 0.24);
      ctx.rotate(time * 0.015);
      ctx.strokeStyle = "rgba(255, 228, 175, 0.035)";
      ctx.lineWidth = 1.5;
      const s = Math.min(w, h) * 0.36;
      ctx.strokeRect(-s / 2, -s / 2, s, s);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-s / 2, -s / 2, s, s);
      ctx.restore();
    }

    _drawMoon(ctx, w, h, camX, time) {
      const mx = w * 0.76 - (camX * 0.03) % (w * 0.3);
      const my = Math.max(92, h * 0.21);
      const pulse = 1 + Math.sin(time * 0.9) * 0.035;

      // Outer golden-ivory halo
      const halo = ctx.createRadialGradient(mx, my, 18, mx, my, 165 * pulse);
      halo.addColorStop(0, "rgba(255, 236, 186, 0.36)");
      halo.addColorStop(0.35, "rgba(244, 198, 128, 0.14)");
      halo.addColorStop(1, "rgba(244, 198, 128, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(mx, my, 165 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Crescent sprite
      const drawSize = Math.min(148, Math.max(94, h * 0.19));
      ctx.drawImage(this.moonCanvas, mx - drawSize / 2, my - drawSize / 2, drawSize, drawSize);

      // Tiny companion 8-pointed star beside crescent
      this._drawEightPointStar(ctx, mx + drawSize * 0.23, my - drawSize * 0.08, 6.5 + Math.sin(time * 2.2) * 1.1, "rgba(255, 245, 214, 0.92)");
    }

    _drawStars(ctx, w, h, camX, time) {
      for (const s of this.stars) {
        const px = ((s.x * w - camX * 0.04) % w + w) % w;
        const py = s.y * h;
        const alpha = 0.28 + 0.62 * (0.5 + 0.5 * Math.sin(time * s.speed + s.phase));

        ctx.fillStyle = `rgba(255, 242, 206, ${alpha.toFixed(3)})`;
        if (s.isDiamond) {
          this._drawEightPointStar(ctx, px, py, s.size * 2.2, `rgba(255, 238, 192, ${alpha.toFixed(3)})`);
        } else {
          ctx.beginPath();
          ctx.arc(px, py, s.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    _drawParallaxLayers(ctx, w, h, camX, time) {
      // Far dune ridge
      ctx.fillStyle = "rgba(63, 42, 74, 0.48)";
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w + 40; x += 40) {
        const wx = x + camX * 0.08;
        const y = h * 0.76 + Math.sin(wx * 0.0032) * 28 + Math.cos(wx * 0.0017) * 18;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Distant silhouette skyline (domes, minarets, pointed arches)
      const span = Math.max(w * 1.35, 1300);
      const baseY = h * 0.87;
      ctx.save();
      for (const item of this.bgDomes) {
        const rawX = item.x * span - camX * 0.14;
        const sx = ((rawX + 200) % span + span) % span - 200;

        ctx.fillStyle = "rgba(38, 28, 56, 0.66)";
        if (item.type === "dome") {
          const baseH = item.h * 0.48;
          ctx.fillRect(sx - item.w * 0.48, baseY - baseH, item.w * 0.96, baseH + 140);

          // Graceful pointed ogee dome
          ctx.beginPath();
          ctx.moveTo(sx - item.w * 0.36, baseY - baseH);
          ctx.bezierCurveTo(
            sx - item.w * 0.38, baseY - item.h * 0.88,
            sx - item.w * 0.09, baseY - item.h * 0.96,
            sx, baseY - item.h * 1.06
          );
          ctx.bezierCurveTo(
            sx + item.w * 0.09, baseY - item.h * 0.96,
            sx + item.w * 0.38, baseY - item.h * 0.88,
            sx + item.w * 0.36, baseY - baseH
          );
          ctx.closePath();
          ctx.fill();

          // Tiny crescent finial on top
          ctx.strokeStyle = "rgba(245, 207, 134, 0.34)";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(sx, baseY - item.h * 1.06);
          ctx.lineTo(sx, baseY - item.h * 1.16);
          ctx.stroke();

          // Warm lit archway windows
          ctx.fillStyle = "rgba(248, 198, 120, 0.2)";
          for (let k = -1; k <= 1; k++) {
            ctx.beginPath();
            ctx.arc(sx + k * 24, baseY - baseH * 0.45, 5, Math.PI, 0);
            ctx.lineTo(sx + k * 24 + 5, baseY - baseH * 0.2);
            ctx.lineTo(sx + k * 24 - 5, baseY - baseH * 0.2);
            ctx.closePath();
            ctx.fill();
          }
        } else if (item.type === "minaret") {
          ctx.fillRect(sx - item.w / 2, baseY - item.h * 0.84, item.w, item.h * 0.84 + 140);
          // Balcony ring
          ctx.fillRect(sx - item.w * 0.72, baseY - item.h * 0.78, item.w * 1.44, 7);
          ctx.fillRect(sx - item.w * 0.65, baseY - item.h * 0.56, item.w * 1.3, 6);
          // Spire cap
          ctx.beginPath();
          ctx.moveTo(sx - item.w * 0.5, baseY - item.h * 0.84);
          ctx.quadraticCurveTo(sx, baseY - item.h * 1.08, sx + item.w * 0.5, baseY - item.h * 0.84);
          ctx.fill();

          // Subtle lantern glow at minaret gallery
          const gAlpha = 0.22 + 0.08 * Math.sin(time * 2 + item.x * 12);
          ctx.fillStyle = `rgba(255, 212, 132, ${gAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, baseY - item.h * 0.8, 10, 0, Math.PI * 2);
          ctx.fill();
        } else if (item.type === "archWall") {
          ctx.fillRect(sx - item.w / 2, baseY - item.h, item.w, item.h + 140);
          // Decorative parapet teeth
          for (let tx = -item.w / 2; tx < item.w / 2; tx += 20) {
            ctx.fillRect(sx + tx + 2, baseY - item.h - 7, 11, 7);
          }
          // Glowing pointed arcade arches
          ctx.fillStyle = "rgba(244, 185, 112, 0.14)";
          const archCount = 3;
          const step = item.w / (archCount + 0.4);
          for (let i = 0; i < archCount; i++) {
            const ax = sx - item.w / 2 + step * (i + 0.7);
            const ay = baseY - item.h * 0.22;
            ctx.beginPath();
            ctx.moveTo(ax - 13, ay);
            ctx.lineTo(ax - 13, ay - 30);
            ctx.quadraticCurveTo(ax, ay - 52, ax + 13, ay - 30);
            ctx.lineTo(ax + 13, ay);
            ctx.closePath();
            ctx.fill();
          }
        }
      }
      ctx.restore();

      // Closer dusky mist band anchoring the bottom horizon
      const mist = ctx.createLinearGradient(0, h * 0.78, 0, h);
      mist.addColorStop(0, "rgba(24, 22, 48, 0)");
      mist.addColorStop(1, "rgba(24, 20, 44, 0.56)");
      ctx.fillStyle = mist;
      ctx.fillRect(0, h * 0.78, w, h * 0.22);
    }

    _drawAmbientMotes(ctx, w, h, time, alphaScale) {
      for (const m of this.motes) {
        const px = ((m.x + m.vx * time * 1.4) % 1 + 1) % 1 * w;
        const py = ((m.y + m.vy * time * 1.4) % 1 + 1) % 1 * h;
        const flicker = 0.55 + 0.45 * Math.sin(time * 1.8 + m.phase);
        const a = m.alpha * flicker * alphaScale;

        ctx.fillStyle = `rgba(255, 226, 160, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawWorldMist(ctx, level, camera, time) {
      // Soft glowing horizon line below the floating ruins to communicate fall boundary gracefully
      const y = level.worldBottom - 26;
      const g = ctx.createLinearGradient(0, y - 55, 0, y + 60);
      g.addColorStop(0, "rgba(240, 170, 108, 0)");
      g.addColorStop(1, `rgba(24, 18, 42, ${0.38 + Math.sin(time * 0.9) * 0.04})`);
      ctx.fillStyle = g;
      ctx.fillRect(camera.x - 100, y - 55, 2200, 120);
    }

    _drawGravityZone(ctx, z, time) {
      const goingUp = z.dir < 0;
      const grad = ctx.createLinearGradient(0, z.y, 0, z.y + z.h);
      if (goingUp) {
        grad.addColorStop(0, "rgba(126, 227, 222, 0.16)");
        grad.addColorStop(0.5, "rgba(245, 209, 138, 0.06)");
        grad.addColorStop(1, "rgba(126, 227, 222, 0.12)");
      } else {
        grad.addColorStop(0, "rgba(245, 209, 138, 0.14)");
        grad.addColorStop(0.5, "rgba(126, 227, 222, 0.05)");
        grad.addColorStop(1, "rgba(245, 209, 138, 0.14)");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(z.x, z.y, z.w, z.h);

      // Gentle animated directional chevrons showing gravity flip direction
      ctx.save();
      const cx = z.x + z.w / 2;
      const count = 4;
      ctx.strokeStyle = goingUp ? "rgba(130, 235, 229, 0.42)" : "rgba(247, 212, 138, 0.42)";
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 0; i < count; i++) {
        const progress = ((time * 0.55 + i / count) % 1);
        const py = goingUp ? z.y + z.h - progress * z.h : z.y + progress * z.h;
        const fade = Math.sin(progress * Math.PI);
        ctx.globalAlpha = fade * 0.72;
        ctx.beginPath();
        const dirY = goingUp ? -1 : 1;
        ctx.moveTo(cx - 10, py - 6 * dirY);
        ctx.lineTo(cx, py + 3 * dirY);
        ctx.lineTo(cx + 10, py - 6 * dirY);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawPlatform(ctx, p, time) {
      const isCeiling = p.style === "ceiling";

      ctx.save();

      // Subtle floating drop shadow / aura underneath
      const glow = ctx.createRadialGradient(
        p.x + p.w / 2,
        isCeiling ? p.y + p.h : p.y + p.h + 12,
        12,
        p.x + p.w / 2,
        isCeiling ? p.y + p.h : p.y + p.h + 12,
        p.w * 0.55
      );
      glow.addColorStop(0, isCeiling ? "rgba(126, 227, 222, 0.14)" : "rgba(242, 200, 126, 0.08)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(p.x - 24, p.y - 16, p.w + 48, p.h + 52);

      // Decorative hanging stone corbel / arch scallops below floor platforms
      if (!isCeiling) {
        const corbelH = p.style === "courtyard" ? 26 : p.style === "arch" ? 30 : 18;
        ctx.fillStyle = "#162d3d";
        ctx.beginPath();
        ctx.moveTo(p.x + 8, p.y + p.h);
        const segs = Math.max(2, Math.round(p.w / 54));
        const segW = (p.w - 16) / segs;
        for (let i = 0; i < segs; i++) {
          const sx = p.x + 8 + i * segW;
          const depth = corbelH + ((i * 13) % 7);
          ctx.quadraticCurveTo(sx + segW * 0.5, p.y + p.h + depth, sx + segW, p.y + p.h);
        }
        ctx.closePath();
        ctx.fill();

        // Thin antique gold trim along underside scallops
        ctx.strokeStyle = "rgba(218, 174, 98, 0.42)";
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Tiny glowing turquoise jewel drops beneath floating ruins
        if (p.style === "arch" || p.style === "courtyard") {
          ctx.fillStyle = `rgba(126, 227, 222, ${0.42 + 0.18 * Math.sin(time * 2 + p.x * 0.02)})`;
          ctx.beginPath();
          ctx.arc(p.x + p.w * 0.5, p.y + p.h + corbelH * 0.72, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Upper floating masonry crown for ceiling arches
        ctx.fillStyle = "#162b3d";
        ctx.beginPath();
        ctx.moveTo(p.x + 12, p.y);
        const segs = Math.max(2, Math.round(p.w / 62));
        const segW = (p.w - 24) / segs;
        for (let i = 0; i < segs; i++) {
          const sx = p.x + 12 + i * segW;
          ctx.quadraticCurveTo(sx + segW * 0.5, p.y - 22, sx + segW, p.y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(126, 227, 222, 0.4)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Main tile body clipped to rounded bevel rectangle
      const radius = 8;
      this._roundRectPath(ctx, p.x, p.y, p.w, p.h, radius);
      ctx.save();
      ctx.clip();

      const pattern = ctx.createPattern(this.tilePatternCanvas, "repeat");
      ctx.fillStyle = pattern || "#1b7f82";
      ctx.fillRect(p.x, p.y, p.w, p.h);

      // Warm dusk top/bottom shading inside tiles
      const shade = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      shade.addColorStop(0, "rgba(255, 226, 168, 0.18)");
      shade.addColorStop(0.5, "rgba(12, 42, 50, 0.1)");
      shade.addColorStop(1, "rgba(10, 22, 36, 0.52)");
      ctx.fillStyle = shade;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.restore();

      // Golden sandstone walkable ledge border
      this._roundRectPath(ctx, p.x, p.y, p.w, p.h, radius);
      ctx.strokeStyle = isCeiling ? "rgba(136, 232, 226, 0.62)" : "rgba(232, 189, 114, 0.72)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Highlight strip on the primary walkable surface!
      if (!isCeiling) {
        const topGrad = ctx.createLinearGradient(0, p.y, 0, p.y + 8);
        topGrad.addColorStop(0, "#fae0a2");
        topGrad.addColorStop(1, "#c89046");
        ctx.fillStyle = topGrad;
        ctx.fillRect(p.x + 6, p.y, p.w - 12, 7);
      } else {
        // Moonlit turquoise-gold underside strip so player reads ceiling immediately
        const botGrad = ctx.createLinearGradient(0, p.y + p.h - 8, 0, p.y + p.h);
        botGrad.addColorStop(0, "#37bab6");
        botGrad.addColorStop(1, "#d9fff8");
        ctx.fillStyle = botGrad;
        ctx.fillRect(p.x + 6, p.y + p.h - 8, p.w - 12, 8);
      }

      // Corner brass medallions
      ctx.fillStyle = isCeiling ? "#a8f7f2" : "#f5d48f";
      ctx.beginPath();
      ctx.arc(p.x + 12, p.y + p.h / 2, 3, 0, Math.PI * 2);
      ctx.arc(p.x + p.w - 12, p.y + p.h / 2, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawLantern(ctx, l, time) {
      const sway = Math.sin(time * 1.45 + l.x * 0.03) * (l.mount === "hanging" ? 4.5 : 0);
      const isGround = l.mount === "ground";

      ctx.save();
      if (isGround) {
        // Brass slender lantern post
        ctx.strokeStyle = "#b98a49";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(l.x, l.y);
        ctx.lineTo(l.x, l.y - l.height);
        ctx.stroke();

        // Base ornament
        ctx.fillStyle = "#c9964e";
        ctx.beginPath();
        ctx.moveTo(l.x - 10, l.y);
        ctx.lineTo(l.x + 10, l.y);
        ctx.lineTo(l.x + 5, l.y - 9);
        ctx.lineTo(l.x - 5, l.y - 9);
        ctx.closePath();
        ctx.fill();

        // Curved arch arm holding lantern
        ctx.strokeStyle = "#d9aa62";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(l.x, l.y - l.height + 10);
        ctx.quadraticCurveTo(l.x + 18, l.y - l.height - 10, l.x + 22, l.y - l.height + 6);
        ctx.stroke();

        this._drawCrescentLanternBody(ctx, l.x + 22, l.y - l.height + 18, time + l.x * 0.01, 0.88);
      } else {
        // Hanging chain from ceiling tile
        ctx.strokeStyle = "rgba(218, 178, 108, 0.72)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(l.x, l.y);
        ctx.lineTo(l.x + sway, l.y + l.height);
        ctx.stroke();

        this._drawCrescentLanternBody(ctx, l.x + sway, l.y + l.height + 10, time + l.x * 0.02, 0.82);
      }
      ctx.restore();
    }

    _drawCrescentLanternBody(ctx, cx, cy, phase, scale) {
      const flicker = 0.88 + 0.12 * Math.sin(phase * 4.2);

      // Warm radial halo
      const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, 48 * scale * flicker);
      halo.addColorStop(0, "rgba(255, 224, 142, 0.55)");
      halo.addColorStop(0.45, "rgba(244, 168, 78, 0.18)");
      halo.addColorStop(1, "rgba(244, 168, 78, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, 48 * scale * flicker, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);

      // Ornate dome cap
      ctx.fillStyle = "#c99245";
      ctx.beginPath();
      ctx.moveTo(-9, -6);
      ctx.quadraticCurveTo(0, -18, 9, -6);
      ctx.closePath();
      ctx.fill();

      // Glowing glass core
      ctx.fillStyle = "#ffe59e";
      ctx.beginPath();
      ctx.moveTo(-8, -6);
      ctx.lineTo(8, -6);
      ctx.lineTo(6, 10);
      ctx.lineTo(-6, 10);
      ctx.closePath();
      ctx.fill();

      // Delicate crescent silhouette frame
      ctx.strokeStyle = "#8a5a26";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Tiny inner flame
      ctx.fillStyle = "#fff9e0";
      ctx.beginPath();
      ctx.ellipse(0, 2, 2.6, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Bottom finial
      ctx.fillStyle = "#c99245";
      ctx.beginPath();
      ctx.moveTo(-6, 10);
      ctx.lineTo(6, 10);
      ctx.lineTo(0, 17);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    _drawCheckpoint(ctx, cp, time) {
      ctx.save();
      const x = cp.x;
      const y = cp.y;

      // Pedestal
      ctx.fillStyle = cp.activated ? "#248f91" : "#3a4659";
      ctx.strokeStyle = cp.activated ? "#f4d28b" : "rgba(210, 200, 180, 0.45)";
      ctx.lineWidth = 1.8;
      ctx.fillRect(x - 10, y - 48, 20, 48);
      ctx.strokeRect(x - 10, y - 48, 20, 48);

      // Brazier bowl
      ctx.fillStyle = cp.activated ? "#e8b967" : "#6c645a";
      ctx.beginPath();
      ctx.moveTo(x - 16, y - 56);
      ctx.lineTo(x + 16, y - 56);
      ctx.lineTo(x + 10, y - 44);
      ctx.lineTo(x - 10, y - 44);
      ctx.closePath();
      ctx.fill();

      if (cp.activated) {
        const pulse = 1 + Math.sin(time * 4) * 0.1;
        const glow = ctx.createRadialGradient(x, y - 68, 4, x, y - 68, 62 * pulse);
        glow.addColorStop(0, "rgba(255, 232, 158, 0.72)");
        glow.addColorStop(0.5, "rgba(72, 212, 206, 0.24)");
        glow.addColorStop(1, "rgba(72, 212, 206, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y - 68, 62 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Floating golden crescent flame
        this._drawEightPointStar(ctx, x, y - 68 + Math.sin(time * 3.5) * 3, 12 * pulse, "#ffe8a8");
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(x, y - 68 + Math.sin(time * 3.5) * 3, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Subtle unlit crystal diamond inviting player
        ctx.strokeStyle = "rgba(180, 224, 222, 0.5)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y - 72);
        ctx.lineTo(x + 7, y - 63);
        ctx.lineTo(x, y - 54);
        ctx.lineTo(x - 7, y - 63);
        ctx.closePath();
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawGate(ctx, gate, time, player) {
      const x = gate.x;
      const y = gate.y;
      const dist = Math.hypot(player.x + player.w / 2 - x, player.y + player.h / 2 - (y - 60));
      const excite = Math.max(0, Math.min(1, 1 - dist / 280));

      ctx.save();

      // Warm portal aura
      const auraR = 96 + excite * 32 + Math.sin(time * 2.2) * 8;
      const aura = ctx.createRadialGradient(x, y - 62, 12, x, y - 62, auraR);
      aura.addColorStop(0, "rgba(255, 236, 178, 0.65)");
      aura.addColorStop(0.45, "rgba(48, 198, 192, 0.32)");
      aura.addColorStop(1, "rgba(48, 198, 192, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(x, y - 62, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Ornate pointed horseshoe arch body
      ctx.fillStyle = "#165c63";
      ctx.strokeStyle = "#f2cd83";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(x - 48, y);
      ctx.lineTo(x - 48, y - 72);
      ctx.bezierCurveTo(x - 48, y - 118, x - 18, y - 134, x, y - 146);
      ctx.bezierCurveTo(x + 18, y - 134, x + 48, y - 118, x + 48, y - 72);
      ctx.lineTo(x + 48, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Luminous inner portal doorway
      const doorGrad = ctx.createLinearGradient(x, y - 122, x, y);
      doorGrad.addColorStop(0, "#fff5cf");
      doorGrad.addColorStop(0.4, "#85ece5");
      doorGrad.addColorStop(1, "#2a9ea0");
      ctx.fillStyle = doorGrad;
      ctx.beginPath();
      ctx.moveTo(x - 32, y - 2);
      ctx.lineTo(x - 32, y - 68);
      ctx.bezierCurveTo(x - 32, y - 102, x - 10, y - 114, x, y - 124);
      ctx.bezierCurveTo(x + 10, y - 114, x + 32, y - 102, x + 32, y - 68);
      ctx.lineTo(x + 32, y - 2);
      ctx.closePath();
      ctx.fill();

      // Rotating geometric mandala inside the arch
      ctx.save();
      ctx.translate(x, y - 64);
      ctx.rotate(time * (0.45 + excite * 0.55));
      ctx.strokeStyle = "rgba(255, 248, 224, 0.78)";
      ctx.lineWidth = 1.6;
      const rs = 19 + Math.sin(time * 2.8) * 2;
      ctx.strokeRect(-rs / 2, -rs / 2, rs, rs);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-rs / 2, -rs / 2, rs, rs);
      ctx.restore();

      // Crescent crown above the gate (clean transparent cutout from offscreen sprite)
      ctx.drawImage(this.moonCanvas, x - 22, y - 182 + Math.sin(time * 2.1) * 3, 44, 44);

      ctx.restore();
    }

    _drawOrb(ctx, orb, time) {
      const bob = Math.sin(time * 3.1 + orb.phase) * 6;
      const cx = orb.x;
      const cy = orb.y + bob;
      const pulse = 1 + Math.sin(time * 4 + orb.phase) * 0.1;

      ctx.save();

      // Outer golden halo
      const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, 32 * pulse);
      halo.addColorStop(0, "rgba(255, 240, 180, 0.8)");
      halo.addColorStop(0.42, "rgba(244, 198, 100, 0.28)");
      halo.addColorStop(1, "rgba(244, 198, 100, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, 32 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Thin rotating geometric ring
      ctx.strokeStyle = "rgba(255, 232, 166, 0.62)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, 15 * pulse, time * 1.4, time * 1.4 + Math.PI * 1.5);
      ctx.stroke();

      // Rotating 8-point light star
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 1.2 + orb.phase);
      this._drawEightPointStar(ctx, 0, 0, 11.5 * pulse, "#ffe8a4");
      ctx.restore();

      // Pure white-gold core
      ctx.fillStyle = "#fffdf2";
      ctx.beginPath();
      ctx.arc(cx, cy, 4.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawShadow(ctx, s, time) {
      ctx.save();

      // Subtle dotted patrol rail so players can read moving shadow paths fairly
      ctx.strokeStyle = "rgba(216, 152, 232, 0.2)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 6]);
      if (s.type === "horizontal") {
        ctx.beginPath();
        ctx.moveTo(s.originX - s.range, s.originY);
        ctx.lineTo(s.originX + s.range, s.originY);
        ctx.stroke();
      } else if (s.type === "vertical") {
        ctx.beginPath();
        ctx.moveTo(s.originX, s.originY - s.range);
        ctx.lineTo(s.originX, s.originY + s.range);
        ctx.stroke();
      } else if (s.type === "orbit") {
        ctx.beginPath();
        ctx.ellipse(s.originX, s.originY, s.rangeX, s.rangeY, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Trail wisps
      if (s.trail && s.trail.length > 1) {
        for (let i = 0; i < s.trail.length; i++) {
          const t = s.trail[i];
          const frac = (i + 1) / s.trail.length;
          ctx.fillStyle = `rgba(38, 16, 54, ${(frac * 0.34).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(t.x, t.y, s.radius * frac * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Outer crimson-violet eclipse aura
      const glow = ctx.createRadialGradient(s.x, s.y, s.radius * 0.4, s.x, s.y, s.radius * 2.1);
      glow.addColorStop(0, "rgba(182, 82, 138, 0.46)");
      glow.addColorStop(0.55, "rgba(88, 34, 98, 0.2)");
      glow.addColorStop(1, "rgba(40, 14, 52, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Rotating geometric 8-point shadow star rim (distinct hazard silhouette!)
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(-time * 1.9 + s.phase);
      ctx.fillStyle = "#22102f";
      ctx.strokeStyle = "#e07b9a";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        const r = i % 2 === 0 ? s.radius * 1.24 : s.radius * 0.78;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Dark eclipse inner core
      ctx.fillStyle = "#0e0617";
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.62, 0, Math.PI * 2);
      ctx.fill();

      // Subtle glowing crescent rim inside the eclipse (no face — purely geometric!)
      ctx.strokeStyle = "rgba(240, 132, 162, 0.78)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.42, -0.8, 1.3);
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }

    _drawPlayer(ctx, p, time) {
      // Flicker softly during invincibility
      if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 14) % 2 === 0) {
        return;
      }

      const cx = p.x + p.w / 2;
      const cy = p.y + p.h / 2;

      // Flowing scarf trail in world space (behind musafir)
      if (p.trail.length > 1) {
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (let i = 1; i < p.trail.length; i++) {
          const prev = p.trail[i - 1];
          const curr = p.trail[i];
          const frac = i / p.trail.length;
          ctx.strokeStyle = p.gravityDir < 0
            ? `rgba(126, 227, 222, ${(frac * 0.62).toFixed(3)})`
            : `rgba(244, 198, 114, ${(frac * 0.68).toFixed(3)})`;
          ctx.lineWidth = 10 * frac;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.translate(cx, cy);

      // Subtle crescent gravity-charge ring around the traveler
      if (p.flipCharges > 0) {
        ctx.save();
        ctx.strokeStyle = p.gravityDir < 0 ? "rgba(130, 235, 229, 0.45)" : "rgba(255, 226, 152, 0.42)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const ringA = time * 1.6;
        ctx.arc(0, 0, 28, ringA, ringA + Math.PI * 0.72);
        ctx.stroke();
        ctx.restore();
      }

      // Soft personal lantern aura
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 56);
      aura.addColorStop(0, "rgba(255, 230, 162, 0.34)");
      aura.addColorStop(1, "rgba(255, 230, 162, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.fill();

      // Apply facing, smooth gravity flip vertical scale, and squash & stretch
      const tilt = Math.max(-0.18, Math.min(0.18, p.vx * 0.00055)) * p.gravityDir;
      ctx.rotate(tilt);
      ctx.scale(p.facing * p.squashX, p.visualFlip * p.squashY);

      const walkSwing = p.grounded ? Math.sin(p.runCycle) * 5.5 : 4.2;
      const sway = Math.sin(time * 3.8) * 1.4;

      // Subtle boots/feet silhouette
      ctx.strokeStyle = "#1d2740";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4, 12);
      ctx.lineTo(-4 - walkSwing * 0.65, 21);
      ctx.moveTo(4, 12);
      ctx.lineTo(4 + walkSwing * 0.65, 21);
      ctx.stroke();

      // Flowing Musafir desert cloak (deep teal with warm gold hem)
      const cloakGrad = ctx.createLinearGradient(0, -8, 0, 18);
      cloakGrad.addColorStop(0, "#1c6c75");
      cloakGrad.addColorStop(0.7, "#164d5d");
      cloakGrad.addColorStop(1, "#0f3344");
      ctx.fillStyle = cloakGrad;
      ctx.beginPath();
      ctx.moveTo(-7, -7);
      ctx.quadraticCurveTo(-15 - Math.abs(p.vx) * 0.015, 7, -14 - sway, 17);
      ctx.quadraticCurveTo(0, 20, 12, 16);
      ctx.quadraticCurveTo(11, 2, 7, -7);
      ctx.closePath();
      ctx.fill();

      // Gold embroidered cloak border
      ctx.strokeStyle = "#f2cf88";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-13 - sway, 16);
      ctx.quadraticCurveTo(0, 19.5, 11.5, 15.5);
      ctx.stroke();

      // Inner warm ivory tunic highlight
      ctx.fillStyle = "#f7ead0";
      ctx.beginPath();
      ctx.moveTo(-3, -6);
      ctx.lineTo(5, -6);
      ctx.lineTo(4, 13);
      ctx.lineTo(-2, 13);
      ctx.closePath();
      ctx.fill();

      // Golden sash at waist
      ctx.fillStyle = "#dfa34d";
      ctx.fillRect(-7, 4, 15, 3);

      // Modest stylized head & wrapped ivory turban/headscarf (no realistic face — pure serene art)
      ctx.fillStyle = "#f6e7c6";
      ctx.beginPath();
      ctx.arc(0, -13, 8.2, 0, Math.PI * 2);
      ctx.fill();

      // Subtle shaded profile curve
      ctx.fillStyle = "#3c324a";
      ctx.beginPath();
      ctx.arc(2.5, -12, 5.2, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.fill();

      // Wrapped turban folds with golden brooch dot
      ctx.fillStyle = "#fdf4df";
      ctx.strokeStyle = "rgba(214, 166, 92, 0.7)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(-0.5, -17.5, 9.2, 5.4, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#e6b058";
      ctx.beginPath();
      ctx.arc(4.8, -17.2, 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Small glowing lantern held gently forward by the traveler
      ctx.strokeStyle = "#d9a354";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(6, -1);
      ctx.lineTo(14, -1);
      ctx.lineTo(14, 4);
      ctx.stroke();

      const lGlow = ctx.createRadialGradient(14, 8, 1, 14, 8, 16);
      lGlow.addColorStop(0, "rgba(255, 244, 198, 0.95)");
      lGlow.addColorStop(0.5, "rgba(248, 192, 92, 0.35)");
      lGlow.addColorStop(1, "rgba(248, 192, 92, 0)");
      ctx.fillStyle = lGlow;
      ctx.beginPath();
      ctx.arc(14, 8, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffeaa8";
      ctx.beginPath();
      ctx.arc(14, 8, 3.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawHint(ctx, hint, player, time) {
      if (player.x > hint.triggerX + 120) return;
      const distFade = player.x > hint.triggerX ? Math.max(0, 1 - (player.x - hint.triggerX) / 120) : 1;
      const bob = Math.sin(time * 2.2) * 3;

      ctx.save();
      ctx.globalAlpha = distFade * 0.88;
      ctx.translate(hint.x, hint.y + bob);

      const textWidth = Math.max(hint.keys.length * 8.5, hint.label.length * 6.8) + 28;
      const bw = Math.max(108, textWidth);
      const bh = 46;

      this._roundRectPath(ctx, -bw / 2, -bh / 2, bw, bh, 12);
      ctx.fillStyle = "rgba(15, 20, 44, 0.7)";
      ctx.fill();
      ctx.strokeStyle = "rgba(242, 207, 139, 0.38)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.font = "700 12px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffe8b4";
      ctx.fillText(hint.keys, 0, -4);

      ctx.font = "500 10.5px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillStyle = "#95ece6";
      ctx.fillText(hint.label, 0, 13);

      ctx.restore();
    }

    _drawParticles(ctx, particles) {
      for (const pt of particles) {
        const lifeFrac = Math.max(0, pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = lifeFrac * pt.alpha;

        if (pt.shape === "ring") {
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = 2.2 * lifeFrac;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * (1.8 - lifeFrac * 0.8), 0, Math.PI * 2);
          ctx.stroke();
        } else if (pt.shape === "star") {
          this._drawEightPointStar(ctx, pt.x, pt.y, pt.size * lifeFrac, pt.color);
        } else {
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * lifeFrac, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }
    }

    _drawVignette(ctx, w, h) {
      const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.36, w / 2, h / 2, Math.max(w, h) * 0.78);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(8, 10, 24, 0.36)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    _drawEightPointStar(ctx, cx, cy, r, fill) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        const rad = i % 2 === 0 ? r : r * 0.44;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }

    _roundRectPath(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  }

  window.QamarRenderer = QamarRenderer;
})();
