/**
 * Motor físico del simulador – Grupo 7 (UTP, Fundamentos de Electromagnetismo)
 *
 * NO usa fórmulas aproximadas del campo: lee el campo magnético calculado por elementos
 * finitos (simulacion/sim_fem.py, validado con FEMM 4.2) desde js/datos_fem.js.
 * El modelo es lineal, por eso B escala con (N/1000)·I y la fuerza con [(N/1000)·I]².
 */

const PhysicsEngine = {
  CONST: {
    MU_0: 4 * Math.PI * 1e-7,   // permeabilidad del vacío [H/m]
    G: 9.81,                    // gravedad [m/s²]
    RHO_W: 998,                 // densidad del agua a 20 °C [kg/m³]
    ETA_W: 1.0e-3,              // viscosidad del agua [Pa·s]
  },

  DEFAULTS: {
    esc: 'B',        // A = núcleo de aire, B = hierro, C = hierro con punta cónica
    I: 2.0,          // corriente [A]
    N: 1000,         // espiras
    chi_m: 0.5,      // susceptibilidad efectiva plástico + Fe3O4
    r_p: 0.001,      // radio de la partícula [m]
    rho_p: 1200,     // densidad de la partícula [kg/m³]
    d: 0.010,        // distancia de análisis bajo la cara del electroimán [m]
  },

  NOMBRES: { A: 'Núcleo de aire', B: 'Núcleo de hierro', C: 'Hierro con punta cónica' },

  data: null,
  _grad: {},          // gradientes de B² precalculados por escenario (a 1 A, N = 1000)

  init() {
    if (!window.FEM_DATA) throw new Error('Falta js/datos_fem.js (ejecute simulador_web/exportar_datos.py)');
    this.data = window.FEM_DATA;
    for (const esc of Object.keys(this.data.escenarios)) this._precalcularGradiente(esc);
  },

  /** factor de escala del campo respecto a la simulación de referencia (N = 1000, I = 1 A) */
  escala(p) { return (p.N / this.data.meta.N) * p.I; },

  volumen(r) { return (4 / 3) * Math.PI * r ** 3; },

  /** peso aparente (peso − empuje) [N] */
  pesoAparente(p) { return (p.rho_p - this.CONST.RHO_W) * this.volumen(p.r_p) * this.CONST.G; },

  resistencia(p) { return this.data.meta.R_bobina_ohm * p.N / this.data.meta.N; },

  // ---------------------------------------------------------------- perfil en el eje
  _interpEje(esc, d) {
    const e = this.data.escenarios[esc].eje;
    const n = e.d.length;
    if (d <= e.d[0]) return { B: e.B[0], dBdd: e.dBdd[0] };
    if (d >= e.d[n - 1]) return { B: e.B[n - 1], dBdd: e.dBdd[n - 1] };
    const paso = e.d[1] - e.d[0];
    const k = Math.min(n - 2, Math.floor((d - e.d[0]) / paso));
    const t = (d - e.d[k]) / (e.d[k + 1] - e.d[k]);
    return { B: e.B[k] + t * (e.B[k + 1] - e.B[k]), dBdd: e.dBdd[k] + t * (e.dBdd[k + 1] - e.dBdd[k]) };
  },

  /** campo y fuerza sobre el eje a una distancia d bajo la cara */
  enEje(p, d = p.d, esc = p.esc) {
    const s = this.escala(p);
    const { B, dBdd } = this._interpEje(esc, d);
    const Bd = B * s;
    const gradB = -dBdd * s;                                  // |dB/dz| [T/m] (B crece hacia la cara)
    const F = p.chi_m * this.volumen(p.r_p) / this.CONST.MU_0 * Bd * gradB;   // F = (χV/μ0)·B·dB/dz
    return { B: Bd, gradB, BgradB: Bd * gradB, F };
  },

  /** condición de captura: B·dB/dz ≥ μ0·Δρ·g / χ (no depende del tamaño de la partícula) */
  umbralCaptura(p) {
    return this.CONST.MU_0 * (p.rho_p - this.CONST.RHO_W) * this.CONST.G / p.chi_m;
  },

  /** mayor distancia (m) a la que F ≥ peso aparente sobre el eje; 0 si no captura */
  distanciaCaptura(p, esc = p.esc) {
    const e = this.data.escenarios[esc].eje;
    const s2 = this.escala(p) ** 2;
    const u = this.umbralCaptura(p);
    let ult = -1;
    for (let k = 0; k < e.d.length; k++) if (e.B[k] * -e.dBdd[k] * s2 >= u) ult = k;
    if (ult < 0) return 0;
    if (ult === e.d.length - 1) return e.d[ult];
    const f = (k) => e.B[k] * -e.dBdd[k] * s2 - u;          // interpolación lineal del cruce
    const t = f(ult) / (f(ult) - f(ult + 1));
    return e.d[ult] + t * (e.d[ult + 1] - e.d[ult]);
  },

  /** saturación del hierro: B en el centro del núcleo */
  campoNucleo(p) {
    const b = this.data.escenarios[p.esc].B_nucleo_1A;
    return b == null ? null : b * this.escala(p);
  },

  /** evaluación completa para los indicadores */
  evaluar(params = {}) {
    const p = { ...this.DEFAULTS, ...params };
    const eje = this.enEje(p);
    const P_ap = this.pesoAparente(p);
    const R = this.resistencia(p);
    const Bn = this.campoNucleo(p);
    return {
      p, ...eje,
      P_ap,
      ratio: eje.F / P_ap,
      captura: eje.F >= P_ap,
      umbral: this.umbralCaptura(p),
      dCaptura: this.distanciaCaptura(p),
      R, V: p.I * R, Pot: p.I * p.I * R,
      B_nucleo: Bn,
      satura: Bn != null && Bn > this.data.meta.B_SAT,
    };
  },

  // ---------------------------------------------------------------- mapa 2D (r, d)
  _precalcularGradiente(esc) {
    const m = this.data.escenarios[esc].mapa;
    const { nr, nd } = m;
    const h = this.data.meta.mapa.paso;
    const B2 = new Float64Array(nr * nd);
    for (let i = 0; i < nr * nd; i++) B2[i] = m.Br[i] ** 2 + m.Bz[i] ** 2;
    const gR = new Float64Array(nr * nd), gD = new Float64Array(nr * nd);
    const at = (id, ir) => B2[id * nr + ir];
    for (let id = 0; id < nd; id++) {
      for (let ir = 0; ir < nr; ir++) {
        const k = id * nr + ir;
        if (ir === 0) gR[k] = 0;                                         // simetría en el eje
        else if (ir === nr - 1) gR[k] = (at(id, ir) - at(id, ir - 1)) / h;
        else gR[k] = (at(id, ir + 1) - at(id, ir - 1)) / (2 * h);
        if (id === 0) gD[k] = (at(1, ir) - at(0, ir)) / h;
        else if (id === nd - 1) gD[k] = (at(id, ir) - at(id - 1, ir)) / h;
        else gD[k] = (at(id + 1, ir) - at(id - 1, ir)) / (2 * h);
      }
    }
    this._grad[esc] = { B2, gR, gD };
  },

  _bilineal(arr, esc, r, d) {
    const m = this.data.escenarios[esc].mapa;
    const h = this.data.meta.mapa.paso;
    const x = Math.min(Math.max(r / h, 0), m.nr - 1.0001);
    const y = Math.min(Math.max(d / h, 0), m.nd - 1.0001);
    const i = Math.floor(x), j = Math.floor(y), tx = x - i, ty = y - j;
    const v = (jj, ii) => arr[jj * m.nr + ii];
    return (1 - ty) * ((1 - tx) * v(j, i) + tx * v(j, i + 1)) + ty * ((1 - tx) * v(j + 1, i) + tx * v(j + 1, i + 1));
  },

  /** (Br, Bz) en el agua para r ≥ 0 y profundidad d, a la corriente actual */
  campoMapa(p, r, d) {
    const m = this.data.escenarios[p.esc].mapa;
    const s = this.escala(p);
    return { Br: this._bilineal(m.Br, p.esc, r, d) * s, Bz: this._bilineal(m.Bz, p.esc, r, d) * s };
  },

  /** fuerza magnética F = (χV/2μ0)·∇(B²) en (r, d); Fd > 0 apunta hacia abajo */
  fuerzaMapa(p, r, d) {
    const g = this._grad[p.esc];
    const c = p.chi_m * this.volumen(p.r_p) / (2 * this.CONST.MU_0) * this.escala(p) ** 2;
    // cerca de la cara (< 1.5 mm) el FEM tiene un artefacto numérico: se usa el valor a 1.5 mm
    const dd = Math.max(d, 0.0015);
    return { Fr: c * this._bilineal(g.gR, p.esc, r, dd), Fd: c * this._bilineal(g.gD, p.esc, r, dd) };
  },

  /** velocidad terminal en agua para una fuerza neta F (arrastre de Schiller–Naumann) */
  velocidadTerminal(F, r) {
    if (F <= 0) return 0;
    const { ETA_W, RHO_W } = this.CONST;
    const arrastre = (v) => {
      const Re = 2 * r * RHO_W * v / ETA_W;
      return 6 * Math.PI * ETA_W * r * v * (1 + 0.15 * Math.pow(Re, 0.687));
    };
    let lo = 0, hi = F / (6 * Math.PI * ETA_W * r);            // la de Stokes es una cota superior
    for (let k = 0; k < 40; k++) {
      const mid = (lo + hi) / 2;
      if (arrastre(mid) > F) hi = mid; else lo = mid;
    }
    return (lo + hi) / 2;
  },

  // ---------------------------------------------------------------- barridos para gráficas
  barridoCorriente(p, iMax = 4, pasos = 40) {
    const out = [];
    for (let k = 0; k <= pasos; k++) {
      const I = iMax * k / pasos;
      const fila = { I };
      for (const esc of ['A', 'B', 'C']) fila[esc] = this.enEje({ ...p, I }, p.d, esc).F;
      out.push(fila);
    }
    return out;
  },

  barridoDistancia(p, dMin = 0.002, dMax = 0.040, pasos = 76) {
    const out = [];
    for (let k = 0; k <= pasos; k++) {
      const d = dMin + (dMax - dMin) * k / pasos;
      const fila = { d };
      for (const esc of ['A', 'B', 'C']) fila[esc] = this.enEje(p, d, esc).F;
      out.push(fila);
    }
    return out;
  },
};

if (typeof module !== 'undefined' && module.exports) module.exports = PhysicsEngine;
