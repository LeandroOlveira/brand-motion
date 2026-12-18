#!/usr/bin/env python3
"""Recorta um desenho pronto em peças animáveis (sem IA, sem créditos).

Uso:   python3 -I rig.py rig.json <pasta_de_saida>
Pede:  pip install opencv-python-headless numpy

rig.json (coordenadas em pixels da imagem original):
{
  "image": "personagem.png",              // relativo ao rig.json
  "tolerance": 16,                         // quanto um pixel pode diferir do papel e ainda ser papel
  "parts": [
    {"name": "cabeca", "z": 2, "pivot": [x, y], "polygon": [[x, y], ...]},
    {"name": "antena", "z": 3, "parent": "cabeca", "pivot": [x, y], "polygon": [...]}
  ],
  "eyes":  {"part": "cabeca", "list": [[cx, cy, rx, ry], ...], "erase": [12, 8]},  // opcional; erase = sobra apagada
  "mouth": {"part": "cabeca", "at": [cx, cy], "width": 60}            // opcional
}

Saída: base.png (fundo sem as peças), <peça>.png, rig.out.json,
check.png (polígonos e pivôs) e check_base.png. Olhe os dois antes de animar.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np


def poly_mask(shape, pts):
    m = np.zeros(shape[:2], np.uint8)
    cv2.fillPoly(m, [np.array(pts, np.int32)], 255)
    return m


def remove_paper(img, mask, paper, tol):
    """Tira o papel ligado à borda do polígono; claros cercados por contorno ficam."""
    dist = np.linalg.norm(img.astype(np.float32) - paper, axis=2)
    outside = ((mask == 0) | (dist < tol)).astype(np.uint8)
    _, labels = cv2.connectedComponents(outside, connectivity=4)
    reach = np.unique(labels[mask == 0])
    reach = reach[reach != 0]
    return np.where(np.isin(labels, reach), 0, mask).astype(np.uint8)


def dilate(mask, px):
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (px * 2 + 1, px * 2 + 1))
    return cv2.dilate(mask, k)


def inpaint(img, mask):
    return cv2.inpaint(img, mask, 6, cv2.INPAINT_TELEA) if mask.any() else img.copy()


def bgr_hex(c):
    b, g, r = (int(v) for v in c)
    return f"#{r:02x}{g:02x}{b:02x}"


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    spec_path, out = Path(sys.argv[1]).resolve(), Path(sys.argv[2])
    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    img = cv2.imread(str(spec_path.parent / spec["image"]), cv2.IMREAD_COLOR)
    if img is None:
        sys.exit(f"imagem não encontrada: {spec['image']}")
    out.mkdir(parents=True, exist_ok=True)
    h, w = img.shape[:2]
    border = np.concatenate([img[:8].reshape(-1, 3), img[-8:].reshape(-1, 3),
                             img[:, :8].reshape(-1, 3), img[:, -8:].reshape(-1, 3)])
    paper = np.median(border, axis=0).astype(np.float32)
    tol = spec.get("tolerance", 16)

    parts = sorted(spec["parts"], key=lambda p: p.get("z", 0))
    names = [p["name"] for p in parts]
    for p in parts:
        if p.get("parent") and p["parent"] not in names:
            sys.exit(f"{p['name']}: pai desconhecido {p['parent']}")
    masks = {p["name"]: remove_paper(img, poly_mask(img.shape, p["polygon"]), paper, tol) for p in parts}

    # olhos e boca são apagados da peça e redesenhados pelo componente
    face = {}
    ink = None
    if eyes := spec.get("eyes"):
        m = face.setdefault(eyes["part"], np.zeros((h, w), np.uint8))
        samples = []
        pad_x, pad_y = eyes.get("erase", [12, 8])   # sobra para cobrir cílios
        for cx, cy, rx, ry in eyes["list"]:
            cv2.ellipse(m, (cx, cy), (rx + pad_x, ry + pad_y), 0, 0, 360, 255, -1)
            roi = img[cy - ry:cy + ry, cx - rx:cx + rx].reshape(-1, 3)
            lum = roi.sum(axis=1)
            samples.append(roi[lum <= np.percentile(lum, 30)])
        ink = np.median(np.concatenate(samples), axis=0)
    if mouth := spec.get("mouth"):
        m = face.setdefault(mouth["part"], np.zeros((h, w), np.uint8))
        cx, cy = mouth["at"]
        half = mouth["width"] // 2 + 10
        cv2.ellipse(m, (cx, cy), (half, int(mouth["width"] * 0.3) + 6), 0, 0, 360, 255, -1)

    union = np.zeros((h, w), np.uint8)
    out_parts = []
    for i, p in enumerate(parts):
        name = p["name"]
        above = np.zeros((h, w), np.uint8)
        for q in parts[i + 1:]:
            above |= masks[q["name"]]
        hide = (dilate(above, 3) & masks[name]) | face.get(name, np.zeros((h, w), np.uint8))
        layer = inpaint(img, hide)
        alpha = cv2.GaussianBlur(masks[name], (0, 0), 0.8)
        cv2.imwrite(str(out / f"{name}.png"), np.dstack([layer, alpha]))
        union |= masks[name]
        out_parts.append({"name": name, "parent": p.get("parent"), "pivot": p["pivot"], "z": p.get("z", 0)})

    base = inpaint(img, dilate(union, 5))
    cv2.imwrite(str(out / "base.png"), base)
    cv2.imwrite(str(out / "check_base.png"), base)

    check = img.copy()
    for p in parts:
        cv2.polylines(check, [np.array(p["polygon"], np.int32)], True, (255, 0, 255), 2)
        cv2.circle(check, tuple(p["pivot"]), 7, (0, 160, 0), -1)
        cv2.putText(check, p["name"], tuple(p["polygon"][0]), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (180, 0, 180), 2)
    cv2.imwrite(str(out / "check.png"), check)

    data = {"width": w, "height": h, "paper": bgr_hex(paper),
            "ink": bgr_hex(ink) if ink is not None else "#2a1f1c",
            "parts": out_parts, "eyes": spec.get("eyes"), "mouth": spec.get("mouth")}
    (out / "rig.out.json").write_text(json.dumps(data, indent=1), encoding="utf-8")
    print(f"ok: {len(out_parts)} peças em {out}; papel {data['paper']}, tinta {data['ink']}")


if __name__ == "__main__":
    main()
