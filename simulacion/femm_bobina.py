"""
Simulación del separador electromagnético en FEMM 4.2 (gratuito: https://www.femm.info).
Reproduce los tres escenarios de sim_fem.py para tener una segunda validación con
un software de elementos finitos reconocido (capturas de pantalla para el informe).

REQUISITOS
  1. Instalar FEMM 4.2 (Windows) desde https://www.femm.info/wiki/Download
  2. pip install pyfemm      (ya está en el entorno .venv de esta carpeta)

EJECUTAR (desde la carpeta del proyecto):
    .venv\\Scripts\\python simulacion\\femm_bobina.py
Genera: simulacion/femm/*.fem, figuras/femm_mapa_*.png y resultados/femm_resultados.csv
"""
import csv
import math
import os

import femm
import numpy as np

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_FEM = os.path.join(BASE, "simulacion", "femm")
FIG = os.path.join(BASE, "figuras")
RES = os.path.join(BASE, "resultados")
for d in (OUT_FEM, FIG, RES):
    os.makedirs(d, exist_ok=True)

# ---------------- parámetros (mismos que sim_fem.py), en milímetros ----------------
N = 1000
L = 100.0
R_IN, R_OUT = 16.5, 23.5
R_CORE = 15.0
MU_R = 1000.0
TIP_LEN, TIP_R = 10.0, 5.0
D_WIRE = 0.812          # AWG 20
SIGMA_CU = 58.0         # MS/m

CHI, R_P = 0.5, 1e-3
V_P = 4 / 3 * math.pi * R_P**3
MU0 = 4 * math.pi * 1e-7
P_AP = (1200 - 998) * V_P * 9.81

ESCENARIOS = {"A": "Nucleo de aire", "B": "Nucleo de hierro", "C": "Hierro con punta conica"}
CORRIENTES = [1.0, 2.0, 3.0]
DISTANCIAS = [2.5, 5.0, 7.5, 10.0, 15.0, 20.0, 30.0]   # mm bajo la cara


def construir(esc, I):
    femm.newdocument(0)                                     # problema magnético
    femm.mi_probdef(0, "millimeters", "axi", 1e-8, 0, 30)   # magnetostático, axisimétrico

    femm.mi_addmaterial("Aire", 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0)
    femm.mi_addmaterial("Agua", 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0)
    femm.mi_addmaterial("Hierro", MU_R, MU_R, 0, 0, 0, 0, 0, 1, 0, 0, 0)
    # LamType=3 -> alambre magnético (magnet wire), con número de hilos y diámetro
    femm.mi_addmaterial("Cobre AWG20", 1, 1, 0, 0, SIGMA_CU, 0, 0, 1, 3, 0, 0, 1, D_WIRE)
    femm.mi_addcircprop("Bobina", I, 1)                     # circuito en serie

    # bobina (sección del bobinado)
    femm.mi_drawrectangle(R_IN, 0, R_OUT, L)
    # núcleo
    if esc in ("B", "C"):
        femm.mi_drawrectangle(0, 0, R_CORE, L)
    if esc == "C":
        femm.mi_drawline(0, -TIP_LEN, TIP_R, -TIP_LEN)
        femm.mi_drawline(TIP_R, -TIP_LEN, R_CORE, 0)
        femm.mi_drawline(0, -TIP_LEN, 0, 0)
    # región de agua (refinamiento de malla donde están las partículas)
    cara = -TIP_LEN if esc == "C" else 0.0
    femm.mi_drawrectangle(0, cara - 90, 60, cara - 0.5)

    # frontera abierta (condición asintótica, 7 capas, radio 300 mm)
    femm.mi_makeABC(7, 300, 0, 0, 0)

    def etiqueta(x, y, mat, malla, circuito="<None>", vueltas=0):
        femm.mi_addblocklabel(x, y)
        femm.mi_selectlabel(x, y)
        femm.mi_setblockprop(mat, 0, malla, circuito, 0, 0, vueltas)
        femm.mi_clearselected()

    etiqueta((R_IN + R_OUT) / 2, L / 2, "Cobre AWG20", 1.0, "Bobina", N)
    if esc in ("B", "C"):
        etiqueta(R_CORE / 2, L / 2, "Hierro", 1.0)
    if esc == "C":
        etiqueta(TIP_R / 2, -TIP_LEN / 2, "Hierro", 0.5)
    etiqueta(30, cara - 45, "Agua", 0.25)
    etiqueta(150, 150, "Aire", 0)                            # resto del dominio, malla automática

    archivo = os.path.join(OUT_FEM, f"escenario_{esc}_{I:.0f}A.fem")
    femm.mi_saveas(archivo)
    femm.mi_analyze(1)
    femm.mi_loadsolution()
    return cara


def Bz(z):
    br, bz = femm.mo_getb(0.0, z)
    return bz


def main():
    femm.openfemm(0)       # ventana visible: necesaria para guardar las imágenes
    femm.main_resize(1400, 1000)
    filas = []
    for esc in ESCENARIOS:
        for I in CORRIENTES:
            cara = construir(esc, I)
            corriente, tension, flujo = femm.mo_getcircuitproperties("Bobina")
            R_bob = (tension / corriente).real
            L_bob = (flujo / corriente).real
            for d in DISTANCIAS:
                z = cara - d
                B = Bz(z)
                # FEMM usa elementos lineales (B escalonado): la derivada se obtiene ajustando
                # una parábola por mínimos cuadrados a 17 puntos en ±2 mm
                zz = [z + k * 0.25 for k in range(-8, 9)]
                zz = [x for x in zz if x <= cara - 0.3]   # no cruzar la cara del dispositivo
                coef = np.polyfit([x - z for x in zz], [Bz(x) for x in zz], 2)
                dBdz = coef[1] / 1e-3                                # T/m
                F = CHI * V_P / MU0 * B * dBdz
                filas.append(dict(escenario=esc, I_A=I, d_mm=d, B_mT=B * 1e3, dBdz_T_m=dBdz,
                                  F_N=F, F_sobre_P=F / P_AP, R_bobina_ohm=R_bob, L_bobina_H=L_bob))
            print(f"[{esc}] I={I:.0f} A  B(10 mm)={Bz(cara-10)*1e3:.2f} mT  R={R_bob:.2f} ohm  L={L_bob*1e3:.1f} mH")

            if I == 3.0:   # mapa de |B| para el informe
                femm.mo_maximize()
                femm.mo_zoom(-5, cara - 50, 70, L + 20)
                femm.mo_showdensityplot(1, 0, 0.3, 0.0001, "bmag")
                femm.mo_showcontourplot(-1, 0, 0, "real")   # -1 = líneas de campo con valores por defecto
                bmp = os.path.join(FIG, f"femm_mapa_{esc}.bmp")
                femm.mo_savebitmap(bmp)
                try:
                    from PIL import Image
                    Image.open(bmp).save(bmp[:-4] + ".png")
                    os.remove(bmp)
                except ImportError:
                    pass
            femm.mo_close()

    with open(os.path.join(RES, "femm_resultados.csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(filas[0]))
        w.writeheader()
        w.writerows(filas)
    femm.closefemm()
    print("Listo: resultados/femm_resultados.csv y figuras/femm_mapa_*.png")


if __name__ == "__main__":
    main()
