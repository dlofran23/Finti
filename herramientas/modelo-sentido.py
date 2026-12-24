#!/usr/bin/env python3
"""Arma el modelo de sentido de Pregúntale (public/modelos/sentido-es-v1.json y .bin).

Parte de potion-multilingual-128M (MinishLab, licencia MIT), un modelo de vectores estáticos: Cada palabra tiene un
vector y el de una frase es el promedio. Aquí se queda solo con palabras en español (las más usadas según wordfreq y
todas las que aparecen en la app y en las baterías de Pregúntale), se reduce a menos dimensiones (PCA) y se guarda en
int8 con una escala por palabra, para que pese pocos megas en el teléfono.

Necesita red hacia huggingface.co (descarga el modelo) y:  pip install model2vec wordfreq scikit-learn numpy
Uso: python3 herramientas/modelo-sentido.py [--palabras 30000] [--dims 128]
"""
import argparse
import json
import pathlib
import re
import unicodedata

import numpy as np

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "public" / "modelos" / "sentido-es-v1"


def nrm(s):
    """Como nrm() de la app: minúsculas y sin tildes (la ñ se queda)."""
    s = s.lower().replace("ñ", "\0")
    s = "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")
    return s.replace("\0", "ñ")


def palabras_de_la_app():
    """Palabras que la app y sus pruebas usan, para que el modelo las conozca todas."""
    vistas = set()
    for carpeta, patron in (("fuente/logica", "*.js"), ("pruebas/navegador", "preguntale-frases*.js")):
        for f in (RAIZ / carpeta).glob(patron):
            for w in re.findall(r"[a-záéíóúüñ]{2,}", f.read_text(encoding="utf-8").lower()):
                vistas.add(nrm(w))
    return vistas


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--palabras", type=int, default=30000)
    ap.add_argument("--dims", type=int, default=128)
    a = ap.parse_args()

    from model2vec import StaticModel
    from sklearn.decomposition import PCA
    from wordfreq import top_n_list

    modelo = StaticModel.from_pretrained("minishlab/potion-multilingual-128M")
    frecuentes = [nrm(w) for w in top_n_list("es", a.palabras * 2) if re.fullmatch(r"[a-záéíóúüñ]{2,}", w)]
    lista, vistas = [], set()
    for w in frecuentes[: a.palabras] + sorted(palabras_de_la_app()):
        if w not in vistas:
            vistas.add(w)
            lista.append(w)
    # Se guardan sin tildes, como las compara la app
    vec = modelo.encode(lista)
    pca = PCA(n_components=a.dims, random_state=0).fit(vec)
    red = pca.transform(vec).astype(np.float32)
    esc = np.abs(red).max(axis=1) / 127.0
    esc[esc == 0] = 1.0
    q = np.clip(np.round(red / esc[:, None]), -127, 127).astype(np.int8)

    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    SALIDA.with_suffix(".json").write_text(json.dumps({"v": 1, "dims": a.dims, "origen": "minishlab/potion-multilingual-128M (MIT)", "palabras": lista}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    with open(SALIDA.with_suffix(".bin"), "wb") as f:
        f.write(esc.astype(np.float32).tobytes())
        f.write(q.tobytes())
    (SALIDA.parent / "LICENCIAS.txt").write_text(
        "sentido-es-v1 se deriva de potion-multilingual-128M de MinishLab (https://huggingface.co/minishlab/potion-multilingual-128M),\n"
        "con licencia MIT: Copyright (c) MinishLab. Se permite usarlo, copiarlo y modificarlo conservando este aviso.\n"
        "La lista de palabras sale en parte de wordfreq (Robyn Speer, https://github.com/rspeer/wordfreq), datos CC BY-SA 4.0.\n", encoding="utf-8")
    print(f"{len(lista)} palabras, {a.dims} dimensiones, varianza conservada {pca.explained_variance_ratio_.sum():.1%}")
    print(f"{SALIDA.with_suffix('.bin').stat().st_size / 1e6:.1f} MB + {SALIDA.with_suffix('.json').stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
