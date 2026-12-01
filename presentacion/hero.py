"""Imagen de portada: mapa de |B| del escenario B (núcleo de hierro, 3 A) sobre fondo oscuro."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "simulacion"))
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import sim_fem as s

basis, psi, *_ = s.resolver("B", 3.0)
rr = np.linspace(0, 0.075, 226)
zz = np.linspace(-0.07, 0.15, 441)
R, Z, P, Bm = s.B_mapa(basis, psi, rr, zz)
Rf = np.hstack([-R[:, ::-1], R]) * 1000
Zf = np.hstack([Z[:, ::-1], Z]) * 1000
Bf = np.log10(np.clip(np.hstack([Bm[:, ::-1], Bm]) * 1000, 0.3, None))
Pf = np.hstack([P[:, ::-1], P])
fig = plt.figure(figsize=(6, 7.5), facecolor="#0B2238")
ax = fig.add_axes([0, 0, 1, 1]); ax.set_facecolor("#0B2238")
ax.pcolormesh(Rf, Zf, Bf, cmap=matplotlib.colors.LinearSegmentedColormap.from_list("m", ["#0B2238", "#0E3A5C", "#15707A", "#1B998B", "#9FE0D2"]), shading="auto", vmin=0.2, vmax=2.9)
ax.contour(Rf, Zf, Pf, levels=np.linspace(Pf.min(), Pf.max(), 26)[1:-1], colors="white", linewidths=0.6, alpha=0.55)
for sx in (-1, 1):
    ax.add_patch(plt.Rectangle((min(sx*16.5, sx*23.5), 0), 7, 100, fc="#C1272D", ec="none", alpha=0.9))
ax.add_patch(plt.Rectangle((-15, 0), 30, 100, fc="#9FB3C2", ec="none", alpha=0.35))
ax.axhspan(-70, -2, color="#1B998B", alpha=0.12)
rng = np.random.default_rng(3)
ax.scatter(rng.uniform(-60, 60, 40), rng.uniform(-65, -5, 40), s=14, c="#F2A541", ec="none", zorder=5)
ax.set_xlim(-75, 75); ax.set_ylim(-70, 150); ax.axis("off")
fig.savefig(os.path.join(os.path.dirname(os.path.abspath(__file__)), "hero.png"), dpi=200, facecolor=fig.get_facecolor())
print("hero ok")
