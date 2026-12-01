"""
Planos técnicos del separador electromagnético (formato A4 horizontal, cotas en mm).
Convenciones ISO 128 (tipos de línea, rayado de cortes) e ISO 7200 (cajetín).
Imprimir al 100 % para conservar la escala.

Ejecutar:  .venv\\Scripts\\python diseno\\planos.py
Genera:    figuras/plano_01_electroiman.png/.pdf y figuras/plano_02_conjunto.png/.pdf
"""
import os

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Circle, Polygon, Rectangle

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIG = os.path.join(BASE, "figuras")
os.makedirs(FIG, exist_ok=True)
plt.rcParams.update({"font.family": "Arial", "font.size": 7})

GR, FI = 0.7, 0.3          # grosor de línea gruesa / fina (mm según ISO 128, aprox.)
PT = 72 / 25.4             # mm -> puntos


def hoja(titulo, numero, escala):
    fig = plt.figure(figsize=(297 / 25.4, 210 / 25.4))
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set_xlim(0, 297)
    ax.set_ylim(0, 210)
    ax.axis("off")
    # margen y recuadro
    ax.add_patch(Rectangle((20, 10), 267, 190, fill=False, lw=GR * PT))
    # cajetín (180 x 36 mm, esquina inferior derecha)
    x0, y0 = 107, 10
    ax.add_patch(Rectangle((x0, y0), 180, 36, fill=False, lw=GR * PT))
    for y in (y0 + 9, y0 + 18, y0 + 27):
        ax.plot([x0, x0 + 180], [y, y], lw=FI * PT, color="k")
    for x in (x0 + 45, x0 + 110, x0 + 145):
        ax.plot([x, x], [y0, y0 + 27], lw=FI * PT, color="k")
    t = lambda x, y, s, **k: ax.text(x, y, s, va="center", **k)
    t(x0 + 90, y0 + 31.5, titulo, ha="center", fontsize=10, weight="bold")
    filas = [
        ("Proyecto:", "Separador electromagnético de microplásticos", "Plano N.°", numero),
        ("Curso:", "Fundamentos de electromagnetismo", "Escala", escala),
        ("Grupo:", "Grupo 7 – UTP", "Unidades", "mm"),
    ]
    for k, (a, b, c, d) in enumerate(filas):
        y = y0 + 22.5 - 9 * k
        t(x0 + 2, y, a, weight="bold")
        t(x0 + 47, y, b)
        t(x0 + 112, y, c, weight="bold")
        t(x0 + 147, y, d)
    ax.text(x0 + 178, y0 - 4, "Norma de referencia: ISO 128 / ISO 7200 · Tolerancia general ±0.5 mm",
            ha="right", fontsize=5.5, color="#444")
    return fig, ax


def cota_h(ax, x1, x2, y, texto, ext_desde=None):
    ax.annotate("", (x1, y), (x2, y), arrowprops=dict(arrowstyle="<|-|>", lw=FI * PT, color="k", mutation_scale=6, shrinkA=0, shrinkB=0))
    ax.text((x1 + x2) / 2, y + 1.2, texto, ha="center", va="bottom", fontsize=6.5)
    if ext_desde is not None:
        for x in (x1, x2):
            ax.plot([x, x], [ext_desde, y + (1.5 if y > ext_desde else -1.5)], lw=FI * PT, color="k")


def cota_v(ax, y1, y2, x, texto, ext_desde=None):
    ax.annotate("", (x, y1), (x, y2), arrowprops=dict(arrowstyle="<|-|>", lw=FI * PT, color="k", mutation_scale=6, shrinkA=0, shrinkB=0))
    ax.text(x - 1.2, (y1 + y2) / 2, texto, ha="right", va="center", rotation=90, fontsize=6.5)
    if ext_desde is not None:
        for y in (y1, y2):
            ax.plot([ext_desde, x + (1.5 if x > ext_desde else -1.5)], [y, y], lw=FI * PT, color="k")


def eje(ax, x1, y1, x2, y2):
    ax.plot([x1, x2], [y1, y2], lw=FI * PT, color="k", ls=(0, (12, 3, 2, 3)))


def seccion(ax, xy, w, h, hatch, fc="white"):
    ax.add_patch(Rectangle(xy, w, h, fc=fc, ec="k", lw=GR * PT, hatch=hatch))


def globo(ax, x, y, tx, ty, n):
    ax.plot([x, tx], [y, ty], lw=FI * PT, color="k")
    ax.plot(x, y, "o", ms=1.5, color="k")
    ax.add_patch(Circle((tx, ty), 3, fc="white", ec="k", lw=FI * PT))
    ax.text(tx, ty, str(n), ha="center", va="center", fontsize=6.5, weight="bold")


# =====================================================================
# PLANO 01 – Electroimán (corte A-A, escala 1:1)
# =====================================================================
def plano_01():
    plt.rcParams["hatch.linewidth"] = 0.4
    fig, ax = hoja("ELECTROIMÁN CON NÚCLEO DE HIERRO", "01 de 02", "1:1")
    cx, y0 = 75, 60            # eje y cara inferior del núcleo en la hoja
    # núcleo Ø30 x 110 (sobresale 10 mm arriba para la sujeción)
    seccion(ax, (cx - 15, y0), 30, 110, "////")
    # carrete PLA: tubo Ø30.4/Ø33 y bridas Ø55 x 3
    for s in (-1, 1):
        x_in = cx + s * 15.2
        ax.add_patch(Rectangle((min(x_in, x_in + s * 1.3), y0), 1.3, 100, fc="#d9d9d9", ec="k", lw=FI * PT))
        for yb in (y0 - 3, y0 + 100):
            ax.add_patch(Rectangle((min(cx + s * 16.5, cx + s * 27.5), yb), 11, 3, fc="#d9d9d9", ec="k", lw=FI * PT))
        # bobinado (sección rayada en cruz)
        ax.add_patch(Rectangle((min(cx + s * 16.5, cx + s * 23.5), y0), 7, 100, fc="white", ec="k", lw=GR * PT, hatch="xxxx"))
    eje(ax, cx, y0 - 12, cx, y0 + 118)
    # cotas
    cota_h(ax, cx - 15, cx + 15, y0 + 118, "Ø30", ext_desde=y0 + 110)
    cota_h(ax, cx - 23.5, cx + 23.5, y0 - 14, "Ø47 (bobinado)", ext_desde=y0)
    cota_h(ax, cx - 27.5, cx + 27.5, y0 - 22, "Ø55 (bridas)", ext_desde=y0 - 3)
    cota_v(ax, y0, y0 + 100, cx - 34, "100", ext_desde=cx - 27.5)
    cota_v(ax, y0, y0 + 110, cx - 42, "110", ext_desde=cx - 15)
    cota_h(ax, cx + 16.5, cx + 23.5, y0 + 50, "7")
    ax.text(cx, y0 - 30, "CORTE A-A", ha="center", fontsize=8, weight="bold")

    # vista inferior (planta desde abajo)
    vx, vy = 180, 140
    for r, kw in [(27.5, dict(fc="#d9d9d9")), (23.5, dict(fc="white", hatch="xxxx")), (16.5, dict(fc="#d9d9d9")), (15, dict(fc="white", hatch="////"))]:
        ax.add_patch(Circle((vx, vy), r, ec="k", lw=GR * PT, **kw))
    eje(ax, vx - 33, vy, vx + 33, vy)
    eje(ax, vx, vy - 33, vx, vy + 33)
    for xs in (vx - 31, vx + 31):   # traza del plano de corte A-A
        ax.plot([xs, xs], [vy - 6, vy + 6], lw=GR * PT, color="k")
        ax.text(xs, vy + 8, "A", ha="center", fontsize=8, weight="bold")
    ax.text(vx, vy - 36, "VISTA INFERIOR", ha="center", fontsize=8, weight="bold")

    # lista de piezas
    piezas = [
        ("1", "Núcleo", "Acero SAE 1020 (hierro dulce), Ø30 × 110", "1"),
        ("2", "Carrete", "PLA impreso 3D, tubo Ø30.4/Ø33, bridas Ø55 × 3", "1"),
        ("3", "Bobinado", "Alambre esmaltado AWG 20 (Ø0.81), 1000 vueltas, ~126 m", "1"),
    ]
    tx, ty = 135, 92
    ax.text(tx, ty + 6, "LISTA DE PIEZAS", fontsize=7.5, weight="bold")
    for k, (n, nom, desc, cant) in enumerate(piezas):
        y = ty - 5 * k
        ax.text(tx, y, n, weight="bold")
        ax.text(tx + 6, y, nom)
        ax.text(tx + 26, y, desc)
        ax.text(tx + 128, y, f"Cant. {cant}")
    globo(ax, cx + 5, y0 + 80, cx + 45, y0 + 118, 1)
    globo(ax, cx - 26, y0 + 101.5, cx - 50, y0 + 128, 2)
    globo(ax, cx + 20, y0 + 30, cx + 45, y0 + 20, 3)
    ax.text(tx, ty - 20, "Notas:\n· Cara inferior del núcleo rectificada y al ras de la brida.\n"
                         "· Bobinado en ~8 capas de ~123 vueltas; barnizar al terminar.\n"
                         "· Resistencia esperada: 4.2 Ω. Corriente nominal: 2 A (máx. 3 A).",
            va="top", fontsize=6.5, linespacing=1.5)
    for ext in ("png", "pdf"):
        fig.savefig(os.path.join(FIG, f"plano_01_electroiman.{ext}"), dpi=250)
    plt.close(fig)


# =====================================================================
# PLANO 02 – Conjunto del dispositivo (vista frontal en corte, escala 1:4)
# =====================================================================
def plano_02():
    fig, ax = hoja("CONJUNTO DEL SEPARADOR", "02 de 02", "1:4")
    s = 0.25                                  # escala 1:4
    ox, oy = 45, 75                           # origen (esquina inferior izquierda del canal)
    S = lambda x, y: (ox + x * s, oy + y * s)
    # base (placa 500 x 10)
    ax.add_patch(Rectangle(S(-40, -10), 500 * s, 10 * s, fc="#d9d9d9", ec="k", lw=GR * PT))
    # canal de acrílico 300 x 60 (espesor 4) con agua a 25 mm
    ax.add_patch(Rectangle(S(0, 0), 300 * s, 60 * s, fc="none", ec="k", lw=GR * PT))
    ax.add_patch(Rectangle(S(4, 4), 292 * s, 25 * s, fc="#cfe2f3", ec="none"))
    ax.plot(*zip(S(4, 29), S(296, 29)), lw=FI * PT, color="#1f4e79")
    # columna 20x20 y brazo
    ax.add_patch(Rectangle(S(-30, 0), 20 * s, 230 * s, fc="#bfbfbf", ec="k", lw=GR * PT))
    ax.add_patch(Rectangle(S(-30, 210), 210 * s, 20 * s, fc="#bfbfbf", ec="k", lw=GR * PT))
    # electroimán (cara inferior a nivel de la superficie del agua, z = 29)
    ex = 150
    ax.add_patch(Rectangle(S(ex - 27.5, 29), 55 * s, 106 * s, fc="white", ec="k", lw=GR * PT, hatch="xxx"))
    ax.add_patch(Rectangle(S(ex - 15, 29), 30 * s, 110 * s, fc="#a6a6a6", ec="k", lw=GR * PT))
    ax.add_patch(Rectangle(S(ex - 20, 139), 40 * s, 71 * s, fc="#bfbfbf", ec="k", lw=FI * PT))   # soporte
    eje(ax, *S(ex, 15), *S(ex, 225))
    # bandeja colectora
    ax.add_patch(Rectangle(S(330, 0), 120 * s, 30 * s, fc="none", ec="k", lw=GR * PT))
    # fuente DC (vista esquemática)
    ax.add_patch(Rectangle(S(330, 150), 110 * s, 60 * s, fc="#f2f2f2", ec="k", lw=GR * PT))
    ax.text(*S(385, 180), "Fuente DC\n0–30 V / 5 A", ha="center", va="center", fontsize=5.5)
    ax.plot(*zip(S(ex + 20, 200), S(330, 190)), lw=FI * PT, color="#c00000")
    # partículas
    for px, py in [(60, 12), (110, 20), (140, 8), (190, 16), (240, 22), (270, 10)]:
        ax.add_patch(Circle(S(px, py), 1.2, fc="#7030a0", ec="none"))
    # cotas
    cota_h(ax, *[S(x, 0)[0] for x in (0, 300)], S(0, -28)[1], "300", ext_desde=S(0, 0)[1])
    cota_v(ax, S(0, 0)[1], S(0, 60)[1], S(-48, 0)[0], "60")
    cota_v(ax, S(0, 4)[1], S(0, 29)[1], S(275, 0)[0], "25")
    ax.text(*S(282, 16), "agua", fontsize=5.5, va="center")
    cota_v(ax, S(0, 0)[1], S(0, 230)[1], S(-60, 0)[0] - 4, "230")
    cota_h(ax, *[S(x, 0)[0] for x in (330, 450)], S(0, -28)[1], "120", ext_desde=S(0, 0)[1])
    # globos
    globo(ax, *S(ex, 100), *S(ex + 75, 120), 1)
    globo(ax, *S(250, 45), *S(250, 95), 2)
    globo(ax, *S(-20, 120), *S(-80, 140), 3)
    globo(ax, *S(400, 15), *S(400, 60), 4)
    globo(ax, *S(240, 22), *S(270, 75), 5)
    ax.text(*S(150, -45), "VISTA FRONTAL (corte por el eje del electroimán)", ha="center", fontsize=8, weight="bold")

    piezas = [
        ("1", "Electroimán", "Ver plano 01", "1"),
        ("2", "Canal", "Acrílico 4 mm, 300 × 120 × 60 (int.)", "1"),
        ("3", "Soporte", "Perfil de aluminio 20×20, columna 230 y brazo 210", "1"),
        ("4", "Bandeja colectora", "Acrílico 4 mm, 120 × 120 × 30", "1"),
        ("5", "Partículas", "Microplástico + Fe3O4, Ø ≈ 2 mm", "—"),
    ]
    tx, ty = 175, 185
    ax.text(tx, ty + 6, "LISTA DE PIEZAS", fontsize=7.5, weight="bold")
    for k, (n, nom, desc, cant) in enumerate(piezas):
        y = ty - 5 * k
        ax.text(tx, y, n, weight="bold")
        ax.text(tx + 5, y, nom)
        ax.text(tx + 30, y, desc)
        ax.text(tx + 98, y, cant)
    ax.text(tx, ty - 32, "Funcionamiento:\n1. Con la bobina energizada (2 A) las partículas\n   suben hacia la cara del núcleo (alcance ≈ 33 mm).\n"
                         "2. El brazo se desplaza sobre la bandeja colectora.\n3. Al cortar la corriente las partículas caen y se recolectan.",
            va="top", fontsize=6.5, linespacing=1.5)
    for ext in ("png", "pdf"):
        fig.savefig(os.path.join(FIG, f"plano_02_conjunto.{ext}"), dpi=250)
    plt.close(fig)


if __name__ == "__main__":
    plano_01()
    plano_02()
    print("Planos generados en figuras/")
