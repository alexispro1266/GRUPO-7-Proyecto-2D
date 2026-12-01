/**
 * Gráficas del simulador (Chart.js). Todas usan el campo FEM y comparan las tres configuraciones
 * con el peso aparente de la partícula, igual que las figuras del paper.
 */

const FUENTE = "Inter, 'Segoe UI', Arial, sans-serif";
if (typeof Chart !== 'undefined') { Chart.defaults.font.family = FUENTE; Chart.defaults.color = '#475569'; }

const COLORES = { A: '#64748b', B: '#0284c7', C: '#c2410c', peso: '#dc2626', pot: '#7c3aed' };

class ScienceChartsManager {
  constructor() {
    this.charts = {};
    this.params = { ...PhysicsEngine.DEFAULTS };
  }

  _opciones(xTitulo, yTitulo, yLog = false) {
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: 'nearest', axis: 'x', intersect: false },
      plugins: {
        legend: { labels: { color: '#1e293b', font: { family: FUENTE, size: 11, weight: 600 }, boxWidth: 18 } },
        tooltip: {
          callbacks: {
            label: (c) => `${c.dataset.label}: ${c.parsed.y.toExponential(3)}`,
          },
        },
      },
      scales: {
        x: {
          type: 'linear',
          title: { display: true, text: xTitulo, color: '#475569', font: { weight: 600 } },
          grid: { color: 'rgba(0,0,0,0.06)' },
          ticks: { color: '#475569' },
        },
        y: {
          type: yLog ? 'logarithmic' : 'linear',
          title: { display: true, text: yTitulo, color: '#475569', font: { weight: 600 } },
          grid: { color: 'rgba(0,0,0,0.06)' },
          ticks: {
            color: '#475569',
            callback: yLog ? (v) => (/^(1|2|5)e/.test(Number(v).toExponential(0)) ? String(+Number(v).toPrecision(1)) : '') : undefined,
          },
        },
      },
    };
  }

  _serie(label, color, data, extra = {}) {
    return { label, data, borderColor: color, backgroundColor: color, borderWidth: 2.2, pointRadius: 0, tension: 0.2, ...extra };
  }

  _datos() {
    const p = this.params;
    const P = PhysicsEngine.pesoAparente(p);
    const sI = PhysicsEngine.barridoCorriente(p, 4, 40);
    const sD = PhysicsEngine.barridoDistancia(p);
    const R = PhysicsEngine.resistencia(p);
    const nom = PhysicsEngine.NOMBRES;
    return {
      corriente: [
        ...['A', 'B', 'C'].map((e) => this._serie(nom[e], COLORES[e], sI.map((f) => ({ x: f.I, y: f[e] * 1e6 })),
          e === p.esc ? { borderWidth: 3.5 } : {})),
        this._serie('Peso aparente', COLORES.peso, [{ x: 0, y: P * 1e6 }, { x: 4, y: P * 1e6 }], { borderDash: [6, 4], borderWidth: 1.8 }),
      ],
      distancia: [
        ...['A', 'B', 'C'].map((e) => this._serie(nom[e], COLORES[e], sD.map((f) => ({ x: f.d * 1000, y: f[e] * 1e6 })).filter((q) => q.y > 0),
          e === p.esc ? { borderWidth: 3.5 } : {})),
        this._serie('Peso aparente', COLORES.peso, [{ x: 2, y: P * 1e6 }, { x: 40, y: P * 1e6 }], { borderDash: [6, 4], borderWidth: 1.8 }),
      ],
      potencia: [
        this._serie(`P = I²R  (R = ${R.toFixed(2)} Ω)`, COLORES.pot, sI.map((f) => ({ x: f.I, y: f.I * f.I * R })),
          { fill: true, backgroundColor: 'rgba(124,58,237,0.10)' }),
      ],
    };
  }

  initCharts(params) {
    this.params = { ...params };
    const d = this._datos();
    const crear = (id, series, op) => {
      const el = document.getElementById(id);
      if (!el) return null;
      return new Chart(el.getContext('2d'), { type: 'line', data: { datasets: series }, options: op });
    };
    this.charts.corriente = crear('chartForceCurrent', d.corriente, this._opciones('Corriente I [A]', 'Fuerza magnética F [µN]'));
    this.charts.distancia = crear('chartForceDistance', d.distancia, this._opciones('Distancia bajo la cara d [mm]', 'Fuerza magnética F [µN] (escala log)', true));
    this.charts.potencia = crear('chartPowerCurrent', d.potencia, this._opciones('Corriente I [A]', 'Potencia disipada [W]'));
    this._titulos();
  }

  _titulos() {
    const sub = document.getElementById('chartCurrentSubtitle');
    if (sub) sub.textContent = `Sobre el eje, a d = ${(this.params.d * 1000).toFixed(1)} mm bajo la cara. F crece con I² porque B ∝ I.`;
    const sub2 = document.getElementById('chartDistanceSubtitle');
    if (sub2) sub2.textContent = `A I = ${this.params.I.toFixed(2)} A. La partícula sube donde la curva está por encima del peso aparente.`;
  }

  updateCharts(params) {
    this.params = { ...this.params, ...params };
    if (!this.charts.corriente) return;
    const d = this._datos();
    for (const k of ['corriente', 'distancia', 'potencia']) {
      this.charts[k].data.datasets = d[k];
      this.charts[k].update('none');
    }
    this._titulos();
  }

  resize() { Object.values(this.charts).forEach((c) => c && c.resize()); }

  downloadChartAsPNG(clave, nombre) {
    const chart = this.charts[clave];
    if (!chart) return;
    const src = chart.canvas;
    const tmp = document.createElement('canvas');
    tmp.width = src.width; tmp.height = src.height;
    const c = tmp.getContext('2d');
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, tmp.width, tmp.height);
    c.drawImage(src, 0, 0);
    const a = document.createElement('a');
    a.download = nombre;
    a.href = tmp.toDataURL('image/png');
    a.click();
  }
}

if (typeof window !== 'undefined') window.ScienceChartsManager = ScienceChartsManager;
