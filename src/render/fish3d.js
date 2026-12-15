// Cá 3D: dựng một khối từ ảnh nhìn ngang (phồng theo hình thân), dán ảnh làm da, uốn và xoay bằng WebGL.
// Không đổi ảnh khi quay: cùng một khối xoay liên tục. Ảnh chính diện (nếu có) dùng để đo bề ngang thân, cắt hai vây ngực và vẽ mặt khi nhìn thẳng.
function createFish3D() {
  const CW = 1024, CH = 768;                 // khung WebGL cố định, mỗi con dùng một góc (đổi cỡ khung mỗi lần rất chậm)
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return null;
  const SEG = 24, NX = 100, NY = 76;
  const VS = `
    attribute vec3 p;            // x dọc thân (đầu ở +), y (xuống là +), z nửa bề dày có dấu; đơn vị = chiều cao cá
    attribute vec2 uv;
    uniform vec4 spine[${SEG + 1}];   // x, z, cos, sin của sống lưng từ đầu (0) về đuôi
    uniform float A, wave, waveY, phase, F, frontA;
    uniform vec2 box;            // nửa khung vẽ
    varying vec2 vUv;
    varying float vShade;
    varying vec2 vFront;
    varying float vT;
    void main() {
      float t = clamp((A * 0.5 - p.x) / A, 0.0, 1.0);          // 0 ở đầu, 1 ở đuôi
      float s = t * ${SEG}.0;
      int i = int(min(floor(s), ${SEG - 1}.0));
      vec4 a = vec4(0.0), b = vec4(0.0);
      for (int k = 0; k < ${SEG}; k++) if (k == i) { a = spine[k]; b = spine[k + 1]; }
      vec4 m = mix(a, b, s - float(i));
      float side = p.z + wave * pow(t, 1.7) * sin(phase - t * 3.4);   // đuôi quẫy ngang
      float X = m.x - m.w * side;
      float Z = m.y + m.z * side;
      float per = F / (F - Z);
      float Y = p.y + waveY * pow(t, 1.5) * sin(phase - t * 3.4);     // thân lượn khi nhìn ngang
      gl_Position = vec4(X * per / box.x, -Y * per / box.y, -Z / 4.0, 1.0);
      vUv = uv;
      vFront = vec2(0.5 - p.z / frontA, p.y + 0.5);          // chiếu thẳng từ phía trước
      vT = t;
      vShade = clamp(Z / A, -0.5, 0.5);
    }`;
  const FS = `
    precision mediump float;
    uniform sampler2D tex, front;
    uniform float sick, alpha, face;
    varying vec2 vFront;
    varying float vT;
    varying vec2 vUv;
    varying float vShade;
    void main() {
      vec4 c = texture2D(tex, vUv);
      if (c.a < 0.12) discard;
      if (face > 0.0) {                                      // phần đầu khi gần quay thẳng: lấy màu từ ảnh chính diện
        vec4 f = texture2D(front, vFront);
        float k = face * (1.0 - smoothstep(0.28, 0.55, vT)) * smoothstep(0.6, 0.95, f.a);
        c.rgb = mix(c.rgb, f.rgb / max(f.a, 0.01) * c.a, k);
      }
      c.rgb *= 1.0 + vShade * 0.42;                          // gần thì sáng, xa thì tối
      c.rgb = mix(c.rgb, vec3(dot(c.rgb, vec3(0.3, 0.59, 0.11))) * 0.8, sick);   // cá ốm: bạc màu
      gl_FragColor = c * alpha;
    }`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const loc = n => gl.getUniformLocation(pr, n);
  const U = { spine: loc('spine'), A: loc('A'), wave: loc('wave'), waveY: loc('waveY'), sick: loc('sick'), alpha: loc('alpha'), phase: loc('phase'), F: loc('F'), half: loc('box'), tex: loc('tex'), front: loc('front'), face: loc('face'), frontA: loc('frontA') };
  const aP = gl.getAttribLocation(pr, 'p'), aUv = gl.getAttribLocation(pr, 'uv');
  gl.enableVertexAttribArray(aP); gl.enableVertexAttribArray(aUv);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  function texture(img, body) {
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, S, S);
    const im = g.getImageData(0, 0, S, S), px = im.data, solid = new Uint8Array(S * S), inBody = new Uint8Array(S * S);
    for (let i = 0; i < S * S; i++) { solid[i] = px[i * 4 + 3] > 200 ? 1 : 0; inBody[i] = body((i % S + 0.5) / S, ((i / S | 0) + 0.5) / S) ? 1 : 0; }
    const d = distance(solid, S, S);
    let known = new Uint8Array(S * S);
    for (let i = 0; i < S * S; i++) known[i] = d[i] > 4 ? 1 : 0;
    for (let pass = 0; pass < 10; pass++) {                // loang màu từ trong ra viền
      const next = known.slice();
      for (let i = S; i < S * S - S; i++) {
        if (known[i] || !inBody[i] || px[i * 4 + 3] < 12) continue;
        for (const j of [i - 1, i + 1, i - S, i + S]) if (known[j]) {
          px[i * 4] = px[j * 4]; px[i * 4 + 1] = px[j * 4 + 1]; px[i * 4 + 2] = px[j * 4 + 2];
          px[i * 4 + 3] = 255;
          next[i] = 1; break;
        }
      }
      known = next;
    }
    g.putImageData(im, 0, 0);
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  function plainTexture(img) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    c.getContext('2d').drawImage(img, 0, 0, 256, 256);
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  // Bề dày từng điểm: lấy vùng thân (bỏ vây mảnh), càng sâu trong thân càng dày
  // nửa bề ngang thân theo từng độ cao, đo trên ảnh chính diện: đoạn đặc liền quanh trục giữa (vây ngực bị chặn bởi thick)
  function frontWidths(front, H, thick) {
    const W = Math.round(H * front.naturalWidth / front.naturalHeight);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.drawImage(front, 0, 0, W, H);
    const px = g.getImageData(0, 0, W, H).data, mid = W >> 1;
    let hw = new Float32Array(H);
    for (let y = 0; y < H; y++) {
      let l = mid, r = mid;
      while (l > 0 && px[(y * W + l - 1) * 4 + 3] > 110) l--;
      while (r < W - 1 && px[(y * W + r + 1) * 4 + 3] > 110) r++;
      hw[y] = Math.min(thick, (r - l) / 2 / H);
    }
    for (let pass = 0; pass < 4; pass++) hw = hw.map((v, y) => (hw[Math.max(0, y - 2)] + hw[Math.max(0, y - 1)] + v + hw[Math.min(H - 1, y + 1)] + hw[Math.min(H - 1, y + 2)]) / 5);
    return hw;
  }
  // khoảng cách (điểm ảnh) từ mỗi điểm trong mặt nạ ra ngoài mặt nạ
  function distance(mask, W, H) {
    const d = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) d[i] = mask[i] ? 1e4 : 0;
    const relax = (x, y, dx, dy, c) => { const X = x + dx, Y = y + dy, v = (X < 0 || Y < 0 || X >= W || Y >= H) ? 0 : d[Y * W + X]; if (v + c < d[y * W + x]) d[y * W + x] = v + c; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { relax(x, y, -1, 0, 1); relax(x, y, 0, -1, 1); relax(x, y, -1, -1, 1.414); relax(x, y, 1, -1, 1.414); }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { relax(x, y, 1, 0, 1); relax(x, y, 0, 1, 1); relax(x, y, 1, 1, 1.414); relax(x, y, -1, 1, 1.414); }
    return d;
  }
  const bilinear = (a, W, H) => (u, v) => {
    const x = Math.max(0, Math.min(W - 1.001, u * W - 0.5)), y = Math.max(0, Math.min(H - 1.001, v * H - 0.5));
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, k = j * W + i;
    return (a[k] * (1 - fx) + a[k + 1] * fx) * (1 - fy) + (a[k + W] * (1 - fx) + a[k + W + 1] * fx) * fy;
  };
  // hệ số khép: bằng 0 đúng tại viền cá, để hai nửa thân gặp nhau, không hở
  function closing(img, A) {
    const H = 192, W = Math.round(H * A);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, W, H);
    const px = g.getImageData(0, 0, W, H).data, mask = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) mask[i] = px[i * 4 + 3] > 130 ? 1 : 0;
    const d = distance(mask, W, H);
    for (let i = 0; i < W * H; i++) d[i] = Math.sqrt(Math.min(1, Math.max(0, d[i] - 1) / 7));
    return bilinear(d, W, H);
  }
  function depthGrid(img, A, thick, front) {
    const H = 96, W = Math.round(H * A);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, W, H);
    const px = g.getImageData(0, 0, W, H).data;
    let mask = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) mask[i] = px[i * 4 + 3] > 200 ? 1 : 0;
    const morph = (src, r, grow) => {
      const out = new Uint8Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let v = grow ? 0 : 1;
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy > r * r) continue;
          const X = x + dx, Y = y + dy, s = X < 0 || Y < 0 || X >= W || Y >= H ? 0 : src[Y * W + X];
          if (grow) v |= s; else v &= s;
        }
        out[y * W + x] = v;
      }
      return out;
    };
    mask = morph(morph(mask, 4, false), 4, true);
    const d = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) d[i] = mask[i] ? 1e4 : 0;
    const relax = (x, y, dx, dy, c2) => { const X = x + dx, Y = y + dy; const v = (X < 0 || Y < 0 || X >= W || Y >= H) ? 0 : d[Y * W + X]; if (v + c2 < d[y * W + x]) d[y * W + x] = v + c2; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { relax(x, y, -1, 0, 1); relax(x, y, 0, -1, 1); relax(x, y, -1, -1, 1.414); relax(x, y, 1, -1, 1.414); }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { relax(x, y, 1, 0, 1); relax(x, y, 0, 1, 1); relax(x, y, 1, 1, 1.414); relax(x, y, -1, 1, 1.414); }
    const hw = front ? frontWidths(front, H, thick) : null;
    let z = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const edge = Math.sqrt(Math.min(1, d[y * W + x] / (H * 0.13)));         // tròn dần về mép thân
      const s = 1 - x / W;                                                     // 0 ở mũi, 1 ở đuôi
      const along = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, 0.1 + s * 0.98))), 0.38);   // thon về mũi và đuôi
      const across = hw ? hw[y] : thick * Math.sqrt(Math.max(0, 1 - Math.pow(y / H * 2 - 1, 2)));
      z[y * W + x] = Math.max(0.004, across * along * edge * 1.3);
    }
    for (let pass = 0; pass < 3; pass++) {                 // làm mịn
      const o = new Float32Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let s = 0, n = 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) { s += z[Y * W + X]; n++; } }
        o[y * W + x] = s / n;
      }
      z = o;
    }
    const vol = bilinear(z, W, H), close = closing(img, A);
    const fn = (u, v) => vol(u, v) * close(u, v);
    fn.vol = vol;                       // bề dày chưa khép: dùng để nhận ra vùng thân kể cả sát viền
    return fn;
  }

  // Hai vây ngực cắt từ ảnh chính diện: nửa trái ảnh dán = vây bên trái, nửa phải = vây bên phải
  // fin = [x0, x1, y0, y1, u]: x cách trục giữa (theo chiều cao), y theo chiều cao ảnh, u = chỗ mọc dọc thân (1 = mũi)
  function finTexture(front, fin) {
    const [x0, x1, y0, y1] = fin, S = 128;
    const c = document.createElement('canvas'); c.width = S * 2; c.height = S;
    const g = c.getContext('2d'), H = front.naturalHeight, mid = front.naturalWidth / 2;
    const sw = (x1 - x0) * H, sh = (y1 - y0) * H;
    g.drawImage(front, mid - x1 * H, y0 * H, sw, sh, 0, 0, S, S);
    g.drawImage(front, mid + x0 * H, y0 * H, sw, sh, S, 0, S, S);
    const im = g.getImageData(0, 0, S * 2, S), px = im.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S * 2; x++) {
      const a = x < S ? (S - 1 - x) / S : (x - S) / S, b = (y + 0.5) / S * 2 - 1;     // a: 0 ở gốc vây, 1 ở chóp
      const root = Math.min(1, a / 0.22);                                             // gốc vây mờ dần vào thân
      const round = Math.max(0, Math.min(1, (1.25 - Math.hypot(a * 0.95, b)) / 0.2)); // bỏ góc khung
      px[(y * S * 2 + x) * 4 + 3] *= root * round;
    }
    g.putImageData(im, 0, 0);
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  function makeFish(side, front, thick, fin) {
    const A = side.naturalWidth / side.naturalHeight, depth = depthGrid(side, A, thick, front);
    const data = [], idx = [];
    // bỏ các ô lưới trong suốt hoàn toàn (ngoài thân cá) cho nhẹ máy
    const cc = document.createElement('canvas'); cc.width = NX * 3; cc.height = NY * 3;
    const cg = cc.getContext('2d'); cg.drawImage(side, 0, 0, NX * 3, NY * 3);
    const al = cg.getImageData(0, 0, NX * 3, NY * 3).data;
    const used = (i, j) => {
      for (let y = j * 3 - 1; y <= j * 3 + 3; y++) for (let x = i * 3 - 1; x <= i * 3 + 3; x++)
        if (x >= 0 && y >= 0 && x < NX * 3 && y < NY * 3 && al[(y * NX * 3 + x) * 4 + 3] > 8) return true;
      return false;
    };
    for (const sgn of [1, -1]) {
      const base = data.length / 5;
      for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
        const u = i / NX, v = j / NY;
        data.push((u - 0.5) * A, v - 0.5, sgn * depth(u, v), u, v);
      }
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        const a = base + j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d2 = c + 1;
        if (used(i, j)) idx.push(a, b, c, c, b, d2);
      }
    }
    const body = idx.length;
    if (front && fin) {                                     // vây xoè ngang, hơi xuôi về đuôi
      const [x0, x1, y0, y1, u = 0.64] = fin, L = x1 - x0, N = 4;
      const z0 = depth(u, (y0 + y1) / 2) * 0.85;
      for (const sgn of [1, -1]) {
        const base = data.length / 5;
        for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
          const a = i / N, v = j / N;
          data.push((u - 0.5) * A - a * L * 0.35, y0 + v * (y1 - y0) - 0.5, sgn * (z0 + a * L),
                    sgn > 0 ? 0.5 * (1 - a) : 0.5 + 0.5 * a, v);
        }
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const a = base + j * (N + 1) + i, b = a + 1, c = a + N + 1, d2 = c + 1;
          idx.push(a, b, c, c, b, d2);
        }
      }
    }
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    return { A, vb, ib, n: body, nFin: idx.length - body, fin: idx.length > body ? finTexture(front, fin) : null,
             front: front ? plainTexture(front) : null, frontA: front ? front.naturalWidth / front.naturalHeight : 1,
             tex: texture(side, (u, v) => depth.vol(u, v) > 0.018) };
  }

  // q: tiến trình quay 0..1 (hướng trái → hướng phải); q = 1 là đang bơi sang phải. lag: đuôi trễ hơn đầu bao nhiêu.
  // Trả về { cv, w, h }: ảnh cá và kích thước của nó theo đơn vị chiều cao cá.
  function render(f, q, lag, wave, phase, pxPerUnit, sick) {
    const A = f.A, half = { x: A * 0.66 + 0.25, y: 0.72 };
    const k = Math.min(pxPerUnit, CW / (half.x * 2), CH / (half.y * 2));
    const W = Math.floor(half.x * 2 * k), H = Math.floor(half.y * 2 * k);
    gl.viewport(0, CH - H, W, H);
    gl.scissor(0, CH - H - 3, W + 3, H + 3); gl.enable(gl.SCISSOR_TEST);   // xoá dư 3 điểm ảnh, tránh lẫn mép của con vẽ trước
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const pts = [[0, 0]], ang = [], step = A / SEG;
    for (let i = 0; i <= SEG; i++) {
      const s = i / SEG, a = Math.max(0, Math.min(1, q * (1 + lag) - lag * s)), e = a * a * a * (a * (6 * a - 15) + 10);
      ang.push(Math.PI * (1 - (0.55 * e + 0.45 * a)));
      if (i < SEG) pts.push([pts[i][0] - Math.cos(ang[i]) * step, pts[i][1] - Math.sin(ang[i]) * step]);
    }
    let mx = 0, mz = 0; for (const p of pts) { mx += p[0]; mz += p[1]; } mx /= pts.length; mz /= pts.length;
    const sp = new Float32Array((SEG + 1) * 4);
    pts.forEach((p, i) => sp.set([p[0] - mx, p[1] - mz, Math.cos(ang[i]), Math.sin(ang[i])], i * 4));
    gl.bindBuffer(gl.ARRAY_BUFFER, f.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, f.ib);
    gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 20, 12);
    gl.uniform4fv(U.spine, sp);
    gl.uniform1f(U.A, A); gl.uniform1f(U.wave, wave * 0.9); gl.uniform1f(U.waveY, wave); gl.uniform1f(U.sick, sick ? 1 : 0); gl.uniform1f(U.phase, phase); gl.uniform1f(U.F, Math.max(2.6, A * 2.4));
    gl.uniform2f(U.half, half.x, half.y);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, f.tex); gl.uniform1i(U.tex, 0);
    gl.uniform1f(U.alpha, 1);
    const ahead = Math.max(0, Math.min(1, (Math.sin(ang[SEG / 8 | 0]) - 0.8) / 0.19));
    gl.uniform1f(U.frontA, f.frontA);
    gl.uniform1f(U.face, f.front ? ahead * ahead * (3 - 2 * ahead) : 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, f.front || f.tex); gl.uniform1i(U.front, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.drawElements(gl.TRIANGLES, f.n, gl.UNSIGNED_SHORT, 0);
    // vây ngực: nhìn ngang thì ẩn (ảnh ngang đã vẽ sẵn), đầu càng quay ra trước càng hiện
    const turn = Math.max(0, Math.min(1, (Math.sin(ang[SEG / 3 | 0]) - 0.55) / 0.42));
    if (f.fin && turn > 0) {
      gl.uniform1f(U.alpha, 0.88 * turn * turn * (3 - 2 * turn));
      gl.uniform1f(U.face, 0);
      gl.bindTexture(gl.TEXTURE_2D, f.fin);
      gl.depthMask(false);
      gl.drawElements(gl.TRIANGLES, f.nFin, gl.UNSIGNED_SHORT, f.n * 2);
      gl.depthMask(true);
    }
    return { cv, sw: W, sh: H, w: half.x * 2, h: half.y * 2 };
  }
  return { makeFish, render, canvas: cv };
}
