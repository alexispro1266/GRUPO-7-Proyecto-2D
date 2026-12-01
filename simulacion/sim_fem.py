"""
Simulación magnetostática axisimétrica por elementos finitos (FEM) del separador
electromagnético. Mismo planteamiento que FEMM / COMSOL (módulo mf, 2D axisimétrico).

Formulación: psi = r·A_phi  →  -div( 1/(mu r) grad psi ) = J_phi   en el plano (r, z)
             B_r = -(1/r) dpsi/dz ,  B_z = (1/r) dpsi/dr
             Las curvas psi = cte son las líneas de campo.

Ejecutar desde la carpeta del proyecto:
    .venv\\Scripts\\python simulacion\\sim_fem.py
Genera: figuras/*.png y resultados/*.csv
"""
import csv
import math
import os
import sys

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.optimize import brentq
from skfem import Basis, BilinearForm, ElementTriP0, ElementTriP2, LinearForm, MeshTri, condense, solve
from skfem.helpers import dot, grad

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIG = os.path.join(BASE, "figuras")
RES = os.path.join(BASE, "resultados")
os.makedirs(FIG, exist_ok=True)
os.makedirs(RES, exist_ok=True)

MU0 = 4 * math.pi * 1e-7
G = 9.81

# ---------------- parámetros del diseño ----------------
N = 1000            # espiras
L = 0.100           # longitud de la bobina (m)  -> ocupa 0 <= z <= L
R_IN = 0.0165       # radio interno del bobinado (m)
R_OUT = 0.0235      # radio externo del bobinado (m)  (radio medio 20 mm, 7 mm de espesor)
R_CORE = 0.0150     # radio del núcleo de hierro (m)
MU_R = 1000.0       # permeabilidad relativa del hierro dulce (lineal)
B_SAT = 1.5         # saturación aproximada del hierro dulce (T)
TIP_LEN = 0.010     # largo de la punta cónica (escenario C) (m)
TIP_R = 0.005       # radio final de la punta cónica (m)

R_P = 1e-3                      # radio de la partícula (m)
V_P = 4 / 3 * math.pi * R_P**3  # volumen (m^3)
CHI = 0.5                       # susceptibilidad efectiva plástico + Fe3O4
RHO_P, RHO_W = 1200.0, 998.0
P_AP = (RHO_P - RHO_W) * V_P * G  # peso aparente (N)

ESCENARIOS = {
    "A": "Núcleo de aire",
    "B": "Núcleo de hierro cilíndrico",
    "C": "Núcleo de hierro con punta cónica",
}


def z_cara(esc):
    """Coordenada z de la cara inferior del dispositivo (desde donde se mide la distancia)."""
    return -TIP_LEN if esc == "C" else 0.0


def grilla(h):
    """Malla tensorial graduada: fina (h) cerca del dispositivo, gruesa lejos."""
    def tramo(a, b, paso):
        n = max(1, int(round((b - a) / paso)))
        return np.linspace(a, b, n + 1)

    def crecer(x0, x1, h0, f=1.15):
        pts, x, d = [x0], x0, h0
        s = 1 if x1 > x0 else -1
        while (x1 - x) * s > d:
            x += s * d
            pts.append(x)
            d *= f
        pts.append(x1)
        return np.array(pts)

    r = np.unique(np.concatenate([tramo(0, 0.030, h), crecer(0.030, 0.40, h)]))
    z_fino = tramo(-0.100, 0.110, h)
    z = np.unique(np.concatenate([crecer(-0.100, -0.45, h)[::-1], z_fino, crecer(0.110, 0.50, h)]))
    # asegurar que los bordes de materiales coincidan con líneas de la malla
    r = np.unique(np.round(np.concatenate([r, [R_IN, R_OUT, R_CORE]]), 9))
    z = np.unique(np.round(np.concatenate([z, [0.0, L, -TIP_LEN]]), 9))
    return r, z


def resolver(esc, I, h=0.0005):
    r, z = grilla(h)
    mesh = MeshTri.init_tensor(r, z)
    c = mesh.p[:, mesh.t].mean(axis=1)           # centroides
    rc, zc = c

    en_bobina = (rc > R_IN) & (rc < R_OUT) & (zc > 0) & (zc < L)
    hierro = np.zeros_like(rc, dtype=bool)
    if esc in ("B", "C"):
        hierro |= (rc < R_CORE) & (zc > 0) & (zc < L)
    if esc == "C":
        # punta cónica: radio decrece linealmente de R_CORE (z=0) a TIP_R (z=-TIP_LEN)
        radio_punta = TIP_R + (R_CORE - TIP_R) * (zc + TIP_LEN) / TIP_LEN
        hierro |= (zc < 0) & (zc > -TIP_LEN) & (rc < radio_punta)

    nu = np.where(hierro, 1 / (MU0 * MU_R), 1 / MU0)
    J = np.where(en_bobina, N * I / ((R_OUT - R_IN) * L), 0.0)

    basis = Basis(mesh, ElementTriP2())
    b0 = basis.with_element(ElementTriP0())
    nu_f, J_f = b0.interpolate(nu), b0.interpolate(J)

    @BilinearForm
    def a(u, v, w):
        return w.nu / w.x[0] * dot(grad(u), grad(v))

    @LinearForm
    def l(v, w):
        return w.J * v

    K = a.assemble(basis, nu=nu_f)
    f = l.assemble(basis, J=J_f)
    psi = solve(*condense(K, f, D=basis.get_dofs()))
    return basis, psi, hierro, mesh


def B_eje(basis, psi, zs, r0=2.5e-4):
    """B_z sobre el eje: cerca del eje psi ≈ B_z r^2 / 2."""
    pts = np.vstack([np.full_like(zs, r0), zs])
    return 2 * (basis.probes(pts) @ psi) / r0**2


def B_mapa(basis, psi, rr, zz):
    """|B| en una grilla regular (para figuras) y psi (líneas de campo)."""
    R, Z = np.meshgrid(rr, zz)
    pts = np.vstack([R.ravel(), Z.ravel()])
    P = np.concatenate([basis.probes(pts[:, k:k + 1500]) @ psi for k in range(0, pts.shape[1], 1500)]).reshape(R.shape)
    dPdz, dPdr = np.gradient(P, zz, rr)
    with np.errstate(divide="ignore", invalid="ignore"):
        Br, Bz = -dPdz / R, dPdr / R
    Bz[:, 0] = Bz[:, 1]
    Br[:, 0] = 0
    return R, Z, P, np.hypot(Br, Bz)


def B_analitico_aire(zs, I):
    """Bobina gruesa de núcleo de aire: suma de láminas (integración en el radio)."""
    a = np.linspace(R_IN, R_OUT, 401)
    Jt = N * I / ((R_OUT - R_IN) * L)
    out = []
    for zz in zs:
        d = -zz  # distancia bajo la cara inferior (z=0)
        f = (d + L) / np.sqrt((d + L) ** 2 + a**2) - d / np.sqrt(d**2 + a**2)
        out.append(MU0 * Jt / 2 * np.trapezoid(f, a))
    return np.array(out)


H_DIF = 1e-3  # paso de la diferencia central para dB/dz (m); converge mejor que la derivada del spline


def dB(cs, z):
    return (cs(z + H_DIF) - cs(z - H_DIF)) / (2 * H_DIF)


def fuerza(zs, Bz):
    """F = (chi V / mu0) B dB/dz, positiva = hacia la bobina (hacia arriba)."""
    cs = CubicSpline(zs, Bz)
    return CHI * V_P / MU0 * cs(zs) * dB(cs, zs), cs


def main():
    corrientes = [1.0, 2.0, 3.0]
    dist = np.array([0.0025, 0.005, 0.0075, 0.010, 0.015, 0.020, 0.030])
    filas, curvas, sat = [], {}, {}

    for esc in ESCENARIOS:
        zc = z_cara(esc)
        zs = np.linspace(zc - 0.080, zc + 0.005, 851)    # eje: 80 mm bajo la cara hasta 5 mm dentro
        for I in corrientes:
            basis, psi, hierro, mesh = resolver(esc, I)
            Bz = B_eje(basis, psi, zs)
            F, cs = fuerza(zs, Bz)
            d = zc - zs                                   # distancia a la cara (m)
            fuera = d >= 0.0005
            curvas[(esc, I)] = (d[fuera], Bz[fuera], F[fuera])
            if esc != "A":
                Bc = B_eje(basis, psi, np.array([L / 2]))[0]
                sat[(esc, I)] = Bc
            # distancia de captura: F(d) = P_ap
            # mayor distancia a la que F >= peso aparente
            Fi = lambda dd: CHI * V_P / MU0 * cs(zc - dd) * dB(cs, zc - dd) - P_AP
            dd_s = np.linspace(0.0015, 0.079, 776)
            ok = np.where(np.array([Fi(x) for x in dd_s]) >= 0)[0]
            if len(ok) == 0:
                dcap = float("nan")
            elif ok[-1] == len(dd_s) - 1:
                dcap = float("inf")
            else:
                dcap = brentq(Fi, dd_s[ok[-1]], dd_s[ok[-1] + 1])
            for dd in dist:
                zz = zc - dd
                B = float(cs(zz))
                g = float(dB(cs, zz))
                Fz = CHI * V_P / MU0 * B * g
                filas.append(dict(escenario=esc, I_A=I, d_mm=dd * 1000, B_mT=B * 1000,
                                  dBdz_T_m=g, F_N=Fz, F_sobre_P=Fz / P_AP, d_captura_mm=dcap * 1000))
            print(f"[{esc}] I={I:.0f} A  B(1cm)={float(cs(zc-0.01))*1e3:7.2f} mT  "
                  f"F(1cm)={CHI*V_P/MU0*float(cs(zc-0.01))*float(dB(cs, zc-0.01)):.3e} N  "
                  f"d_captura={dcap*1000:.1f} mm", flush=True)

    with open(os.path.join(RES, "resultados_fem.csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(filas[0]))
        w.writeheader()
        w.writerows(filas)

    # ---------- validación: núcleo de aire FEM vs analítico ----------
    print("\nValidación (núcleo de aire, I = 1, 2, 3 A, d = 1 cm):")
    val = []
    for I in corrientes:
        d, Bz, F = curvas[("A", I)]
        zs = np.linspace(-0.080, 0.005, 851)
        Ban = B_analitico_aire(zs, I)
        Fan, _ = fuerza(zs, Ban)
        Fan = Fan[zs <= -0.0005]
        k = np.argmin(abs(d - 0.01))
        eB = abs(Bz[k] - Ban[k]) / Ban[k] * 100
        eF = abs(F[k] - Fan[k]) / Fan[k] * 100
        val.append(dict(I_A=I, B_analitico_mT=Ban[k] * 1e3, B_fem_mT=Bz[k] * 1e3, error_B_pct=eB,
                        F_analitica_N=Fan[k], F_fem_N=F[k], error_F_pct=eF))
        print(f"  I={I:.0f} A  B: {Ban[k]*1e3:.3f} vs {Bz[k]*1e3:.3f} mT ({eB:.2f} %)   "
              f"F: {Fan[k]:.3e} vs {F[k]:.3e} N ({eF:.2f} %)")
    with open(os.path.join(RES, "validacion.csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(val[0]))
        w.writeheader()
        w.writerows(val)

    # ---------- convergencia de malla (escenario B, 3 A) ----------
    conv = []
    for h in (0.001, 0.0005, 0.00025):
        basis, psi, *_ = resolver("B", 3.0, h)
        zs = np.linspace(-0.08, 0.005, 851)
        Bz = B_eje(basis, psi, zs)
        F, cs = fuerza(zs, Bz)
        conv.append((h * 1000, float(cs(-0.01)) * 1e3, CHI * V_P / MU0 * float(cs(-0.01)) * float(dB(cs, -0.01))))
    print("\nConvergencia de malla (B, 3 A, 1 cm):")
    for h, B, F in conv:
        print(f"  h={h:.2f} mm  B={B:.3f} mT  F={F:.4e} N")
    with open(os.path.join(RES, "convergencia.csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(["h_mm", "B_mT", "F_N"])
        w.writerows(conv)

    print("\nB en el centro del núcleo (control de saturación, límite ≈ 1.5 T):")
    for k, v in sat.items():
        print(f"  {k}: {v:.3f} T")

    # ---------- figuras ----------
    plt.rcParams.update({"font.family": "Arial", "font.size": 10})
    colores = {"A": "#7f7f7f", "B": "#1f4e79", "C": "#c55a11"}

    # F vs distancia (3 A) para los 3 escenarios + peso
    fig, ax = plt.subplots(figsize=(6.3, 3.8))
    for esc in ESCENARIOS:
        d, _, F = curvas[(esc, 3.0)]
        sel = d >= 0.0015  # junto a la cara la diferencia central cruza la interfaz hierro-agua
        d, F = d[sel], F[sel]
        ax.semilogy(d * 1000, np.clip(F, 1e-9, None), color=colores[esc], lw=2, label=f"{esc}: {ESCENARIOS[esc]}")
    ax.axhline(P_AP, color="k", ls="--", lw=1.2, label=f"Peso aparente ({P_AP:.2e} N)")
    ax.set_xlabel("Distancia a la cara del electroimán (mm)")
    ax.set_ylabel("Fuerza magnética (N)")
    ax.set_xlim(0, 60)
    ax.grid(True, which="both", alpha=0.3)
    ax.legend(fontsize=8)
    fig.tight_layout()
    fig.savefig(os.path.join(FIG, "fig_fuerza_vs_distancia.png"), dpi=200)
    plt.close(fig)

    # F vs corriente a 1 cm
    fig, ax = plt.subplots(figsize=(6.3, 3.6))
    Is = np.array(corrientes)
    for esc in ESCENARIOS:
        Fs = []
        for I in corrientes:
            d, _, F = curvas[(esc, I)]
            Fs.append(F[np.argmin(abs(d - 0.01))])
        ax.plot(Is, Fs, "o-", color=colores[esc], lw=2, label=f"{esc}: {ESCENARIOS[esc]}")
    ax.axhline(P_AP, color="k", ls="--", lw=1.2, label="Peso aparente")
    ax.set_yscale("log")
    ax.set_xlabel("Corriente (A)")
    ax.set_ylabel("Fuerza a 10 mm (N)")
    ax.set_xticks(Is)
    ax.grid(True, which="both", alpha=0.3)
    ax.legend(fontsize=8)
    fig.tight_layout()
    fig.savefig(os.path.join(FIG, "fig_fuerza_vs_corriente.png"), dpi=200)
    plt.close(fig)

    # validación B(z) núcleo de aire
    fig, ax = plt.subplots(figsize=(6.3, 3.4))
    d, Bz, _ = curvas[("A", 3.0)]
    ax.plot(d * 1000, Bz * 1000, color="#1f4e79", lw=2, label="FEM (este trabajo)")
    ax.plot(d[::20] * 1000, B_analitico_aire(-d[::20], 3.0) * 1000, "o", mfc="none", color="#c00000", label="Analítico (Biot–Savart)")
    ax.set_xlabel("Distancia a la cara de la bobina (mm)")
    ax.set_ylabel("B en el eje (mT)")
    ax.grid(True, alpha=0.3)
    ax.legend()
    fig.tight_layout()
    fig.savefig(os.path.join(FIG, "fig_validacion.png"), dpi=200)
    plt.close(fig)

    # mapas de campo
    rr = np.linspace(0, 0.06, 181)
    zz = np.linspace(-0.05, 0.13, 361)
    fig, axs = plt.subplots(1, 3, figsize=(10, 5.2), sharey=True)
    vmax = None
    for ax, esc in zip(axs, ESCENARIOS):
        basis, psi, *_ = resolver(esc, 3.0)
        R, Z, P, Bm = B_mapa(basis, psi, rr, zz)
        Rf = np.hstack([-R[:, ::-1], R]) * 1000
        Zf = np.hstack([Z[:, ::-1], Z]) * 1000
        Bf = np.hstack([Bm[:, ::-1], Bm]) * 1000
        Pf = np.hstack([P[:, ::-1], P])
        im = ax.pcolormesh(Rf, Zf, np.log10(np.clip(Bf, 0.1, None)), cmap="viridis", shading="auto", vmin=-0.5, vmax=2.7)
        ax.contour(Rf, Zf, Pf, levels=np.linspace(Pf.min(), Pf.max(), 18)[1:-1], colors="w", linewidths=0.5)
        for s in (-1, 1):
            ax.add_patch(plt.Rectangle((s * R_IN * 1000 if s > 0 else -R_OUT * 1000, 0), (R_OUT - R_IN) * 1000, L * 1000,
                                       fill=False, ec="#ff7f0e", lw=1.2))
        if esc != "A":
            ax.add_patch(plt.Rectangle((-R_CORE * 1000, 0), 2 * R_CORE * 1000, L * 1000, fill=False, ec="#e0e0e0", lw=1.2, ls="--"))
        if esc == "C":
            ax.plot([-R_CORE * 1000, -TIP_R * 1000, TIP_R * 1000, R_CORE * 1000], [0, -TIP_LEN * 1000, -TIP_LEN * 1000, 0], color="#e0e0e0", lw=1.2, ls="--")
        ax.plot(0, (z_cara(esc) - 0.01) * 1000, "o", color="#ff4040", ms=5)
        ax.set_title(f"{esc}: {ESCENARIOS[esc]}", fontsize=9)
        ax.set_xlabel("r (mm)")
        ax.set_aspect("equal")
    axs[0].set_ylabel("z (mm)")
    cb = fig.colorbar(im, ax=axs, shrink=0.8, pad=0.02)
    ticks = [0, 1, 2]
    cb.set_ticks(ticks)
    cb.set_ticklabels([f"{10**t:g}" for t in ticks])
    cb.set_label("|B| (mT, escala log)")
    fig.savefig(os.path.join(FIG, "fig_mapas_campo.png"), dpi=200, bbox_inches="tight")
    plt.close(fig)
    print("\nFiguras y CSV guardados.")


if __name__ == "__main__":
    sys.exit(main())
