"""Sistema de diseño de Finti: tamaños de letra y radios con los tokens de fuente/estilos/00-tokens.css.

Uso:
  python3 herramientas/diseno.py             muestra qué cambiaría (no toca nada)
  python3 herramientas/diseno.py --aplicar   pasa a tokens los font-size y border-radius en px
  python3 herramientas/diseno.py --revisar   falla si quedó algún valor suelto (lo corre npm test)

Solo toca declaraciones con un solo valor en px ("font-size: 13px", "border-radius: 14px"). Quedan como están los
tamaños de menos de 10 px (letras dentro de íconos pequeños), los rem, em, pt (impresión), clamp() y los radios
compuestos ("26px 26px 0 0") o en porcentaje.
"""
import pathlib, re, sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ESTILOS = RAIZ / "fuente" / "estilos"
TOKENS = ESTILOS / "00-tokens.css"

# Escala de letra: el valor más cercano; en empate, el más grande
LETRA = [(10, "--t-3xs"), (11, "--t-2xs"), (12, "--t-xs"), (13, "--t-sm"), (14, "--t-md"), (15, "--t-base"), (16, "--t-lg"),
         (18, "--t-xl"), (20, "--t-2xl"), (24, "--t-3xl"), (28, "--t-4xl"), (36, "--t-5xl"), (40, "--t-6xl")]
# Radios: escala de 4 en 4 desde 6 (6, 10, 14, 18, 22), que es la que más usaba la app, más 28 y 32 para hojas e
# islas flotantes; en empate, el más redondo
RADIO = [(4, "--r-2xs"), (6, "--r-xs"), (10, "--r-sm"), (14, "--r-md"), (18, "--r-lg"), (22, "--r-xl"), (28, "--r-2xl"), (32, "--r-3xl")]

RE_LETRA = re.compile(r"(font-size:\s*)(\d+(?:\.\d+)?)px(?=\s*(?:!important\s*)?[;}])")
RE_RADIO = re.compile(r"(border-radius:\s*)(\d+(?:\.\d+)?)px(?=\s*(?:!important\s*)?[;}])")


def cercano(v, escala):
    return min(escala, key=lambda x: (abs(x[0] - v), -x[0]))


def letra(m):
    v = float(m.group(2))
    if v < 10:
        return m.group(0)
    return m.group(1) + "var(" + cercano(v, LETRA)[1] + ")"


def radio(m):
    v = float(m.group(2))
    if v >= 99:
        return m.group(1) + "var(--r-full)"
    if v < 1:
        return m.group(0)
    return m.group(1) + "var(" + cercano(v, RADIO)[1] + ")"


def archivos():
    return sorted(p for p in ESTILOS.glob("*.css") if p != TOKENS)


def main():
    aplicar, revisar = "--aplicar" in sys.argv, "--revisar" in sys.argv
    total, sueltos = 0, []
    for p in archivos():
        t = p.read_text(encoding="utf8")
        n = RE_RADIO.sub(radio, RE_LETRA.sub(letra, t))
        # Los que quedan con px son los que se dejan a propósito (menos de 10 px, radio 0)
        cambios = len(RE_LETRA.findall(t)) + len(RE_RADIO.findall(t)) - len(RE_LETRA.findall(n)) - len(RE_RADIO.findall(n))
        if cambios:
            total += cambios
            if aplicar:
                p.write_text(n, encoding="utf8", newline="")
            else:
                sueltos.append((p.name, cambios))
    if revisar:
        if sueltos:
            for nombre, c in sueltos:
                print(f"{nombre}: {c} valores sin token")
            print("Corre: python3 herramientas/diseno.py --aplicar (o usa var(--t-…) y var(--r-…) de 00-tokens.css)")
            sys.exit(1)
        print("diseño: tamaños de letra y radios con tokens")
        return
    print(("aplicados " if aplicar else "se cambiarían ") + str(total) + " valores")
    for nombre, c in sueltos:
        print(" ", nombre, c)


if __name__ == "__main__":
    main()
