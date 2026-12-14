/* Two Worlds, One Desk — 3D Interactive Canvas, Dual-Mode Morph & Tactile 3D Cards */
(function () {
  "use strict";

  const STORAGE_KEY = "curious96_world_v1";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ── 1. DUAL-WORLD STATE (lab <-> desk) ──────────────────────────────────────
  function getInitialWorld() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "lab" || saved === "desk") return saved;
    } catch (_) {}
    const path = location.pathname.split("/").pop() || "index.html";
    if (path === "writing.html" || path === "poetry.html") return "desk";
    return "lab";
  }

  let currentWorld = getInitialWorld();
  let worldBlend = currentWorld === "desk" ? 1 : 0; // 0 = Lab Bench, 1 = Writing Desk
  let targetBlend = worldBlend;

  function applyWorld(world, persist) {
    currentWorld = world === "desk" ? "desk" : "lab";
    targetBlend = currentWorld === "desk" ? 1 : 0;
    document.documentElement.setAttribute("data-world", currentWorld);

    document.querySelectorAll("[data-world-switch]").forEach((btn) => {
      const isDesk = currentWorld === "desk";
      btn.setAttribute("aria-pressed", String(isDesk));
      btn.dataset.activeWorld = currentWorld;
    });
    document.querySelectorAll("[data-set-world]").forEach((btn) => {
      const active = btn.dataset.setWorld === currentWorld;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, currentWorld);
      } catch (_) {}
    }
  }

  // Apply immediately to avoid FOUC
  applyWorld(currentWorld, false);

  // Inject compact Lab / Desk pill into header & wire all world triggers
  function mountWorldControls() {
    const header = document.querySelector(".site-header");
    if (header && !header.querySelector(".world-switch")) {
      const pill = document.createElement("div");
      pill.className = "world-switch";
      pill.setAttribute("role", "group");
      pill.setAttribute("aria-label", "Switch studio atmosphere");
      pill.innerHTML = `
        <button type="button" class="ws-btn" data-set-world="lab" aria-pressed="${currentWorld === "lab"}">
          <span class="ws-dot ws-dot-lab" aria-hidden="true"></span>Lab
        </button>
        <button type="button" class="ws-btn" data-set-world="desk" aria-pressed="${currentWorld === "desk"}">
          <span class="ws-dot ws-dot-desk" aria-hidden="true"></span>Desk
        </button>
      `;
      const navToggle = header.querySelector(".nav-toggle");
      if (navToggle) {
        header.insertBefore(pill, navToggle);
      } else {
        header.appendChild(pill);
      }
    }

    document.querySelectorAll("[data-set-world]").forEach((btn) => {
      btn.addEventListener("click", () => applyWorld(btn.dataset.setWorld, true));
    });

    document.querySelectorAll("[data-world-switch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyWorld(currentWorld === "lab" ? "desk" : "lab", true);
      });
    });

    // Subtle preview on homepage dual-world cards (without overwriting saved choice)
    document.querySelectorAll("[data-hover-world]").forEach((card) => {
      card.addEventListener("mouseenter", () => {
        targetBlend = card.dataset.hoverWorld === "desk" ? 1 : 0;
      });
      card.addEventListener("mouseleave", () => {
        targetBlend = currentWorld === "desk" ? 1 : 0;
      });
    });

    applyWorld(currentWorld, false);
  }

  // ── 2. SCROLL PROGRESS THREAD ───────────────────────────────────────────────
  function mountScrollThread() {
    const header = document.querySelector(".site-header");
    if (!header || header.querySelector(".scroll-thread")) return;
    const bar = document.createElement("div");
    bar.className = "scroll-thread";
    bar.setAttribute("aria-hidden", "true");
    header.appendChild(bar);

    function update() {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0;
      bar.style.setProperty("--scroll-pct", `${pct}%`);
    }
    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  // ── 3. TACTILE 3D PERSPECTIVE TILT + SPECULAR SHEEN ─────────────────────────
  function initTiltCards() {
    if (reducedMotion || window.matchMedia("(pointer: coarse)").matches) return;

    const selector = [
      ".tilt-card",
      ".hero-stage-card",
      ".world-card",
      ".bento-card",
      ".project-card",
      ".info-card",
      ".pf-card",
      ".poem-card",
    ].join(",");

    document.querySelectorAll(selector).forEach((card) => {
      card.classList.add("has-tilt");
      let rafId = null;

      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        const rx = (0.5 - y) * 7.5;
        const ry = (x - 0.5) * 9;

        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          card.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
          card.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
          card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
        });
      });

      card.addEventListener("pointerleave", () => {
        if (rafId) cancelAnimationFrame(rafId);
        card.style.transform = "";
      });
    });
  }

  // ── 4. LIVE 3D CANVAS: OPTICAL LATTICE (LAB) <-> GOLDEN INK MOTES (DESK) ────
  function initStudioCanvas() {
    const canvas = document.createElement("canvas");
    canvas.className = "studio-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.prepend(canvas);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize, { passive: true });

    // 3D particles representing single atoms (Li coral + Cs teal) in Lab mode,
    // and warm golden ink motes in Desk mode.
    const COUNT = width < 700 ? 44 : 78;
    const particles = Array.from({ length: COUNT }, (_, i) => ({
      x: (Math.random() - 0.5) * 1400,
      y: (Math.random() - 0.5) * 900,
      z: Math.random() * 900 + 120,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.24,
      vz: (Math.random() - 0.5) * 0.22,
      phase: Math.random() * Math.PI * 2,
      species: i % 3 === 0 ? "li" : "cs", // Lithium-6 (coral) & Cesium-133 (teal)
      size: 1.5 + Math.random() * 2.2,
    }));

    // Subtle 3D optical-lattice wave grid nodes
    const GRID_X = 11;
    const GRID_Z = 7;

    const pointer = { x: 0, y: 0, tx: 0, ty: 0, active: false };
    window.addEventListener(
      "pointermove",
      (e) => {
        pointer.tx = (e.clientX / Math.max(width, 1) - 0.5) * 2;
        pointer.ty = (e.clientY / Math.max(height, 1) - 0.5) * 2;
        pointer.active = true;
      },
      { passive: true }
    );

    let scrollY = window.scrollY;
    window.addEventListener(
      "scroll",
      () => {
        scrollY = window.scrollY;
      },
      { passive: true }
    );

    function lerp(a, b, t) {
      return a + (b - a) * t;
    }

    function project(x, y, z, rotY, rotX) {
      // Rotate around Y and X for true 3D camera parallax
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;

      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;

      const fov = 720;
      const depth = z2 + 620;
      if (depth < 40) return null;
      const scale = fov / depth;
      return {
        sx: width * 0.5 + x1 * scale,
        sy: height * 0.5 + y2 * scale,
        scale,
        depth,
      };
    }

    let t = 0;

    function drawFrame() {
      ctx.clearRect(0, 0, width, height);

      worldBlend = lerp(worldBlend, targetBlend, 0.045);
      pointer.x = lerp(pointer.x, pointer.tx, 0.05);
      pointer.y = lerp(pointer.y, pointer.ty, 0.05);

      const rotY = pointer.x * 0.14 + Math.sin(t * 0.12) * 0.04;
      const rotX = -pointer.y * 0.09 + Math.min(scrollY * 0.00018, 0.28);

      // 1. Ambient atmospheric aura (shifts from Laser Teal to Candlelight Gold)
      const g1 = ctx.createRadialGradient(
        width * (0.18 + pointer.x * 0.06),
        height * (0.2 + pointer.y * 0.05),
        20,
        width * 0.2,
        height * 0.25,
        Math.max(width, height) * 0.72
      );
      const r1 = Math.round(lerp(114, 227, worldBlend));
      const g1c = Math.round(lerp(230, 181, worldBlend));
      const b1 = Math.round(lerp(212, 102, worldBlend));
      g1.addColorStop(0, `rgba(${r1}, ${g1c}, ${b1}, 0.11)`);
      g1.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);

      const g2 = ctx.createRadialGradient(
        width * (0.82 - pointer.x * 0.05),
        height * 0.15,
        10,
        width * 0.82,
        height * 0.18,
        Math.max(width, height) * 0.55
      );
      const r2 = Math.round(lerp(255, 212, worldBlend));
      const g2c = Math.round(lerp(107, 93, worldBlend));
      const b2 = Math.round(lerp(107, 74, worldBlend));
      g2.addColorStop(0, `rgba(${r2}, ${g2c}, ${b2}, ${lerp(0.065, 0.09, worldBlend).toFixed(3)})`);
      g2.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, width, height);

      // 2. 3D Standing-Wave Optical Lattice (stronger in Lab mode, gentle calligraphic curves in Desk mode)
      const gridAlpha = lerp(0.11, 0.065, worldBlend);
      const lr = Math.round(lerp(114, 227, worldBlend));
      const lg = Math.round(lerp(230, 181, worldBlend));
      const lb = Math.round(lerp(212, 102, worldBlend));
      ctx.strokeStyle = `rgba(${lr}, ${lg}, ${lb}, ${gridAlpha.toFixed(3)})`;
      ctx.lineWidth = 1;

      for (let gz = 0; gz < GRID_Z; gz++) {
        ctx.beginPath();
        let started = false;
        const z = (gz - GRID_Z / 2) * 115 + 160;
        for (let gx = 0; gx < GRID_X; gx++) {
          const x = (gx - (GRID_X - 1) / 2) * 140;
          const wave =
            Math.sin(gx * 0.72 + t * 0.85 + gz * 0.5) * lerp(26, 36, worldBlend) +
            Math.cos(gz * 0.9 - t * 0.6) * 14;
          const y = 210 + wave - (scrollY * 0.05) % 120;
          const p = project(x, y, z, rotY, rotX);
          if (!p) continue;
          if (!started) {
            ctx.moveTo(p.sx, p.sy);
            started = true;
          } else {
            ctx.lineTo(p.sx, p.sy);
          }
        }
        ctx.stroke();
      }

      // 3. 3D Particles: Trapped Atoms (Lab) <-> Golden Ink Motes (Desk)
      const projected = [];
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        if (!reducedMotion) {
          pt.x += pt.vx + Math.sin(t * 0.5 + pt.phase) * 0.16;
          pt.y += pt.vy + Math.cos(t * 0.45 + pt.phase) * 0.16 - worldBlend * 0.14;
          pt.z += pt.vz;

          if (pt.x > 760) pt.x = -760;
          if (pt.x < -760) pt.x = 760;
          if (pt.y > 480) pt.y = -480;
          if (pt.y < -480) pt.y = 480;
          if (pt.z > 980) pt.z = 120;
          if (pt.z < 120) pt.z = 980;
        }

        const p = project(pt.x, pt.y, pt.z - 420, rotY, rotX);
        if (!p || p.sx < -40 || p.sx > width + 40 || p.sy < -40 || p.sy > height + 40) continue;
        projected.push({ pt, p });
      }

      // Subtle quantum-entanglement / constellation bonds in Lab mode
      const bondAlphaMax = lerp(0.14, 0.05, worldBlend);
      for (let i = 0; i < projected.length; i++) {
        const a = projected[i];
        for (let j = i + 1; j < projected.length; j++) {
          const b = projected[j];
          const dx = a.p.sx - b.p.sx;
          const dy = a.p.sy - b.p.sy;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < 125 * 125) {
            const alpha = (1 - Math.sqrt(dist2) / 125) * bondAlphaMax;
            ctx.strokeStyle = `rgba(${lr}, ${lg}, ${lb}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.p.sx, a.p.sy);
            ctx.lineTo(b.p.sx, b.p.sy);
            ctx.stroke();
          }
        }
      }

      // Draw particles with soft 3D depth glow
      for (let i = 0; i < projected.length; i++) {
        const { pt, p } = projected[i];
        const radius = Math.max(0.9, pt.size * p.scale * 1.15);
        const alpha = Math.min(0.85, Math.max(0.15, p.scale * 0.72));

        let pr, pg, pb;
        if (pt.species === "li") {
          pr = Math.round(lerp(255, 212, worldBlend));
          pg = Math.round(lerp(116, 93, worldBlend));
          pb = Math.round(lerp(108, 74, worldBlend));
        } else {
          pr = Math.round(lerp(125, 232, worldBlend));
          pg = Math.round(lerp(230, 192, worldBlend));
          pb = Math.round(lerp(214, 118, worldBlend));
        }

        // Outer halo
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, radius * 3.1, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${pr}, ${pg}, ${pb}, ${(alpha * 0.16).toFixed(3)})`;
        ctx.fill();

        // Core
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${pr}, ${pg}, ${pb}, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      // 4. Interactive Optical Tweezer / Desk Spotlight at cursor
      if (pointer.active && !reducedMotion) {
        const cx = (pointer.x * 0.5 + 0.5) * width;
        const cy = (pointer.y * 0.5 + 0.5) * height;
        const spot = ctx.createRadialGradient(cx, cy, 4, cx, cy, 130);
        spot.addColorStop(0, `rgba(${lr}, ${lg}, ${lb}, ${lerp(0.12, 0.08, worldBlend).toFixed(3)})`);
        spot.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = spot;
        ctx.beginPath();
        ctx.arc(cx, cy, 130, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion) {
        t += 0.014;
        requestAnimationFrame(drawFrame);
      }
    }

    drawFrame();
  }

  document.addEventListener("DOMContentLoaded", () => {
    mountWorldControls();
    mountScrollThread();
    initTiltCards();
    initStudioCanvas();
  });
})();
