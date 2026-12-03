// MIDNIGHT VAULT — sight geometry: cones, line of sight, wall blocking.
// All angles in degrees, 0 = east, 90 = south (canvas y grows downwards).

function deg2rad(d) { return (d * Math.PI) / 180; }

function angleDiff(a, b) {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

function dist2(ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  return dx * dx + dy * dy;
}

// Does segment (x1,y1)-(x2,y2) hit rectangle r? (slab test)
function segmentHitsRect(x1, y1, x2, y2, r) {
  const dx = x2 - x1, dy = y2 - y1;
  let tmin = 0, tmax = 1;
  const axes = [
    [dx, x1 - r.x],
    [dy, y1 - r.y],
  ];
  const spans = [r.w, r.h];
  for (let i = 0; i < 2; i++) {
    const d = axes[i][0], o = axes[i][1], span = spans[i];
    if (Math.abs(d) < 1e-9) {
      if (o < 0 || o > span) return false;
    } else {
      let t1 = -o / d, t2 = (span - o) / d;
      if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return false;
    }
  }
  return true;
}

// Is the sight line from (x1,y1) to (x2,y2) blocked by any wall?
function lineBlocked(x1, y1, x2, y2, walls) {
  for (const w of walls) {
    if (segmentHitsRect(x1, y1, x2, y2, w)) return true;
  }
  return false;
}

// Distance along a ray (ox,oy, angle deg) to the nearest wall, capped at maxDist.
// The ray starts 2px along its direction so a watcher mounted exactly on a
// wall edge does not measure a zero-length ray to that wall.
function rayWallDistance(ox, oy, angDeg, maxDist, walls) {
  const dx = Math.cos(deg2rad(angDeg)), dy = Math.sin(deg2rad(angDeg));
  const sx = ox + dx * 2, sy = oy + dy * 2;
  let best = maxDist;
  for (const w of walls) {
    const d = rayRectDistance(sx, sy, dx, dy, w);
    if (d !== null && d + 2 < best) best = d + 2;
  }
  // Also stop at the room bounds.
  const bounds = [
    { x: 0, y: 64, w: 1280, h: 8 },      // under the HUD strip
    { x: 0, y: 712, w: 1280, h: 8 },     // floor
    { x: 0, y: 64, w: 8, h: 656 },       // west
    { x: 1272, y: 64, w: 8, h: 656 },    // east
  ];
  for (const b of bounds) {
    const d = rayRectDistance(sx, sy, dx, dy, b);
    if (d !== null && d + 2 < best) best = d + 2;
  }
  return best;
}

// Ray vs axis-aligned rect; returns distance along the ray or null.
function rayRectDistance(ox, oy, dx, dy, r) {
  let tmin = 0, tmax = Infinity;
  const o = [ox, oy], d = [dx, dy], lo = [r.x, r.y], hi = [r.x + r.w, r.y + r.h];
  for (let i = 0; i < 2; i++) {
    if (Math.abs(d[i]) < 1e-9) {
      if (o[i] < lo[i] || o[i] > hi[i]) return null;
    } else {
      let t1 = (lo[i] - o[i]) / d[i], t2 = (hi[i] - o[i]) / d[i];
      if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
  }
  return tmin;
}

// Vision cone as a polygon, clipped by walls: cast a fan of rays.
function conePolygon(x, y, dirDeg, halfDeg, range, walls, steps) {
  const pts = [{ x, y }];
  const n = steps || 22;
  for (let i = 0; i <= n; i++) {
    const a = dirDeg - halfDeg + (2 * halfDeg * i) / n;
    const d = rayWallDistance(x, y, a, range, walls);
    pts.push({ x: x + Math.cos(deg2rad(a)) * d, y: y + Math.sin(deg2rad(a)) * d });
  }
  return pts;
}

// Can a watcher at (x,y) facing dirDeg see a target at (tx,ty)?
// Range, cone half-angle, walls and smoke clouds all count.
function canSee(x, y, dirDeg, halfDeg, range, tx, ty, walls, smoke) {
  const d2 = dist2(x, y, tx, ty);
  if (d2 > range * range) return false;
  const ang = (Math.atan2(ty - y, tx - x) * 180) / Math.PI;
  if (Math.abs(angleDiff(ang, dirDeg)) > halfDeg) return false;
  if (lineBlocked(x, y, tx, ty, walls)) return false;
  for (const s of smoke || []) {
    if (segmentHitsRect(x, y, tx, ty, { x: s.x - s.r, y: s.y - s.r, w: 2 * s.r, h: 2 * s.r })) return false;
  }
  return true;
}

// Circle (px,py,r) vs wall rects: push the circle out of any overlap.
function collideCircle(px, py, r, walls) {
  let x = px, y = py;
  const minX = 10 + r, maxX = 1270 - r, minY = 66 + r, maxY = 710 - r;
  for (const w of walls) {
    const cx = Math.max(w.x, Math.min(x, w.x + w.w));
    const cy = Math.max(w.y, Math.min(y, w.y + w.h));
    const dx = x - cx, dy = y - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 < r * r) {
      if (d2 < 1e-9) {
        // Centre inside the wall: push out along the smallest penetration.
        const pl = x - w.x, pr = w.x + w.w - x, pt = y - w.y, pb = w.y + w.h - y;
        const m = Math.min(pl, pr, pt, pb);
        if (m === pl) x = w.x - r;
        else if (m === pr) x = w.x + w.w + r;
        else if (m === pt) y = w.y - r;
        else y = w.y + w.h + r;
      } else {
        const d = Math.sqrt(d2);
        x = cx + (dx / d) * r;
        y = cy + (dy / d) * r;
      }
    }
  }
  x = Math.max(minX, Math.min(maxX, x));
  y = Math.max(minY, Math.min(maxY, y));
  return { x, y };
}
