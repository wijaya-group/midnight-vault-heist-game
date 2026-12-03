// MIDNIGHT VAULT — every pixel is drawn in canvas code: floor, walls, props,
// characters, vision cones, loot, the HUD and the title / win / lose screens.

const VaultRender = (function () {
  const W = 1280, H = 720, HUD = 64;
  const GOLD = '#f5c542', TEAL = '#2dd4bf', INK = '#05070d';

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function text(ctx, s, x, y, font, color, align) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }

  // A name label with a dark pill behind it, so it stays readable over
  // cones, carpets and other actors. Always centred on (x, y).
  function label(ctx, s, x, y, font, color) {
    ctx.font = font;
    const w = ctx.measureText(s).width;
    ctx.fillStyle = 'rgba(4,6,13,0.72)';
    rr(ctx, x - w / 2 - 6, y - 9, w + 12, 18, 9);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }

  function fmtTime(sec) {
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  // ---------------------------------------------------------------- floor --
  function drawFloor(ctx, t) {
    ctx.fillStyle = '#0b0f1e';
    ctx.fillRect(0, HUD, W, H - HUD);
    const tile = 64;
    for (let y = HUD; y < H; y += tile) {
      for (let x = 0; x < W; x += tile) {
        const even = ((x / tile) + (y / tile)) % 2 === 0;
        ctx.fillStyle = even ? '#0e1428' : '#0c1122';
        ctx.fillRect(x, y, tile, tile);
      }
    }
    // faint marble veins, a little stronger so the floor reads as marble
    ctx.strokeStyle = 'rgba(120,140,200,0.09)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 14; i++) {
      const y = HUD + 40 + i * 46;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(300, y + 14, 700, y - 18, 1280, y + 8);
      ctx.stroke();
    }
    // gold trim along the room edge
    ctx.strokeStyle = 'rgba(245,197,66,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(6, HUD + 6, W - 12, H - HUD - 12);
  }

  function drawProps(ctx, room) {
    for (const p of room.props) {
      if (p.kind === 'carpet') {
        ctx.fillStyle = '#3d1530';
        rr(ctx, p.x, p.y, p.w, p.h, 8);
        ctx.fill();
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.7;
        rr(ctx, p.x + 8, p.y + 8, p.w - 16, p.h - 16, 6);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (p.kind === 'sofa') {
        ctx.fillStyle = '#5b2333';
        rr(ctx, p.x, p.y, p.w, p.h, 10);
        ctx.fill();
        ctx.fillStyle = '#7a2f45';
        rr(ctx, p.x + 6, p.y + 6, p.w - 12, p.h * 0.4, 8);
        ctx.fill();
      } else if (p.kind === 'plant') {
        ctx.fillStyle = '#123524';
        ctx.beginPath();
        ctx.arc(p.x + 30, p.y + 30, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1f7a4d';
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(p.x + 30 + Math.cos(a) * 14, p.y + 30 + Math.sin(a) * 14, 12, 5, a, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (p.kind === 'pedestal') {
        ctx.fillStyle = '#232a44';
        ctx.fillRect(p.x - 16, p.y - 14, 32, 28);
        ctx.fillStyle = '#39415f';
        ctx.fillRect(p.x - 16, p.y - 18, 32, 6);
      } else if (p.kind === 'painting') {
        ctx.fillStyle = '#2a1f0d';
        ctx.fillRect(p.x - 20, p.y - 14, 40, 28);
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 3;
        ctx.strokeRect(p.x - 20, p.y - 14, 40, 28);
        ctx.fillStyle = '#7fb3d5';
        ctx.fillRect(p.x - 15, p.y - 9, 30, 18);
        ctx.fillStyle = '#e8c96a';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawWalls(ctx, room) {
    for (const w of room.walls) {
      ctx.fillStyle = '#2b3048';
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = '#3d4364';
      ctx.fillRect(w.x, w.y, w.w, 4);
      ctx.strokeStyle = 'rgba(245,197,66,0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1);
    }
    // outer walls
    ctx.fillStyle = '#2b3048';
    ctx.fillRect(0, HUD, W, 8);
    ctx.fillRect(0, H - 8, W, 8);
    ctx.fillRect(0, HUD, 8, H - HUD);
    ctx.fillRect(W - 8, HUD, 8, H - HUD);
  }

  // ---------------------------------------------------------------- loot ---
  function drawDiamond(ctx, x, y, t, taken) {
    if (taken) return;
    const pulse = 1 + Math.sin(t * 3) * 0.12;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#aef7ff';
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(16, -4);
    ctx.lineTo(0, 20);
    ctx.lineTo(-16, -4);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#e8fdff';
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(9, -4);
    ctx.lineTo(0, 8);
    ctx.lineTo(-9, -4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-16, -4);
    ctx.lineTo(16, -4);
    ctx.stroke();
    ctx.restore();
    label(ctx, 'AURORA DIAMOND', x, y - 34, 'bold 11px Georgia', '#aef7ff');
  }

  function drawLoot(ctx, item, t) {
    if (item.taken) return;
    const bob = Math.sin(t * 2.4 + item.x) * 3;
    if (item.kind === 'gold') {
      ctx.save();
      ctx.translate(item.x, item.y + bob);
      ctx.shadowColor = GOLD;
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#d9a521';
      ctx.beginPath();
      ctx.moveTo(-13, 8);
      ctx.lineTo(-8, -8);
      ctx.lineTo(8, -8);
      ctx.lineTo(13, 8);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffe27a';
      ctx.fillRect(-7, -6, 14, 4);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(item.x, item.y + bob);
      ctx.shadowColor = GOLD;
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#2a1f0d';
      ctx.fillRect(-15, -11, 30, 22);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2;
      ctx.strokeRect(-15, -11, 30, 22);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#7fb3d5';
      ctx.fillRect(-11, -7, 22, 14);
      ctx.fillStyle = '#e8c96a';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    label(ctx, item.label.toUpperCase(), item.x, item.y + 26, '10px Georgia', 'rgba(232,201,106,0.9)');
  }

  function drawExit(ctx, room, diamondTaken, t) {
    const e = room.exit;
    const open = diamondTaken;
    const glow = open ? 0.55 + Math.sin(t * 4) * 0.25 : 0.25;
    ctx.save();
    ctx.globalAlpha = glow;
    ctx.fillStyle = open ? TEAL : '#ff5d5d';
    ctx.fillRect(e.x - 6, e.y - 6, e.w + 12, e.h + 12);
    ctx.restore();
    ctx.fillStyle = open ? '#0f3d38' : '#3d0f0f';
    ctx.fillRect(e.x, e.y, e.w, e.h);
    ctx.strokeStyle = open ? TEAL : '#ff5d5d';
    ctx.lineWidth = 2;
    ctx.strokeRect(e.x, e.y, e.w, e.h);
    text(ctx, open ? 'EXIT' : 'LOCKED', e.x + e.w / 2, e.y + e.h / 2, 'bold 13px Georgia', open ? TEAL : '#ff8d8d', 'center');
    label(ctx, e.label, e.x + e.w / 2, e.y + e.h + 14, '9px Georgia', 'rgba(200,210,240,0.65)');
  }

  // ------------------------------------------------------------- actors ----
  function drawCone(ctx, poly, color, alpha) {
    ctx.beginPath();
    ctx.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.5;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawGuard(ctx, g, t) {
    // body
    ctx.save();
    ctx.shadowColor = g.color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = g.color;
    ctx.beginPath();
    ctx.arc(g.x, g.y, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    // uniform ring + cap brim pointing where he faces
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(g.x, g.y, 15, 0, Math.PI * 2);
    ctx.stroke();
    const fx = Math.cos((g.facing * Math.PI) / 180), fy = Math.sin((g.facing * Math.PI) / 180);
    ctx.strokeStyle = '#10131f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(g.x + fx * 8, g.y + fy * 8);
    ctx.lineTo(g.x + fx * 20, g.y + fy * 20);
    ctx.stroke();
    // eyes
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(g.x + fx * 5 - fy * 5, g.y + fy * 5 + fx * 5, 2.2, 0, Math.PI * 2);
    ctx.arc(g.x + fx * 5 + fy * 5, g.y + fy * 5 - fx * 5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // name below the guard, so it never collides with the thief's label above
    label(ctx, g.name.toUpperCase() + ' — GUARD', g.x, g.y + 32, 'bold 10px Georgia', 'rgba(255,150,150,0.9)');
    if (g.alert > 0.25) {
      text(ctx, '!', g.x, g.y - 40, 'bold 20px Georgia', '#ff3b3b', 'center');
    }
  }

  function drawCamera(ctx, cam, t) {
    const fx = Math.cos((cam.angle * Math.PI) / 180), fy = Math.sin((cam.angle * Math.PI) / 180);
    ctx.save();
    // mount bracket to the nearest wall edge, so the camera reads as hardware
    ctx.strokeStyle = '#4a5068';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cam.x, cam.y);
    if (cam.y < 100) ctx.lineTo(cam.x, cam.y - 10);
    else if (cam.x < 20) ctx.lineTo(cam.x - 10, cam.y);
    else if (cam.x > 1260) ctx.lineTo(cam.x + 10, cam.y);
    else ctx.lineTo(cam.x, cam.y - 10);
    ctx.stroke();
    // housing: a real body with a gold rim, not a bare dot
    ctx.fillStyle = '#3a3f58';
    ctx.beginPath();
    ctx.arc(cam.x, cam.y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffb020';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cam.x, cam.y, 12, 0, Math.PI * 2);
    ctx.stroke();
    // lens pointing where it looks
    ctx.fillStyle = '#ffb020';
    ctx.beginPath();
    ctx.arc(cam.x + fx * 8, cam.y + fy * 8, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(cam.x + fx * 8, cam.y + fy * 8, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // blinking recording dot on the back of the housing
    if (Math.sin(t * 5) > 0) {
      ctx.fillStyle = '#ff3b3b';
      ctx.beginPath();
      ctx.arc(cam.x - fx * 10, cam.y - fy * 10, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    label(ctx, 'CAM', cam.x + fx * 32, cam.y + fy * 32, 'bold 9px Georgia', 'rgba(255,176,32,0.95)');
  }

  function drawThief(ctx, p, t, sneaking) {
    const bob = sneaking ? 0 : Math.sin(t * 9) * 1.5;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.shadowColor = TEAL;
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#14b8a6';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    // hood
    ctx.fillStyle = '#0d9488';
    ctx.beginPath();
    ctx.arc(0, -2, 11, Math.PI, Math.PI * 2);
    ctx.fill();
    // mask + eyes
    ctx.fillStyle = '#062a26';
    ctx.fillRect(-8, -3, 16, 5);
    ctx.fillStyle = '#e6fffa';
    ctx.beginPath();
    ctx.arc(-3.5, -0.5, 1.8, 0, Math.PI * 2);
    ctx.arc(3.5, -0.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // facing tick
    const fx = Math.cos((p.facing * Math.PI) / 180), fy = Math.sin((p.facing * Math.PI) / 180);
    ctx.strokeStyle = '#e6fffa';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(fx * 8, fy * 8);
    ctx.lineTo(fx * 17, fy * 17);
    ctx.stroke();
    ctx.restore();
    label(ctx, 'VESPER — THIEF', p.x, p.y - 26, 'bold 10px Georgia', 'rgba(45,212,191,0.95)');
  }

  function drawSmoke(ctx, smoke) {
    for (const s of smoke) {
      const a = Math.max(0, s.life / s.maxLife) * 0.55;
      ctx.fillStyle = 'rgba(180,190,210,' + a.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(220,228,240,' + (a * 0.6).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(s.x - s.r * 0.3, s.y - s.r * 0.2, s.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawParticles(ctx, parts) {
    for (const p of parts) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ----------------------------------------------------------------- HUD ---
  function drawHud(ctx, s) {
    ctx.fillStyle = '#070a14';
    ctx.fillRect(0, 0, W, HUD);
    ctx.strokeStyle = 'rgba(245,197,66,0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, HUD - 0.5);
    ctx.lineTo(W, HUD - 0.5);
    ctx.stroke();

    text(ctx, 'MIDNIGHT VAULT', 16, 20, 'bold 20px Georgia', GOLD);
    text(ctx, s.room.name, 16, 44, '11px Georgia', 'rgba(200,210,240,0.75)');

    // Alarm meter — the heart of the HUD.
    const ax = 470, aw = 340;
    text(ctx, 'ALARM', ax, 18, 'bold 13px Georgia', '#ff8d8d');
    const lvl = s.alarm / 100;
    const grad = ctx.createLinearGradient(ax, 0, ax + aw, 0);
    grad.addColorStop(0, '#2dd4bf');
    grad.addColorStop(0.55, '#f5c542');
    grad.addColorStop(1, '#ff3b3b');
    ctx.fillStyle = '#1a2036';
    rr(ctx, ax, 28, aw, 16, 8);
    ctx.fill();
    if (lvl > 0.01) {
      ctx.fillStyle = grad;
      rr(ctx, ax, 28, Math.max(10, aw * lvl), 16, 8);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    rr(ctx, ax, 28, aw, 16, 8);
    ctx.stroke();
    text(ctx, Math.round(s.alarm) + '%', ax + aw + 10, 36, 'bold 13px Georgia', lvl > 0.7 ? '#ff5d5d' : '#e8ecf8');
    text(ctx, s.diamondTaken ? '◆ DIAMOND SECURED — REACH THE EXIT' : '◆ STEAL THE AURORA DIAMOND', 640, 56, '11px Georgia', s.diamondTaken ? TEAL : '#aef7ff', 'center');

    text(ctx, 'TIME  ' + fmtTime(s.time), 1050, 18, 'bold 14px Georgia', '#e8ecf8', 'right');
    text(ctx, 'SCORE  ' + s.score, 1050, 40, 'bold 14px Georgia', GOLD, 'right');
    const got = s.loot.filter((l) => l.taken).length;
    text(ctx, 'LOOT  ' + got + '/' + s.loot.length, 1264, 18, 'bold 13px Georgia', '#e8ecf8', 'right');
    text(ctx, 'SMOKE [Q] ×' + s.smokeLeft + '    EMP [F] ×' + s.empLeft, 1264, 40, '11px Georgia', 'rgba(200,210,240,0.8)', 'right');
    text(ctx, 'WASD move · SHIFT sneak · E grab · M mute', 640, 18, '10px Georgia', 'rgba(160,170,200,0.55)', 'center');
  }

  function vignette(ctx) {
    const g = ctx.createRadialGradient(640, 360, 320, 640, 360, 780);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // -------------------------------------------------------------- screens --
  function overlay(ctx, alpha) {
    ctx.fillStyle = 'rgba(4,6,13,' + alpha + ')';
    ctx.fillRect(0, 0, W, H);
  }

  function drawTitle(ctx, s) {
    overlay(ctx, 0.82);
    text(ctx, 'MIDNIGHT VAULT', 640, 190, 'bold 64px Georgia', GOLD, 'center');
    text(ctx, 'A CINEMATIC NIGHT HEIST', 640, 240, '16px Georgia', TEAL, 'center');
    text(ctx, 'You are Vesper, master thief. Cross three guarded rooms, steal the', 640, 300, '17px Georgia', '#e8ecf8', 'center');
    text(ctx, 'Aurora Diamond in each, and slip out before the alarm hits 100%.', 640, 326, '17px Georgia', '#e8ecf8', 'center');
    text(ctx, 'WASD / arrows — move      SHIFT — sneak (harder to spot)', 640, 392, '15px Georgia', '#c8d2f0', 'center');
    text(ctx, 'E — grab loot      Q — smoke pellet      F — EMP the cameras', 640, 420, '15px Georgia', '#c8d2f0', 'center');
    text(ctx, 'Guards and cameras sweep vision cones — stay out of the light.', 640, 448, '15px Georgia', '#ffb0b0', 'center');
    const blink = Math.sin(s.t * 4) > -0.2;
    if (blink) text(ctx, '— PRESS ENTER OR CLICK TO BEGIN —', 640, 520, 'bold 18px Georgia', '#ffffff', 'center');
    if (s.best > 0) text(ctx, 'Best heist so far: ' + s.best + ' points', 640, 566, '14px Georgia', GOLD, 'center');
  }

  function drawRoomClear(ctx, s) {
    overlay(ctx, 0.72);
    text(ctx, 'ROOM CLEAR', 640, 260, 'bold 52px Georgia', TEAL, 'center');
    text(ctx, 'The diamond is yours. The night is still young.', 640, 316, '17px Georgia', '#e8ecf8', 'center');
    text(ctx, 'Room bonus: +' + s.lastBonus + '   ·   Score: ' + s.score, 640, 366, '18px Georgia', GOLD, 'center');
    const blink = Math.sin(s.t * 4) > -0.2;
    if (blink) text(ctx, s.roomIndex + 1 < 3 ? '— PRESS ENTER FOR THE NEXT ROOM —' : '— PRESS ENTER FOR THE FINALE —', 640, 440, 'bold 17px Georgia', '#ffffff', 'center');
  }

  function drawCaught(ctx, s) {
    overlay(ctx, 0.78);
    text(ctx, 'CAUGHT!', 640, 250, 'bold 60px Georgia', '#ff3b3b', 'center');
    text(ctx, 'The alarm hit 100%. The gallery locks down and the night ends.', 640, 312, '17px Georgia', '#e8ecf8', 'center');
    text(ctx, 'Score: ' + s.score + '   ·   Room: ' + s.room.name, 640, 360, '17px Georgia', GOLD, 'center');
    const blink = Math.sin(s.t * 4) > -0.2;
    if (blink) text(ctx, '— PRESS R TO TRY THE ROOM AGAIN —', 640, 440, 'bold 17px Georgia', '#ffffff', 'center');
  }

  function drawWin(ctx, s) {
    // The headline must match what the player actually did: claiming a
    // "perfect" heist while holding 1 of 10 loot reads as a contradiction.
    overlay(ctx, 0.82);
    const got = s.lootTakenTotal, total = s.lootTotal;
    let title, sub;
    if (got >= total) {
      title = 'THE PERFECT HEIST';
      sub = 'Every jewel. Every painting. Not a single alarm that mattered.';
    } else if (got >= 4) {
      title = 'A CLEAN GETAWAY';
      sub = 'Three diamonds and a bag of gold. The night is yours.';
    } else {
      title = 'THE GETAWAY';
      sub = 'Three diamonds secured. The rest can wait for another night.';
    }
    text(ctx, title, 640, 220, 'bold 56px Georgia', GOLD, 'center');
    text(ctx, sub, 640, 282, '18px Georgia', '#e8ecf8', 'center');
    text(ctx, 'FINAL SCORE  ' + s.score, 640, 350, 'bold 26px Georgia', TEAL, 'center');
    text(ctx, 'Total time  ' + fmtTime(s.time) + '   ·   Loot taken  ' + s.lootTakenTotal + '/' + s.lootTotal, 640, 396, '16px Georgia', '#c8d2f0', 'center');
    const blink = Math.sin(s.t * 4) > -0.2;
    if (blink) text(ctx, '— PRESS ENTER TO STEAL AGAIN —', 640, 470, 'bold 17px Georgia', '#ffffff', 'center');
  }

  // ---------------------------------------------------------------- main ---
  function drawScene(ctx, s) {
    drawFloor(ctx, s.t);
    drawProps(ctx, s.room);
    drawWalls(ctx, s.room);
    drawExit(ctx, s.room, s.diamondTaken, s.t);
    drawDiamond(ctx, s.room.diamond.x, s.room.diamond.y, s.t, s.diamondTaken);
    for (const item of s.loot) drawLoot(ctx, item, s.t);
    // vision cones first, under the actors
    for (const g of s.guards) {
      const poly = conePolygon(g.x, g.y, g.facing, 35, 230, s.room.walls);
      drawCone(ctx, poly, g.alert > 0.25 ? 'rgba(255,60,60,0.30)' : 'rgba(255,120,80,0.20)', 1);
    }
    for (const c of s.cameras) {
      if (c.disabled > 0) continue;
      const poly = conePolygon(c.x, c.y, c.angle, 30, c.range, s.room.walls);
      drawCone(ctx, poly, 'rgba(255,176,32,0.28)', 1);
    }
    drawSmoke(ctx, s.smoke);
    for (const c of s.cameras) drawCamera(ctx, c, s.t);
    for (const g of s.guards) drawGuard(ctx, g, s.t);
    drawThief(ctx, s.player, s.t, s.sneaking);
    drawParticles(ctx, s.particles);
    drawHud(ctx, s);
    vignette(ctx);
    if (s.state === 'title') drawTitle(ctx, s);
    else if (s.state === 'roomclear') drawRoomClear(ctx, s);
    else if (s.state === 'caught') drawCaught(ctx, s);
    else if (s.state === 'win') drawWin(ctx, s);
  }

  return { drawScene, fmtTime };
})();
