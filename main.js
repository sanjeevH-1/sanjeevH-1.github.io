(() => {
  "use strict";
  const doc = document.documentElement;
  doc.classList.add("js");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Nav state ---------- */
  const nav = document.querySelector(".nav");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Scroll reveals (staggered) ---------- */
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion.matches) {
    // stagger siblings that share a parent
    const groups = new Map();
    reveals.forEach((el) => {
      const p = el.parentElement;
      const i = groups.get(p) || 0;
      el.style.setProperty("--d", `${Math.min(i * 0.08, 0.4)}s`);
      groups.set(p, i + 1);
    });
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- Scroll progress ---------- */
  const bar = document.querySelector(".progress");
  if (bar) {
    const upd = () => {
      const max = doc.scrollHeight - window.innerHeight;
      bar.style.setProperty("--p", max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : 0);
    };
    window.addEventListener("scroll", upd, { passive: true });
    window.addEventListener("resize", upd);
    upd();
  }

  /* ---------- 3D tilt on project cards ---------- */
  if (window.matchMedia("(hover: hover)").matches && !reduceMotion.matches) {
    document.querySelectorAll(".project, .contact").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty("--ry", `${(x * 6).toFixed(2)}deg`);
        card.style.setProperty("--rx", `${(-y * 5).toFixed(2)}deg`);
      });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--ry", "0deg");
        card.style.setProperty("--rx", "0deg");
      });
    });
  }

  /* ---------- Card pointer glow ---------- */
  if (window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll(".card").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - r.left}px`);
        card.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    });
  }

  /* Disabled "coming soon" links shouldn't jump to top */
  document.querySelectorAll('a[aria-disabled="true"]').forEach((a) =>
    a.addEventListener("click", (e) => e.preventDefault())
  );

  /* ---------- Hero signature visual: live agent graph ---------- */
  (() => {
    const cv = document.querySelector(".hero__graph");
    if (!cv) return;
    const ctx = cv.getContext("2d");
    const labels = ["Agents", "RAG", "OCR", "Tools", "Evals", "Guardrails", "Voice", "SQL", "Memory"];
    const nodes = [{ label: "LLM", core: true, a: 0, r: 0, z: 1.4 }].concat(
      labels.map((l, i) => ({ label: l, a: (i / labels.length) * Math.PI * 2 + 0.4, r: 0.55 + (i % 3) * 0.17, z: 0.6 + (i % 4) * 0.2, sp: 0.04 + (i % 3) * 0.02 }))
    );
    const edges = [];
    nodes.forEach((n, i) => { if (i) edges.push([0, i]); if (i > 1 && i % 2 === 0) edges.push([i - 1, i]); });
    edges.push([1, labels.length]);
    const pulses = edges.map((e, i) => ({ e, t: (i * 0.37) % 1, v: 0.0035 + (i % 4) * 0.0012 }));
    let W = 0, H = 0, dpr = 1, raf = 0, visible = true, tx = 0, ty = 0, mx = 0, my = 0;
    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const pos = (n, t) => {
      const cx = W * 0.64 + mx * 26 * n.z, cy = H * 0.53 + my * 20 * n.z;
      if (n.core) return [cx, cy];
      const k = n.r / 0.89, ang = n.a + t * n.sp;
      return [cx + Math.cos(ang) * W * 0.33 * k, cy + Math.sin(ang) * H * 0.34 * k];
    };
    const frame = (now) => {
      const t = now / 1000;
      mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
      ctx.clearRect(0, 0, W, H);
      const P = nodes.map((n) => pos(n, t));
      // edges
      edges.forEach(([a, b]) => {
        const g = ctx.createLinearGradient(P[a][0], P[a][1], P[b][0], P[b][1]);
        g.addColorStop(0, "rgba(139,124,255,0.38)"); g.addColorStop(1, "rgba(79,209,197,0.22)");
        ctx.strokeStyle = g; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(P[a][0], P[a][1]); ctx.lineTo(P[b][0], P[b][1]); ctx.stroke();
      });
      // pulses
      pulses.forEach((p) => {
        p.t = (p.t + p.v) % 1;
        const [a, b] = p.e, x = P[a][0] + (P[b][0] - P[a][0]) * p.t, y = P[a][1] + (P[b][1] - P[a][1]) * p.t;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
        g.addColorStop(0, "rgba(160,255,240,0.95)"); g.addColorStop(1, "rgba(79,209,197,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
      });
      // nodes
      ctx.font = '500 12px "JetBrains Mono", ui-monospace, monospace'; ctx.textBaseline = "middle";
      nodes.forEach((n, i) => {
        const [x, y] = P[i];
        if (n.core) {
          const pulse = 1 + Math.sin(t * 1.6) * 0.06, R = 46 * pulse;
          const g = ctx.createRadialGradient(x, y, 0, x, y, R * 2.6);
          g.addColorStop(0, "rgba(139,124,255,0.55)"); g.addColorStop(1, "rgba(139,124,255,0)");
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * 2.6, 0, 7); ctx.fill();
          const c = ctx.createLinearGradient(x - R, y - R, x + R, y + R);
          c.addColorStop(0, "#cfc8ff"); c.addColorStop(1, "#4fd1c5");
          ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, R * 0.62, 0, 7); ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.stroke();
          ctx.fillStyle = "#07080d"; ctx.textAlign = "center"; ctx.font = '600 13px "JetBrains Mono", monospace'; ctx.fillText("LLM", x, y + 1);
          ctx.font = '500 12px "JetBrains Mono", ui-monospace, monospace';
        } else {
          const w = ctx.measureText(n.label).width + 26, h = 28;
          ctx.fillStyle = "rgba(14,16,26,0.78)"; ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - h / 2, w, h, 14) : ctx.rect(x - w / 2, y - h / 2, w, h);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#79e8dc"; ctx.beginPath(); ctx.arc(x - w / 2 + 11, y, 2.5, 0, 7); ctx.fill();
          ctx.fillStyle = "#e6e8f2"; ctx.textAlign = "left"; ctx.fillText(n.label, x - w / 2 + 19, y + 0.5);
        }
      });
    };
    const loop = (now) => { frame(now); raf = requestAnimationFrame(loop); };
    const play = () => { if (!raf && visible && !document.hidden && !reduceMotion.matches) raf = requestAnimationFrame(loop); };
    const pause = () => { cancelAnimationFrame(raf); raf = 0; };
    window.addEventListener("pointermove", (e) => { tx = e.clientX / window.innerWidth - 0.5; ty = e.clientY / window.innerHeight - 0.5; }, { passive: true });
    window.addEventListener("resize", () => { size(); if (!raf) frame(performance.now()); });
    document.addEventListener("visibilitychange", () => (document.hidden ? pause() : play()));
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? play() : pause(); }).observe(cv);
    size(); frame(performance.now() + 4000); cv.classList.add("is-ready"); play();
  })();

  /* ---------- Hero: WebGL flowing mesh-gradient waves ---------- */
  const canvas = document.querySelector(".hero__canvas");
  if (!canvas) return;
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return; // CSS gradient fallback stays visible

  const vert = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
  const frag = `
    precision highp float;
    uniform vec2 uRes;
    uniform float uTime;
    uniform vec2 uMouse;

    float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
    float noise(vec2 p){
      vec2 i = floor(p), f = fract(p);
      vec2 u = f*f*(3.0-2.0*f);
      return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
    }
    float fbm(vec2 p){
      float v = 0.0, a = 0.5;
      mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
      for (int i = 0; i < 4; i++){ v += a*noise(p); p = r*p*2.0 + 3.1; a *= 0.5; }
      return v;
    }

    void main(){
      vec2 uv = gl_FragCoord.xy / uRes;
      float aspect = uRes.x / uRes.y;
      vec2 p = vec2(uv.x * aspect, uv.y);
      float t = uTime * 0.06;

      // domain-warped mesh gradient
      vec2 m = (uMouse - 0.5) * 0.25;
      vec2 q = vec2(fbm(p*1.2 + vec2(t, -t) + m), fbm(p*1.2 + vec2(5.2, 1.3) - t));
      float f = fbm(p*1.4 + 1.8*q + vec2(0.0, t*1.5));

      vec3 bg     = vec3(0.027, 0.031, 0.051);
      vec3 indigo = vec3(0.24, 0.18, 0.78);
      vec3 violet = vec3(0.55, 0.36, 0.98);
      vec3 teal   = vec3(0.12, 0.70, 0.68);
      vec3 coral  = vec3(1.00, 0.48, 0.36);

      vec3 col = mix(bg, indigo, smoothstep(0.25, 0.85, f));
      col = mix(col, violet, smoothstep(0.45, 0.95, q.x) * 0.75);
      col = mix(col, teal,   smoothstep(0.50, 0.95, q.y) * 0.55);
      col = mix(col, coral,  smoothstep(0.62, 0.95, f * q.y * 1.6) * 0.35);

      // flowing wave ribbons
      for (int i = 0; i < 4; i++){
        float fi = float(i);
        float y = 0.42 + fi*0.075
          + 0.10*sin(p.x*1.3 + uTime*0.35 + fi*1.7)
          + 0.05*sin(p.x*2.9 - uTime*0.27 + fi*2.3)
          + (f - 0.5)*0.22;
        float d = uv.y - y;
        float glow = exp(-d*d*900.0) * 0.55 + exp(-d*d*60.0) * 0.12;
        vec3 rc = mix(violet, teal, fract(fi*0.37 + 0.2));
        rc = mix(rc, vec3(1.0), 0.25);
        col += rc * glow * (0.55 + 0.45*sin(p.x*2.0 + uTime*0.4 + fi));
      }

      // left-side legibility shade + vignette + fade to page bg at bottom
      col *= mix(0.55, 1.0, smoothstep(0.0, 0.75, uv.x));
      float vig = smoothstep(1.25, 0.25, length((uv - vec2(0.55, 0.55)) * vec2(1.0, 1.2)));
      col = mix(bg, col, vig);
      col = mix(bg, col, smoothstep(0.0, 0.35, uv.y));

      // dithering to avoid banding
      col += (hash(gl_FragCoord.xy + uTime) - 0.5) / 255.0;
      gl_FragColor = vec4(col, 1.0);
    }`;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    return s;
  };
  const vs = compile(gl.VERTEX_SHADER, vert);
  const fs = compile(gl.FRAGMENT_SHADER, frag);
  if (!vs || !fs) return;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(prog, "uRes");
  const uTime = gl.getUniformLocation(prog, "uTime");
  const uMouse = gl.getUniformLocation(prog, "uMouse");

  // Render below native resolution: the gradient is soft, so this is invisible and much cheaper.
  const scale = Math.min(window.devicePixelRatio || 1, 2) * (window.innerWidth < 700 ? 0.4 : 0.5);
  const resize = () => {
    const w = Math.max(1, Math.round(canvas.clientWidth * scale));
    const h = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    gl.uniform2f(uRes, w, h);
  };

  const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
  window.addEventListener("pointermove", (e) => {
    mouse.tx = e.clientX / window.innerWidth;
    mouse.ty = 1 - e.clientY / window.innerHeight;
  }, { passive: true });

  let raf = 0, visible = true, start = performance.now(), offset = 8.0;
  const draw = (now) => {
    mouse.x += (mouse.tx - mouse.x) * 0.04;
    mouse.y += (mouse.ty - mouse.y) * 0.04;
    gl.uniform1f(uTime, offset + (now - start) / 1000);
    gl.uniform2f(uMouse, mouse.x, mouse.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = (now) => { draw(now); raf = requestAnimationFrame(loop); };
  const play = () => { if (!raf && visible && !document.hidden && !reduceMotion.matches) raf = requestAnimationFrame(loop); };
  const pause = () => { cancelAnimationFrame(raf); raf = 0; };

  resize();
  draw(start); // first (and, with reduced motion, only) frame
  canvas.classList.add("is-ready");

  window.addEventListener("resize", () => { resize(); if (!raf) draw(performance.now()); });
  document.addEventListener("visibilitychange", () => (document.hidden ? pause() : play()));
  reduceMotion.addEventListener?.("change", () => (reduceMotion.matches ? pause() : play()));
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? play() : pause(); }).observe(canvas);
  play();
})();
