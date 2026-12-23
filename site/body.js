// The site, to be entered. Every page is a contour of the star, and the star is
// this code. build.mjs squeezes it and the writing into one string, q.
// Rules: no backticks, no backslashes, no tildes (a tilde stands for a space).
(() => {
  const D = document, opening = D.head.innerHTML;     // what a saved copy starts with
  const { abs, min, max, sin, cos, exp, log, hypot, sqrt, floor, ceil, round, atan2, PI } = Math;
  const TAU = 2 * PI;
  const [tick, gap, line, tag, out, home] = [96, 126, 10, 60, 8599, 8592].map((n) => String.fromCharCode(n));
  const src = q.match(/[!-”]/g);
  const N = src.length;
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  // On a phone the browser's own bars come and go while you scroll. This much of
  // the picture is kept ready below the edge, so the letters never stretch.
  const SPARE = matchMedia("(pointer:coarse)").matches ? 140 : 0;
  const FONT = "Menlo,ui-monospace,Consolas,monospace";
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (t) => max(0, min(1, t));
  const smooth = (t) => t * t * (3 - 2 * t);
  const near = (a, about) => a - TAU * floor((a - about) / TAU + 0.5);
  // Everything here moves on one kind of spring, without a bounce. It keeps its
  // speed when the goal changes, so any move can be turned round halfway.
  const spring = (o, goal, w, dt) => {
    const d = o.x - goal, j = o.v + w * d, e = exp(-w * dt);
    o.x = goal + (d + j * dt) * e;
    o.v = (o.v - w * j * dt) * e;
    if (abs(o.x - goal) < 0.0004 && abs(o.v) < 0.01) { o.x = goal; o.v = 0; }
    return o.x;
  };
  const still = (x) => ({ x, v: 0 });
  const tell = (node, key, value) => (node.setAttribute("aria-" + key, value), node);
  const el = (tag, props, ...kids) => {
    const node = Object.assign(D.createElement(tag), props);
    node.append(...kids);
    return node;
  };

  // ---- what the file holds: every text is a stretch of it. ring: which contour
  // it runs along, counted from the star, which is 0. Links of a kind share one.
  const items = [];
  const bare = (text) => text.replace(/<.+?>|[[]|]/g, "").split(gap).join(" ");
  let at = 3;
  for (const part of T.split("§").slice(1)) {
    const [, group, title] = part.match(/(.+?)[/](.+?)[|¶]/);
    const link = part.match(/<(.+?)>/);
    const a = at + group.length + 2;
    items.push({ group, title: bare(title), a, body: a + title.length, b: at + part.length + 1,
      url: part.indexOf("¶<") > 0 ? link[1] : "",
      slug: group === "notes" ? "notes/" + bare(title).toLowerCase().match(/[a-z0-9’]+/g).slice(0, 6).join("-").replace(/’/g, "") : group });
    at += part.length + 1;
  }
  const CODE = items.length;
  items.push({ group: "source", title: "source code", a: at, body: at, b: N, url: "", slug: "source" });
  let RINGS = 0;
  for (let i = CODE; i >= 0; i--) items[i].ring = items[i].url && items[i + 1].group === items[i].group ? RINGS - 1 : RINGS++;
  // [words]<address> is a link. Only its words are shown.
  const mute = new Uint8Array(N);
  for (let k = 3, deep = 0; k < at; k++) { if (src[k] === "<") deep = 1; mute[k] = deep || src[k] === "[" || src[k] === "]" ? 1 : 0; if (src[k] === ">") deep = 0; }
  const owner = new Int16Array(N).fill(-1);
  items.forEach((it, i) => owner.fill(i, it.a, it.b));

  // ---- the Matterhorn, nine minutes ago. docs/matterhorn-signal.md
  const DELAY = 54e4;
  const MINUTE = { rate: 5, east: EAST, north: NORTH };   // a recorded one, for when the line is dead
  let live, heard = false, skew = 0, faith = 0, gain = 0;
  function ridge(tape, ms) {
    const { at, rate, east, north } = tape, n = east.length;
    const t = ((at ? ms - Date.parse(at) : ms % ((n / rate) * 1000)) / 1000) * rate, i = floor(t), f = t - i;
    if (at && (i < 1 || i > n - 3)) return;
    return [east, north].map((s) => {
      const [a, b, c, d] = [-1, 0, 1, 2].map((k) => s[(i + k + n) % n]);
      return b + (f / 2) * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
    });
  }
  const sway = (ms) => {
    let [x, y] = ridge(MINUTE, ms);
    const real = faith && ridge(live, ms);
    if (real) { x = mix(x, real[0], faith); y = mix(y, real[1], faith); }
    const k = 1 / 24 / sqrt(1 + (x * x + y * y) / 8100);
    return [x * k, -y * k];
  };
  // The middle of the star is where the rock is now. Every contour is a little longer ago.
  const trail = new Float32Array(128);
  const clock = () => Date.now() + skew - DELAY;
  function listenIn(dt) {
    const ms = clock();
    faith = live && ridge(live, ms + 2e3) && ridge(live, ms - 7e3) ? min(1, faith + dt / 1.5) : max(0, faith - dt / 1.5);
    for (let i = 0; i < 64; i++) trail.set(sway(ms - i * 100), i * 2);
  }

  // ---- the star, and how far any point is from it
  const r0 = 0.295, r1 = 0.03;
  const [ca, sa, cb, sb] = [cos(0.53), sin(0.53), cos(0.65), sin(0.65)];
  const spoke = (x, y, z, a, b, c) => {
    const t = clamp(x * a + y * b + z * c);
    x -= a * t; y -= b * t; z -= c * t;
    return sqrt(x * x + y * y + z * z) - r0 - (r1 - r0) * t;
  };
  const solid = (x, y, z) => {
    const v = abs(y * cb - z * sb), w = y * sb + z * cb;
    const u = abs(x * ca + w * sa), s = abs(w * ca - x * sa);
    return min(spoke(u, v, s, 0, 0.526, 0.851), spoke(u, v, s, 0.526, 0.851, 0), spoke(u, v, s, 0.851, 0, 0.526));
  };

  // ---- the world: where everything lies. It never changes size, you move through it.
  // sizes: title, text, and the room after it. They grow to fill tall, up to loud,
  // so there is less air with every note, and never a gap.
  const LAND = { w: 1440, h: 900, cx: 800, cy: 682, unit: 290, first: 18, turn: -2.1, soft: 1, tall: 352, loud: 1.3,
    sizes: { source: [13, 6.4, 8], credit: [12.5, 6, 12], reads: [16, 11, 14], projects: [16, 9, 14], notes: [17, 11, 12], about: [23, 15, 14], links: [18, 9, 10] } };
  const TALL = { w: 390, h: 780, cx: 226, cy: 610, unit: 170, first: 13, turn: -1.97, soft: 0.6, tall: 372, loud: 1.2,
    sizes: { source: [11.5, 5.4, 8], credit: [11, 5.4, 11], reads: [13, 8.4, 13], projects: [13, 8, 13], notes: [13, 8, 11], about: [18, 11, 13], links: [14.5, 8, 10] } };
  let P, far, bands, cells, extras, spots, along;
  const PITCH = 1.32;
  function build(plan) {
    P = plan;
    const G = 6, x0 = P.cx - 1700, y0 = P.cy - 1580, nx = ceil(3400 / G), ny = ceil(2700 / G);
    // Far from the star its outline is a slow thing, so measure it on a coarse net first.
    const spread = (x, y) => { let d = 9; for (let k = -10; k <= 10; k++) d = min(d, solid(x, y, k * 0.1)); return d; };
    const hx = ceil(nx / 4) + 2, hy = ceil(ny / 4) + 2, rough = new Float32Array(hx * hy);
    const where = (i, j, n) => [(x0 + i * G * n - P.cx) / P.unit, (y0 + j * G * n - P.cy) / P.unit];
    for (let j = 0; j < hy; j++) for (let i = 0; i < hx; i++) rough[j * hx + i] = spread(...where(i, j, 4));
    const read = (A, w, u, v) => {
      const i = floor(u), j = floor(v), a = u - i, b = v - j, n = j * w + i;
      return (A[n] * (1 - a) + A[n + 1] * a) * (1 - b) + (A[n + w] * (1 - a) + A[n + w + 1] * a) * b;
    };
    const F = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const d = read(rough, hx, i / 4, j / 4);
      F[j * nx + i] = (d > 0.4 ? d : spread(...where(i, j, 1))) * P.unit;
    }
    const blur = (A, r) => {
      for (let pass = 0; pass < 3; pass++) for (const [n, m, a, b] of [[ny, nx, nx, 1], [nx, ny, 1, nx]]) {
        const C = new Float32Array(A.length);
        for (let j = 0; j < n; j++) {
          const see = (k) => A[j * a + max(0, min(m - 1, k)) * b];
          let s = 0;
          for (let k = -r; k <= r; k++) s += see(k);
          for (let k = 0; k < m; k++) { C[j * a + k * b] = s / (2 * r + 1); s += see(k + r + 1) - see(k - r); }
        }
        A = C;
      }
      return A;
    };
    const tight = blur(F, round(3.4 * P.soft)), loose = blur(F, round(10.7 * P.soft));
    for (let i = 0; i < F.length; i++) F[i] = mix(tight[i], loose[i], clamp((F[i] - 10) / 190 / P.soft));
    far = (x, y) => {
      const u = (x - x0) / G, v = (y - y0) / G;
      return u < 0 || v < 0 || u >= nx - 1 || v >= ny - 1 ? NaN : read(F, nx, u, v);
    };
    const slope = (x, y) => [(far(x + 3, y) - far(x - 3, y)) / 6, (far(x, y + 3) - far(x, y - 3)) / 6];
    // Once round the star at one distance, clockwise, a point every pixel.
    const trace = (level) => {
      const c = cos(P.turn), s = sin(P.turn), points = [];
      let lo = 0, hi = 1500;
      for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (far(P.cx + c * m, P.cy + s * m) < level) lo = m; else hi = m; }
      let x = P.cx + c * lo, y = P.cy + s * lo;
      const sx = x, sy = y;
      for (let n = 0; n < 9000; n++) {
        const [a, b] = slope(x, y), l = hypot(a, b) || 1;
        points.push([x, y]);
        x -= b / l; y += a / l;
        if (n % 2) for (let k = 0; k < 2; k++) {
          const [a, b] = slope(x, y), e = max(-9, min(9, (far(x, y) - level) / (a * a + b * b || 1)));
          x -= a * e; y -= b * e;
        }
        if (isNaN(x + far(x, y)) || (n > 200 && hypot(x - sx, y - sy) < 1.2)) break;
      }
      return points;
    };
    const lean = (points, k, w) => {
      const a = points[max(0, k - w)], b = points[min(points.length - 1, k + w)];
      return atan2(b[1] - a[1], b[0] - a[0]);
    };

    // The star itself: as many letters of code as its face has room for. The rest is behind them.
    const cw = 3.5, ch = 5.6;
    cells = [];
    const [lx, ly, lz] = [0.46, -0.55, -0.69];
    for (let y = P.cy - P.unit * 1.27; y < P.cy + P.unit * 1.27; y += ch) for (let x = P.cx - P.unit * 1.27; x < P.cx + P.unit * 1.27; x += cw) {
      const X = (x - P.cx) / P.unit, Y = (y - P.cy) / P.unit, flat = X * X + Y * Y;
      if (flat > 1.6) continue;
      const deep = sqrt(1.6 - flat);
      let z = -deep, hit = 0;
      for (let k = 0; k < 36 && z < deep && !hit; k++) { const d = solid(X, Y, z); if (d < 0.008) hit = 1; else z += d; }
      if (!hit) continue;
      const o = solid(X, Y, z), a = solid(X + 0.02, Y, z) - o, b = solid(X, Y + 0.02, z) - o, c = solid(X, Y, z + 0.02) - o;
      cells.push([x, y, 0.24 + max(0, (a * lx + b * ly + c * lz) / (hypot(a, b, c) || 1))]);
    }

    // The contours, from the star outward.
    bands = [];
    extras = [];     // letters that aren't in the writing: labels, arrows, dots
    spots = new Float32Array(N * 5);  // x, y, turn, size, light
    along = new Float32Array(N).fill(-1);   // how far down its contour's thread a letter sits
    const extra = (c, p, turn, size, light, ring, item) => extras.push([p[0], p[1], turn, size, light, c, ring, item]);
    const dots = (points, a, z, ring, light) => { for (let m = a; m < z; m += light < 0.3 ? 9 : 7) extra("·", points[round(m)], 0, light < 0.3 ? 9 : 8, light, ring, -1); };
    const label = (points, s, text, size, light, ring, item) => {
      for (const c of text) {
        const k = round(s + size * 0.301);
        if (points[k] && (c !== " " || !ring)) extra(c, points[k], lean(points, k, 5), size, light, ring, item);
        s += size * 0.602;
      }
      return s;
    };
    let level = P.first;
    const firsts = Array.from({ length: RINGS }, (_, ring) => items.find((it) => it.ring === ring));
    const [need, air] = firsts.reduce(([a, b], it) => { const [ts, , room] = P.sizes[it.group]; return [a + ts * 1.25, b + room]; }, [0, 0]);
    const grow = max(0.8, min(P.loud, P.tall / (need + air))), loosen = max(grow, min(4, (P.tall - need * grow) / air));
    for (let ring = 0; ring < RINGS; ring++) {
      const it = firsts[ring], mine = items.filter((o) => o.ring === ring), links = it.url;
      let [ts, bs, room] = P.sizes[it.group];
      room *= loosen;
      if (ring > 1) { ts *= grow; bs *= grow; }
      // The shorter a note, the louder. A long one still closes its ring.
      if (it.group === "notes") {
        const lap = trace(level + 14).length / it.title.length / 0.602;
        ts = min(max(P.sizes.notes[0] * 0.8, min(ts * 1.25, lap * 0.42)), lap * it.title.length / (it.title.length + 12) * 0.96);
      }
      const before = it.group === "projects" ? "projects/" : "";
      const small = max(9.5, ts * 0.72), wide = it.title.length * ts * 0.602, pad = before.length * small * 0.602 + (before ? ts : 0);
      // What runs along it: each letter, or a pause where the file says a paragraph ends.
      const run = [];
      if (ring && !links) for (let k = it.body; k < it.b; k++) {
        const c = src[k];
        if (c === "|") run.push([k, " "], [-1, " "]);
        else if (c === "¶") { if (k > it.body) run.push([-1, " "], [-1, " "]); run.push([k, k > it.body ? c : " "], [-1, " "]); }
        else if (!mute[k]) run.push([k, c === gap ? " " : c]);
      }
      // Once round, if it can be done without whispering.
      if (run.length) bs = max(bs * 0.72, min(bs, (trace(level + 12).length - wide - pad - 60) / run.length / 0.602 * 0.97));
      const adv = bs * 0.602, step = bs * PITCH;
      let tracks = 1;
      while (run.length && tracks < 9 && run.length * adv / (trace(level + tracks * step / 2).length - wide - pad - 60) > tracks * 0.97) tracks++;
      const high = max(ts * 1.25, tracks * step), mid = level + high / 2;
      const points = trace(mid), end = points.length - 1;
      bands[ring] = { lo: level, hi: level + high, mid, ts, points };
      if (before) label(points, end - pad + ts * 0.4, before, small, 0.5, ring, items.indexOf(it));
      let s = 1;
      mine.forEach((one) => {
        const first = s;
        if (!ring) s = label(points, s, one.title, ts, 1, 0, CODE);
        else for (let k = one.a; k < one.body; k++) if (!mute[k]) {
          const m = round(s + ts * 0.301);
          if (points[m]) spots.set([...points[m], lean(points, m, 5), ts, one.group === "credit" ? 0.5 : 0.9], k * 5);
          s += ts * 0.602;
        }
        if (links) s = label(points, s, " " + (one.url[0] === "h" ? out : " "), ts, 0.5, ring, items.indexOf(one));
        one.half = min(260, (s - first) / 2);      // a note goes all the way round: look at how it starts
        one.mark = points[min(end, round(first + one.half))];
        one.bend = Float32Array.from({ length: 900 }, (_, n) => lean(points, min(end, n), 24));
        if (links) s += ts * 2;
      });
      const tail = points[min(end, round(s))], head = points[max(0, end - round(pad))];
      const nearest = (q, p, a, z) => { let best = a, d = 1e9; for (let m = max(0, round(a)); m < min(q.length, z); m++) { const e = hypot(q[m][0] - p[0], q[m][1] - p[1]); if (e < d) { d = e; best = m; } } return best; };
      if (!run.length) dots(points, s + (links ? 0 : ts * 0.9), end - ts * 0.7, ring, 0.34);
      // The text is one thread, wound inward: lap after lap, each a line nearer to the star.
      const thread = [];
      let left;
      for (let k = 0, i = 0; run.length && k < tracks; k++) {
        const q = trace(mid + ((tracks - 1) / 2 - k) * step);
        let a = nearest(q, tail, 0, s * 2 + 200) + ts * 0.9;
        const z = nearest(q, head, q.length - pad - 200, q.length) - ts * 0.7;
        if (left) {
          const [old, from] = left, count = old.length - from + round(a);
          for (let n = 0; n < count; n++) {
            const back = from + n < old.length, w = back ? old : q, m = back ? from + n : from + n - old.length;
            const turn = lean(w, m, 5), off = (back ? n / count : n / count - 1) * step;
            thread.push([w[m][0] - sin(turn) * off, w[m][1] + cos(turn) * off, 1]);
          }
        }
        const base = thread.length - round(a);
        for (let m = round(a); m <= min(q.length - 1, round(z)); m++) thread.push(q[m]);
        left = [q, min(q.length - 1, round(z)) + 1];
        let stop = min(run.length, i + floor((z - a) / adv));
        if (stop < run.length && k < tracks - 1) while (stop > i + 9 && run[stop - 1][1] !== " ") stop--;
        for (; i < stop; i++, a += adv) {
          const [k, c] = run[i], m = round(a + adv / 2);
          if (k >= 0) along[k] = base + m;
          if (k >= 0 && q[m]) spots.set([...q[m], lean(q, m, 3), bs, c === " " ? 0 : c === "¶" ? 0.4 : 0.46], k * 5);
        }
        if (z - a > bs * 4) dots(q, a + bs * 1.2, z, ring, 0.34);
      }
      if (run.length) {
        it.under = Uint8Array.from(thread, (p) => p[2] || 0);
        it.thread = new Float32Array(thread.length * 3);
        thread.forEach((p, n) => it.thread.set([p[0], p[1], near(lean(thread, n, 5), n ? it.thread[n * 3 - 1] : 0)], n * 3));
      }
      level += high + room;
    }
    for (let k = 0, l = level + 6; k < 9; k++, l += 26 + k * 3) { const q = trace(l); dots(q, 0, q.length, RINGS, 0.26 * (1 - k / 9)); }
    const all = new Float32Array((N + extras.length) * 5);
    all.set(spots);
    extras.forEach((x, n) => all.set([...x.slice(0, 4), x[5] === " " ? 0 : x[4]], (N + n) * 5));
    spots = all;
    // The turns of a text add up along it, so a line is one string and not a pile of letters.
    items.forEach((it, i) => {
      if (i === CODE) for (let k = it.a; k < N; k++) { const c = cells[(k - it.a) % cells.length]; spots.set([c[0], c[1], 0, 5.8, c[2]], k * 5); }
      else for (let k = it.a + 1, last = spots[it.a * 5 + 2]; k < it.b; k++) if (spots[k * 5 + 3]) last = spots[k * 5 + 2] = near(spots[k * 5 + 2], last);
    });
  }

  // ---- measurements
  let vw, vh, fold, dpr, wide, K, size, pitch, adv, column, left, top, rise, drop;
  const STEP = 260;
  function measure() {
    vw = D.documentElement.clientWidth; vh = fold = innerHeight;
    dpr = min(3, devicePixelRatio || 1);
    wide = vw >= 900;
    const plan = vw > vh * 0.8 ? LAND : TALL;
    if (P !== plan) build(plan);
    // However low the window, the star stays in it. On a phone on its side it rises from the edge.
    K = plan === LAND ? max(0.62, min(max(0.88, min(vw / 1440, vh / 900)), 0.834 * vh / P.cy)) : min(1.6, vw / 390, 0.92 * vh / P.cy);
    size = wide ? max(16, min(20, round(17 * K))) : 16;
    pitch = round(size * 1.65);
    pen.font = "400 100px " + FONT;
    const m = pen.measureText("M");
    adv = m.width / 100; rise = (m.fontBoundingBoxAscent ?? 92.8) / 100; drop = (m.fontBoundingBoxDescent ?? 23.6) / 100;
    left = wide ? round(64 * K) : 20;
    top = wide ? round(vh * 0.2) : 84;
    column = min(62, floor((vw - left - 20) / size / adv));
  }

  const char = (k) => (k < N ? src[k] : extras[k - N][5]);
  const wound = (it) => { Object.assign(it, { set: typeset(it), turned: still(0), pause: 0, scroll: 0, fresh: true }); };
  // ---- a text, set to be read: lines, each with its letters
  function typeset(it) {
    const lines = [], code = it.group === "source";
    let y = 0, now;
    const open = (px, light, kind, high) => { now = { ks: [], x: 0, v: 0, y, px, light, kind, high, wait: 0, goal: 0, shown: 0, far: 1, ink: still(0) }; lines.push(now); y += high; };
    // Here too: the fewer the words, the larger they are set.
    const said = bare(src.slice(it.a, it.group === "about" ? it.b : it.body).join("")), long = max(...said.split(/[ ¶]/).map((w) => w.length)), area = column * size;
    const big = floor(it.group === "notes" || it.group === "about" ? max(wide ? size * 1.6 : 22, min(size * (wide ? 3 : 2.3), area / long, sqrt(area * 200 / said.length))) : wide ? size * 1.6 : 22);
    if (code) {
      open(big, 1, "h1", 3 * pitch);
      now.high = round(big * 1.3);
      now.first = true;
      extras.forEach((x, n) => { if (x[7] === CODE) now.ks.push(N + n); });
      now = null;
      for (let k = it.a; k < it.b; k++) { if (!now || now.ks.length >= column) open(size, 0.95, "code", pitch); now.ks.push(k); }
      return { lines, end: y };
    }
    let first = true, words = [], kind = "h1", light = 1, px = big;
    const flush = () => {
      if (!words.length) return;
      const wrap = (fit) => {
        const rows = [[]];
        for (let k = 0, row = rows[0]; k < words.length; ) {
          let e = k;
          while (e < words.length && src[words[e]] !== gap) e++;
          if (row.length && row.length + e - k > fit) rows.push(row = []);
          for (; k < e; k++) { if (row.length >= fit) rows.push(row = []); row.push(words[k]); }
          if (k < words.length) row.push(words[k++]);
        }
        return rows;
      };
      let fit = floor(column * size / px), rows = wrap(fit);
      // Large lines come out about as long as each other, never a word alone.
      if (px === big) for (let even; --fit >= long && (even = wrap(fit)).length <= rows.length; ) rows = even;
      rows.forEach((ks, n) => { open(px, light, kind, px === big ? round(big * 1.3) : pitch); now.first = !n; now.ks = ks; });
      words = [];
    };
    for (let k = it.a; k <= it.b; k++) {
      const c = src[k];
      if (k === it.b || c === "¶" || c === "|") {
        const title = first;
        flush();
        first = false;
        if (c === "¶") y += title ? round(pitch * 0.8) : pitch;
        if (title && c === "|") y += round(pitch * 0.5);
        if (it.group !== "about") px = size;
        [kind, light] = src[k + 1] === "#" ? ["h2", 1] : title && c === "|" ? ["date", 0.55] : ["p", 0.84];
      } else if (!mute[k] && c !== "§") words.push(k);
    }
    return { lines, end: y };
  }

  // ---- ink: every letter on the page is one of these
  const canvas = tell(el("canvas"), "hidden", true);
  let gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  const pen = el("canvas").getContext("2d", { willReadFrequently: false });
  const kinds = [...new Set([...src, "·", out, " "])];
  const glyph = new Map(kinds.map((c, i) => [c, c === gap ? kinds.indexOf(" ") : i]));
  const S = 9;
  const [EM, CW, CH, ACROSS] = [64, 48, 88, 32];
  const DOWN = ceil(kinds.length / ACROSS);
  let u = {}, data = new Float32Array(0), stale = true;
  function prepare() {
    if (!gl) return;
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER,
      "in vec4 a;in vec4 b;in float m;uniform vec4 v;uniform vec4 w;uniform vec2 h[64];uniform vec4 c;uniform vec4 s;uniform vec4 g[" + (RINGS + 1) + "];uniform float e[" + items.length + "];out vec2 t;out vec4 k;" +
      "vec2 T(float s){float i=clamp(s,0.,61.9);int j=int(i);return mix(h[j],h[j+1],i-float(j));}" +
      "mat2 R(float y){return mat2(cos(y),sin(y),-sin(y),cos(y));}" +
      "void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vec2 p=a.xy;float z=a.w,y=a.z,l=b.x,o=b.y,d=0.,L=l;int r=int(b.z);" +
      "if(l<=0.){gl_Position=vec4(9);return;}" +
      "if(m<.5){vec4 f=g[r];d=b.w<0.?0.:e[int(b.w)];p+=vec2(sin(y),-cos(y))*f.x;p-=c.xy;p*=f.z;z*=f.z;float n=length(p)/c.z;vec2 i=T(n)*c.w/(1.+n*n*.002);float x=i.x*.055;p=c.xy+R(x)*p*(1.+i.y*.022)+T(0.)*c.w*3.;y+=x;" +
      "p=p*w.x+w.yz;z*=w.x;if(l>.36){L=r==0?l*(1.+.12*d):mix(l*w.w,l>.8||l==.5?1.:.95,d);if(l<.8)z*=1.+.05*d;}L*=f.y*(1.+i.y*.1)*(m>.1?f.w:1.);" +
      "L*=mix(1.,mix(s.w,1.,smoothstep(s.x,s.x+s.y,p.x)),s.z);}" +
      "vec2 x=p+R(y)*((q-.5)*vec2(" + CW / EM + "," + CH / EM + ")*z);gl_Position=vec4(x/v.xy*2.-1.,0,1);gl_Position.y*=-1.;" +
      "t=(vec2(mod(o," + ACROSS + ".),floor(o/" + ACROSS + ".))+q)/vec2(" + ACROSS + "," + DOWN * 2 + ");" +
      "L*=1.+.35*(1.-smoothstep(9.,20.,z*v.z));k=vec4(r==0?vec3(1,.33*L+max(0.,L-1.)*.35,.165*L+max(0.,L-1.)*.25)*vec3(L,1,1):vec3(.925,.933,.96)*L,m>.5?-1.:l>.8&&r>0?d:0.);}"],
    [gl.FRAGMENT_SHADER, "in vec2 t;in vec4 k;uniform sampler2D n;out vec4 r;void main(){float a=texture(n,t,-.6).a,b=texture(n,t+vec2(0,.5),-.6).a;r=vec4(k.rgb*(k.a<0.?pow(a,1.5):mix(a,b,k.a)),1);}"]]
      .forEach(([type, code]) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, "#version 300 es" + line + "precision highp float;" + code);
        gl.compileShader(s);
        gl.attachShader(p, s);
      });
    gl.linkProgram(p);
    // A graphics card that can't do this gets the words.
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) { gl = 0; return; }
    gl.useProgram(p);
    u = Object.fromEntries([..."vwhcsge"].map((n) => [n, gl.getUniformLocation(p, n)]));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    [["a", 4, 0], ["b", 4, 16], ["m", 1, 32]].forEach(([name, width, skip]) => {
      const spot = gl.getAttribLocation(p, name);
      gl.enableVertexAttribArray(spot);
      gl.vertexAttribPointer(spot, width, gl.FLOAT, false, S * 4, skip);
      gl.vertexAttribDivisor(spot, 1);
    });
    const sheet = el("canvas", { width: CW * ACROSS, height: CH * DOWN * 2 }), g = sheet.getContext("2d");
    g.fillStyle = "#fff";
    g.textAlign = "center";
    [400, 700].forEach((weight, n) => {
      g.font = weight + " " + EM + "px " + FONT;
      kinds.forEach((c, i) => g.fillText(c === out ? c + String.fromCharCode(65038) : c, (i % ACROSS + 0.5) * CW, (floor(i / ACROSS) + n * DOWN + 0.5) * CH + EM * 0.34));
    });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
  }
  const POOL = 12000;      // room for the letters that are on their way to the page
  let pool = 0;
  // Everything at rest on its contour.
  function lay() {
    data = new Float32Array((N + extras.length + POOL) * S);
    for (let k = 0; k < N; k++) {
      const i = owner[k], n = k * 5;
      if (i < 0) continue;
      data.set([spots[n], spots[n + 1], spots[n + 2], spots[n + 3], i === CODE && k - items[i].a >= cells.length ? 0 : spots[n + 4], glyph.get(src[k]), items[i].ring, i, src[k] === "¶" && i !== CODE ? 0.25 : 0], k * S);
    }
    extras.forEach(([x, y, turn, px, light, c, ring, item], n) => data.set([x, y, turn, px, light, glyph.get(c), ring, item, ring && !items[item]?.url ? 0.25 : 0], (N + n) * S));
    if (gl) gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  }

  // ---- where you are
  let target = -1, pointed = -1, pressed = -1, by = "", homeAt = 0;
  const fall = still(0), aside = still(0), hush = still(0), dawn = still(1);     // how deep, how far aside for a page, how quiet the rest
  const warmth = items.map(() => still(0)), give = Array.from({ length: RINGS + 1 }, () => still(0)), veil = Array.from({ length: RINGS + 1 }, () => still(1));
  let cam = [1, 0, 0], poses = [], reading;
  const heat = new Float32Array(items.length), rings = new Float32Array(RINGS * 4 + 4), push = new Float32Array(RINGS + 1), grown = new Float32Array(RINGS + 1).fill(1);
  function survey() {
    const w = P.w * K, h = P.h * K, ox = P === LAND ? P.cx / P.w * vw : (vw - w) / 2 + P.cx * K, oy = max(0, (vh - h) * 0.5);
    // With more notes than fit, the star steps back.
    const s = min(0, log((P.cy - 40) / (P.cy - min(...bands[RINGS - 1].points.map((p) => p[1])))));
    const far = { x: P.cx, y: P.cy, s, sx: ox, sy: oy + P.cy * K };
    poses = [far];
    for (let r = RINGS - 1; r > 0; r--) {
      const mine = items.filter((it) => it.ring === r), px = bands[r].ts;
      const wideness = mine.length > 1 ? mine[mine.length - 1].mark[0] - mine[0].mark[0] + 60 : mine[0].half * 2;
      const s = min((wide ? 32 : 19) / px / K * max(1, K), vw * 0.86 / wideness / K);
      const m = mine[floor(mine.length / 2)].mark;
      poses.push({ x: m[0], y: m[1], s: log(max(1, s)), sx: wide ? vw * 0.42 : vw / 2, sy: vh * 0.4 });
    }
    poses.push({ x: P.cx, y: P.cy, s: log(max(1.4, (wide ? 15 : 13) / 5.8 / K)), sx: vw / 2, sy: vh / 2 });
    reading = { ...far, ...(wide ? { sx: max(vw * 0.79, left + column * size * adv + 350 * K) } : { sy: far.sy + vh * 0.12 }) };
  }
  const between = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k], t)]));
  function look() {
    const deep = calm ? 0 : clamp(fall.x / RINGS) * RINGS, i = min(poses.length - 2, floor(deep)), t = deep - i;
    let p = between(poses[i], poses[i + 1], mix(t, smooth(t), 0.7));
    p = between(p, reading, aside.x);
    const s = K * exp(p.s);
    cam = [s, p.sx - p.x * s, p.sy - p.y * s];
  }
  // The same sway the shader gives a letter.
  const T2 = (s) => { const i = max(0, min(61.9, s)), j = floor(i), f = i - j; return [mix(trail[j * 2], trail[j * 2 + 2], f), mix(trail[j * 2 + 1], trail[j * 2 + 3], f)]; };
  function moved(x, y) {
    x -= P.cx; y -= P.cy;
    const n = hypot(x, y) / P.unit / 0.09, k = gain / (1 + n * n * 0.002), [e, s] = T2(n), a = e * k * 0.055, z = 1 + s * k * 0.022, c = cos(a), d = sin(a);
    return [P.cx + (c * x - d * y) * z + trail[0] * gain * 3, P.cy + (d * x + c * y) * z + trail[1] * gain * 3, a];
  }
  // Any point of a contour is its link. It is looked up where the contour rests, so
  // the room it makes under the pointer never changes what is under the pointer.
  function touch(px, py) {
    let x = (px - cam[1]) / cam[0], y = (py - cam[2]) / cam[0];
    const [a, b] = moved(x, y);
    x -= a - x; y -= b - y;
    if (target >= 0 && px < left + column * size * adv + 60) return -1;
    let r = 0;
    for (; r < RINGS; r++) {
      const level = far(P.cx + (x - P.cx) / grown[r], P.cy + (y - P.cy) / grown[r]);
      if (level < (r < RINGS - 1 ? (bands[r].hi + bands[r + 1].lo) / 2 : bands[r].hi + 14)) break;
    }
    if (r >= RINGS) return -1;
    const mine = items.filter((it) => it.ring === r);
    const one = mine.length > 1 ? mine.find((it) => hypot(it.mark[0] - x, it.mark[1] - y) < it.half + 14) : mine[0];
    return one ? items.indexOf(one) : -1;
  }

  // ---- a line of a text on its way to the page. It is one string: its letters
  // stay next to each other while its bends straighten.
  const X = new Float32Array(256), Y = new Float32Array(256), A = new Float32Array(256);
  function ink(k, x, y, turn, px, light, i) {
    if (pool >= POOL || light <= 0.004 || y < -60 || y > fold + 60) return;
    data.set([x, y, turn, px, light, glyph.get(char(k)), items[i].ring, i, 1], (N + extras.length + pool++) * S);
  }
  const spotOf = (l, it, m) => [left + (m + 0.5) * l.px * adv, top + l.y - it.scroll + (l.high - (rise + drop) * l.px) / 2 + (rise - 0.34) * l.px];
  function strand(it, l, i) {
    const n = l.ks.length, m = n >> 1, r = it.ring, e = l.x, lit = clamp(l.ink.x), [x1, y1] = spotOf(l, it, m), step = l.px * adv;
    const put = (j, x, y, turn, px, light) => { if (char(l.ks[j]) !== gap) ink(l.ks[j], x, y, turn, px, light * lit, i); };
    if (e >= 1) { for (let j = 0; j < n; j++) put(j, x1 + (j - m) * step, y1, 0, l.px, l.light); return; }
    if (l.kind === "h1" || i === CODE && wide) {
      for (let j = 0; j < n; j++) {
        const o = l.ks[j] * 5, turn = spots[o + 2];
        const [x, y, a] = moved(P.cx + (spots[o] + sin(turn) * push[r] - P.cx) * grown[r], P.cy + (spots[o + 1] - cos(turn) * push[r] - P.cy) * grown[r]);
        X[j] = x * cam[0] + cam[1]; Y[j] = y * cam[0] + cam[2]; A[j] = turn + a;
      }
      const small = spots[l.ks[m] * 5 + 3] * cam[0] * grown[r], px = mix(small, l.px, e);
      const light = (j) => mix(spots[l.ks[j] * 5 + 4], l.light, clamp(e * 1.6));
      if (l.kind === "code") {
        // Code comes out of the star a line at a time, from where most of it lay.
        let c = 0, most = 0;
        for (let a = 0, z; a < n; a = z) {
          for (z = a + 1; z < n && hypot(X[z] - X[z - 1], Y[z] - Y[z - 1]) < small * 1.3; ) z++;
          if (z - a > most) { most = z - a; c = (a + z - 1) >> 1; }
        }
        const x = mix(X[c], x1, e), y = mix(Y[c], y1, e);
        for (let j = 0; j < n; j++) put(j, x + (j - m) * px * adv, y, 0, px, light(j));
        return;
      }
      // The title comes off its contour, and leaves the way the contour goes.
      const base = near(A[m], 0) - A[m], off = A[m] + base, leave = i === CODE ? 0 : off, reach = hypot(x1 - X[m], y1 - Y[m]) * (wide ? 0.4 : 0.2) * (x1 < X[m] ? -1 : 1);
      // The lines of a note are in order down the contour and down the page. Each finds
      // its height before it comes across, so none of them passes another.
      const rows = it.group === "notes", flat = rows ? (1 - e) * (1 - e) : 1 - e;
      const path = (a, c, b) => (1 - e) * (1 - e) * a + 2 * e * (1 - e) * c + e * e * b;
      for (const way of [-1, 1]) {
        let x = path(X[m], rows ? mix(X[m], x1, 0.35) : X[m] + cos(leave) * reach, x1), y = path(Y[m], rows ? y1 : Y[m] + sin(leave) * reach, y1), last = off;
        for (let j = m; j >= 0 && j < n; j += way) {
          if (way < 0 || j !== m) put(j, x, y, (A[j] + base) * flat, px, light(j));
          const next = j + way;
          if (next < 0 || next >= n) break;
          const hx = (X[next] - X[j]) * way, hy = (Y[next] - Y[j]) * way;
          last = near(atan2(hy, hx), last);
          const d = mix(hypot(hx, hy), step, e) * way, t = last * flat;
          x += cos(t) * d; y += sin(t) * d;
        }
      }
      return;
    }
    // The other lines start out bent the way their contour bends at its title, all
    // alike, so they never cross. Then they relax.
    const loose = (1 - e) * l.far, size = mix(1, 0.88, loose), room = step * size, scale = 0.8 / K;
    const x0 = x1 + loose * (wide ? 96 : 24) * K, y0 = y1 + loose * (l.far < 1 ? 40 : -l.y * 0.1 - 10);
    for (const way of [-1, 1]) {
      let x = x0, y = y0;
      for (let j = m; j >= 0 && j < n; j += way) {
        const t = it.bend[min(899, floor(j * step * scale))] * 0.62 * loose;
        if (way < 0 || j !== m) put(j, x, y, t, l.px * size, l.light);
        x += cos(t) * room * way; y += sin(t) * room * way;
      }
    }
  }
  // What a line leaves behind: its stretch of the contour goes dark, and code
  // that has left the star uncovers the code behind it.
  function dim(it, i) {
    const lines = it.set.lines, title = clamp(lines[0].x);
    for (const l of lines) for (const k of l.ks) {
      let light = 1 - clamp(l.ink.x * (l.kind === "p" ? 1.6 : 1));
      if (i === CODE && k < N) {
        const over = k - it.a - cells.length;
        if (over >= 0) light *= clamp(lines[1 + floor(over / column)].ink.x);
      } else if (it.turned.x && along[k] >= 0) {
        const m = round(along[k] - it.turned.x);
        light *= clamp(m / 40) * (it.under[max(0, m)] ? title : 1);
      }
      data[k * S + 4] = spots[k * 5 + 4] * light;
    }
  }
  // The rest of the text moves up its contour as it is read.
  function turn(it) {
    const last = it.thread.length / 3 - 1;
    for (let k = it.body; k < it.b; k++) if (along[k] >= 0) {
      const m = max(0, min(last, round(along[k] - it.turned.x))) * 3;
      data[k * S] = it.thread[m]; data[k * S + 1] = it.thread[m + 1]; data[k * S + 2] = it.thread[m + 2];
    }
  }
  function weave(dt) {
    pool = 0;
    items.forEach((it, i) => {
      if (!it.set) return;
      const open = i === target, lines = it.set.lines, fast = it.quick || calm;
      if (open) it.scroll = scrollY;
      // In: the title leads, the lines overlap it in reading order, each gap shorter
      // than the last. Out: the title goes home, the rest goes dark where it is, at once.
      let wait = it.pause + (wide ? 0.07 : 0.16 + 0.34 * it.mark[1] * K / vh + 0.13 * (lines.filter((l) => l.kind === "h1").length - 1)), step = 0.032, busy = false, changed = it.fresh;
      for (const l of lines) {
        const y = top + l.y - it.scroll, seen = y > -pitch * 2 && y < fold, lead = l.kind === "h1", o = l.ink;
        const goal = open && (l.goal || y < fold - 6) ? 1 : 0;
        if (goal !== l.goal) {
          l.goal = goal;
          l.wait = 0;
          if (!seen) { l.x = o.x = goal; l.v = o.v = 0; changed = true; }
          else if (!goal && lead && !wide) l.wait = 0.07;     // the text it would cross goes first
          else if (goal && !o.x) {
            l.far = it.fresh ? 1 : 0.3;
            if (fast || l.kind === "date" || l.kind === "code" && !it.fresh) l.x = 1;
            if (it.fresh && !fast) { l.wait = lead ? it.pause + lines.indexOf(l) * 0.03 : l.kind === "date" && !wide ? 0.45 : wait; if (l.kind !== "h1" && l.kind !== "date") { wait += step; step *= 0.87; } }
          }
        }
        if (l.wait > 0) l.wait -= dt;
        else if (l.x !== goal || o.x !== goal) {
          changed = true;
          if (goal) {
            // A title, or code, that is on its way is as bright as it was.
            if (!l.x && (lead || l.kind === "code" && wide && l.y < pitch * 18)) o.x = 1;
            spring(o, 1, fast ? 40 : l.far < 1 ? 20 : 13, dt);
            spring(l, 1, l.far < 1 ? 20 : lead ? 9 : 10.5, dt);
          } else if (lead && target < 0 && !fast && o.x >= 1) {
            if (!spring(l, 0, 11.5, dt)) o.x = o.v = 0;
          } else if (!spring(o, 0, fast || !wide ? 40 : 28, dt)) l.x = l.v = 0;
        }
        const done = l.x >= 1 && o.x >= 1;
        if (l.x !== goal || o.x !== goal) busy = true;
        if (o.x > 0 && !(done && l.el)) strand(it, l, i);
        if (l.el && done !== !!l.shown) { l.shown = done ? 1 : 0; l.el.style.opacity = l.shown; }
      }
      if (open) { it.fresh = false; it.pause = 0; }
      if (it.thread && !calm) {
        const was = it.turned.x;
        if (open) it.turned = still(it.scroll);
        else spring(it.turned, 0, 14, dt);
        if (it.turned.x !== was) { turn(it); changed = true; }
        if (!open && it.turned.x) busy = true;
      }
      if (changed) dim(it, i);
      if (changed || pool) stale = true;
      if (!open && !busy) it.set = null;
    });
  }

  function draw() {
    if (!gl) return;
    if (stale) gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, (N + extras.length + pool) * S));
    stale = false;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const r = clamp(aside.x);
    gl.uniform4f(u.v, vw, vh + SPARE, dpr, 0);
    gl.uniform4f(u.w, ...cam, 1 - 0.3 * r - 0.16 * hush.x);
    gl.uniform2fv(u.h, trail);
    gl.uniform4f(u.c, P.cx, P.cy, P.unit * 0.09, gain);
    gl.uniform4f(u.s, wide ? left + column * size * adv + 10 : vw * 2, 150, wide ? r : clamp(r * 2.2), 0);
    for (let i = 0; i <= RINGS; i++) rings.set([push[i], (poses.light ? poses.light[i] : 1) * dawn.x, grown[i], veil[i].x], i * 4);
    gl.uniform4fv(u.g, rings);
    gl.uniform1fv(u.e, heat);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N + extras.length + pool);
  }

  // ---- pages
  const article = el("article", { tabIndex: -1 });
  const root = D.body;
  const address = (it) => it.url || "#/" + it.slug;
  function setText() {
    article.replaceChildren();
    const it = items[target];
    D.title = it ? it.title + " · Federico" : "Federico";
    root.classList.toggle("open", !!it);
    links.forEach((a, i) => (i === target ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    root.style.height = (it ? ceil(top + it.set.end + vh * 0.35) : vh + SPARE + RINGS * STEP) + "px";
    if (!it) return;
    article.style.cssText = "left:" + left + "px;top:" + top + "px;width:" + ceil(column * size * adv + 2) + "px;font-size:" + size + "px";
    back.style.cssText = "width:" + (wide ? left + ceil(column * size * adv) + 4 : vw) + "px;box-sizing:border-box;padding-left:" + left + "px";
    let block, last;
    it.set.lines.forEach((l) => {
      if (l.first || l.kind === "code" && last !== "code") {
        block = el(l.kind === "code" ? "pre" : l.kind === "date" ? "p" : l.kind);
        block.style.top = l.y + "px";
        block.style.lineHeight = l.high + "px";
        block.style.fontSize = l.px + "px";
        block.style.opacity = l.light;
        if (target === CODE) { block.style.color = "#ff5a30"; block.style.opacity = 1; }
        article.append(block);
      }
      last = l.kind;
      l.el = el("span");
      let bit = "", url = "";
      const put = () => { if (bit) l.el.append(url ? el("a", { href: url, target: "_blank", rel: "noreferrer" }, bit) : bit); bit = ""; };
      for (const k of l.ks) {
        let a = "";
        if (target !== CODE) for (let j = k; j < it.b && src[j] !== "[" && src[j] !== "¶"; j++) if (src[j] === "]") { a = src.slice(j + 2, src.indexOf(">", j)).join(""); break; }
        if (a !== url) { put(); url = a; }
        bit += char(k) === gap ? " " : char(k);
      }
      put();
      l.shown = l.x >= 1 && l.ink.x >= 1 ? 1 : 0;
      l.el.style.opacity = l.shown;
      block.append(l.el);
    });
  }
  // Lines are broken for the page. A copied paragraph is one line again.
  article.oncopy = (e) => {
    const part = el("div", {}, getSelection().getRangeAt(0).cloneContents()), all = [...part.querySelectorAll("p,h1,h2,pre")];
    e.preventDefault();
    e.clipboardData.setData("text/plain", (all.length ? all : [part]).map((p) => p.textContent.trim()).join(items[target].group === "reads" ? line : line + line));
  };

  const slugNow = () => items.findIndex((it) => it.slug === decodeURI(location.hash).slice(2) && !it.url);
  // What a key does is done at once, whatever it is. A hand gets to see it happen.
  let quick = false, haste = false;
  function go(next) {
    if (next === target) return;
    const from = target, now = quick;
    quick = false;
    haste = now || calm;
    if (from < 0) homeAt = scrollY;
    else items[from].scroll = scrollY;
    if (from >= 0 && items[from].set) items[from].set.lines.forEach((l) => (l.el = null));
    target = next;
    pointed = -1;
    const it = items[next];
    if (it) {
      const old = it.set, was = it.turned;
      if (!old || it.scroll) wound(it);
      // Called back on its way home: it starts again from where it is.
      if (old && old !== it.set) { it.turned = was; it.set.lines.forEach((l, n) => { const { x, v, ink } = old.lines[n]; if (l.kind === "h1") Object.assign(l, { x, v, ink }); }); }
      it.scroll = 0; it.fresh = true; it.pause = from < 0 ? 0 : 0.08; }
    for (const o of [it, items[from]]) if (o) o.quick = now;
    if (calm) dawn.x = 0;
    setText();
    scrollTo(0, it ? 0 : homeAt);
    (it ? article : links[from]).focus({ preventScroll: true });
    pointed = -1;                      // coming back to a link is not pointing at it
  }

  // ---- the links: one list to tab and read through, and one that lies under the pointer
  let said = 0;
  const copy = (e) => {
    const i = items.findIndex((it) => it.url[0] === "m"), it = items[i];
    e.preventDefault();
    const mail = () => (location.href = it.url);
    if (!navigator.clipboard) return mail();
    navigator.clipboard.writeText(it.url.slice(7)).then(() => {
      const say = (word) => {
        links[i].textContent = word;
        [...word].forEach((c, n) => setTimeout(() => { data[(it.a + n) * S + 5] = glyph.get(c); stale = true; }, calm ? 0 : n * 28));
      };
      say("copy!");
      clearTimeout(said);
      said = setTimeout(() => say(it.title), 1600);
    }, mail);
  };
  const links = items.map((it, i) => {
    const a = el("a", { href: address(it) }, it.title);
    if (it.url[0] === "h") Object.assign(a, { target: "_blank", rel: "noreferrer" });
    a.onclick = it.url[0] === "m" ? copy : (e) => { quick = !it.url && !e.detail && i !== target; };
    a.onfocus = () => {
      if (target >= 0) return;
      try { if (!a.matches(":focus-visible")) return; } catch {}     // Safari 15 doesn't know the word
      if (fall.x > 0.5) scrollTo(0, (RINGS - it.ring) * STEP);
      pointed = i; by = "key";
      warmth.forEach((o, n) => { o.x = n === i ? 1 : 0; o.v = 0; });      // keys don't wait for light
    };
    a.onblur = () => { if (by === "key") pointed = -1; };
    return a;
  });
  const nav = tell(el("nav", {}, el("ul", {}, ...links.map((a) => el("li", {}, a)))), "label", "Everything here");
  const stage = tell(el("a", { className: "stage", tabIndex: -1, draggable: false }), "hidden", true);
  const aim = (e) => {
    const i = touch(e.clientX, e.clientY);
    by = "hand";
    if (i === pointed && stage.dataset.i === String(i)) return;
    pointed = i;
    stage.dataset.i = i;
    if (i < 0) return stage.removeAttribute("href");
    stage.href = address(items[i]);
    stage.target = items[i].url[0] === "h" ? "_blank" : "";
    stage.rel = "noreferrer";
  };
  stage.onpointermove = (e) => { if (e.pointerType === "mouse") aim(e); };
  stage.onpointerdown = (e) => { aim(e); pressed = pointed; };
  onpointerup = onpointercancel = () => (pressed = -1);
  stage.onmousedown = (e) => e.preventDefault();       // the list has the focus, not the picture
  stage.onpointerleave = () => { if (by === "hand") pointed = -1; };
  stage.onclick = (e) => {
    const it = items[stage.dataset.i];
    if (!it) return e.preventDefault();
    if (it.url[0] === "m") copy(e);
  };
  const back = el("a", { href: "#/", className: "back" }, home + " back");
  back.onclick = (e) => { quick = !e.detail; };

  D.head.append(el("style", { textContent:
    "html{background:#000;color:#eceef5;scrollbar-width:none;-webkit-text-size-adjust:100%;text-size-adjust:100%}html::-webkit-scrollbar{display:none}body{margin:0;position:relative;font:16px/1.65 " + FONT + ";-webkit-font-smoothing:antialiased;-webkit-tap-highlight-color:transparent}" +
    "canvas,.stage{position:fixed;inset:0;width:100%;height:100%}.stage{display:block;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}.stage:not([href]){cursor:default}" +
    "nav{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}" +
    ".open nav{visibility:hidden}.back{-webkit-user-select:none;user-select:none}" +
    "article{position:absolute;outline:0;font-variant-ligatures:none}article>*{position:absolute;margin:0;left:0;font-family:inherit;font-weight:400;white-space:pre}article span{display:block}" +
    "article a{color:inherit;text-decoration:underline;text-decoration-color:#8d9097;text-underline-offset:.3em;text-decoration-thickness:1px}article a:hover{text-decoration-color:#ff5a30}" +
    "a:focus-visible{outline:1px solid #ff5a30;outline-offset:4px}.stage:focus-visible{outline:0}" +
    ".back{position:fixed;z-index:2;left:0;top:0;padding:28px 24px 28px 64px;color:#a2a5ad;text-decoration:none;opacity:0;visibility:hidden;transform-origin:64px 40px;transition:opacity .2s,visibility .2s,color .15s,transform .15s cubic-bezier(.25,.46,.45,.94)}.back::before{content:'';position:absolute;z-index:-1;inset:0;background:linear-gradient(#000 70%,transparent);opacity:0;transition:opacity .1s}.open .back::before{opacity:1;transition:opacity .2s .45s}.back:active{transform:scale(.97)}.open .back{opacity:1;visibility:visible}.back:hover{color:#fff}::selection{background:#ff4d1f66}" +
    "@media(max-width:899px){.back{padding:20px}}" +
    ".plain .stage,.plain canvas{display:none}.plain nav{position:static;width:auto;height:auto;clip-path:none;padding:40px}.plain nav a{color:inherit}.plain.open nav{display:none}.plain article span{opacity:1!important}" }));
  root.append(canvas, stage, nav, back, article);

  onkeydown = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape" && target >= 0) { quick = true; location.hash = "/"; }
    if (e.key === "s") {
      const page = tag + '!doctype html>' + tag + 'html lang="en">' + tag + "head>" + opening + tag + "/head>" + tag + "body>" + tag + "script>q=" + tick + q + tick + ';eval(q.match(/[!-”]/g).join("").replace(/' + gap + '/g," "))' + tag + "/script>" + tag + "/body>" + tag + "/html>";
      el("a", { href: URL.createObjectURL(new Blob([page], { type: "text/html" })), download: "federico.html" }).click();
    }
  };
  onhashchange = () => go(slugNow());
  onscroll = () => { if (target < 0) { by = "fall"; if (scrollY !== homeAt) pointed = -1; homeAt = scrollY; } };

  // ---- time
  let last = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = min(0.05, (t - last) / 1000);
    last = t;
    if (D.hidden) return;
    const deep = max(0, min(RINGS, (target < 0 ? scrollY : homeAt) / STEP));
    spring(fall, deep, by === "key" ? 40 : 15, dt);
    // The scene is the heaviest thing here, so it is the slowest. It starts with the title.
    if (calm) aside.x = target >= 0 ? 1 : 0;
    else spring(aside, target >= 0 ? 1 : 0, haste ? 34 : target >= 0 ? 7.5 : 9, dt);
    spring(dawn, 1, 12, dt);
    const focus = RINGS - (calm ? 0 : fall.x * (1 - clamp(aside.x)));
    const lit = pointed >= 0 ? pointed : target < 0 && deep > 0.5 ? items.findIndex((it) => it.ring === RINGS - round(deep)) : -1;
    items.forEach((it, i) => {
      const together = lit >= 0 && by === "fall" && pointed < 0 && it.ring === items[lit].ring;
      const goal = i === lit || together ? 1 : i === target ? 0.4 : 0;
      heat[i] = clamp(spring(warmth[i], goal, goal > warmth[i].x ? 24 : 11, dt));     // light comes quickly and lingers
    });
    spring(hush, lit >= 0 && target < 0 ? 1 : 0, 11, dt);
    // What you have passed parts to let you through.
    const light = [];
    for (let r = 0, open = 0; r <= RINGS; r++) {
      const warm = r < RINGS && !calm ? max(0, ...items.map((it, i) => (it.ring === r && r && i !== target ? heat[i] : 0))) : 0;
      const down = pressed >= 0 && items[pressed].ring === r && !calm ? 1 : 0;
      spring(give[r], down, down ? 34 : 16, dt);
      spring(veil[r], target >= 0 && target !== CODE && items[target].ring === r ? 0 : 1, 12, dt);
      push[r] = open + 4 * warm - 3 * give[r].x;
      grown[r] = exp(0.13 * max(0, r - focus));
      light[r] = mix(1, 0.35, clamp((r - focus) / 1.5));
      open += 8 * warm - 2 * give[r].x;
    }
    poses.light = light;
    gain = mix(gain, heard && !calm ? 1 - 0.45 * clamp(aside.x) : 0, 1 - exp(-dt * 1.6));
    if (!calm) listenIn(dt);
    look();
    weave(dt);
    draw();
  }
  function resize() {
    measure();
    canvas.width = round(vw * dpr);
    canvas.height = round((vh + SPARE) * dpr);
    canvas.style.height = vh + SPARE + "px";
    survey();
    lay();
    items.forEach((it, i) => {
      it.set = null;
      if (i !== target) return;
      wound(it);
      it.scroll = scrollY;
      it.fresh = false;
      it.set.lines.forEach((l) => { l.x = l.goal = l.ink.x = top + l.y - scrollY < vh ? 1 : 0; });
      if (it.thread) { it.turned.x = calm ? 0 : scrollY; turn(it); }
      dim(it, i);
    });
    Object.assign(aside, still(target >= 0 ? 1 : 0));
    setText();
    Object.assign(fall, still(min(RINGS, homeAt / STEP)));
    listenIn(0);
    stale = true;
  }
  const ask = (url) => fetch(url, { signal: AbortSignal.timeout?.(9000) }).then((r) => r.json()).then(({ sway }) => {
    if (!sway) return;
    if (!ridge(sway, clock() + 2e3) || !ridge(sway, clock() - 7e3)) skew = Date.parse(sway.at) + 36e4 + DELAY - Date.now();
    live = sway;
  });
  const SITE = "https://fede.love/api/matterhorn";
  const listen = () => (location.protocol === "file:" ? ask(SITE) : ask("/api/matterhorn").catch(() => ask(SITE))).catch(() => {});
  history.scrollRestoration = "manual";
  prepare();
  if (!gl) root.className = "plain";
  target = slugNow();
  resize();
  Promise.race([listen(), new Promise((f) => setTimeout(f, 1200))]).then(() => (heard = true));
  setInterval(listen, 6e4);
  // A phone's toolbar sliding away is not a new size.
  onresize = () => { fold = innerHeight; if (!SPARE || D.documentElement.clientWidth !== vw || abs(fold - vh) > SPARE) resize(); };
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", () => { prepare(); resize(); });
  requestAnimationFrame(frame);
})();
