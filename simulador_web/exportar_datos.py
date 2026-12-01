"""
Exporta los resultados de la simulación FEM (simulacion/sim_fem.py) a simulador_web/js/datos_fem.js
para que el simulador web use el campo REAL calculado y no fórmulas aproximadas.

El modelo es lineal (mu_r constante), así que B es proporcional a N·I: basta resolver cada
configuración con N = 1000 espiras e I = 1 A; el simulador escala B por (N/1000)·I.

EJECUTAR (desde la carpeta del proyecto, ≈ 1 min):
    .venv\\Scripts\\python simulador_web\\exportar_datos.py
"""
import csv
import json
import os
import sys

import numpy as np
from scipy.interpolate import CubicSpline

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(BASE, "simulacion"))
import sim_fem as S  # noqa: E402

OUT = os.path.join(BASE, "simulador_web", "js", "datos_fem.js")

R_MAX, D_MAX, PASO = 0.060, 0.030, 0.001     # mapa: r 0–60 mm, 0–30 mm bajo la cara, cada 1 mm
FINO = 0.00025                                # grilla fina para derivar psi


def redondear(a, cifras=5):
    return [float(f"{x:.{cifras}g}") for x in np.asarray(a).ravel()]


def leer_csv(nombre):
    with open(os.path.join(BASE, "resultados", nombre), encoding="utf-8") as fh:
        return list(csv.DictReader(fh))


def main():
    datos = {"meta": dict(N=S.N, L=S.L, R_IN=S.R_IN, R_OUT=S.R_OUT, R_CORE=S.R_CORE, MU_R=S.MU_R,
                          TIP_LEN=S.TIP_LEN, TIP_R=S.TIP_R, B_SAT=S.B_SAT, I_REF=1.0,
                          mapa=dict(r_max=R_MAX, d_max=D_MAX, paso=PASO)),
             "escenarios": {}}

    for esc, nombre in S.ESCENARIOS.items():
        print(f"Resolviendo escenario {esc} ({nombre}) con I = 1 A ...", flush=True)
        basis, psi, *_ = S.resolver(esc, 1.0)
        zc = S.z_cara(esc)

        # ---- perfil sobre el eje (igual que sim_fem.py) ----
        zs = np.linspace(zc - 0.080, zc + 0.005, 851)
        cs = CubicSpline(zs, S.B_eje(basis, psi, zs))
        d_eje = np.round(np.arange(0.0015, 0.0800 + 1e-9, 0.0005), 6)
        B_eje = cs(zc - d_eje)
        dBdd = -S.dB(cs, zc - d_eje)              # derivada respecto a la distancia d (negativa)

        # ---- mapa (Br, Bz) en el agua ----
        rr = np.arange(0, R_MAX + FINO / 2, FINO)
        zz = np.arange(zc - D_MAX, zc + FINO / 2, FINO)
        R, Z, P, _ = S.B_mapa(basis, psi, rr, zz)
        dPdz, dPdr = np.gradient(P, zz, rr)
        with np.errstate(divide="ignore", invalid="ignore"):
            Br, Bz = -dPdz / R, dPdr / R
        Bz[:, 0] = 2 * P[:, 1] / rr[1] ** 2       # en el eje: psi ≈ Bz r²/2
        Br[:, 0] = 0
        k = int(round(PASO / FINO))
        # filas ordenadas por distancia d = 0, 1, 2 ... mm (z decreciente)
        Br_m = Br[::-1][::k, ::k]
        Bz_m = Bz[::-1][::k, ::k]

        B_nucleo = float(S.B_eje(basis, psi, np.array([S.L / 2]))[0]) if esc != "A" else None
        datos["escenarios"][esc] = dict(
            nombre=nombre,
            eje=dict(d=redondear(d_eje), B=redondear(B_eje), dBdd=redondear(dBdd)),
            mapa=dict(nr=Br_m.shape[1], nd=Br_m.shape[0], Br=redondear(Br_m, 4), Bz=redondear(Bz_m, 4)),
            B_nucleo_1A=B_nucleo,
        )
        print(f"   B(eje, 10 mm) = {float(cs(zc - 0.01)) * 1e3:.3f} mT por A")

    # ---- resultados de validación (los mismos del paper) ----
    datos["validacion_analitica"] = [{k: float(v) for k, v in f.items()} for f in leer_csv("validacion.csv")]
    fem = {(f["escenario"], float(f["I_A"]), float(f["d_mm"])): f for f in leer_csv("resultados_fem.csv")}
    comp = []
    R_bob = None
    for f in leer_csv("femm_resultados.csv"):
        clave = (f["escenario"], float(f["I_A"]), float(f["d_mm"]))
        R_bob = float(f["R_bobina_ohm"])
        if clave in fem and clave[2] in (5.0, 10.0, 20.0) and clave[1] == 2.0:
            Fp, Ff = float(fem[clave]["F_N"]), float(f["F_N"])
            comp.append(dict(escenario=clave[0], I_A=clave[1], d_mm=clave[2],
                             F_python=Fp, F_femm=Ff, error_pct=abs(Fp - Ff) / Ff * 100))
    datos["validacion_femm"] = comp
    datos["meta"]["R_bobina_ohm"] = R_bob

    with open(OUT, "w", encoding="utf-8") as fh:
        fh.write("// Generado por simulador_web/exportar_datos.py a partir de la simulación FEM. No editar a mano.\n")
        fh.write("window.FEM_DATA = ")
        json.dump(datos, fh, separators=(",", ":"), ensure_ascii=False)
        fh.write(";\n")
    print(f"Listo: {OUT} ({os.path.getsize(OUT) / 1024:.0f} kB)")


if __name__ == "__main__":
    main()
