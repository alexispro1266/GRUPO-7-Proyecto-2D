"""
Cálculos del proyecto: dispositivo de flotación electromagnética para microplásticos.
Ejecutar:  python calculos.py
Todos los valores en SI. Los supuestos nuevos están marcados con [SUPUESTO].
"""
import math

MU0 = 4 * math.pi * 1e-7      # H/m
G = 9.81                      # m/s^2

# --- Parámetros del documento original ---
L = 0.10                      # longitud del solenoide (m)
N = 1000                      # espiras
r_p = 1e-3                    # radio de la partícula (m)
chi = 0.5                     # susceptibilidad efectiva del compuesto plástico + Fe3O4
z0 = 0.01                     # distancia partícula - extremo de la bobina (m)
corrientes = [1.0, 2.0, 3.0]

# --- Supuestos nuevos necesarios para cerrar el modelo ---
R = 0.02                      # [SUPUESTO] radio medio del bobinado (m)
rho_p = 1200.0                # [SUPUESTO] densidad del microplástico recubierto (kg/m^3)
rho_w = 998.0                 # densidad del agua a 20 °C (kg/m^3)
d_alambre = 0.812e-3          # [SUPUESTO] alambre AWG 20 (m)
rho_cu = 1.72e-8              # resistividad del cobre (ohm·m)

n = N / L
V = 4 / 3 * math.pi * r_p**3
chi_eff = 3 * chi / (3 + chi)  # corrección por desmagnetización de una esfera


def B_eje(z, I):
    """Campo en el eje de un solenoide finito, z medido desde su extremo hacia afuera."""
    return MU0 * n * I / 2 * ((z + L) / math.hypot(z + L, R) - z / math.hypot(z, R))


def dB_dz(z, I, h=1e-6):
    return (B_eje(z + h, I) - B_eje(z - h, I)) / (2 * h)


def F_mag(z, I, chi_usado=chi):
    """F = (chi V / 2 mu0) d(B^2)/dz = (chi V / mu0) B dB/dz  (magnitud, hacia la bobina)."""
    return abs(chi_usado * V / MU0 * B_eje(z, I) * dB_dz(z, I))


def sci(x):
    return f"{x:.3e}"


print("=" * 70)
print(f"n = {n:.0f} espiras/m   V = {sci(V)} m^3   chi_eff = {chi_eff:.3f}")

# 1) Revisión de las cuentas del documento original
print("\n--- 1) Fórmula del documento F = chi V/mu0 * B^2/z, con B = mu0 n I ---")
for I in corrientes:
    B = MU0 * n * I
    F_doc = chi * V / MU0 * B**2 / z0
    F_ok = F_doc / 2   # factor 1/2 correcto para un dipolo inducido
    print(f"I={I:.0f} A  B={B:.4f} T  F_doc={sci(F_doc)} N  F_con_1/2={sci(F_ok)} N")

B15 = MU0 * n * 2 * 0.2
F15 = chi * V / MU0 * B15**2 / 0.015
print(f"Ej.2 rehecho con los datos del doc: F(1.5 cm, 2 A) = {sci(F15)} N  (el doc dice 4.2e-6)")

# 2) Modelo mejorado: solenoide finito
print("\n--- 2) Solenoide finito (R = 2 cm), z = 1 cm del extremo ---")
P_neto = (rho_p - rho_w) * V * G
print(f"Peso aparente (peso - empuje) = {sci(P_neto)} N")
for I in corrientes:
    B = B_eje(z0, I)
    g = dB_dz(z0, I)
    F = F_mag(z0, I)
    F_eff = F_mag(z0, I, chi_eff)
    print(f"I={I:.0f} A  B={B*1e3:.2f} mT  dB/dz={g:.3f} T/m  d(B²)/dz={2*B*abs(g):.4f} T²/m  "
          f"F={sci(F)} N  F(chi_eff)={sci(F_eff)} N  F/P={F/P_neto:.2f}")

# 3) Fuerza vs distancia
print("\n--- 3) Fuerza vs distancia (I = 2 A) ---")
for z in [0.0025, 0.005, 0.0075, 0.01, 0.015, 0.02, 0.03]:
    print(f"z={z*100:.2f} cm  B={B_eje(z,2)*1e3:.2f} mT  F={sci(F_mag(z,2))} N  F/P={F_mag(z,2)/P_neto:.2f}")

# 4) Potencia y consumo
print("\n--- 4) Potencia eléctrica ---")
largo = N * 2 * math.pi * R
A = math.pi * (d_alambre / 2) ** 2
Rbob = rho_cu * largo / A
print(f"Longitud de alambre = {largo:.1f} m   Resistencia = {Rbob:.2f} ohm")
for I in corrientes:
    print(f"I={I:.0f} A  V={I*Rbob:.1f} V  P={I**2*Rbob:.1f} W  "
          f"Energía en 1 h = {I**2*Rbob/1000:.3f} kWh")

# 5) Distancia crítica: máxima z donde F_mag >= peso aparente
print("\n--- 5) Distancia crítica (F = P) ---")
for I in corrientes:
    if F_mag(1e-5, I) < P_neto:
        print(f"I={I:.0f} A  la fuerza nunca supera el peso aparente")
        continue
    a, b = 1e-5, 0.05
    for _ in range(60):
        m = (a + b) / 2
        a, b = (m, b) if F_mag(m, I) >= P_neto else (a, m)
    print(f"I={I:.0f} A  z_crit = {a*1000:.1f} mm")
