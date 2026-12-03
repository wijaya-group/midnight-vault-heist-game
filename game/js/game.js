// MIDNIGHT VAULT — game state, input, patrols, detection, alarm, tools,
// scoring and the deterministic test hook used by the screenshot driver.

(function () {
  'use strict';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  const S = {
    state: 'title',
    t: 0,            // global clock (seconds, always advances)
    time: 0,         // total heist time (seconds, only while playing)
    roomTime: 0,     // time in the current room
    score: 0,
    alarm: 0,
    roomIndex: 0,
    room: VAULT_ROOMS[0],
    player: { x: 110, y: 640, facing: 0, r: 14 },
    guards: [],
    cameras: [],
    loot: [],
    diamondTaken: false,
    smoke: [],
    particles: [],
    smokeLeft: 3,
    empLeft: 2,
    sneaking: false,
    lastBonus: 0,
    best: 0,
    lootTakenTotal: 0,
    lootTotal: VAULT_ROOMS.reduce((n, r) => n + r.loot.length, 0),
    keys: {},
    seenNow: false,
    wasSeen: false,
    stepCount: 0,
  };

  // ------------------------------------------------------------ rooms ------
  function loadRoom(i) {
    S.roomIndex = i;
    S.room = VAULT_ROOMS[i];
    S.roomTime = 0;
    S.alarm = 0;
    S.diamondTaken = false;
    S.smoke = [];
    S.particles = [];
    S.smokeLeft = 3;
    S.empLeft = 2;
    S.player.x = S.room.start.x;
    S.player.y = S.room.start.y;
    S.player.facing = 0;
    S.guards = S.room.guards.map((g) => ({
      name: g.name, color: g.color, path: g.path, speed: g.speed,
      x: g.path[0][0], y: g.path[0][1], wp: 1, facing: 0, alert: 0,
    }));
    S.cameras = S.room.cameras.map((c) => ({
      x: c.x, y: c.y, base: c.base, arc: c.arc, range: c.range,
      rate: c.speed * 0.011, angle: c.base, disabled: 0,
    }));
    S.loot = S.room.loot.map((l) => ({ ...l, taken: false }));
  }

  function startGame() {
    S.score = 0;
    S.time = 0;
    S.best = S.best;
    loadRoom(0);
    S.state = 'playing';
    VaultAudio.unlock();
    VaultAudio.startMusic();
  }

  // ------------------------------------------------------------ input ------
  const MOVE_KEYS = { KeyW: 1, ArrowUp: 1, KeyA: 1, ArrowLeft: 1, KeyS: 1, ArrowDown: 1, KeyD: 1, ArrowRight: 1 };

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    S.keys[e.code] = true;
    VaultAudio.unlock();
    if (e.code === 'Enter') {
      if (S.state === 'title') startGame();
      else if (S.state === 'roomclear') nextRoom();
      else if (S.state === 'win') startGame();
    } else if (e.code === 'KeyR' && S.state === 'caught') {
      loadRoom(S.roomIndex);
      S.state = 'playing';
    } else if (e.code === 'KeyM') {
      VaultAudio.toggleMute();
    } else if (S.state === 'playing') {
      if (e.code === 'KeyE') grabNearby();
      else if (e.code === 'KeyQ') useSmoke();
      else if (e.code === 'KeyF') useEmp();
    }
    if (MOVE_KEYS[e.code]) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { S.keys[e.code] = false; });
  canvas.addEventListener('mousedown', () => {
    VaultAudio.unlock();
    if (S.state === 'title') startGame();
    else if (S.state === 'roomclear') nextRoom();
    else if (S.state === 'win') startGame();
  });

  function nextRoom() {
    if (S.roomIndex + 1 >= VAULT_ROOMS.length) {
      S.state = 'win';
      VaultAudio.win();
      S.best = Math.max(S.best, S.score);
      return;
    }
    loadRoom(S.roomIndex + 1);
    S.state = 'playing';
  }

  // ----------------------------------------------------------- actions -----
  function grabNearby() {
    const p = S.player;
    if (!S.diamondTaken) {
      const d = S.room.diamond;
      if (Math.hypot(p.x - d.x, p.y - d.y) < 44) {
        S.diamondTaken = true;
        S.score += 1000;
        VaultAudio.diamond();
        burst(d.x, d.y, '#aef7ff');
        return;
      }
    }
    for (const item of S.loot) {
      if (!item.taken && Math.hypot(p.x - item.x, p.y - item.y) < 38) {
        item.taken = true;
        S.lootTakenTotal++;
        S.score += item.value;
        VaultAudio.pickup();
        burst(item.x, item.y, '#f5c542');
        return;
      }
    }
  }

  function useSmoke() {
    if (S.smokeLeft <= 0) return;
    S.smokeLeft--;
    S.score = Math.max(0, S.score - 50);
    S.smoke.push({ x: S.player.x, y: S.player.y, r: 72, life: 4, maxLife: 4 });
    VaultAudio.smoke();
  }

  function useEmp() {
    if (S.empLeft <= 0) return;
    S.empLeft--;
    S.score = Math.max(0, S.score - 75);
    for (const c of S.cameras) c.disabled = 6;
    VaultAudio.emp();
  }

  function burst(x, y, color) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.random() * 0.5;
      const sp = 40 + Math.random() * 90;
      S.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0.7, maxLife: 0.7, size: 2 + Math.random() * 3, color,
      });
    }
  }

  // ---------------------------------------------------------- detection ----
  function watcherSees(wx, wy, facing, halfDeg, range, sneak) {
    const effRange = sneak ? range * 0.62 : range;
    const p = S.player;
    const d = Math.hypot(p.x - wx, p.y - wy);
    if (d > effRange) return { seen: false, dist: d };
    const seen = canSee(wx, wy, facing, halfDeg, effRange, p.x, p.y, S.room.walls, S.smoke);
    return { seen, dist: d };
  }

  // ------------------------------------------------------------- update ----
  function update(dt) {
    S.t += dt;
    if (S.state !== 'playing') {
      // Keep the world alive behind overlays so screenshots stay vivid.
      for (const g of S.guards) patrolGuard(g, dt * 0.4);
      for (const c of S.cameras) sweepCamera(c, dt * 0.4);
      updateParticles(dt);
      return;
    }
    S.time += dt;
    S.roomTime += dt;

    // --- player movement
    const p = S.player;
    let mx = 0, my = 0;
    if (S.keys.KeyW || S.keys.ArrowUp) my -= 1;
    if (S.keys.KeyS || S.keys.ArrowDown) my += 1;
    if (S.keys.KeyA || S.keys.ArrowLeft) mx -= 1;
    if (S.keys.KeyD || S.keys.ArrowRight) mx += 1;
    S.sneaking = !!(S.keys.ShiftLeft || S.keys.ShiftRight);
    if (mx || my) {
      const len = Math.hypot(mx, my);
      const sp = (S.sneaking ? 96 : 172) * dt;
      p.x += (mx / len) * sp;
      p.y += (my / len) * sp;
      p.facing = (Math.atan2(my, mx) * 180) / Math.PI;
      const fixed = collideCircle(p.x, p.y, p.r, S.room.walls);
      p.x = fixed.x;
      p.y = fixed.y;
      if (S.stepCount % 14 === 0 && !S.sneaking) VaultAudio.step();
    }
    S.stepCount++;

    // --- guards patrol + watch
    let anySeen = false;
    for (const g of S.guards) {
      patrolGuard(g, dt);
      const res = watcherSees(g.x, g.y, g.facing, 35, 230, S.sneaking);
      g.alert = res.seen ? Math.min(1, g.alert + dt * 3) : Math.max(0, g.alert - dt * 1.2);
      if (res.seen) {
        anySeen = true;
        S.alarm += (18 + 26 * (1 - res.dist / 230)) * dt;
      }
    }

    // --- cameras sweep + watch
    for (const c of S.cameras) {
      if (c.disabled > 0) { c.disabled -= dt; continue; }
      sweepCamera(c, dt);
      const res = watcherSees(c.x, c.y, c.angle, 30, c.range, S.sneaking);
      if (res.seen) {
        anySeen = true;
        S.alarm += (13 + 15 * (1 - res.dist / c.range)) * dt;
      }
    }

    if (anySeen && !S.wasSeen) VaultAudio.spotted();
    S.seenNow = anySeen;
    S.wasSeen = anySeen;

    if (!anySeen) S.alarm = Math.max(0, S.alarm - 12 * dt);
    S.alarm = Math.min(100, S.alarm);
    VaultAudio.setAlarm(S.alarm / 100);

    // --- smoke + particles decay
    for (const s of S.smoke) s.life -= dt;
    S.smoke = S.smoke.filter((s) => s.life > 0);
    updateParticles(dt);

    // --- exit
    if (S.diamondTaken) {
      const e = S.room.exit;
      if (p.x > e.x - 8 && p.x < e.x + e.w + 8 && p.y > e.y - 8 && p.y < e.y + e.h + 8) {
        const bonus = Math.max(0, Math.round((S.room.par - S.roomTime) * 10));
        S.lastBonus = bonus;
        S.score += bonus;
        VaultAudio.roomClear();
        VaultAudio.setAlarm(0);
        if (S.roomIndex + 1 >= VAULT_ROOMS.length) {
          S.state = 'win';
          VaultAudio.win();
          S.best = Math.max(S.best, S.score);
        } else {
          S.state = 'roomclear';
        }
      }
    }

    // --- caught
    if (S.alarm >= 100) {
      S.state = 'caught';
      VaultAudio.caught();
      VaultAudio.setAlarm(0);
      VaultAudio.stopMusic();
    }
  }

  function patrolGuard(g, dt) {
    const target = g.path[g.wp];
    const dx = target[0] - g.x, dy = target[1] - g.y;
    const d = Math.hypot(dx, dy);
    if (d < 3) {
      g.wp = (g.wp + 1) % g.path.length;
      return;
    }
    const step = Math.min(d, g.speed * dt);
    g.x += (dx / d) * step;
    g.y += (dy / d) * step;
    g.facing = (Math.atan2(dy, dx) * 180) / Math.PI;
  }

  function sweepCamera(c, dt) {
    c.angle = c.base + c.arc * Math.sin(S.t * c.rate * 2.4);
  }

  function updateParticles(dt) {
    for (const p of S.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }
    S.particles = S.particles.filter((p) => p.life > 0);
  }

  // -------------------------------------------------------------- loop -----
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    VaultRender.drawScene(ctx, S);
    requestAnimationFrame(frame);
  }

  // --------------------------------------------------------- test hook -----
  // Deterministic control for play-tests and screenshots. Every staged
  // scene is a real, reachable game state drawn by the game's own renderer.
  window.__heist = {
    state: function () {
      return {
        state: S.state, time: +S.time.toFixed(2), roomTime: +S.roomTime.toFixed(2),
        score: S.score, alarm: +S.alarm.toFixed(1), roomIndex: S.roomIndex,
        diamondTaken: S.diamondTaken,
        player: { x: Math.round(S.player.x), y: Math.round(S.player.y), facing: Math.round(S.player.facing) },
        guards: S.guards.map((g) => ({ name: g.name, x: Math.round(g.x), y: Math.round(g.y), facing: Math.round(g.facing), alert: +g.alert.toFixed(2) })),
        cameras: S.cameras.map((c) => ({ x: c.x, y: c.y, angle: +c.angle.toFixed(1), disabled: +c.disabled.toFixed(1) })),
        loot: S.loot.map((l) => ({ kind: l.kind, taken: l.taken })),
        smokeLeft: S.smokeLeft, empLeft: S.empLeft, smoke: S.smoke.length,
        lootTaken: S.loot.filter((l) => l.taken).length,
      };
    },
    // Advance the simulation by dtMs in 16ms ticks (headless rAF is ~2fps).
    step: function (dtMs) {
      const n = Math.max(1, Math.round(dtMs / 16));
      for (let i = 0; i < n; i++) update(0.016);
      VaultRender.drawScene(ctx, S);
    },
    start: function () { startGame(); },
    key: function (code, down) { S.keys[code] = !!down; },
    teleport: function (x, y) { S.player.x = x; S.player.y = y; },
    setAlarm: function (v) { S.alarm = v; },
    setTime: function (v) { S.time = v; },
    setScore: function (v) { S.score = v; },
    room: function (i) { loadRoom(i); S.state = 'playing'; },
    grab: function () { grabNearby(); },
    useSmoke: function () { useSmoke(); },
    useEmp: function () { useEmp(); },
    retry: function () { loadRoom(S.roomIndex); S.state = 'playing'; },
    next: function () { nextRoom(); },
    // Stage the cover frame: thief mid-room, guards and cameras sweeping,
    // diamond glowing, alarm partway up — all through normal game state.
    stageCover: function () {
      startGame();
      S.player.x = 640; S.player.y = 480; S.player.facing = -70;
      S.time = 47; S.score = 1250; S.alarm = 42;
      S.guards[0].x = 420; S.guards[0].y = 520; S.guards[0].facing = 10;
      S.guards[1].x = 1080; S.guards[1].y = 330; S.guards[1].facing = 180;
      S.loot[0].taken = true;
      this.step(900);
    },
  };

  loadRoom(0);
  requestAnimationFrame(frame);
})();
