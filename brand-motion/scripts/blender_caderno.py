#!/usr/bin/env python3
"""Cena "desenho no caderno" em Blender: a página vira, o personagem sobe como
pop-up, atua com as peças do rig.py e o texto se escreve no papel.

Uso:   python blender_caderno.py cena.json <saida> [--stills 0.2,2.0,5.5] [--res 1080x1920]
       python blender_caderno.py cena.json <saida> --montar     (só junta quadros e sons)
Pede:  Python da versão que o bpy exigir, ffmpeg e
       pip install bpy pillow opencv-python-headless numpy

cena.json (caminhos relativos a ele; exemplo completo em references/blender.md):
  image   desenho original (o mesmo usado no rig.py), em papel claro e liso
  rig     pasta com a saída do rig.py
  font    fonte de letra à mão (.ttf ou .woff) usada na capa, na legenda e no título
  capa, legenda          textos
  duration, fps          segundos e desenhos por segundo (12 = animado em 2)
  turn [ini, fim]        virada da página
  popup [ini, fim]       personagem se levanta
  poses  {peça: [{at, rot, x, y}]}   rot em graus (positivo = horário), x/y em pixels do desenho
  jitter [{part, de, ate, rot, y}]   tremido de digitar
  face   [{at, lx, ly, smile, blink, happy}]
  bubble {at, pos [x, y]}            balão com check, em pixels do desenho
  write  [ini, fim]                  legenda sendo escrita
  sons   [{arquivo, em, volume}]     ou {arquivo, de, ate, cada, volume} para repetir

Saída: <saida>/quadros/q0000.png ... (um por desenho) e <saida>/video.mp4.
Quadros já feitos são reaproveitados se cena.json e resolução não mudaram.
"""
import hashlib
import json
import math
import random
import subprocess
import sys
from pathlib import Path

import bpy
import cv2
import numpy as np
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

PAGE_W, PAGE_H = 4.0, 6.8          # página, em unidades do Blender
CHAR_W = 3.4                       # largura do desenho inteiro dentro da página
HINGE_Y = -1.7                     # onde o personagem se apoia
STAND = math.radians(56)           # quanto ele se levanta do papel


def ease(p):
    p = min(1.0, max(0.0, p))
    return p * p * (3 - 2 * p)


def over(p):
    """Chegada com passada do ponto (pop-up de papel)."""
    p = min(1.0, max(0.0, p))
    c = 2.2
    return 1 + (c + 1) * (p - 1) ** 3 + c * (p - 1) ** 2


def keyed(keys, channel, t, default=0.0):
    if not keys:
        return default
    pts = [(k["at"], k.get(channel, default)) for k in keys]
    if t <= pts[0][0]:
        return pts[0][1]
    for (t0, v0), (t1, v1) in zip(pts, pts[1:]):
        if t <= t1:
            return v0 + (v1 - v0) * ease((t - t0) / max(1e-6, t1 - t0))
    return pts[-1][1]


# ---------------------------------------------------------------- texturas
def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def save(arr, path):
    Image.fromarray(arr).save(path)
    return path


def grain(h, w, base, amount, seed):
    rng = np.random.default_rng(seed)
    fine = rng.normal(0, amount, (h, w)).astype(np.float32)
    soft = cv2.resize(rng.normal(0, amount, (h // 40 + 1, w // 40 + 1)).astype(np.float32), (w, h))
    return np.clip(np.array(base, np.float32) + (fine + soft)[..., None], 0, 255).astype(np.uint8)


def ruled_page(path, seed=1):
    w, h = 1000, 1550
    img = grain(h, w, rgb("#f7f1e1"), 2.2, seed)
    for y in range(170, h - 40, 74):
        cv2.line(img, (0, y), (w, y), (184, 202, 214), 2, cv2.LINE_AA)
    cv2.line(img, (118, 0), (118, h), (222, 142, 136), 3, cv2.LINE_AA)
    return save(img, path)


def cover_page(path, text, font):
    w, h = 1000, 1550
    img = Image.fromarray(grain(h, w, rgb("#efe6cf"), 3.0, 7))
    d = ImageDraw.Draw(img)
    f = ImageFont.truetype(font, 210)
    tw = d.textlength(text, font=f)
    d.text(((w - tw) / 2, 520), text, font=f, fill=rgb("#2f2a24"))
    pts = [(w / 2 - 270 + i, 790 + 10 * math.sin(i / 60)) for i in range(0, 540, 6)]
    d.line(pts, fill=rgb("#3f9d78"), width=14, joint="curve")
    img.save(path)
    return path


def wood(path):
    w, h = 1400, 2000
    rng = np.random.default_rng(3)
    streak = cv2.resize(rng.normal(0, 1, (h // 160 + 2, w // 6)).astype(np.float32), (w, h))
    fine = cv2.resize(rng.normal(0, 1, (h // 20, w // 2)).astype(np.float32), (w, h))
    img = np.array(rgb("#b98a5c"), np.float32) + (streak * 11 + fine * 4)[..., None]
    for x in range(0, w, 350):
        img[:, x:x + 3] *= 0.8
    return save(np.clip(img, 0, 255).astype(np.uint8), path)


def silhouette(bgr, tol=15):
    """Recorte do personagem inteiro: sai o papel e a sombra desenhada ligada à borda."""
    border = np.concatenate([bgr[:8].reshape(-1, 3), bgr[-8:].reshape(-1, 3)])
    paper = np.median(border, axis=0).astype(np.float32)
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    near = np.linalg.norm(bgr.astype(np.float32) - paper, axis=2) < tol
    shade = (hsv[..., 1] < 45) & (hsv[..., 2] > 168)
    n, labels = cv2.connectedComponents((near | shade).astype(np.uint8), connectivity=4)
    edge = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
    solid = (~np.isin(labels, edge[edge != 0])).astype(np.uint8) * 255
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    solid = cv2.morphologyEx(solid, cv2.MORPH_OPEN, k)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(solid)
    keep = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    return np.where(labels == keep, 255, 0).astype(np.uint8)


def draw_face(layer, rig, off, state):
    """Olhos e boca por cima da peça da cabeça (mesmo desenho do Puppet.tsx)."""
    lx, ly, smile, blink, happy = state
    ox, oy = off
    s = 4
    h, w = layer.shape[:2]
    big = np.zeros((h * s, w * s, 4), np.uint8)
    ink = (*rgb(rig["ink"]), 255)

    def P(x, y):
        return (int((x - ox) * s), int((y - oy) * s))

    def quad(p0, c, p1, n=24):
        t = np.linspace(0, 1, n)[:, None]
        pts = (1 - t) ** 2 * p0 + 2 * (1 - t) * t * c + t ** 2 * p1
        return np.array([P(*p) for p in pts], np.int32)

    def stroke(pts):
        cv2.polylines(big, [pts], False, ink, 7 * s, cv2.LINE_AA)

    for cx, cy, rx, ry in rig["eyes"]["list"]:
        x, y = cx + lx, cy + ly
        if happy:
            stroke(quad(np.array([x - rx, y + 4]), np.array([x, y - ry]), np.array([x + rx, y + 4])))
        elif blink > 0.75:
            stroke(quad(np.array([x - rx, y + 2]), np.array([x, y + 10]), np.array([x + rx, y + 2])))
        else:
            cv2.ellipse(big, P(x, y), (int(rx * s), int(ry * (1 - blink * 0.7) * s)), 0, 0, 360, ink, -1, cv2.LINE_AA)
            cv2.circle(big, P(x + rx * 0.3, y - ry * 0.35 * (1 - blink)), int(rx * 0.3 * s), (255, 255, 255, 255), -1, cv2.LINE_AA)
    if mouth := rig.get("mouth"):
        cx, cy = mouth["at"]
        mw = mouth["width"] * (1 + 0.25 * smile)
        d = mouth["width"] * (0.2 + 0.2 * smile)
        x, y = cx + lx * 0.6, cy + ly * 0.6
        a, b = np.array([x - mw / 2, y - 4]), np.array([x + mw / 2, y - 4])
        top = quad(a, np.array([x, y + d]), b)
        if happy:
            shape = np.concatenate([top, quad(b, np.array([x, y + d * 2.6]), a)])
            cv2.fillPoly(big, [shape], ink, cv2.LINE_AA)
        stroke(top)
    face = cv2.resize(big, (w, h), interpolation=cv2.INTER_AREA)
    a = face[..., 3:4] / 255.0
    out = layer.copy()
    out[..., :3] = (face[..., :3] * a + layer[..., :3] * (1 - a)).astype(np.uint8)
    return out


def bubble_tex(path, p):
    """Balão recortado; o check se desenha conforme p vai de 0 a 1."""
    s = 2
    w, h = 360, 320
    img = Image.new("RGBA", (w * s, h * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    def S(pts):
        return [(x * s, y * s) for x, y in pts]

    body = S([(52, 40), (190, 20), (318, 50), (342, 150), (312, 240), (200, 258),
              (96, 306), (112, 250), (46, 230), (22, 140)])
    d.polygon(body, fill=(255, 253, 246, 255))
    d.line(body + body[:2], fill=(47, 42, 36, 255), width=8 * s, joint="curve")
    mark = [(104, 146), (136, 170), (162, 200), (198, 134), (262, 92)]
    if p > 0:
        seg = [math.dist(a, b) for a, b in zip(mark, mark[1:])]
        left, pts = p * sum(seg), [mark[0]]
        for (a, b), n in zip(zip(mark, mark[1:]), seg):
            f = min(1.0, left / n)
            pts.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f))
            left -= n
            if left <= 0:
                break
        d.line(S(pts), fill=(63, 157, 120, 255), width=22 * s, joint="curve")
    img.resize((w, h), Image.LANCZOS).save(path)
    return path


def caption_tex(path, text, font, p):
    w, h = 900, 240
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    f = ImageFont.truetype(font, 140)
    tw = d.textlength(text, font=f)
    d.text(((w - tw) / 2, 20), text, font=f, fill=(47, 42, 36, 255))
    a = np.array(img)
    cut = int((w - tw) / 2 + tw * p) if p < 1 else w
    a[:, max(0, cut):, 3] = 0
    return save(a, path)


# ---------------------------------------------------------------- Blender
_images = {}


def image(path):
    key = str(path)
    if key not in _images:
        _images[key] = bpy.data.images.load(key)
    return _images[key]


def paper_material(name, path=None, color=None, back=None):
    """Material fosco, com transparência da textura. `back` = textura do verso."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    diff = nt.nodes.new("ShaderNodeBsdfDiffuse")
    if path is None:
        c = [(v / 255) ** 2.2 for v in rgb(color)]
        diff.inputs["Color"].default_value = (*c, 1)
        nt.links.new(diff.outputs[0], out.inputs[0])
        return m, None
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = image(path)
    tex.extension = "CLIP"
    col = tex.outputs["Color"]
    if back is not None:
        tex2 = nt.nodes.new("ShaderNodeTexImage")
        tex2.image = image(back)
        geo = nt.nodes.new("ShaderNodeNewGeometry")
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        nt.links.new(geo.outputs["Backfacing"], mix.inputs["Factor"])
        nt.links.new(col, mix.inputs["A"])
        nt.links.new(tex2.outputs["Color"], mix.inputs["B"])
        col = mix.outputs["Result"]
    nt.links.new(col, diff.inputs["Color"])
    clear = nt.nodes.new("ShaderNodeBsdfTransparent")
    blend = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(tex.outputs["Alpha"], blend.inputs[0])
    nt.links.new(clear.outputs[0], blend.inputs[1])
    nt.links.new(diff.outputs[0], blend.inputs[2])
    nt.links.new(blend.outputs[0], out.inputs[0])
    return m, tex


def mesh_object(name, verts, faces, uvs, material, parent=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    if uvs:
        layer = me.uv_layers.new()
        for poly in me.polygons:
            for li in poly.loop_indices:
                layer.data[li].uv = uvs[me.loops[li].vertex_index]
    me.materials.append(material)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.parent = parent
    return ob


def card(name, x0, y0, x1, y1, z, material, parent=None):
    verts = [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]
    return mesh_object(name, verts, [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)], material, parent)


def empty(name, loc, parent=None):
    e = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(e)
    e.location = loc
    e.parent = parent
    return e


def box(name, cx, cy, cz, sx, sy, sz, material):
    v = [(cx + dx * sx / 2, cy + dy * sy / 2, cz + dz * sz / 2)
         for dz in (-1, 1) for dy in (-1, 1) for dx in (-1, 1)]
    f = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (1, 3, 7, 5), (0, 4, 6, 2)]
    return mesh_object(name, v, f, None, material)


class TurningPage:
    """Página presa na espiral (borda esquerda) que dobra enquanto vira."""
    N = 40

    def __init__(self, material):
        n = self.N
        verts = [(0, 0, 0)] * ((n + 1) * 2)
        uvs = [(i / n, j) for j in (0, 1) for i in range(n + 1)]
        faces = [(i, i + 1, i + n + 2, i + n + 1) for i in range(n)]
        self.ob = mesh_object("virando", verts, faces, uvs, material)
        for poly in self.ob.data.polygons:
            poly.use_smooth = True
        self.set(0)

    def set(self, p):
        n = self.N
        x, z, line = -PAGE_W / 2, 0.012, []
        ds = PAGE_W / n
        for i in range(n + 1):
            line.append((x, z))
            u = (i + 0.5) / n
            theta = math.pi * p - math.sin(math.pi * p) * 0.95 * u
            x += math.cos(theta) * ds
            z += math.sin(theta) * ds
        for j, y in enumerate((-PAGE_H / 2, PAGE_H / 2)):
            for i, (x, z) in enumerate(line):
                self.ob.data.vertices[j * (n + 1) + i].co = (x, y, max(0.012 - 0.1 * ease((p - 0.8) / 0.2), z))
        self.ob.data.update()


def build(spec, root, out):
    tex = out / "tex"
    tex.mkdir(parents=True, exist_ok=True)
    font = str((root / spec["font"]).resolve())
    rig_dir = (root / spec["rig"]).resolve()
    rig = json.loads((rig_dir / "rig.out.json").read_text(encoding="utf-8"))
    W, H = rig["width"], rig["height"]
    k = CHAR_W / W

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene

    # mesa, caderno e espiral
    desk, _ = paper_material("mesa", wood(tex / "mesa.png"))
    card("mesa", -7, -10, 7, 10, -0.34, desk)
    green, _ = paper_material("capa_dura", color="#4f7d6a")
    stack, _ = paper_material("miolo", color="#e6ddc6")
    wire, _ = paper_material("arame", color="#55585e")
    box("capa_dura", 0, 0, -0.27, PAGE_W + 0.26, PAGE_H + 0.22, 0.1, green)
    box("miolo", 0.02, 0, -0.12, PAGE_W, PAGE_H, 0.2, stack)
    ruled = ruled_page(tex / "pauta.png")
    page, _ = paper_material("pagina", ruled)
    card("pagina", -PAGE_W / 2, -PAGE_H / 2, PAGE_W / 2, PAGE_H / 2, 0.0, page)
    for i in range(17):
        y = -PAGE_H / 2 + 0.2 + i * (PAGE_H - 0.4) / 16
        bpy.ops.mesh.primitive_torus_add(major_radius=0.16, minor_radius=0.022,
                                         location=(-PAGE_W / 2 - 0.02, y, -0.03),
                                         rotation=(math.pi / 2, 0, 0))
        bpy.context.object.data.materials.append(wire)

    # lápis
    body, _ = paper_material("lapis", color="#e0a93a")
    wood_tip, _ = paper_material("ponta", color="#dcb48a")
    lead, _ = paper_material("grafite", color="#3a3a3e")
    pencil = empty("lapis", (1.0, -PAGE_H / 2 - 0.5, -0.22))
    pencil.rotation_euler = (0, 0, math.radians(12))

    def cone(r1, r2, depth, x, mat):
        bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=r1, radius2=r2, depth=depth,
                                        location=(x, 0, 0), rotation=(0, math.pi / 2, 0))
        o = bpy.context.object
        o.parent = pencil
        o.data.materials.append(mat)

    cone(0.11, 0.11, 2.2, 0, body)
    cone(0.11, 0.03, 0.34, 1.27, wood_tip)
    cone(0.03, 0.0, 0.1, 1.49, lead)

    page_turn = TurningPage(paper_material("virando", cover_page(tex / "capa.png", spec["capa"], font),
                                           back=ruled_page(tex / "verso.png", 5))[0])

    # personagem: tudo em coordenadas do desenho, com a dobradiça na base
    original = cv2.imread(str((root / spec["image"]).resolve()), cv2.IMREAD_COLOR)
    if original is None:
        sys.exit(f"imagem não encontrada: {spec['image']}")
    if original.shape[:2] != (H, W):
        sys.exit("image precisa ter o mesmo tamanho usado no rig.py")
    solid = silhouette(original)
    bottom = int(np.where(solid.any(axis=1))[0].max())
    hinge = empty("dobradica", (0.05, HINGE_Y, 0.02))

    def local(px, py):
        return ((px - W / 2) * k, (bottom - py) * k)

    def layer_card(name, rgba, z, parent, pivot_px):
        ys, xs = np.where(rgba[..., 3] > 4)
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        crop = rgba[y0:y1, x0:x1]
        path = save(crop, tex / f"{name}.png")
        mat, node = paper_material(name, path)
        px, py = local(*pivot_px)
        a, b = local(x0, y1), local(x1, y0)
        card(name, a[0] - px, a[1] - py, b[0] - px, b[1] - py, z, mat, parent)
        return crop, (int(x0), int(y0)), node

    # peça pendurada em outra (antena) balança livre: sai do cartão e do fundo
    for p in rig["parts"]:
        if p.get("parent"):
            alpha = cv2.imread(str(rig_dir / f"{p['name']}.png"), cv2.IMREAD_UNCHANGED)[..., 3]
            solid[cv2.dilate(alpha, np.ones((5, 5), np.uint8)) > 40] = 0

    # cartão branco recortado atrás de tudo (borda de adesivo)
    grow = cv2.dilate(solid, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (27, 27)))
    white = np.dstack([np.full((H, W, 3), 252, np.uint8), grow])
    layer_card("cartao", white, 0.0, hinge, (W / 2, bottom))

    def rgba_of(path):
        im = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
        return cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA if im.shape[2] == 4 else cv2.COLOR_BGR2RGBA)

    base = rgba_of(rig_dir / "base.png")
    base[..., 3] = solid
    layer_card("base", base, 0.014, hinge, (W / 2, bottom))

    parts = {p["name"]: p for p in rig["parts"]}
    nodes, face = {}, None
    for p in sorted(rig["parts"], key=lambda p: (p.get("parent") is not None, p["z"])):
        parent = nodes.get(p.get("parent"))
        px, py = local(*p["pivot"])
        if parent:
            qx, qy = local(*parts[p["parent"]]["pivot"])
            node = empty(p["name"], (px - qx, py - qy, 0), parent)
            depth = 0.012
        else:
            node = empty(p["name"], (px, py, 0.014 + 0.016 * p["z"]), hinge)
            depth = 0.0
        node["home"] = list(node.location)
        nodes[p["name"]] = node
        rgba = rgba_of(rig_dir / f"{p['name']}.png")
        crop, off, tnode = layer_card(p["name"] + "_peca", rgba, depth, node, p["pivot"])
        if rig.get("eyes") and rig["eyes"]["part"] == p["name"]:
            face = (crop, off, tnode)

    # balão e legenda
    bubble = empty("balao", (0, 0, 0), hinge)
    bx, by = local(*spec["bubble"]["pos"])
    bubble.location = (bx, by, 0.42)
    bmat, bnode = paper_material("balao", bubble_tex(tex / "balao_00.png", 0))
    card("balao", -0.12, -0.04, 0.92, 0.88, 0, bmat, bubble)
    cmat, cnode = paper_material("legenda", caption_tex(tex / "leg_00.png", spec["legenda"], font, 0))
    card("legenda", -1.55, -3.3, 1.75, -2.42, 0.006, cmat)

    # câmera e luz (sol + céu somam 1.0 no papel, para as cores não mudarem)
    cam = bpy.data.cameras.new("cam")
    cam.lens = 70
    co = bpy.data.objects.new("cam", cam)
    scene.collection.objects.link(co)
    scene.camera = co
    sun = bpy.data.lights.new("sol", "SUN")
    sun.energy = 1.77
    sun.angle = math.radians(5)
    sun.color = (1.0, 0.95, 0.86)
    so = bpy.data.objects.new("sol", sun)
    scene.collection.objects.link(so)
    so.rotation_euler = Vector((0.40, 0.45, -0.80)).to_track_quat("-Z", "Y").to_euler()
    world = bpy.data.worlds.new("ceu")
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.52, 0.55, 0.62, 1)
    bg.inputs["Strength"].default_value = 1.0
    scene.world = world

    scene.render.engine = "CYCLES"
    c = scene.cycles
    c.samples = int(spec.get("samples", 10))
    c.use_denoising = False
    c.max_bounces = 2
    c.transparent_max_bounces = 24
    scene.render.use_persistent_data = True
    scene.view_settings.view_transform = "Standard"

    return dict(rig=rig, font=font, tex=tex, page=page_turn, hinge=hinge, nodes=nodes, face=face,
                bubble=bubble, bnode=bnode, cnode=cnode, cam=co, k=k, faces={})


def pose(s, spec, i, fps):
    t = i / fps
    scene = bpy.context.scene
    k = s["k"]

    t0, t1 = spec["turn"]
    p = ease((t - t0) / (t1 - t0))
    s["page"].set(p)
    s["page"].ob.hide_render = p >= 0.999

    u0, u1 = spec["popup"]
    up = over((t - u0) / (u1 - u0)) if t > u0 else 0.0
    s["hinge"].rotation_euler = (STAND * up, 0, 0)
    for o in [s["hinge"], *s["hinge"].children_recursive]:
        o.hide_render = t <= u0

    for name, node in s["nodes"].items():
        keys = spec.get("poses", {}).get(name, [])
        rot = keyed(keys, "rot", t)
        x, y = keyed(keys, "x", t), keyed(keys, "y", t)
        for j in spec.get("jitter", []):
            if j["part"] == name and j["de"] <= t < j["ate"]:
                rnd = random.Random(f"{name}-{i}")
                side = 1 if (i + (0 if name.endswith("frente") else 1)) % 2 else -1
                rot += side * j.get("rot", 1.5) + rnd.uniform(-0.6, 0.6)
                y += side * j.get("y", 2)
        home = node["home"]
        node.location = (home[0] + x * k, home[1] - y * k, home[2])
        node.rotation_euler = (0, 0, -math.radians(rot))

    if s["face"]:
        crop, off, tnode = s["face"]
        keys = spec.get("face", [])
        state = (round(keyed(keys, "lx", t)), round(keyed(keys, "ly", t)),
                 round(keyed(keys, "smile", t), 1), round(keyed(keys, "blink", t) * 2) / 2,
                 keyed(keys, "happy", t) > 0.5)
        if state not in s["faces"]:
            path = s["tex"] / f"rosto_{len(s['faces']):02d}.png"
            s["faces"][state] = save(draw_face(crop, s["rig"], off, state), path)
        tnode.image = image(s["faces"][state])

    at = spec["bubble"]["at"]
    grow = over((t - at) / 0.4) if t > at else 0.0
    s["bubble"].scale = (grow, grow, grow)
    for o in s["bubble"].children:
        o.hide_render = t <= at
    mark = ease((t - at - 0.25) / 0.45)
    s["bnode"].image = image(bubble_tex(s["tex"] / f"balao_{int(mark * 20):02d}.png", int(mark * 20) / 20))

    w0, w1 = spec["write"]
    q = int(min(1, max(0, (t - w0) / (w1 - w0))) * 24) / 24
    s["cnode"].image = image(caption_tex(s["tex"] / f"leg_{int(q * 24):02d}.png", spec["legenda"], s["font"], q))

    # câmera: gira um pouco em volta e chega mais perto
    m = ease(t / spec["duration"])
    az = math.radians(-9 + 14 * m)
    el = math.radians(61 - 5 * m)
    dist = 19.0 - 1.4 * m
    target = Vector((-0.08, -0.7, 0.6))
    pos = target + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * dist
    s["cam"].location = pos
    s["cam"].rotation_euler = (target - pos).to_track_quat("-Z", "Y").to_euler()
    scene.frame_set(1)


def assemble(spec, root, out):
    """Junta os quadros a 24 q/s e mistura os efeitos nos tempos pedidos."""
    fps = spec.get("fps", 12)
    n = round(spec["duration"] * fps)
    missing = [i for i in range(n) if not (out / "quadros" / f"q{i:04d}.png").exists()]
    if missing:
        sys.exit(f"faltam {len(missing)} quadros (primeiro: {missing[0]})")
    hits = []
    for snd in spec.get("sons", []):
        if "cada" in snd:
            rnd = random.Random(snd["arquivo"])
            t = snd["de"]
            while t < snd["ate"]:
                hits.append((t, snd["arquivo"], snd.get("volume", 1.0) * rnd.uniform(0.6, 1.0)))
                t += snd["cada"]
        else:
            hits.append((snd["em"], snd["arquivo"], snd.get("volume", 1.0)))
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(fps), "-i", str(out / "quadros" / "q%04d.png")]
    for _, name, _ in hits:
        cmd += ["-i", str((root / name).resolve())]
    video = ["-frames:v", str(n * 24 // fps), "-r", "24", "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p"]
    if hits:
        chains = [f"[{i}]adelay={int(t * 1000)}:all=1,volume={v:.3f}[a{i}]" for i, (t, _, v) in enumerate(hits, 1)]
        mix = "".join(f"[a{i}]" for i in range(1, len(hits) + 1))
        chains.append(f"{mix}amix=inputs={len(hits)}:normalize=0,apad,atrim=0:{spec['duration']}[a]")
        cmd += ["-filter_complex", ";".join(chains), "-map", "0:v", "-map", "[a]", "-c:a", "aac", "-b:a", "192k"]
    subprocess.run(cmd + video + [str(out / "video.mp4")], check=True)
    print(f"VIDEO {out / 'video.mp4'}")


def main():
    argv = [a for a in sys.argv[1:] if a != "--montar"]
    if len(argv) < 2:
        sys.exit(__doc__)
    spec_path, out = Path(argv[0]).resolve(), Path(argv[1]).resolve()
    opts = dict(zip(argv[2::2], argv[3::2]))
    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    if "--montar" in sys.argv:
        assemble(spec, spec_path.parent, out)
        return
    fps = spec.get("fps", 12)
    state = build(spec, spec_path.parent, out)
    scene = bpy.context.scene
    w, h = (int(v) for v in opts.get("--res", "1080x1920").split("x"))
    scene.render.resolution_x, scene.render.resolution_y = w, h

    if "--stills" in opts:
        frames = [(round(float(v) * fps), out / f"still_{float(v):.2f}.png") for v in opts["--stills"].split(",")]
    else:
        n = round(spec["duration"] * fps)
        frames = [(i, out / "quadros" / f"q{i:04d}.png") for i in range(n)]
    (out / "quadros").mkdir(parents=True, exist_ok=True)
    stamp_file = out / "quadros" / "cena.sha1"
    stamp = hashlib.sha1(spec_path.read_bytes() + f"{w}x{h}".encode()).hexdigest()
    reuse = stamp_file.exists() and stamp_file.read_text() == stamp
    if "--stills" not in opts:
        stamp_file.write_text(stamp)
    for i, path in frames:
        if "--stills" not in opts and reuse and path.exists():
            continue
        pose(state, spec, i, fps)
        scene.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        print(f"QUADRO {i} -> {path.name}", flush=True)
    if "--stills" not in opts:
        assemble(spec, spec_path.parent, out)


if __name__ == "__main__":
    main()
