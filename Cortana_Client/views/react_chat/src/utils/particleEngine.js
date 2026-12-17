// Motor Canvas de ALICE V17. Coordenadas en píxeles internos y tiempo en segundos.
export const defaults = ['#08d6ff', '#7d30ff', '#ff218a'];
export function createOrb(canvas, N = 9200) {
  const ctx = canvas.getContext('2d', {
      alpha: false
    }),
    light = document.createElement('canvas'),
    lc = light.getContext('2d');
  const {
      sin,
      cos,
      PI,
      sqrt,
      min,
      max,
      exp
    } = Math,
    T = 2 * PI;
  let seed = 13659;
  function rnd() {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
    return seed / 4294967296;
  }
  const blendColor = [0, 0, 0],
    points = [],
    nodes = [],
    edges = [],
    pal = [];
  let glints;
  function recolor(values) {
    const original = values.map((c, i) => c === defaults[i]);
    glints = values.map((c, i) => original[i] ? [[.03, .84, 1], [.49, .19, 1], [1, .13, .54]][i] : [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16) / 255));
    const [a, b, c] = glints;
    const C = [original[0] ? [.06, .93, 1] : a, original[0] && original[1] ? [.1, .38, 1] : a.map((v, i) => .45 * v + .55 * b[i]), original[1] ? [.44, .16, 1] : b, original[2] ? [1, .18, .68] : c, original[2] ? [1, .64, .96] : c.map(v => v + .32 * (1 - v))];
    for (let j = 0; j < 256; j++) {
      let u = j / 255 * 4,
        k = min(3, u | 0),
        f = u - k;
      pal[j] = C[k].map((x, i) => x + (C[k + 1][i] - x) * f);
    }
  }
  recolor(defaults);
  for (let i = 0; i < N; i++) {
    let y = 1 - 2 * (i * 6151 % N + .5) / N,
      a = i * 2.39996323,
      r = sqrt(1 - y * y);
    let j = rnd(),
      m = .94 + .12 * rnd() + (j > .93 ? .27 * rnd() : 0);
    points.push([r * cos(a), y, r * sin(a), m, .84, j, rnd(), a % T, i % 3, rnd()]);
  }
  for (let i = 0; i < 155; i++) {
    let y = 2 * (i + .5) / 155 - 1,
      r = sqrt(1 - y * y),
      a = i * 2.39996,
      p = [r * cos(a), y, r * sin(a), .88 + .11 * rnd(), 1, rnd(), rnd()];
    nodes.forEach((q, j) => {
      if ((q[0] - p[0]) ** 2 + (q[1] - y) ** 2 + (q[2] - p[2]) ** 2 < .113 && rnd() < .65) edges.push([i, j, rnd()]);
    });
    nodes.push(p);
  }
  let gap = .56,
    desired = .56,
    env = 0;
  let W,
    H,
    buf,
    img,
    S,
    center = [.5, .5],
    target = [.5, .5],
    mode = 0,
    t = 0,
    turn = 0,
    w = [1, 0, 0, 0],
    level = 0;
  // Arc length table keeps each cloud at the same speed on wide and tall screens.
  let rx, ry, perimeter;
  const distances = new Float64Array(721);
  function angleAt(f) {
    let d = (f - Math.floor(f)) * perimeter,
      lo = 0,
      hi = 720;
    while (hi - lo > 1) {
      let mid = lo + hi >> 1;
      if (distances[mid] < d) lo = mid;else hi = mid;
    }
    return (lo + (d - distances[lo]) / (distances[hi] - distances[lo])) * T / 720;
  }
  // Solo se procesan los píxeles tocados por partículas o conexiones en cada cuadro.
  let touched, count = 0;
  function resize(x, y, d) {
    let scale = min(d, 1.65, 1440 / max(x, y));
    if (W === Math.round(x * scale) && H === Math.round(y * scale)) return;
    W = canvas.width = Math.round(x * scale);
    H = canvas.height = Math.round(y * scale);
    S = Math.ceil(min(W, H) * .98);
    rx = W * .5 - S * .203;
    ry = H * .5 - S * .203;
    for (let i = 1; i <= 720; i++) {
      let a = T * (i - .5) / 720;
      distances[i] = distances[i - 1] + Math.hypot(rx * sin(a), ry * cos(a)) * T / 720;
    }
    perimeter = distances[720];
    light.width = W;
    light.height = H;
    img = lc.createImageData(W, H);
    touched = new Uint32Array(W * H);
    count = 0;
    buf = new Float32Array(W * H * 3);
  }
  function pixel(i, v, c) {
    const pixelIndex = i / 3;
    const alpha = pixelIndex * 4 + 3;
    if (img.data[alpha] === 0) {
      touched[count++] = pixelIndex;
      img.data[alpha] = 255;
    }
    buf[i] += v * c[0];
    buf[i + 1] += v * c[1];
    buf[i + 2] += v * c[2];
  }
  function dot(x, y, v, c) {
    let i = x | 0,
      j = y | 0;
    if (i < 1 || j < 1 || i >= W - 2 || j >= H - 2) return;
    let a = x - i,
      b = y - j,
      o = (i + j * W) * 3;
    pixel(o, v * (1 - a) * (1 - b), c);
    pixel(o + 3, v * a * (1 - b), c);
    o += W * 3;
    pixel(o, v * (1 - a) * b, c);
    pixel(o + 3, v * a * b, c);
  }
  let velocity = [0, 0, 0, 0],
    spin = 0,
    signal = 0,
    rotation = 0,
    drift = [0, 0];
  let phase = -5,
    power = 0,
    held = false,
    returnHome = false;
  const ease = v => {
    v = max(0, min(1, v));
    return v * v * v * (10 + v * (-15 + 6 * v));
  };
  function frame(dt, intro = 6, stage = null, reduced = false) {
    const forming = intro < 5.1;
    const network = ease((intro - 2.55) / 2.05);
    if (forming) {
      phase = -5;
      power = 0;
      center = [.5, .5];
      target = [.5, .5];
      drift = [0, 0];
      returnHome = false;
      held = false;
      gap = desired;
    }
    t += dt;
    gap += (desired - gap) * (1 - exp(-5 * dt));
    env += ((level || 0) - env) * (1 - exp(-12 * dt)); // Critically damped state weights preserve velocity on rapid switches.
    const rate = 4.4,
      decay = exp(-rate * dt);
    for (let i = 0; i < 4; i++) {
      const goal = mode === i ? 1 : 0,
        offset = w[i] - goal,
        b = velocity[i] + rate * offset;
      w[i] = goal + (offset + b * dt) * decay;
      velocity[i] = (velocity[i] - rate * b * dt) * decay;
    }
    let [, listen, write, think] = w;
    turn += dt * (.22 + .32 * think + .12 * write);
    let beat = listen * env;
    const settle = stage ? ease((intro - 2.1) / 2.7) : 0;
    const finalSize = stage ? Math.ceil(min(W, H * stage.h) * .98) : S;
    let R = (S + (finalSize - S) * settle) * .294 * (1 + .042 * sin(t * 1.55) + .025 * beat + .065 * gap),
      ct = cos(turn),
      st = sin(turn),
      tau = t * .71;
    let cx = center[0] * W,
      cy = center[1] * H;
    const neutral = !reduced && !forming && mode === 0 && !held;
    // 5 s at rest, 5 s opening, 8 s orbit, 6 s merging.
    if (reduced) {
      gap = desired;
      w.fill(0);
      w[mode] = 1;
      velocity.fill(0);
      listen = w[1]; write = w[2]; think = w[3];
      phase = -5;
      power = 0;
      returnHome = false;
    }
    if (neutral || returnHome) {
      phase += dt;
      if (phase >= 19) phase -= 24;
    }
    if (returnHome) {
      power = max(0, power - dt / 1.95);
      if (!power || phase < 0) {
        power = 0;
        phase = -5;
        returnHome = false;
      }
    } else if (neutral) {
      power = min(1, power + dt);
      if (phase >= -2.5) target = [.5, .5];
    }
    const mix = ease(power),
      open = ease(phase / 5) * ease((19 - phase) / 6) * mix;
    rotation += dt * (.026 + .022 * open);
    spin += dt * (.38 + 1.25 * think);
    signal += dt * (.8 + .3 * think);
    // Keep the orbit in the usable chat area, with room for its glow in the gutters.
    const orbitHeight = stage ? H * stage.h : H;
    const travelX = max(0, W * .5 - finalSize * .228);
    const travelY = max(0, orbitHeight * .5 - finalSize * .212);
    const heads = glints.map((c, k) => {
      const a = angleAt(k / 3 + rotation - .25);
      return {
        a,
        x: travelX * cos(a),
        y: travelY * sin(a),
        c
      };
    });
    const follow = held ? 16 : 4.1;
    for (let j = 0; j < 2; j++) {
      const delta = center[j] - target[j],
        b = drift[j] + follow * delta,
        d = exp(-dt * follow);
      center[j] = target[j] + (delta + b * dt) * d;
      drift[j] = (drift[j] - follow * b * dt) * d;
    }
    const midY = (.5 + (stage ? settle * (stage.y - .5) : 0)) * H;
    const margin = R * 1.46;
    const offsetX = center[0] * W + R * .027 * sin(t * .82);
    const offsetY = midY + (center[1] - .5) * H + R * .04 * sin(t * .59);
    cx = W * .5 + (max(margin, min(W - margin, offsetX)) - W * .5) * (1 - open);
    cy = midY + (max(margin, min(H - margin, offsetY)) - midY) * (1 - open);
    ctx.fillStyle = '#090f11';
    ctx.fillRect(0, 0, W, H);
    let g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 2.2);
    g.addColorStop(0, '#111830');
    g.addColorStop(.55, '#0c1221');
    g.addColorStop(1, '#090f11');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (open > .01) for (let {
      x,
      y,
      c
    } of heads) {
      let X = cx + open * x,
        Y = cy + open * y,
        halo = ctx.createRadialGradient(X, Y, 0, X, Y, R);
      halo.addColorStop(0, 'rgba(' + c.map(x => Math.round(255 * x)).join(',') + ',' + open * .115 + ')');
      halo.addColorStop(1, 'transparent');
      ctx.fillStyle = halo;
      ctx.fillRect(X - R, Y - R, R * 2, R * 2);
    }
    for (let n = 0; n < count; n++) img.data[touched[n] * 4 + 3] = 0;
    count = 0;
    function project(p, node) {
      let x = p[0],
        y = p[1],
        z = p[2],
        m = p[3],
        j = p[5];
      let a = 1.05 * y + tau * .73 + .45 * sin(3 * z - tau),
        ca = cos(a),
        sa = sin(a);
      let X = x * ca - z * sa,
        Z = x * sa + z * ca;
      let b = .56 * sin(2.4 * X + tau * .6) + .32 * sin(3 * Z - tau);
      let Y = y * cos(b) - Z * sin(b);
      Z = y * sin(b) + Z * cos(b);
      let h = sin(3.8 * X - 2 * Z + tau) + .65 * sin(4.6 * Y + 3 * Z - tau * 1.3) + .32 * cos(6 * X - 4 * Y + tau);
      let wave = sin(Y * 12 + t * 5),
        sweep = (.5 + .5 * cos(6 * X - 3 * Y - t * 4)) ** 7;
      let rad = m * (1 + .072 * h + .026 * sin(8 * Y + 3 * X - tau));
      let U = X * ct - Z * st,
        V = X * st + Z * ct;
      let dust = (m > 1.06 ? .066 : .009) * sin(t * (.7 + j) + j * 143);
      let u = S * .5 + R * (U * rad + dust),
        v = S * .5 + R * (Y * rad + dust * cos(j * 52));
      let tone = .45 + .27 * sin(3 * Y + 1.8 * X + tau) + .19 * cos(3 * Z - tau) + .12 * (j - .5);
      let gain = (.85 + .44 * V) * (.48 + 2.5 * p[6] ** 3);
      let dx = (u - S * .5) / R,
        dy = (v - S * .5) / R;
      let xx = dx,
        yy = dy;
      const core = node || j > .74;
      if (listen > .001) {
        let L = dx * (.87 + .115 * beat),
          B = dy * (.87 + .13 * beat);
        if (!core) {
          let a = p[7] + t * .44,
            amp = .08 + .22 * beat;
          let q = 1.17 + .10 * y + .075 * beat + .038 * sin(5 * a + t * 3);
          L = q * cos(a);
          B = .20 * sin(a) + .15 * y + amp * (.58 * sin(4 * a - t * 4) + .38 * sin(8 * a + t * 4)) + .05 * (p[6] - .5);
        }
        xx += (L - dx) * listen;
        yy += (B - dy) * listen;
        tone += listen * (.11 + .09 * sin(5 * L + t * 2) - tone);
      }
      if (write > .001) {
        let L = dx * .86,
          B = dy * .86;
        if (!core) {
          let a = y * 4.8 + p[8] * T / 3 - t * 1.65 + .19 * (p[6] - .5);
          let r = (.34 + .8 * sqrt(1 - y * y)) * (1 + .075 * sin(t * 3 + 4 * y) + .13 * (j - .37));
          let ex = r * cos(a),
            ey = y * 1.13 + .15 * r * sin(a) + .094 * (j - .37);
          L = ex * .91 - ey * .414;
          B = ex * .414 + ey * .91;
          gain *= 1 + write * (.64 * sin(a) + 3.1 * (.5 + .5 * cos(y * 10 - t * 6)) ** 9);
        }
        xx += write * (L - dx);
        yy += write * (B - dy);
        tone += write * (.48 + .39 * y + .1 * sin(t * 2 + Y * 5) - tone);
      }
      if (think > .001) {
        let L = dx * .58,
          B = dy * .58;
        if (!core) {
          let a = p[7] + t * (.62 + .23 * p[8]),
            tilt = t * .24 + p[8] * PI / 3;
          let ex = (1.23 + .09 * sin(3 * a + t) + .13 * y) * cos(a),
            ey = (.39 + .145 * cos(t + p[8]) + .08 * y) * sin(a) + .082 * (p[6] - .5);
          L = ex * cos(tilt) - ey * sin(tilt);
          B = ex * sin(tilt) + ey * cos(tilt);
          gain *= 1 + think * 3 * (.5 + .5 * cos(a - 3.8 * t + p[8])) ** 18;
        }
        xx += think * (L - dx);
        yy += think * (B - dy);
        tone += think * ((core ? .14 : .48 + .18 * p[8] + .1 * sin(t + Y)) - tone);
      }
      u = cx + R * xx;
      v = cy + R * yy;
      let col = pal[max(0, min(255, tone * 255 | 0))];
      if (open > 0) {
        const k = node ? Math.floor(p[6] * 3) : p[8],
          head = heads[k];
        const lag = j ** 4,
          spread = ease((phase - .32 * lag) / 4.68) * ease((19 - phase - .18 * k - .48 * lag) / 5.16) * mix;
        const arc = spread * (1 - spread),
          twist = spread * ((k - 1) * .46 + sin(signal) * .29);
        const bend = arc * .15 * lag,
          c = cos(twist),
          s = sin(twist);
        let X = xx + (dx - xx) * spread,
          Y = yy + (dy - yy) * spread;
        let r = R * (1 - spread * (.615 + .022 * cos(phase * 1.25 + k)));
        let tail = lag * spread * .105;
        u = cx + head.x * spread - head.y * bend * min(1, W / H) + r * (c * X - s * Y) + tail * R * sin(head.a);
        v = cy + head.y * spread + head.x * bend * min(1, H / W) + r * (s * X + c * Y) - tail * R * cos(head.a);
        const hue = ease(spread * 1.9);
        const dest = node ? p[11] ??= [0, 0, 0] : blendColor;
        const highlight = p[6] ** 9 * .38;
        for (let i = 0; i < 3; i++) dest[i] = col[i] + (head.c[i] + highlight - col[i]) * hue;
        col = dest;
        gain *= 1 + arc * .85 + .34 * spread;
      }
      if (forming && !node) {
        // Each particle retains its own origin, colour and final position.
        const seed = p[6],
          group = p[8],
          r0 = .24 + .96 * sqrt(j);
        const wake = .02 + 1.5 * (.15 * j + .29 * group / 2 + .56 * seed);
        const lightUp = ease((intro - wake) / .69);
        const arrival = ease((intro - .44 - 1.32 * j - .28 * seed - .18 * group) / (2.12 + .42 * seed));
        const angle = p[7] + intro * .066 + arrival * 1.55 + .19 * sin(p[7] * 4 + intro);
        const angle2 = angle + arrival * .56 * sin(p[7] * 3 + group);
        // Extend the spiral into all four corners, then round it as it converges.
        const edge = 1 / Math.pow(cos(angle2) ** 10 + sin(angle2) ** 10, .1);
        const radius = r0 * (1 - arrival) * (1 + (edge - 1) * (1 - ease(arrival * 2)));
        const envelope = arrival * (1 - arrival);
        const dx0 = u - cx,
          dy0 = v - cy,
          twist = (1 - arrival) * 1.4;
        u = cx + W * .49 * radius * cos(angle2) + arrival * (dx0 * cos(twist) - dy0 * sin(twist));
        v = cy + H * .49 * radius * sin(angle2) + arrival * (dx0 * sin(twist) + dy0 * cos(twist));
        gain *= lightUp * (.6 + .4 * arrival + 1.8 * envelope + .65 * seed * seed * (1 - arrival));
        const glow = glints[group],
          blend = 1 - ease(arrival);
        for (let i = 0; i < 3; i++) blendColor[i] = col[i] + (glow[i] - col[i]) * blend;
        col = blendColor;
      }
      if (node) {
        p[7] = u;
        p[8] = v;
        p[9] = col;
        p[10] = V;
        return;
      }
      let amp = gain * min(2.7, S / 340) * min(1, max(0, (1 - .81 * gap - p[9]) * 40 + 1));
      dot(u, v, amp, col);
      if (p[6] > .86) {
        for (let d of [-1, 1]) {
          dot(u + d, v, amp * .13, col);
          dot(u, v + d, amp * .13, col);
        }
      }
    }
    for (let i = 0; i < N; i++) if (points[i][9] < 1.025 - .81 * gap) project(points[i], false);
    for (let p of nodes) project(p, true);
    for (let [i, j, q] of edges) {
      let a = nodes[i],
        b = nodes[j],
        n = 48,
        f = (q * 61 + spin) % 1;
      const link = Math.floor(a[6] * 3) === Math.floor(b[6] * 3) ? 1 : 1 - ease(open * 3);
      if (!link) continue;
      let k = network * link * (.094 + .15 * think) * (.7 + .4 * a[10]);
      for (let l = 0; l < n; l++) {
        let u = l / n;
        dot(a[7] + u * (b[7] - a[7]), a[8] + u * (b[8] - a[8]), k, a[9]);
      }
      if (q < .18 + .53 * think) dot(a[7] + f * (b[7] - a[7]), a[8] + f * (b[8] - a[8]), 2 * network * link * ease((.18 + .53 * think - q) * 15), a[9]);
    }
    for (let p of nodes) {
      let a = 3 + 6 * (.5 + .5 * sin(p[5] * 114 + t * 3)) ** 9;
      dot(p[7], p[8], a * network, p[9]);
    }
    let data = img.data;
    for (let n = 0; n < count; n++) {
      const i = touched[n] * 3, k = touched[n] * 4;
      for (let j = 0; j < 3; j++) {
        const value = buf[i + j];
        data[k + j] = 255 * value / (.75 + value);
        buf[i + j] = 0;
      }
    }
    lc.putImageData(img, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    for (let [blur, alpha] of [[S * .019, .85], [S * .005, .84], [1, .38], [0, 1]]) {
      ctx.filter = blur ? 'blur(' + blur + 'px)' : 'none';
      ctx.globalAlpha = alpha;
      ctx.drawImage(light, 0, 0);
    }
    ctx.globalAlpha = 1;
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';
  }
  return {
    recolor,
    spacing: v => desired = v,
    resize,
    frame,
    setMode: i => {
      if (i !== mode) {
        if (phase > 0 && power > 0) returnHome = true;else phase = -5;
        if (!held) target = [.5, .5];
        mode = i;
      }
    },
    move: (x, y) => {
      returnHome = true;
      target = [x, y];
    },
    hold: value => {
      held = value;
      if (!held && phase < 0) {
        phase = -5;
        returnHome = false;
      }
      if (!held && mode !== 0) target = [.5, .5];
    },
    volume: v => level = v
  };
}
