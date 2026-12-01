/**
 * Simulación 2D del separador (corte vertical por el eje del electroimán).
 * Ventana física: 120 mm de ancho (x = −60…60 mm) y 25 mm de agua bajo la cara del electroimán,
 * igual que el plano 02 del proyecto. El campo, las líneas de campo y la fuerza salen del FEM.
 * Cada partícula se mueve a su velocidad terminal en agua bajo F_magnética + peso aparente.
 */

class MagneticFlotationSimulator {
  constructor(canvasId, options = {}) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.onMetricsUpdate = options.onMetricsUpdate || null;

    this.params = { ...PhysicsEngine.DEFAULTS };
    this.isRunning = true;
    this.lastTime = performance.now();
    this.tiempo = 0;               // tiempo físico simulado [s]
    this.camaraLenta = 20;         // la física real es muy rápida (≈ 0.1 s): se muestra ×20 más lento
    this.totalParticles = 60;
    this.particles = [];
    this.collected = 0;

    this.showFieldLines = true;
    this.showHeatmap = true;
    this.showCaptureZone = true;

    // geometría física [mm]
    this.X_MAX = 60;
    this.PROF = 25;                // profundidad del agua (plano 02)
    this.ALTO_DISP = 38;           // parte visible del electroimán sobre el agua

    this._lineasCache = {};
    this._heatCache = null;
    this._zonaCache = null;

    this.initCanvasSize();
    this.resetParticles();
    window.addEventListener('resize', () => { this.initCanvasSize(); this._heatCache = null; });
    this.canvas.addEventListener('mousedown', (e) => this.perturbar(e));
    // sonda: al pasar el mouse por el agua se muestran B y F en ese punto
    this.sonda = null;
    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.sonda = { x: (e.clientX - rect.left - this.cx) / this.k, d: (e.clientY - rect.top - this.ySup) / this.k };
    });
    this.canvas.addEventListener('mouseleave', () => { this.sonda = null; });
    document.addEventListener('fullscreenchange', () => setTimeout(() => this.initCanvasSize(), 50));

    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  // ------------------------------------------------------------------ geometría de pantalla
  initCanvasSize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const completa = document.fullscreenElement === this.canvas.parentElement;
    this.width = completa ? window.innerWidth : (rect.width > 0 ? rect.width : 700);
    this.height = completa ? window.innerHeight : (this.width < 560 ? 400 : 480);
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const margenIzq = 16, margenDer = this.width < 560 ? 70 : 110, arriba = 40, abajo = 40;
    const kx = (this.width - margenIzq - margenDer) / (2 * this.X_MAX);
    const ky = (this.height - arriba - abajo) / (this.ALTO_DISP + this.PROF + 4);
    this.k = Math.min(kx, ky);                                    // px por mm
    this.cx = margenIzq + (this.width - margenIzq - margenDer) / 2;
    this.ySup = arriba + this.ALTO_DISP * this.k;                 // superficie del agua = cara del electroimán
  }

  X(xmm) { return this.cx + xmm * this.k; }
  Y(dmm) { return this.ySup + dmm * this.k; }

  // ------------------------------------------------------------------ estado
  resetParticles() {
    this.particles = [];
    this.collected = 0;
    this.tiempo = 0;
    const colores = ['#0284c7', '#e11d48', '#7c3aed', '#d97706'];   // PE, PP, PET, PVC (solo visual)
    // posiciones iniciales siempre iguales (semilla fija) para poder comparar configuraciones
    let semilla = 20261122;
    const azar = () => { semilla = (semilla * 1664525 + 1013904223) % 4294967296; return semilla / 4294967296; };
    for (let i = 0; i < this.totalParticles; i++) {
      this.particles.push({
        x: (azar() * 2 - 1) * (this.X_MAX - 3),
        d: 3 + azar() * (this.PROF - 5),
        vx: 0, vd: 0,                       // perturbación del usuario [mm/s]
        color: colores[i % colores.length],
        collected: false,
        enFondo: false,
      });
    }
    this.notifyMetrics();
  }

  updateParameters(nuevos) {
    const cambioEsc = nuevos.esc && nuevos.esc !== this.params.esc;
    this.params = { ...this.params, ...nuevos };
    this._heatCache = null;
    this._zonaCache = null;
    if (cambioEsc) this.resetParticles();
    this.notifyMetrics();
  }

  notifyMetrics() {
    if (!this.onMetricsUpdate) return;
    this.onMetricsUpdate({
      ...PhysicsEngine.evaluar(this.params),
      collectedCount: this.collected,
      totalParticles: this.totalParticles,
      removalPercent: this.totalParticles ? +(100 * this.collected / this.totalParticles).toFixed(1) : 0,
      tiempo: this.tiempo,
    });
  }

  togglePlay() { this.isRunning = !this.isRunning; return this.isRunning; }

  perturbar(e) {
    const rect = this.canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left - this.cx) / this.k;
    const md = (e.clientY - rect.top - this.ySup) / this.k;
    for (const p of this.particles) {
      if (p.collected) continue;
      const dx = p.x - mx, dd = p.d - md, dist = Math.hypot(dx, dd);
      if (dist < 15 && dist > 0) {
        const f = (15 - dist) * 8;          // mm/s
        p.vx += dx / dist * f;
        p.vd += dd / dist * f;
        p.enFondo = false;
      }
    }
  }

  // ------------------------------------------------------------------ dinámica
  loop(t) {
    const dtPantalla = Math.min((t - this.lastTime) / 1000, 0.05);
    this.lastTime = t;
    if (this.isRunning) this.updatePhysics(dtPantalla / this.camaraLenta);
    this.render();
    requestAnimationFrame(this.loop);
  }

  updatePhysics(dt) {
    const p = this.params;
    const P_ap = PhysicsEngine.pesoAparente(p);
    // radio de la cara que toca el agua [mm]: todo el electroimán (A, B) o solo la punta (C)
    const M = PhysicsEngine.data.meta;
    const rCara = (p.esc === 'C' ? M.TIP_R : M.R_OUT) * 1000;
    const rpmm = p.r_p * 1000;
    const subpasos = 4;
    const h = dt / subpasos;
    let capturo = false;

    for (const q of this.particles) {
      if (q.collected) continue;
      for (let s = 0; s < subpasos; s++) {
        let Fx = 0, Fd = P_ap;                                     // peso aparente hacia abajo (+d)
        if (p.I > 0) {
          const f = PhysicsEngine.fuerzaMapa(p, Math.abs(q.x) / 1000, q.d / 1000);
          Fx = f.Fr * Math.sign(q.x);
          Fd += f.Fd;
        }
        const F = Math.hypot(Fx, Fd);
        const v = PhysicsEngine.velocidadTerminal(F, p.r_p) * 1000;   // mm/s
        let ux = F > 0 ? Fx / F : 0, ud = F > 0 ? Fd / F : 0;
        if (q.enFondo && Fd > 0) { ux = 0; ud = 0; }               // reposa en el fondo

        q.x += (ux * v + q.vx) * h;
        q.d += (ud * v + q.vd) * h;
        const amort = Math.exp(-h * 6);
        q.vx *= amort; q.vd *= amort;

        // paredes
        if (Math.abs(q.x) > this.X_MAX - rpmm) q.x = Math.sign(q.x) * (this.X_MAX - rpmm);
        if (q.d >= this.PROF - rpmm) { q.d = this.PROF - rpmm; q.enFondo = true; }
        else if (q.d < this.PROF - rpmm - 0.2) q.enFondo = false;

        // llega a la cara del electroimán → queda adherida (capturada)
        if (q.d <= 1.5 + rpmm) {
          if (Math.abs(q.x) <= rCara) {
            q.collected = true;
            q.d = rpmm;
            this.collected++;
            capturo = true;
            break;
          }
          q.d = 1.5 + rpmm;                                         // superficie libre fuera del electroimán
        }
      }
    }
    this.tiempo += dt;
    if (capturo) this.notifyMetrics();
  }

  // ------------------------------------------------------------------ dibujo
  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, this.width, this.height);

    this.drawWater(ctx);
    if (this.showHeatmap && this.params.I > 0) this.drawHeatmap(ctx);
    if (this.showFieldLines && this.params.I > 0) this.drawFieldLines(ctx);
    if (this.showCaptureZone && this.params.I > 0) this.drawCaptureZone(ctx);
    this.drawTankWalls(ctx);
    this.drawElectromagnet(ctx);
    this.drawParticles(ctx);
    this.drawScale(ctx);
    this.drawProbe(ctx);
    this.drawOverlay(ctx);
  }

  /** valores del FEM en el punto bajo el mouse */
  drawProbe(ctx) {
    const s = this.sonda;
    if (!s || Math.abs(s.x) > this.X_MAX || s.d < 0 || s.d > this.PROF) return;
    const p = this.params;
    const r = Math.abs(s.x) / 1000, d = s.d / 1000;
    const b = PhysicsEngine.campoMapa(p, r, d);
    const f = PhysicsEngine.fuerzaMapa(p, r, d);
    const P = PhysicsEngine.pesoAparente(p);
    const Fx = f.Fr * Math.sign(s.x), Fd = f.Fd + P;            // fuerza neta (con peso)
    const sube = Fd < 0;
    const X = this.X(s.x), Y = this.Y(s.d);

    ctx.save();
    // flecha de la fuerza neta
    const L = 34, n = Math.hypot(Fx, Fd) || 1;
    const ex = X + Fx / n * L, ey = Y + Fd / n * L;
    ctx.strokeStyle = ctx.fillStyle = sube ? '#15803d' : '#b91c1c';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(ex, ey); ctx.stroke();
    const a = Math.atan2(ey - Y, ex - X);
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - 9 * Math.cos(a - 0.45), ey - 9 * Math.sin(a - 0.45));
    ctx.lineTo(ex - 9 * Math.cos(a + 0.45), ey - 9 * Math.sin(a + 0.45));
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(X, Y, 3.5, 0, 2 * Math.PI); ctx.fillStyle = '#0f172a'; ctx.fill();

    // recuadro con valores
    const lineas = [
      `x = ${s.x.toFixed(1)} mm, d = ${s.d.toFixed(1)} mm`,
      `|B| = ${(Math.hypot(b.Br, b.Bz) * 1000).toFixed(2)} mT`,
      `F magnética vertical = ${(-f.Fd * 1e6).toFixed(1)} µN`,
      `F / peso = ${(-f.Fd / P).toFixed(2)}`,
      sube ? 'La partícula SUBE (se captura)' : 'La partícula SE HUNDE',
    ];
    ctx.font = '11px Inter, sans-serif';
    const w = Math.max(...lineas.map((t) => ctx.measureText(t).width)) + 16, h = lineas.length * 15 + 10;
    let bx = X + 14, by = Y - h - 10;
    if (bx + w > this.width - 4) bx = X - w - 14;
    if (by < 4) by = Y + 14;
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(bx, by, w, h, 6); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'left';
    lineas.forEach((t, i) => {
      ctx.fillStyle = i === lineas.length - 1 ? (sube ? '#15803d' : '#b91c1c') : '#0f172a';
      ctx.font = i === lineas.length - 1 ? 'bold 11px Inter, sans-serif' : '11px Inter, sans-serif';
      ctx.fillText(t, bx + 8, by + 18 + i * 15);
    });
    ctx.restore();
  }

  drawWater(ctx) {
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(this.X(-this.X_MAX), this.Y(0), 2 * this.X_MAX * this.k, this.PROF * this.k);
  }

  drawTankWalls(ctx) {
    const x0 = this.X(-this.X_MAX), x1 = this.X(this.X_MAX), y0 = this.Y(0), y1 = this.Y(this.PROF);
    ctx.save();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();      // superficie
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x0, y1, x1 - x0, 4 * this.k);                                    // fondo acrílico 4 mm
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    ctx.strokeRect(x0, y1, x1 - x0, 4 * this.k);
    ctx.fillStyle = '#475569';
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Canal de acrílico (agua, 25 mm de profundidad)', x0 + 4, y1 + 4 * this.k + 13);
    ctx.restore();
  }

  // color de |B| en escala logarítmica (0.1 mT … 100 mT), paleta tipo viridis
  _color(B) {
    const t = Math.min(1, Math.max(0, (Math.log10(Math.max(B, 1e-6)) + 4) / 3));
    const stops = [[68, 1, 84], [59, 82, 139], [33, 145, 140], [94, 201, 98], [253, 231, 37]];
    const x = t * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(x)), f = x - i;
    return stops[i].map((c, j) => Math.round(c + f * (stops[i + 1][j] - c)));
  }

  drawHeatmap(ctx) {
    if (!this._heatCache) {
      const nx = 2 * this.X_MAX + 1, nd = this.PROF + 1;
      const off = document.createElement('canvas');
      off.width = nx; off.height = nd;
      const oc = off.getContext('2d');
      const img = oc.createImageData(nx, nd);
      for (let j = 0; j < nd; j++) {
        for (let i = 0; i < nx; i++) {
          const r = Math.abs(i - this.X_MAX) / 1000, d = j / 1000;
          const b = PhysicsEngine.campoMapa(this.params, r, d);
          const [R, G, Bc] = this._color(Math.hypot(b.Br, b.Bz));
          const k = 4 * (j * nx + i);
          img.data[k] = R; img.data[k + 1] = G; img.data[k + 2] = Bc; img.data[k + 3] = 150;
        }
      }
      oc.putImageData(img, 0, 0);
      this._heatCache = off;
    }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this._heatCache, this.X(-this.X_MAX - 0.5), this.Y(-0.5), (2 * this.X_MAX + 1) * this.k, (this.PROF + 1) * this.k);
    ctx.restore();
    // recortar lo que sobresale del agua
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, this.Y(-0.5) - 1, this.width, this.Y(0) - this.Y(-0.5) + 1);
    this.drawColorbar(ctx);
  }

  drawColorbar(ctx) {
    const x = 16, y = this.height - 22, w = Math.min(160, this.width * 0.3), h = 8;
    for (let i = 0; i < w; i++) {
      const [R, G, B] = this._color(Math.pow(10, -4 + 3 * i / w));
      ctx.fillStyle = `rgb(${R},${G},${B})`;
      ctx.fillRect(x + i, y, 1, h);
    }
    ctx.strokeStyle = '#64748b';
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#334155';
    ctx.font = '9px Inter, sans-serif';
    ctx.textAlign = 'center';
    [['0.1', 0], ['1', 1 / 3], ['10', 2 / 3], ['100 mT', 1]].forEach(([t, f]) => ctx.fillText(t, x + f * w, y + h + 10));
    ctx.textAlign = 'left';
    ctx.fillText('|B| (FEM)', x + w + 8, y + 7);
  }

  _lineas() {
    const esc = this.params.esc;
    if (this._lineasCache[esc]) return this._lineasCache[esc];
    const ref = { ...this.params, I: 1, N: 1000 };
    const lineas = [];
    for (let r0 = 1.5; r0 < this.X_MAX; r0 += 4) {
      const pts = [[r0, 0.3]];
      let r = r0, d = 0.3;
      const s0 = -PhysicsEngine.campoMapa(ref, r0 / 1000, 0.0003).Bz >= 0 ? 1 : -1;   // empezar hacia el agua
      for (let n = 0; n < 400; n++) {
        const b = PhysicsEngine.campoMapa(ref, r / 1000, d / 1000);
        const dr = s0 * b.Br, dd = -s0 * b.Bz;           // (r, d) con d hacia abajo
        const m = Math.hypot(dr, dd);
        if (m === 0) break;
        r += dr * 0.4 / m; d += dd * 0.4 / m;
        if (d < 0 || d > this.PROF || r < 0 || r > this.X_MAX) break;
        pts.push([r, d]);
      }
      if (pts.length > 3) lineas.push(pts);
    }
    this._lineasCache[esc] = lineas;
    return lineas;
  }

  drawFieldLines(ctx) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (const l of this._lineas()) {
      for (const signo of [1, -1]) {
        l.forEach(([r, d], i) => {
          const X = this.X(signo * r), Y = this.Y(d);
          if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
        });
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  /** contorno donde la fuerza magnética vertical iguala al peso aparente (no depende del tamaño) */
  _zona() {
    if (this._zonaCache) return this._zonaCache;
    const p = this.params;
    const P = PhysicsEngine.pesoAparente(p);
    const pts = [];
    for (let r = 0; r <= this.X_MAX; r += 0.5) {
      let dMax = null;
      for (let d = 1.5; d <= this.PROF; d += 0.25) {
        const f = PhysicsEngine.fuerzaMapa(p, r / 1000, d / 1000);
        if (-f.Fd >= P) dMax = d; else break;
      }
      pts.push([r, dMax]);
    }
    this._zonaCache = pts;
    return pts;
  }

  drawCaptureZone(ctx) {
    const pts = this._zona();
    if (!pts.some(([, d]) => d !== null)) return;
    ctx.save();
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    // se dibuja solo el borde dentro del agua: la curva límite y, donde la zona termina, el tramo hasta la superficie
    const fondo = this.PROF - 0.01;
    for (const signo of [1, -1]) {
      ctx.beginPath();
      let prev = null;
      for (const [r, d] of pts) {
        const X = this.X(signo * r);
        if (d === null) {
          if (prev && prev[1] < fondo) ctx.lineTo(this.X(signo * prev[0]), this.Y(0));
          prev = null;
          continue;
        }
        if (d >= fondo) { ctx.moveTo(X, this.Y(Math.min(d, this.PROF))); prev = [r, d]; continue; }
        if (!prev) ctx.moveTo(X, this.Y(d)); else ctx.lineTo(X, this.Y(d));
        prev = [r, d];
      }
      ctx.stroke();
    }
    // rótulo
    const conD = pts.filter(([, d]) => d !== null);
    const [rL, dL] = conD[Math.floor(conD.length * 0.6)];
    ctx.setLineDash([]);
    ctx.font = 'bold 10px Inter, sans-serif';
    ctx.fillStyle = '#15803d';
    ctx.textAlign = 'left';
    ctx.fillText('zona de captura (F ≥ peso)', this.X(rL) + 4, Math.min(this.Y(dL) + 12, this.Y(this.PROF) - 4));
    ctx.restore();
  }

  drawElectromagnet(ctx) {
    const M = PhysicsEngine.data.meta, esc = this.params.esc;
    const rin = M.R_IN * 1000, rout = M.R_OUT * 1000, rc = M.R_CORE * 1000;
    const tip = esc === 'C' ? M.TIP_LEN * 1000 : 0;               // la punta sobresale de la bobina
    const yBase = this.Y(-tip), yTop = this.Y(-this.ALTO_DISP);
    const on = this.params.I > 0;

    ctx.save();
    // bobinado (sección: dos rectángulos con espiras)
    for (const s of [1, -1]) {
      const x0 = this.X(s > 0 ? rin : -rout), w = (rout - rin) * this.k;
      ctx.fillStyle = on ? '#d97706' : '#b45309';
      ctx.fillRect(x0, yTop, w, yBase - yTop);
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 0.6;
      for (let y = yBase - 3; y > yTop; y -= 4) {
        ctx.beginPath(); ctx.arc(x0 + w / 2, y, Math.min(1.6, w / 4), 0, 2 * Math.PI); ctx.stroke();
      }
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1;
      ctx.strokeRect(x0, yTop, w, yBase - yTop);
    }
    // núcleo
    if (esc === 'A') {
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#94a3b8';
      ctx.strokeRect(this.X(-rin), yTop, 2 * rin * this.k, yBase - yTop);
      ctx.setLineDash([]);
      ctx.fillStyle = '#64748b';
      ctx.font = '10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('aire', this.cx, (yTop + yBase) / 2);
    } else {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(this.X(-rc), yTop, 2 * rc * this.k, yBase - yTop);
      if (esc === 'C') {
        const rt = M.TIP_R * 1000;
        ctx.beginPath();
        ctx.moveTo(this.X(-rc), yBase); ctx.lineTo(this.X(rc), yBase);
        ctx.lineTo(this.X(rt), this.Y(0)); ctx.lineTo(this.X(-rt), this.Y(0));
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Fe', this.cx, (yTop + yBase) / 2);
    }
    // línea de corte superior (el electroimán mide 100 mm)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(this.X(-rout - 3), yTop - 6);
    for (let x = -rout - 3, k = 0; x <= rout + 3; x += 3, k++) ctx.lineTo(this.X(x), yTop + (k % 2 ? 3 : -3));
    ctx.lineTo(this.X(rout + 3), yTop - 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px Inter, sans-serif';
    ctx.textAlign = 'left';
    const lx = this.X(rout) + 10;
    ctx.fillText(PhysicsEngine.NOMBRES[esc], lx, yTop + 14);
    ctx.font = '10px Inter, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText(`N = ${this.params.N} esp., I = ${this.params.I.toFixed(2)} A`, lx, yTop + 28);
    ctx.fillText('Ø 47 mm, L = 100 mm', lx, yTop + 41);
    ctx.restore();
  }

  drawParticles(ctx) {
    const rpx = Math.max(1.8, this.params.r_p * 1000 * this.k);
    for (const q of this.particles) {
      const X = this.X(q.x), Y = this.Y(q.d);
      if (q.collected) {
        ctx.beginPath(); ctx.arc(X, Y, rpx + 2.5, 0, 2 * Math.PI);
        ctx.fillStyle = 'rgba(22, 163, 74, 0.35)'; ctx.fill();
      }
      ctx.beginPath(); ctx.arc(X, Y, rpx + 0.8, 0, 2 * Math.PI);
      ctx.fillStyle = '#1e293b'; ctx.fill();                      // recubrimiento de Fe3O4
      ctx.beginPath(); ctx.arc(X, Y, rpx, 0, 2 * Math.PI);
      ctx.fillStyle = q.collected ? '#16a34a' : q.color; ctx.fill();
    }
  }

  drawScale(ctx) {
    const x = this.X(this.X_MAX) + 10;
    ctx.save();
    ctx.strokeStyle = '#64748b';
    ctx.fillStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.beginPath(); ctx.moveTo(x, this.Y(0)); ctx.lineTo(x, this.Y(this.PROF)); ctx.stroke();
    for (let d = 0; d <= this.PROF; d += 5) {
      ctx.beginPath(); ctx.moveTo(x, this.Y(d)); ctx.lineTo(x + 6, this.Y(d)); ctx.stroke();
      ctx.fillText(`${d} mm`, x + 9, this.Y(d) + 3);
    }
    // distancia de análisis
    const dA = this.params.d * 1000;
    if (dA <= this.PROF) {
      ctx.strokeStyle = '#d97706';
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(this.X(-6), this.Y(dA)); ctx.lineTo(x, this.Y(dA)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#b45309';
      ctx.font = 'bold 10px Inter, sans-serif';
      ctx.beginPath(); ctx.arc(this.cx, this.Y(dA), 3, 0, 2 * Math.PI); ctx.fill();
    }
    ctx.restore();
  }

  drawOverlay(ctx) {
    ctx.save();
    ctx.font = '11px Inter, sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'left';
    ctx.fillText('Corte por el eje del electroimán – campo calculado por FEM', 16, 20);
    ctx.textAlign = 'right';
    ctx.font = 'bold 11px Inter, sans-serif';
    ctx.fillStyle = this.isRunning ? '#059669' : '#d97706';
    const etiqueta = this.isRunning ? 'En vivo' : 'En pausa';
    ctx.fillText(etiqueta, this.width - 14, 20);
    const xi = this.width - 14 - ctx.measureText(etiqueta).width - 12;   // indicador dibujado (sin emoji)
    if (this.isRunning) { ctx.beginPath(); ctx.arc(xi + 4, 16, 4, 0, 2 * Math.PI); ctx.fill(); }
    else { ctx.fillRect(xi, 12, 3, 9); ctx.fillRect(xi + 5, 12, 3, 9); }
    ctx.font = '10px Inter, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText(`t = ${this.tiempo.toFixed(2)} s (cámara lenta ×${this.camaraLenta})`, this.width - 14, 34);
    ctx.restore();
  }
}

if (typeof window !== 'undefined') window.MagneticFlotationSimulator = MagneticFlotationSimulator;
