#!/usr/bin/env python3
"""Pone mayúscula en la primera letra que sigue a dos puntos en los textos que ve la persona (decisión del dueño del
29 de noviembre de 2026: "toda frase que termine en dos puntos: empezar con mayúsculas").

Edita las fuentes (fuente/, legal/, netlify/, correo-worker/, android/, public/panel.html y public/historia/), nunca
public/index.html ni public/app.js: después hay que construir. Usa la misma idea de "texto visible" que
herramientas/ortografia.py, así que no toca código ("a ? b : c", "color: red").

Uso:  python3 herramientas/mayuscula-dos-puntos.py           (muestra lo que cambiaría)
      python3 herramientas/mayuscula-dos-puntos.py --aplicar
"""
import pathlib
import re
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "herramientas"))
import importlib.util
_spec = importlib.util.spec_from_file_location("ortografia", RAIZ / "herramientas" / "ortografia.py")
ort = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(ort)

ARCHIVOS = (
    sorted((RAIZ / "fuente" / "logica").glob("*.js")) + sorted((RAIZ / "fuente" / "pantallas").glob("*.html")) + [RAIZ / "fuente" / "plantilla.html"]
    + [RAIZ / "public" / "panel.html", RAIZ / "public" / "historia" / "historia.js", RAIZ / "public" / "historia" / "tarjetas3d.js"]
    + sorted((RAIZ / "legal").glob("*.html")) + sorted((RAIZ / "netlify").rglob("*.mjs")) + sorted((RAIZ / "correo-worker" / "src").rglob("*.js"))
    + sorted((RAIZ / "android").rglob("*.java")) + sorted((RAIZ / "android").rglob("strings.xml"))
)
ARCHIVOS = [a for a in ARCHIVOS if a.exists() and "/test/" not in str(a) and "node_modules" not in str(a)]
# Palabras que empiezan en minúscula por su marca
SE_QUEDAN = {"iPhone", "iOS", "iPad", "macOS", "eBay"}
TRAS = re.compile(r"((?:^|[A-Za-záéíóúñÁÉÍÓÚÑ0-9%)\"”»>])(?::\s+)(?:[¿¡\"“(]\s*)?)([a-záéíóúñ][\wáéíóúñ]*)")


def arreglar(t):
    def f(m):
        w = m.group(2)
        if w in SE_QUEDAN or re.search(r"https?:$|\bwww\.", t[:m.start(2)]):
            return m.group(0)
        return m.group(1) + w[0].upper() + w[1:]
    return TRAS.sub(f, t)


def tramos(linea, legal):
    """Pedazos de texto visible de la línea, con su posición."""
    vistos = []
    for rx in ort.LITERALES:
        for m in rx.finditer(linea):
            t = m.group(1)
            if (ort.ES_TEXTO.search(t) or re.match(r"[:.] [A-ZÁÉÍÓÚÑa-záéíóúñ]{2,}", t)) and not ort.CODIGO.search(t):
                vistos.append((m.start(1), m.end(1)))
    if legal and not vistos:
        for m in re.finditer(r"(?:^|>)([^<>]+)(?=<|$)", linea):
            vistos.append((m.start(1), m.end(1)))
    # Sin tramos que se crucen
    vistos.sort(); limpios = []
    for a, b in vistos:
        if not limpios or a >= limpios[-1][1]:
            limpios.append((a, b))
    return limpios


def main():
    aplicar = "--aplicar" in sys.argv
    total = 0
    for ruta in ARCHIVOS:
        legal = "/legal/" in str(ruta)
        lineas = ruta.read_text(encoding="utf-8").split("\n")
        en_estilo, cambio = False, False
        for i, linea in enumerate(lineas):
            if "<style" in linea: en_estilo = True
            if "</style>" in linea: en_estilo = False; continue
            if en_estilo or linea.lstrip().startswith(("//", "*", "/*", "#", "<!--")):
                continue
            nueva = linea
            for a, b in reversed(tramos(linea, legal)):
                t = nueva[a:b]; t2 = arreglar(t)
                if t2 != t:
                    nueva = nueva[:a] + t2 + nueva[b:]
            if nueva != linea:
                total += 1; cambio = True
                if not aplicar:
                    print(f"{ruta.relative_to(RAIZ)}:{i + 1}\n  - {linea.strip()[:150]}\n  + {nueva.strip()[:150]}")
                lineas[i] = nueva
        if aplicar and cambio:
            ruta.write_text("\n".join(lineas), encoding="utf-8")
    print(f"\n{total} líneas {'cambiadas' if aplicar else 'por cambiar'}.")


if __name__ == "__main__":
    main()
