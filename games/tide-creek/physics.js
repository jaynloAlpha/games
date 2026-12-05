(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.TidePhysics = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const W = 1280;
  const H = 800;
  const CELL = 8;
  const GW = W / CELL; // 160
  const GH = H / CELL; // 100

  const SAND_TOP = 116;
  const OCEAN_Y = 678;
  const WALL_X_MIN = 36;
  const WALL_X_MAX = W - 36;

  const CELL_OPEN = 0;
  const CELL_SAND = 1;
  const CELL_ROCK = 2;

  const DIG_RADIUS = 30;
  const MAX_DROPS = 260;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  // Signed distance from point (px, py) to an oriented rounded box centered at (bx, by)
  function sdOrientedBox(px, py, bx, by, halfW, halfH, angle, cornerR) {
    const dx = px - bx;
    const dy = py - by;
    const c = Math.cos(-angle);
    const s = Math.sin(-angle);
    const lx = dx * c - dy * s;
    const ly = dx * s + dy * c;
    const hx = Math.max(2, halfW - cornerR);
    const hy = Math.max(2, halfH - cornerR);
    const qx = Math.abs(lx) - hx;
    const qy = Math.abs(ly) - hy;
    const outX = Math.max(qx, 0);
    const outY = Math.max(qy, 0);
    const outDist = Math.hypot(outX, outY);
    const inDist = Math.min(Math.max(qx, qy), 0);
    const dist = outDist + inDist - cornerR;

    // Gradient in local space
    let gx, gy;
    if (outDist > 1e-5) {
      gx = (lx < 0 ? -1 : 1) * (outX / outDist);
      gy = (ly < 0 ? -1 : 1) * (outY / outDist);
    } else if (qx > qy) {
      gx = lx < 0 ? -1 : 1;
      gy = 0;
    } else {
      gx = 0;
      gy = ly < 0 ? -1 : 1;
    }
    const cInv = Math.cos(angle);
    const sInv = Math.sin(angle);
    return {
      dist,
      nx: gx * cInv - gy * sInv,
      ny: gx * sInv + gy * cInv,
    };
  }

  function createWorld(level, hooks) {
    const callbacks = hooks || {};
    const rng = mulberry32((level.id || 1) * 9781 + 1337);
    const grid = new Uint8Array(GW * GH);

    // Fill sand playfield, keep top shelf & bottom ocean open, side cliffs rock
    for (let gy = 0; gy < GH; gy++) {
      const y = (gy + 0.5) * CELL;
      for (let gx = 0; gx < GW; gx++) {
        const x = (gx + 0.5) * CELL;
        const idx = gy * GW + gx;
        if (x < WALL_X_MIN || x > WALL_X_MAX || y < 52) {
          grid[idx] = CELL_ROCK;
        } else if (y < SAND_TOP || y >= OCEAN_Y) {
          grid[idx] = CELL_OPEN;
        } else {
          grid[idx] = CELL_SAND;
        }
      }
    }

    const initialCarves = [];
    const strokes = [];

    function carveCircleGrid(cx, cy, radius, recordInitial) {
      const r2 = radius * radius;
      const gx0 = Math.max(0, Math.floor((cx - radius) / CELL));
      const gx1 = Math.min(GW - 1, Math.ceil((cx + radius) / CELL));
      const gy0 = Math.max(0, Math.floor((cy - radius) / CELL));
      const gy1 = Math.min(GH - 1, Math.ceil((cy + radius) / CELL));
      let changed = false;
      for (let gy = gy0; gy <= gy1; gy++) {
        const py = (gy + 0.5) * CELL;
        const dy = py - cy;
        for (let gx = gx0; gx <= gx1; gx++) {
          const px = (gx + 0.5) * CELL;
          const dx = px - cx;
          if (dx * dx + dy * dy <= r2) {
            const idx = gy * GW + gx;
            if (grid[idx] === CELL_SAND) {
              grid[idx] = CELL_OPEN;
              changed = true;
            }
          }
        }
      }
      if (recordInitial) {
        initialCarves.push({ x: cx, y: cy, r: radius });
      }
      return changed;
    }

    // Build analytical solid obstacles (rocks & driftwood)
    const solids = (level.solids || []).map((s, i) => {
      const kind = s.kind || "rock1";
      const w = s.w || (kind === "driftwood" ? 210 : kind === "rock2" ? 170 : 96);
      const h = s.h || (kind === "driftwood" ? 34 : kind === "rock2" ? 68 : 78);
      const angle = s.angle || 0;
      const cornerR = kind === "driftwood" ? Math.min(15, h * 0.45) : Math.min(w, h) * 0.36;
      return {
        id: s.id || `solid-${i}`,
        kind,
        x: s.x,
        y: s.y,
        w,
        h,
        angle,
        cornerR,
      };
    });

    // Stamp solids into grid so player digging doesn't visually hollow under rocks
    for (const s of solids) {
      const pad = 2;
      const maxR = Math.hypot(s.w * 0.5, s.h * 0.5) + CELL;
      const gx0 = Math.max(0, Math.floor((s.x - maxR) / CELL));
      const gx1 = Math.min(GW - 1, Math.ceil((s.x + maxR) / CELL));
      const gy0 = Math.max(0, Math.floor((s.y - maxR) / CELL));
      const gy1 = Math.min(GH - 1, Math.ceil((s.y + maxR) / CELL));
      for (let gy = gy0; gy <= gy1; gy++) {
        const py = (gy + 0.5) * CELL;
        for (let gx = gx0; gx <= gx1; gx++) {
          const px = (gx + 0.5) * CELL;
          const sd = sdOrientedBox(px, py, s.x, s.y, s.w * 0.5 - pad, s.h * 0.5 - pad, s.angle, s.cornerR);
          if (sd.dist <= 0) {
            grid[gy * GW + gx] = CELL_ROCK;
          }
        }
      }
      // Expose natural flume space along the upper sliding surface of driftwood planks
      if (s.kind === "driftwood") {
        const tx = Math.cos(s.angle);
        const ty = Math.sin(s.angle);
        const upX = Math.sin(s.angle);
        const upY = -Math.cos(s.angle);
        const steps = Math.max(4, Math.ceil(s.w / 22));
        for (let k = 0; k <= steps; k++) {
          const u = (k / steps - 0.5) * (s.w + 24);
          const cx = s.x + tx * u + upX * (s.h * 0.5 + 22);
          const cy = s.y + ty * u + upY * (s.h * 0.5 + 22);
          carveCircleGrid(cx, cy, 28, true);
        }
      }
    }

    const gates = (level.gates || []).map((g, i) => {
      const gate = {
        id: g.id || `gate-${i}`,
        x: g.x,
        y: g.y,
        open: Boolean(g.open),
        emitTick: 0,
        emitted: 0,
        openAnim: g.open ? 1 : 0,
      };
      // Carve spout basin right under the scallop gate
      carveCircleGrid(gate.x, gate.y + 8, 34, true);
      carveCircleGrid(gate.x, gate.y + 34, 32, true);
      return gate;
    });

    const fishes = (level.fishes || []).map((f, i) => {
      const puddleR = f.puddleR || 40;
      carveCircleGrid(f.x, f.y, puddleR, true);
      return {
        id: f.id || `fish-${i}`,
        species: f.species || ["clown", "tang", "puffer", "gold"][i % 4],
        x: f.x,
        y: f.y,
        startX: f.x,
        startY: f.y,
        puddleR,
        vx: 0,
        vy: 0,
        r: 19,
        wetness: 0,
        awake: false,
        rescued: false,
        rescuedTick: 0,
        facing: 1,
        angle: 0,
        wigglePhase: i * 1.7,
        airborne: 0,
        airTotal: 1,
        jetTimer: 0,
        cooldowns: {},
      };
    });

    const pearls = (level.pearls || []).map((p, i) => {
      carveCircleGrid(p.x, p.y, 28, true);
      return {
        id: p.id || `pearl-${i}`,
        x: p.x,
        y: p.y,
        vx: 0,
        vy: 0,
        r: 14,
        wetness: 0,
        awake: false,
        delivered: false,
        airborne: 0,
        airTotal: 1,
        jetTimer: 0,
        cooldowns: {},
      };
    });

    const crabs = (level.crabs || []).map((c, i) => {
      carveCircleGrid(c.x, c.y, 38, true);
      return {
        id: c.id || `crab-${i}`,
        x: c.x,
        y: c.y,
        baseX: c.x,
        baseY: c.y,
        asideDx: c.asideDx || (c.x < W * 0.5 ? -44 : 44),
        asideDy: c.asideDy || -10,
        r: 32,
        happy: false,
        happyAnim: 0,
      };
    });

    const starfishes = (level.starfishes || []).map((s, i) => {
      carveCircleGrid(s.x, s.y, 34, true);
      if (s.landX && s.landY) {
        carveCircleGrid(s.landX, s.landY, 34, true);
      }
      return {
        id: s.id || `starfish-${i}`,
        x: s.x,
        y: s.y,
        launchVx: s.launchVx !== undefined ? s.launchVx : 4.6,
        launchVy: s.launchVy !== undefined ? s.launchVy : -3.2,
        airFrames: s.airFrames || 36,
        landX: s.landX,
        landY: s.landY,
        r: 32,
        pulse: 0,
      };
    });

    const conches = (level.conches || []).map((c, i) => {
      carveCircleGrid(c.x, c.y, 38, true);
      if (c.landX && c.landY) {
        carveCircleGrid(c.landX, c.landY, 36, true);
      }
      const angles = Array.isArray(c.angles) && c.angles.length ? c.angles.slice() : [c.angle || 0];
      return {
        id: c.id || `conch-${i}`,
        x: c.x,
        y: c.y,
        angles,
        angleIndex: c.angleIndex || 0,
        rotatable: angles.length > 1,
        power: c.power || 9.2,
        jetFrames: c.jetFrames || 24,
        airFrames: c.airFrames !== undefined ? c.airFrames : 20,
        landX: c.landX,
        landY: c.landY,
        r: 34,
        pulse: 0,
      };
    });

    const anemones = (level.anemones || []).map((a, i) => {
      carveCircleGrid(a.x, a.y, 36, true);
      return {
        id: a.id || `anemone-${i}`,
        x: a.x,
        y: a.y,
        liftH: a.liftH || 185,
        pushX: a.pushX !== undefined ? a.pushX : 2.1,
        r: 34,
      };
    });

    const sponges = (level.sponges || []).map((sp, i) => {
      carveCircleGrid(sp.x, sp.y, 32, true);
      return {
        id: sp.id || `sponge-${i}`,
        x: sp.x,
        y: sp.y,
        r: sp.r || 32,
        absorbChance: sp.absorbChance !== undefined ? sp.absorbChance : 0.32,
        swell: 0,
      };
    });

    const stars = (level.stars || []).map((st, i) => {
      if (st.carve) {
        carveCircleGrid(st.x, st.y, 24, true);
      }
      return {
        id: st.id || `star-${i}`,
        x: st.x,
        y: st.y,
        r: 22,
        wetness: 0,
        collected: false,
        popAnim: 0,
      };
    });

    // Optional pre-carved hints / natural creek pockets from level spec
    for (const c of level.carves || []) {
      if (Array.isArray(c) && c.length === 3) {
        carveCircleGrid(c[0], c[1], c[2], true);
      } else if (c && typeof c.x === "number") {
        carveCircleGrid(c.x, c.y, c.r || DIG_RADIUS, true);
      }
    }

    const drops = [];

    // Spatial hash for fast fluid pressure
    const HCELL = 24;
    const HGW = Math.ceil(W / HCELL);
    const HGH = Math.ceil(H / HCELL);
    const bucketHead = new Int32Array(HGW * HGH);
    const bucketNext = new Int32Array(MAX_DROPS + 32);

    function digCircle(cx, cy, radius) {
      const r = radius || DIG_RADIUS;
      const clampedY = clamp(cy, SAND_TOP - 8, OCEAN_Y + 12);
      const clampedX = clamp(cx, WALL_X_MIN + 8, WALL_X_MAX - 8);
      const changed = carveCircleGrid(clampedX, clampedY, r, false);
      if (callbacks.onCarve) {
        callbacks.onCarve(clampedX, clampedY, r, changed);
      }
      return changed;
    }

    function digSegment(x0, y0, x1, y1, radius) {
      const r = radius || DIG_RADIUS;
      const dist = Math.hypot(x1 - x0, y1 - y0);
      const steps = Math.max(1, Math.ceil(dist / 6));
      let anyChanged = false;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = x0 + (x1 - x0) * t;
        const y = y0 + (y1 - y0) * t;
        if (digCircle(x, y, r)) anyChanged = true;
      }
      strokes.push({ x0, y0, x1, y1, r });
      return anyChanged;
    }

    function openGate(id) {
      let opened = false;
      for (const g of gates) {
        if (!id || g.id === id) {
          if (!g.open) {
            g.open = true;
            opened = true;
          }
        }
      }
      if (opened && callbacks.onGateOpen) callbacks.onGateOpen();
      return opened;
    }

    function rotateConch(id) {
      for (const c of conches) {
        if (c.id === id && c.rotatable) {
          c.angleIndex = (c.angleIndex + 1) % c.angles.length;
          c.pulse = 1;
          if (callbacks.onConchRotate) callbacks.onConchRotate(c);
          return true;
        }
      }
      return false;
    }

    // Resolve circle collision against analytical solids, blocking crabs, and sand grid
    function resolveTerrain(ent, radius, bounce) {
      // 1. World side boundaries
      if (ent.x - radius < WALL_X_MIN) {
        ent.x = WALL_X_MIN + radius;
        if (ent.vx < 0) ent.vx *= -bounce;
      } else if (ent.x + radius > WALL_X_MAX) {
        ent.x = WALL_X_MAX - radius;
        if (ent.vx > 0) ent.vx *= -bounce;
      }
      if (ent.y - radius < 56) {
        ent.y = 56 + radius;
        if (ent.vy < 0) ent.vy *= -bounce;
      }

      // 2. Analytical solids (rocks & driftwood)
      for (let i = 0; i < solids.length; i++) {
        const s = solids[i];
        const dx = Math.abs(ent.x - s.x);
        const dy = Math.abs(ent.y - s.y);
        if (dx > s.w * 0.6 + radius + 24 || dy > s.h * 0.6 + radius + 24) continue;
        const sd = sdOrientedBox(ent.x, ent.y, s.x, s.y, s.w * 0.5, s.h * 0.5, s.angle, s.cornerR);
        if (sd.dist < radius) {
          const pen = radius - sd.dist;
          ent.x += sd.nx * pen;
          ent.y += sd.ny * pen;
          const vn = ent.vx * sd.nx + ent.vy * sd.ny;
          if (vn < 0) {
            ent.vx -= (1 + bounce) * vn * sd.nx;
            ent.vy -= (1 + bounce) * vn * sd.ny;
            // Smooth water-slide boost along angled driftwood!
            if (s.kind === "driftwood" && sd.ny < -0.15) {
              const tx = sd.ny < 0 ? -sd.ny : sd.ny;
              const slideSign = Math.sin(s.angle) >= 0 ? 1 : -1;
              ent.vx += slideSign * 0.14 * tx;
            }
          }
        }
      }

      // 3. Unsatisfied crabs block channel
      for (let i = 0; i < crabs.length; i++) {
        const c = crabs[i];
        if (c.happy) continue;
        const dx = ent.x - c.x;
        const dy = ent.y - c.y;
        const minD = c.r + radius;
        const d2 = dx * dx + dy * dy;
        if (d2 < minD * minD) {
          const d = Math.max(0.001, Math.sqrt(d2));
          const nx = dx / d;
          const ny = dy / d;
          ent.x = c.x + nx * minD;
          ent.y = c.y + ny * minD;
          const vn = ent.vx * nx + ent.vy * ny;
          if (vn < 0) {
            ent.vx -= (1 + bounce) * vn * nx;
            ent.vy -= (1 + bounce) * vn * ny;
          }
        }
      }

      // 4. Sand grid collision (smooth multi-cell repulsion so diagonal channels glide cleanly)
      const gx0 = Math.max(0, Math.floor((ent.x - radius - CELL) / CELL));
      const gx1 = Math.min(GW - 1, Math.ceil((ent.x + radius + CELL) / CELL));
      const gy0 = Math.max(0, Math.floor((ent.y - radius - CELL) / CELL));
      const gy1 = Math.min(GH - 1, Math.ceil((ent.y + radius + CELL) / CELL));

      let sumNx = 0;
      let sumNy = 0;
      let maxPen = 0;
      const cellR = CELL * 0.56;
      const hitR = radius + cellR;

      for (let gy = gy0; gy <= gy1; gy++) {
        const cy = (gy + 0.5) * CELL;
        for (let gx = gx0; gx <= gx1; gx++) {
          if (grid[gy * GW + gx] !== CELL_SAND) continue;
          const cx = (gx + 0.5) * CELL;
          const dx = ent.x - cx;
          const dy = ent.y - cy;
          const d2 = dx * dx + dy * dy;
          if (d2 < hitR * hitR) {
            const d = Math.max(0.01, Math.sqrt(d2));
            const pen = hitR - d;
            sumNx += (dx / d) * pen;
            sumNy += (dy / d) * pen;
            if (pen > maxPen) maxPen = pen;
          }
        }
      }

      if (maxPen > 0) {
        const nLen = Math.hypot(sumNx, sumNy);
        if (nLen > 1e-4) {
          const nx = sumNx / nLen;
          const ny = sumNy / nLen;
          ent.x += nx * Math.min(maxPen, CELL * 0.95);
          ent.y += ny * Math.min(maxPen, CELL * 0.95);
          const vn = ent.vx * nx + ent.vy * ny;
          if (vn < 0) {
            ent.vx -= (1 + bounce) * vn * nx;
            ent.vy -= (1 + bounce) * vn * ny;
            // Very low tangential damping so water and fish slide briskly along carved sand trenches
            ent.vx *= 0.985;
            ent.vy *= 0.985;
          }
        }
      }
    }

    function applyGizmos(ent, tick, isFishOrPearl) {
      // Starfish bounce pads
      for (let i = 0; i < starfishes.length; i++) {
        const sf = starfishes[i];
        const cdKey = sf.id;
        if (ent.cooldowns && ent.cooldowns[cdKey] > tick) continue;
        if (!ent.cooldowns && ent.lastGizmoTick > tick) continue;
        const dx = ent.x - sf.x;
        const dy = ent.y - sf.y;
        const trigR = isFishOrPearl ? 38 : 30;
        if (dx * dx + dy * dy <= trigR * trigR) {
          const jitter = isFishOrPearl ? 0 : (rng() - 0.5) * 0.45;
          ent.vx = sf.launchVx + jitter;
          ent.vy = sf.launchVy + jitter * 0.5;
          ent.airborne = sf.airFrames;
          ent.airTotal = sf.airFrames;
          sf.pulse = 1;
          if (ent.cooldowns) ent.cooldowns[cdKey] = tick + sf.airFrames + 12;
          else ent.lastGizmoTick = tick + sf.airFrames + 10;
          if (isFishOrPearl && callbacks.onStarfish) callbacks.onStarfish(sf);
          return;
        }
      }

      // Conch whirlpool boosters
      for (let i = 0; i < conches.length; i++) {
        const co = conches[i];
        const cdKey = co.id;
        if (ent.cooldowns && ent.cooldowns[cdKey] > tick) continue;
        if (!ent.cooldowns && ent.lastGizmoTick > tick) continue;
        const dx = ent.x - co.x;
        const dy = ent.y - co.y;
        const trigR = isFishOrPearl ? 40 : 32;
        if (dx * dx + dy * dy <= trigR * trigR) {
          const ang = co.angles[co.angleIndex] || 0;
          const spd = co.power + (isFishOrPearl ? 0.35 : (rng() - 0.5) * 0.45);
          ent.x = co.x + Math.cos(ang) * 20;
          ent.y = co.y + Math.sin(ang) * 20;
          ent.vx = Math.cos(ang) * spd;
          ent.vy = Math.sin(ang) * spd;
          ent.jetTimer = co.jetFrames;
          if (co.airFrames > 0) {
            ent.airborne = co.airFrames;
            ent.airTotal = co.airFrames;
          }
          co.pulse = 1;
          if (ent.cooldowns) ent.cooldowns[cdKey] = tick + co.jetFrames + 14;
          else ent.lastGizmoTick = tick + co.jetFrames + 12;
          if (isFishOrPearl && callbacks.onConchBoost) callbacks.onConchBoost(co);
          return;
        }
      }

      // Bubble anemone upward lift column
      for (let i = 0; i < anemones.length; i++) {
        const an = anemones[i];
        const dx = ent.x - an.x;
        if (Math.abs(dx) <= 38 && ent.y <= an.y + 30 && ent.y >= an.y - an.liftH) {
          ent.vy = Math.max(-4.3, ent.vy - (isFishOrPearl ? 0.56 : 0.5));
          const nearTop = ent.y < an.y - an.liftH + 54;
          const targetVx = nearTop ? an.pushX * 1.45 : -dx * 0.05 + an.pushX * 0.25;
          ent.vx += (targetVx - ent.vx) * 0.16;
          if (isFishOrPearl && callbacks.onBubble) callbacks.onBubble(an);
        }
      }
    }

    const world = {
      W,
      H,
      CELL,
      GW,
      GH,
      SAND_TOP,
      OCEAN_Y,
      DIG_RADIUS,
      level,
      grid,
      solids,
      gates,
      fishes,
      pearls,
      crabs,
      starfishes,
      conches,
      anemones,
      sponges,
      stars,
      drops,
      initialCarves,
      strokes,
      tick: 0,
      state: "playing", // 'playing' | 'won'
      rescuedCount: 0,
      starsCollected: 0,

      digCircle,
      digSegment,
      openGate,
      rotateConch,

      hitGate(x, y) {
        for (const g of gates) {
          if (Math.hypot(x - g.x, y - g.y) <= 50) return g;
        }
        return null;
      },

      hitConch(x, y) {
        for (const c of conches) {
          if (c.rotatable && Math.hypot(x - c.x, y - c.y) <= 48) return c;
        }
        return null;
      },

      step() {
        const tick = ++world.tick;

        // Decay visual pulses
        for (const g of gates) {
          g.openAnim += ((g.open ? 1 : 0) - g.openAnim) * 0.2;
        }
        for (const sf of starfishes) if (sf.pulse > 0) sf.pulse = Math.max(0, sf.pulse - 0.06);
        for (const co of conches) if (co.pulse > 0) co.pulse = Math.max(0, co.pulse - 0.06);
        for (const sp of sponges) if (sp.swell > 0) sp.swell = Math.max(0, sp.swell - 0.03);
        for (const cr of crabs) {
          if (cr.happy) {
            cr.happyAnim = Math.min(1, cr.happyAnim + 0.08);
            cr.x += (cr.baseX + cr.asideDx - cr.x) * 0.14;
            cr.y += (cr.baseY + cr.asideDy - cr.y) * 0.14;
          }
        }
        for (const st of stars) {
          if (st.collected && st.popAnim < 1) st.popAnim = Math.min(1, st.popAnim + 0.08);
        }

        // 1. Emit water droplets from open scallop sluice gates
        for (const g of gates) {
          if (!g.open) continue;
          g.emitTick++;
          if (g.emitTick % 2 === 0 && drops.length < MAX_DROPS) {
            const jx = (rng() - 0.5) * 18;
            drops.push({
              x: g.x + jx,
              y: g.y + 24 + rng() * 6,
              vx: jx * 0.04,
              vy: 2.3 + rng() * 0.5,
              airborne: 0,
              airTotal: 1,
              jetTimer: 0,
              lastGizmoTick: 0,
              age: 0,
            });
            g.emitted++;
          }
        }

        // 2. Build spatial hash for non-airborne droplets
        bucketHead.fill(-1);
        for (let i = 0; i < drops.length; i++) {
          const d = drops[i];
          if (d.airborne > 0) continue;
          const bx = clamp((d.x / HCELL) | 0, 0, HGW - 1);
          const by = clamp((d.y / HCELL) | 0, 0, HGH - 1);
          const bIdx = by * HGW + bx;
          bucketNext[i] = bucketHead[bIdx];
          bucketHead[bIdx] = i;
        }

        // 3. Fluid neighbor pressure repulsion
        const H_RAD = 21;
        const H_RAD2 = H_RAD * H_RAD;
        for (let i = 0; i < drops.length; i++) {
          const a = drops[i];
          if (a.airborne > 0) continue;
          const bx = clamp((a.x / HCELL) | 0, 0, HGW - 1);
          const by = clamp((a.y / HCELL) | 0, 0, HGH - 1);
          for (let ny = Math.max(0, by - 1); ny <= Math.min(HGH - 1, by + 1); ny++) {
            for (let nx = Math.max(0, bx - 1); nx <= Math.min(HGW - 1, bx + 1); nx++) {
              let j = bucketHead[ny * HGW + nx];
              while (j !== -1) {
                if (j > i) {
                  const b = drops[j];
                  const dx = a.x - b.x;
                  const dy = a.y - b.y;
                  const d2 = dx * dx + dy * dy;
                  if (d2 < H_RAD2 && d2 > 1e-4) {
                    const dist = Math.sqrt(d2);
                    const q = 1 - dist / H_RAD;
                    const push = q * 0.28;
                    const ux = dx / dist;
                    const uy = dy / dist;
                    a.vx += ux * push;
                    a.vy += uy * push;
                    b.vx -= ux * push;
                    b.vy -= uy * push;
                    // Gentle viscosity
                    const dvx = (b.vx - a.vx) * 0.03 * q;
                    const dvy = (b.vy - a.vy) * 0.03 * q;
                    a.vx += dvx;
                    a.vy += dvy;
                    b.vx -= dvx;
                    b.vy -= dvy;
                  }
                }
                j = bucketNext[j];
              }
            }
          }
        }

        // 4. Integrate water droplets, gizmos, sponges, stars, and ocean recycling
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.age++;

          if (d.airborne > 0) {
            d.airborne--;
            if (d.jetTimer > 0) {
              d.jetTimer--;
              d.vy += 0.04;
            } else {
              d.vy += 0.16;
            }
            d.x += d.vx;
            d.y += d.vy;
          } else {
            if (d.jetTimer > 0) {
              d.jetTimer--;
              d.vy += 0.04;
              d.vx *= 0.99;
              d.vy *= 0.99;
            } else {
              d.vy += 0.18;
              d.vx *= 0.982;
              d.vy *= 0.982;
            }
            const spd = Math.hypot(d.vx, d.vy);
            const maxSpd = d.jetTimer > 0 ? 11.5 : 7.2;
            if (spd > maxSpd) {
              d.vx = (d.vx / spd) * maxSpd;
              d.vy = (d.vy / spd) * maxSpd;
            }
            d.x += d.vx;
            d.y += d.vy;
            resolveTerrain(d, 7.5, 0.08);
            applyGizmos(d, tick, false);
          }

          // Sea sponge absorption
          let absorbed = false;
          if (d.airborne === 0) {
            for (let s = 0; s < sponges.length; s++) {
              const sp = sponges[s];
              const dx = d.x - sp.x;
              const dy = d.y - sp.y;
              if (dx * dx + dy * dy <= (sp.r + 6) * (sp.r + 6)) {
                if (rng() < sp.absorbChance) {
                  sp.swell = Math.min(1, sp.swell + 0.22);
                  drops.splice(i, 1);
                  absorbed = true;
                  break;
                } else {
                  d.vx *= 0.65;
                  d.vy *= 0.65;
                }
              }
            }
          }
          if (absorbed) continue;

          // Sea-glass star wetting
          for (let s = 0; s < stars.length; s++) {
            const st = stars[s];
            if (st.collected) continue;
            const dx = d.x - st.x;
            const dy = d.y - st.y;
            if (dx * dx + dy * dy <= 30 * 30) {
              st.wetness += 1;
              if (st.wetness >= 8) {
                st.collected = true;
                world.starsCollected++;
                if (callbacks.onStarCollect) callbacks.onStarCollect(st);
              }
            }
          }

          // Recycle once droplet flows deep into the ocean surf (keeps channel full and CPU light)
          if (d.y > OCEAN_Y + 46 || d.y > H + 20) {
            drops.splice(i, 1);
          }
        }

        // Rebuild spatial hash after droplet movement & removal so stream queries are exact
        bucketHead.fill(-1);
        for (let i = 0; i < drops.length; i++) {
          const d = drops[i];
          if (d.airborne > 0) continue;
          const bx = clamp((d.x / HCELL) | 0, 0, HGW - 1);
          const by = clamp((d.y / HCELL) | 0, 0, HGH - 1);
          const bIdx = by * HGW + bx;
          bucketNext[i] = bucketHead[bIdx];
          bucketHead[bIdx] = i;
        }

        // Helper to query nearby water velocity & count around an entity
        function sampleStream(x, y, rad) {
          const r2 = rad * rad;
          let count = 0;
          let svx = 0;
          let svy = 0;
          const bx0 = clamp(((x - rad) / HCELL) | 0, 0, HGW - 1);
          const bx1 = clamp(((x + rad) / HCELL) | 0, 0, HGW - 1);
          const by0 = clamp(((y - rad) / HCELL) | 0, 0, HGH - 1);
          const by1 = clamp(((y + rad) / HCELL) | 0, 0, HGH - 1);
          for (let by = by0; by <= by1; by++) {
            for (let bx = bx0; bx <= bx1; bx++) {
              let idx = bucketHead[by * HGW + bx];
              while (idx !== -1) {
                const d = drops[idx];
                const dx = d.x - x;
                const dy = d.y - y;
                if (dx * dx + dy * dy <= r2) {
                  count++;
                  svx += d.vx;
                  svy += d.vy;
                }
                idx = bucketNext[idx];
              }
            }
          }
          return count > 0 ? { count, vx: svx / count, vy: svy / count } : { count: 0, vx: 0, vy: 0 };
        }

        // 5. Update Pearls & Crab satisfaction
        for (const p of pearls) {
          if (p.delivered) continue;
          const stream = sampleStream(p.x, p.y, 38);
          if (!p.awake) {
            if (stream.count > 0) {
              p.wetness += stream.count;
              if (p.wetness >= 6) p.awake = true;
            }
            continue;
          }

          if (p.airborne > 0) {
            p.airborne--;
            if (p.jetTimer > 0) {
              p.jetTimer--;
              p.vy += 0.04;
            } else {
              p.vy += 0.16;
            }
            p.x += p.vx;
            p.y += p.vy;
          } else {
            if (p.jetTimer > 0) {
              p.jetTimer--;
              p.vy += 0.04;
            } else {
              p.vy += 0.16;
              if (stream.count > 0) {
                p.vx += (stream.vx * 1.15 - p.vx) * 0.18;
                p.vy += (stream.vy * 1.1 + 0.25 - p.vy) * 0.16;
              }
              p.vx *= 0.975;
              p.vy *= 0.975;
            }
            p.x += p.vx;
            p.y += p.vy;
            resolveTerrain(p, p.r, 0.12);
            applyGizmos(p, tick, true);
          }

          // Check delivery to blocking crab
          for (const cr of crabs) {
            if (cr.happy) continue;
            if (Math.hypot(p.x - cr.x, p.y - cr.y) <= cr.r + p.r + 18) {
              p.delivered = true;
              cr.happy = true;
              if (callbacks.onCrabHappy) callbacks.onCrabHappy(cr);
              break;
            }
          }
        }

        // 6. Update Fish Friends
        let rescuedTotal = 0;
        for (let fi = 0; fi < fishes.length; fi++) {
          const f = fishes[fi];
          if (f.rescued) {
            rescuedTotal++;
            // Joyful swimming cruise in the bottom ocean surf
            f.x += f.facing * 1.5;
            if (f.x > W - 90) f.facing = -1;
            if (f.x < 90) f.facing = 1;
            f.y = OCEAN_Y + 52 + Math.sin(tick * 0.07 + f.wigglePhase) * 10;
            f.angle = f.facing > 0 ? 0.05 * Math.sin(tick * 0.12) : Math.PI - 0.05 * Math.sin(tick * 0.12);
            continue;
          }

          const stream = sampleStream(f.x, f.y, 44);
          if (!f.awake) {
            if (stream.count > 0) {
              f.wetness += stream.count;
              if (f.wetness >= 8) {
                f.awake = true;
                f.vy = Math.max(f.vy, 1.2);
                if (callbacks.onFishWake) callbacks.onFishWake(f);
              }
            }
            continue;
          }

          if (f.airborne > 0) {
            f.airborne--;
            if (f.jetTimer > 0) {
              f.jetTimer--;
              f.vy += 0.04;
            } else {
              f.vy += 0.16;
            }
            f.x += f.vx;
            f.y += f.vy;
          } else {
            if (f.jetTimer > 0) {
              f.jetTimer--;
              f.vy += 0.04;
              f.vx *= 0.99;
              f.vy *= 0.99;
            } else {
              f.vy += 0.155;
              if (stream.count > 0) {
                f.vx += (stream.vx * 1.22 - f.vx) * 0.18;
                f.vy += (stream.vy * 1.15 + 0.28 - f.vy) * 0.16;
              } else {
                f.vx *= 0.96;
                f.vy *= 0.96;
              }
            }
            const spd = Math.hypot(f.vx, f.vy);
            const maxSpd = f.jetTimer > 0 ? 11.2 : 6.8;
            if (spd > maxSpd) {
              f.vx = (f.vx / spd) * maxSpd;
              f.vy = (f.vy / spd) * maxSpd;
            }
            f.x += f.vx;
            f.y += f.vy;
            resolveTerrain(f, f.r, 0.06);
            applyGizmos(f, tick, true);
          }

          if (Math.abs(f.vx) > 0.35) {
            f.facing = f.vx >= 0 ? 1 : -1;
          }
          f.angle = Math.atan2(f.vy, Math.abs(f.vx) + 1.8) * 0.55;

          // Fish also collects sea-glass stars directly on contact
          for (const st of stars) {
            if (!st.collected && Math.hypot(f.x - st.x, f.y - st.y) <= f.r + st.r + 8) {
              st.collected = true;
              world.starsCollected++;
              if (callbacks.onStarCollect) callbacks.onStarCollect(st);
            }
          }

          // Check arrival in the ocean surf!
          if (f.y >= OCEAN_Y + 4 && f.airborne <= 2) {
            f.rescued = true;
            f.rescuedTick = tick;
            rescuedTotal++;
            if (callbacks.onFishHome) callbacks.onFishHome(f, rescuedTotal - 1);
          }
        }

        world.rescuedCount = rescuedTotal;
        if (world.state === "playing" && fishes.length > 0 && rescuedTotal === fishes.length) {
          world.state = "won";
          if (callbacks.onWin) callbacks.onWin(world);
        }
      },
    };

    return world;
  }

  return {
    W,
    H,
    CELL,
    GW,
    GH,
    SAND_TOP,
    OCEAN_Y,
    CELL_OPEN,
    CELL_SAND,
    CELL_ROCK,
    DIG_RADIUS,
    createWorld,
    sdOrientedBox,
  };
});
