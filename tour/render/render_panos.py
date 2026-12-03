# Renderiza fotos 360° (equirretangulares) de cada parada do tour com o Cycles do Blender.
# uso: python render_panos.py <cena.glb> <pontos.json> <pasta_saida> [largura] [amostras] [ids...]
import sys, json, math, os
import bpy

glb, pts_path, out_dir = sys.argv[1:4]
W = int(sys.argv[4]) if len(sys.argv) > 4 else 2048
SPP = int(sys.argv[5]) if len(sys.argv) > 5 else 128
only = set(sys.argv[6:])
os.makedirs(out_dir, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
scene = bpy.context.scene


def principled(mat):
    return next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if mat.use_nodes else None


def base_color(mat):
    """(rgb, tem_textura) do material importado."""
    nt = mat.node_tree
    p = principled(mat)
    if p:
        inp = p.inputs['Base Color']
        if inp.is_linked:
            return None, True
        return tuple(inp.default_value[:3]), False
    # material sem iluminação (KHR_materials_unlit): procura textura ou cor
    tex = any(n.type == 'TEX_IMAGE' for n in nt.nodes)
    for n in nt.nodes:
        if n.type == 'RGB':
            return tuple(n.outputs[0].default_value[:3]), tex
    for n in nt.nodes:
        for i in n.inputs:
            if i.type == 'RGBA' and not i.is_linked:
                return tuple(i.default_value[:3]), tex
    return None, tex


def rebuild(mat, emission=None):
    """Troca o material por um Principled BSDF realista (mantendo a textura, se houver)."""
    nt = mat.node_tree
    tex = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None)
    rgb, _ = base_color(mat)
    img = tex.image if tex else None
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    if emission is not None:
        em = nt.nodes.new('ShaderNodeEmission')
        em.inputs['Color'].default_value = (1.0, 0.97, 0.92, 1)
        em.inputs['Strength'].default_value = emission
        nt.links.new(em.outputs[0], out.inputs['Surface'])
        return
    p = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(p.outputs[0], out.inputs['Surface'])
    bev = nt.nodes.new('ShaderNodeBevel'); bev.inputs['Radius'].default_value = 0.012; bev.samples = 6
    nt.links.new(bev.outputs['Normal'], p.inputs['Normal'])
    lum = 0.0
    if img:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img
        nt.links.new(t.outputs['Color'], p.inputs['Base Color'])
        nt.links.new(t.outputs['Alpha'], p.inputs['Alpha'])
        lum = 0.5
    elif rgb:
        p.inputs['Base Color'].default_value = (*rgb, 1)
        lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]
    # escuros (palco, mesa, granito) um pouco mais brilhantes; paredes e tecidos foscos
    p.inputs['Roughness'].default_value = 0.35 if lum < 0.03 else 0.62
    try:
        p.inputs['Specular IOR Level'].default_value = 0.4
    except KeyError:
        pass


for mat in bpy.data.materials:
    if not mat.use_nodes:
        continue
    rgb, tex = base_color(mat)
    unlit = principled(mat) is None
    # painéis de luz do teto: material sem iluminação branco puro
    if unlit and not tex and rgb and min(rgb) > 0.98:
        rebuild(mat, emission=45.0)
    else:
        rebuild(mat)

# céu com sol (área externa) e luz ambiente suave
world = bpy.data.worlds.new('ceu'); scene.world = world
world.use_nodes = True
wn = world.node_tree
for n in list(wn.nodes):
    wn.nodes.remove(n)
sky = wn.nodes.new('ShaderNodeTexSky')
try:
    sky.sky_type = 'NISHITA'
except TypeError:
    sky.sky_type = sky.bl_rna.properties['sky_type'].enum_items[0].identifier
sky.sun_elevation = math.radians(38)
sky.sun_rotation = math.radians(140)
bg = wn.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = 0.35
wo = wn.nodes.new('ShaderNodeOutputWorld')
wn.links.new(sky.outputs[0], bg.inputs[0]); wn.links.new(bg.outputs[0], wo.inputs[0])

sun = bpy.data.lights.new('sol', 'SUN'); sun.energy = 2.2; sun.angle = math.radians(1.5)
so = bpy.data.objects.new('sol', sun); scene.collection.objects.link(so)
so.rotation_euler = (math.radians(52), 0, math.radians(140))

# luminárias redondas de LED no teto de todo o prédio (como nas fotos), a cada ~2 m
CEIL = 0.6 + 2.78
for ix in range(13):
    for iz in (-3.0, 0.0, 3.0):
        x = 1.0 + ix * 2.0
        L = bpy.data.lights.new('led', 'AREA'); L.shape = 'DISK'; L.size = 0.35; L.energy = 70
        L.color = (1.0, 0.96, 0.9)
        o = bpy.data.objects.new('led', L); scene.collection.objects.link(o)
        o.location = (x, -iz, CEIL)

# câmera panorâmica equirretangular
cam = bpy.data.cameras.new('pano')
try:
    cam.type = 'PANO'; cam.panorama_type = 'EQUIRECTANGULAR'
except Exception:
    cam.type = 'PANO'; cam.cycles.panorama_type = 'EQUIRECTANGULAR'
co = bpy.data.objects.new('pano', cam); scene.collection.objects.link(co)
scene.camera = co

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = SPP
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.cycles.diffuse_bounces = 4
scene.cycles.glossy_bounces = 2
scene.cycles.transparent_max_bounces = 4
scene.cycles.sample_clamp_indirect = 8
scene.render.resolution_x = W
scene.render.resolution_y = W // 2
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 82
try:
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Punchy'
except TypeError:
    scene.view_settings.view_transform = 'Filmic'

pts = json.load(open(pts_path))
for p in pts:
    if only and p['id'] not in only:
        continue
    # three (x, y, z) -> Blender (x, -z, y). Centro da imagem olha para -x do three.
    outdoor = p['x'] < 0
    scene.view_settings.exposure = -1.2 if outdoor else 0.4
    co.location = (p['x'], -p['z'], p['y'])
    co.rotation_euler = (math.radians(90), 0, math.radians(90))
    scene.render.filepath = os.path.join(out_dir, p['id'] + '.jpg')
    bpy.ops.render.render(write_still=True)
    print('render', p['id'], flush=True)
