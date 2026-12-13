"""The Miami can on a paper-white stage, edge-lit like a packshot, rendered with Cycles.

  blender -b --python render-can-turn.py --python-exit-code 1 -- --glb can.glb --wrap wrap.png \
      --mask mask.png --hdri studio.hdr --out frames/ --width 2560 --height 1440 \
      --frames 80 --yaw-from 40 --yaw-to 0 --pitch-from 8 --pitch-to 8 --shift-x -0.1

Frame i of n turns the can from --yaw-from to --yaw-to (degrees, 0 = record facing the
camera) and pitches the camera from --pitch-from to --pitch-to (degrees above level,
eased). --look-top frames the lid instead of the body. --preview renders one frame at
half size with fewer samples. Every frame prints BBOX i x0 y0 x1 y1: the can's
silhouette in the frame, 0..1 from the top left, so the page can keep its words
clear of the can.

Light, the way Apple's product stills are lit: nothing narrow, nothing from behind.
One big soft source high to the camera's left, so the can has a lit side and a soft
shadow side and reads as a cylinder; a weak, larger fill from the right so the shadow
stays gentle; the studio HDRI at a whisper for colour. A highlight on a glossy surface
is as wide as the light that makes it, so these lights make gradients, never lines.
A black card behind the camera keeps the record's lacquer black. The cyc is a flat
light grey, so the frame sits on a white page as a quiet band.
"""
import argparse
import math
import os
import sys

import bpy
import bmesh
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
p = argparse.ArgumentParser()
p.add_argument("--glb", required=True)
p.add_argument("--wrap", required=True)
p.add_argument("--mask", required=True)
p.add_argument("--hdri", required=True)
p.add_argument("--out", required=True)
p.add_argument("--width", type=int, default=2560)
p.add_argument("--height", type=int, default=1440)
p.add_argument("--frames", type=int, default=1)
p.add_argument("--start", type=int, default=0)  # first frame index to render (for chunking)
p.add_argument("--count", type=int, default=0)  # how many from start (0 = to the end)
p.add_argument("--yaw-from", type=float, default=40.0)
p.add_argument("--yaw-to", type=float, default=0.0)
p.add_argument("--pitch-from", type=float, default=8.0)
p.add_argument("--pitch-to", type=float, default=8.0)
p.add_argument("--shift-x", type=float, default=0.0)  # camera shift, fraction of the frame width; negative moves the can right
p.add_argument("--look-top", action="store_true")  # frame the lid: fill is the lid's diameter, the target its centre
p.add_argument("--samples", type=int, default=128)
p.add_argument("--focal", type=float, default=90.0)  # mm, 36 mm sensor
p.add_argument("--fill", type=float, default=0.86)  # the can's height (or, with --look-top, its diameter) as a fraction of the frame height
p.add_argument("--cam-y", type=float, default=0.55)  # where the target sits, fraction from the top
p.add_argument("--hdri-strength", type=float, default=0.12)
p.add_argument("--exposure", type=float, default=-0.6)
p.add_argument("--soft", type=float, default=260.0)  # watts for the key; the fill scales from it
p.add_argument("--fill-ratio", type=float, default=0.15)
p.add_argument("--preview", action="store_true")
p.add_argument("--paper", default="f5f5f7")  # the stage's colour, hex
p.add_argument("--matte", action="store_true")  # a matte can: no lacquer, rougher ink and metal
p.add_argument("--key-pos", default="-1.5,1.1,1.7")  # where the key light stands, metres (x, y, z); the camera is on +y
p.add_argument("--key-size", type=float, default=2.0)
p.add_argument("--no-back-card", action="store_true")
p.add_argument("--ortho", action="store_true")  # an orthographic camera: no perspective at all
p.add_argument("--wet", type=float, default=0.0)  # condensation: droplets per square metre of label, 0 for none (try 60000)
p.add_argument("--wet-seed", type=int, default=7)  # for overhead shots: the card would shadow the floor and mirror in the lid
p.add_argument("--transparent", action="store_true")  # no ground in the picture: the can alone, with alpha
p.add_argument("--tab-color", default=None)  # an anodised tab in this colour, hex; bare aluminum if unset
a = p.parse_args(argv)

CAN_H = 0.157
CAN_R = 0.02884
PAPER = tuple(int(a.paper[i:i + 2], 16) for i in (0, 2, 4))


def srgb_to_linear(c):
    out = []
    for v in c:
        v = v / 255.0
        out.append(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


def smoothstep(t):
    return t * t * (3.0 - 2.0 * t)


# ---------- Scene ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "METAL"
prefs.get_devices()
for d in prefs.devices:
    d.use = True
scene.cycles.device = "GPU"
scene.cycles.samples = 64 if a.preview else a.samples
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.01
scene.cycles.use_denoising = True
scene.render.resolution_x = a.width
scene.render.resolution_y = a.height
scene.render.resolution_percentage = 50 if a.preview else 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_depth = "8"
scene.render.film_transparent = a.transparent
if a.transparent:
    scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = a.exposure

# ---------- The can ----------
bpy.ops.import_scene.gltf(filepath=a.glb)
can_objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
pivot = bpy.data.objects.new("CanPivot", None)
scene.collection.objects.link(pivot)
for o in can_objs:
    o.parent = pivot

wrap_img = bpy.data.images.load(a.wrap)
wrap_img.colorspace_settings.name = "sRGB"
mask_img = bpy.data.images.load(a.mask)
mask_img.colorspace_settings.name = "Non-Color"


def label_material(mat):
    """The printed band: wrap as colour, the mask's blue as metal, its green as roughness,
    brushed aluminum where bare, a full lacquer coat over the ink."""
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    uv = nt.nodes.new("ShaderNodeUVMap")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = wrap_img
    tex.interpolation = "Cubic"
    nt.links.new(uv.outputs["UV"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    mk = nt.nodes.new("ShaderNodeTexImage")
    mk.image = mask_img
    mk.interpolation = "Closest"
    nt.links.new(uv.outputs["UV"], mk.inputs["Vector"])
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(mk.outputs["Color"], sep.inputs["Color"])
    nt.links.new(sep.outputs["Blue"], bsdf.inputs["Metallic"])
    # Roughness: ink 0.38, bare metal 0.22 (the mask's green says which, 0.36 vs 0.22).
    rough = nt.nodes.new("ShaderNodeMapRange")
    rough.inputs["From Min"].default_value = 0.22
    rough.inputs["From Max"].default_value = 0.36
    rough.inputs["To Min"].default_value = 0.22
    rough.inputs["To Max"].default_value = 0.38
    nt.links.new(sep.outputs["Green"], rough.inputs["Value"])
    nt.links.new(rough.outputs["Result"], bsdf.inputs["Roughness"])
    # Brushing runs around the can only where it is bare.
    aniso = nt.nodes.new("ShaderNodeMath")
    aniso.operation = "MULTIPLY"
    aniso.inputs[1].default_value = 0.7
    nt.links.new(sep.outputs["Blue"], aniso.inputs[0])
    nt.links.new(aniso.outputs["Value"], bsdf.inputs["Anisotropic"])
    if a.matte:
        # No lacquer; the ink and the bare metal both rougher, so light spreads, not shines.
        rough.inputs["To Min"].default_value = 0.45
        rough.inputs["To Max"].default_value = 0.6
        bsdf.inputs["Coat Weight"].default_value = 0.0
        bsdf.inputs["Specular IOR Level"].default_value = 0.3
    else:
        bsdf.inputs["Coat Weight"].default_value = 0.7
        bsdf.inputs["Coat Roughness"].default_value = 0.06
        bsdf.inputs["Coat IOR"].default_value = 1.5
        bsdf.inputs["Specular IOR Level"].default_value = 0.5


for o in can_objs:
    for slot in o.material_slots:
        m = slot.material
        if m is None:
            continue
        if m.name.startswith("CanLabel"):
            label_material(m)
        else:
            bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
            # The lid and tab are bare aluminum whatever the print's finish: brushed, so
            # the countersink, the score and the tab's edges catch light as creases.
            bsdf.inputs["Metallic"].default_value = 1.0
            bsdf.inputs["Roughness"].default_value = 0.28 if m.name.startswith("CanTab") else 0.22
            bsdf.inputs["Anisotropic"].default_value = 0.6
            bsdf.inputs["Coat Weight"].default_value = 0.0
            if a.tab_color and m.name.startswith("CanTab"):
                # Anodised aluminium: the dye sits in the oxide, so the tab stays metal,
                # tinted, and a touch smoother than the brushed lid.
                bsdf.inputs["Base Color"].default_value = srgb_to_linear(tuple(int(a.tab_color[i:i + 2], 16) for i in (0, 2, 4)))
                bsdf.inputs["Roughness"].default_value = 0.22
    for poly in o.data.polygons:
        poly.use_smooth = True
# ---------- Condensation: small water droplets scattered over the printed band ----------
def wet(label_obj, density, seed):
    """Droplets as instanced spheres, squashed onto the surface, water-shaded. Sparse
    and small, as on a can just out of the fridge, never a running wet mess."""
    sphere = bpy.data.objects.new("Droplet", bpy.data.meshes.new("Droplet"))
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=1.0)
    bm.to_mesh(sphere.data)
    bm.free()
    for poly in sphere.data.polygons:
        poly.use_smooth = True
    water = bpy.data.materials.new("Water")
    water.use_nodes = True
    wb = water.node_tree.nodes["Principled BSDF"]
    wb.inputs["Base Color"].default_value = (1.0, 1.0, 1.0, 1.0)
    wb.inputs["Roughness"].default_value = 0.02
    wb.inputs["IOR"].default_value = 1.33
    wb.inputs["Transmission Weight"].default_value = 1.0
    sphere.data.materials.append(water)
    scene.collection.objects.link(sphere)
    sphere.hide_render = True
    sphere.hide_viewport = True

    mod = label_obj.modifiers.new("Condensation", "NODES")
    ng = bpy.data.node_groups.new("Condensation", "GeometryNodeTree")
    mod.node_group = ng
    ng.interface.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    ng.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    n = ng.nodes
    gin = n.new("NodeGroupInput")
    gout = n.new("NodeGroupOutput")
    dist = n.new("GeometryNodeDistributePointsOnFaces")
    dist.distribute_method = "POISSON"
    dist.inputs["Distance Min"].default_value = 0.0012
    dist.inputs["Density Max"].default_value = density
    dist.inputs["Density Factor"].default_value = 1.0
    dist.inputs["Seed"].default_value = seed
    # Droplet size: 0.4 to 1.3 mm radius, most of them small.
    rnd = n.new("FunctionNodeRandomValue")
    rnd.data_type = "FLOAT"
    rnd_min = next(sk for sk in rnd.inputs if sk.name == "Min" and sk.type == "VALUE")
    rnd_max = next(sk for sk in rnd.inputs if sk.name == "Max" and sk.type == "VALUE")
    rnd_out = next(sk for sk in rnd.outputs if sk.name == "Value" and sk.type == "VALUE")
    rnd_min.default_value = 0.0003
    rnd_max.default_value = 0.0018
    rnd.inputs["Seed"].default_value = seed + 1
    # Flatten each droplet against the surface: full size along it, 55 % out of it.
    scale = n.new("ShaderNodeVectorMath")
    scale.operation = "MULTIPLY"
    scale.inputs[1].default_value = (1.0, 1.0, 0.55)
    align = n.new("FunctionNodeAlignRotationToVector")
    align.axis = "Z"
    inst = n.new("GeometryNodeInstanceOnPoints")
    obj = n.new("GeometryNodeObjectInfo")
    obj.inputs["Object"].default_value = sphere
    real = n.new("GeometryNodeRealizeInstances")
    join = n.new("GeometryNodeJoinGeometry")
    L = ng.links
    L.new(gin.outputs["Geometry"], dist.inputs["Mesh"])
    L.new(dist.outputs["Points"], inst.inputs["Points"])
    L.new(dist.outputs["Normal"], align.inputs["Vector"])
    L.new(align.outputs["Rotation"], inst.inputs["Rotation"])
    L.new(obj.outputs["Geometry"], inst.inputs["Instance"])
    L.new(rnd_out, scale.inputs[0])
    L.new(scale.outputs["Vector"], inst.inputs["Scale"])
    L.new(inst.outputs["Instances"], real.inputs["Geometry"])
    L.new(gin.outputs["Geometry"], join.inputs["Geometry"])
    L.new(real.outputs["Geometry"], join.inputs["Geometry"])
    L.new(join.outputs["Geometry"], gout.inputs["Geometry"])


if a.wet > 0:
    for o in can_objs:
        wet(o, a.wet, a.wet_seed)

# ---------- The stage: a flat light-grey cyc ----------
def cyc(radius=0.6, floor_len=3.0, wall_h=3.0, half_w=4.0, segs=24):
    bm = bmesh.new()
    profile = [(floor_len, 0.0)]
    profile.append((-1.0 + radius, 0.0))
    for k in range(1, segs + 1):
        t = (math.pi / 2) * k / segs
        profile.append((-1.0 + radius - radius * math.sin(t), radius - radius * math.cos(t)))
    profile.append((-1.0, wall_h))
    left = [bm.verts.new((-half_w, y, z)) for (y, z) in profile]
    right = [bm.verts.new((half_w, y, z)) for (y, z) in profile]
    for i in range(len(profile) - 1):
        bm.faces.new((left[i], right[i], right[i + 1], left[i + 1]))
    me = bpy.data.meshes.new("Cyc")
    bm.to_mesh(me)
    bm.free()
    for poly in me.polygons:
        poly.use_smooth = True
    ob = bpy.data.objects.new("Cyc", me)
    scene.collection.objects.link(ob)
    mat = bpy.data.materials.new("Stage")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.5
    bsdf.inputs["Specular IOR Level"].default_value = 0.35
    bsdf.inputs["Base Color"].default_value = srgb_to_linear(PAPER)
    ob.data.materials.append(mat)
    return ob


stage = cyc()
# The stage still bounces light onto the can, but the camera does not see it.
stage.visible_camera = not a.transparent

# ---------- Light ----------
world = bpy.data.worlds.new("Studio")
scene.world = world
world.use_nodes = True
wn = world.node_tree
wn.nodes.clear()
wout = wn.nodes.new("ShaderNodeOutputWorld")
bg = wn.nodes.new("ShaderNodeBackground")
env = wn.nodes.new("ShaderNodeTexEnvironment")
env.image = bpy.data.images.load(a.hdri)
mapping = wn.nodes.new("ShaderNodeMapping")
coord = wn.nodes.new("ShaderNodeTexCoord")
mapping.inputs["Rotation"].default_value = (0.0, 0.0, math.radians(35))
wn.links.new(coord.outputs["Generated"], mapping.inputs["Vector"])
wn.links.new(mapping.outputs["Vector"], env.inputs["Vector"])
wn.links.new(env.outputs["Color"], bg.inputs["Color"])
bg.inputs["Strength"].default_value = a.hdri_strength
wn.links.new(bg.outputs["Background"], wout.inputs["Surface"])


def aim(ob, target):
    ob.rotation_euler = (Vector(target) - Vector(ob.location)).to_track_quat("-Z", "Y").to_euler()


def area(name, size, power, location, target=(0, 0, CAN_H / 2)):
    light = bpy.data.lights.new(name, "AREA")
    light.shape = "RECTANGLE"
    light.size, light.size_y = size
    light.energy = power
    ob = bpy.data.objects.new(name, light)
    scene.collection.objects.link(ob)
    ob.location = location
    aim(ob, target)
    return ob


def card(name, size, location, target, color, visible, height=None):
    ob = bpy.data.objects.new(name, bpy.data.meshes.new(name))
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=size)
    if height is not None:
        bmesh.ops.scale(bm, vec=(1.0, height / size, 1.0), verts=bm.verts)
    bm.to_mesh(ob.data)
    bm.free()
    scene.collection.objects.link(ob)
    ob.location = location
    aim(ob, target)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = color
    mat.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 1.0
    mat.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.0
    ob.data.materials.append(mat)
    ob.visible_camera = visible
    return ob


# One big soft source, high and to the camera's left, a little in front: the can's left
# is lit, its right falls into a gentle shadow, so the cylinder has a shape. The light
# is two metres across, so the highlight on the lacquer is a slow gradient, not a line.
area("Key", (a.key_size, a.key_size), a.soft, tuple(float(v) for v in a.key_pos.split(",")), target=(0, 0, CAN_H / 2))
# A weak, even larger fill from the right, so the shadow side stays soft and the label
# reads there too.
area("Fill", (3.0, 3.0), a.soft * a.fill_ratio, (1.7, 1.5, 0.9), target=(0, 0, CAN_H / 2))
if a.wet > 0:
    # Water sells on its glints: one small, hard light high to the camera's right,
    # so each droplet carries a point of white the soft key cannot give it.
    area("Glint", (0.12, 0.12), a.soft * 0.12, (0.9, 0.8, 1.2), target=(0, 0, CAN_H / 2))
if a.look_top:
    # Looking down at the lid: a soft light above it, off to one side, so the seam, the
    # countersink and the score read as creases rather than one flat disc.
    area("Lid", (0.6, 0.6), a.soft * 0.35, (-0.5, 0.35, 0.9), target=(0, 0, CAN_H))

# ---------- Camera: a long lens, pitched and shifted per frame ----------
cam_data = bpy.data.cameras.new("Camera")
cam_data.lens = a.focal
if a.ortho:
    cam_data.type = "ORTHO"
cam_data.sensor_fit = "VERTICAL"
cam_data.sensor_height = 24.0
# Blender's shift is a fraction of the fitted sensor dimension (the height here); ours
# is a fraction of the frame width, so scale by the aspect.
cam_data.shift_x = a.shift_x * (a.width / a.height)
cam = bpy.data.objects.new("Camera", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam

subject_h = 2 * CAN_R if a.look_top else CAN_H
frame_h = subject_h / a.fill
dist = (frame_h / 2) / math.tan(math.atan(12.0 / a.focal))
if a.ortho:
    # Orthographic: the frame height is the scale; the distance only has to clear the scene.
    cam_data.ortho_scale = frame_h * max(1.0, a.width / a.height)
    dist = 2.0
centre = Vector((0.0, 0.0, CAN_H if a.look_top else CAN_H / 2))

# A black card behind the camera, out of shot, wide but low: the record's lacquer
# reflects it instead of the lit room, so its black stays black, and the front light
# above it still reaches the can.
back = card("BackCard", 2.4, (0.0, dist + 0.6, CAN_H / 2), (0, 0, CAN_H / 2), (0.02, 0.02, 0.02, 1.0), False, height=0.9)
if a.no_back_card:
    back.hide_render = True


def place_camera(pitch_deg):
    """Camera at `dist` from the target, `pitch` degrees above level, looking at it; the
    target sits `cam_y` of the way down the frame. Rotation is set outright, so an
    overhead pitch has no track-to singularity."""
    pch = math.radians(pitch_deg)
    up = Vector((0.0, -math.sin(pch), math.cos(pch)))
    target = centre + up * ((a.cam_y - 0.5) * frame_h)
    cam.location = target + Vector((0.0, math.cos(pch), math.sin(pch))) * dist
    cam.rotation_euler = (math.pi / 2 - pch, 0.0, math.pi)
    back.location = cam.location + Vector((0.0, math.cos(pch), math.sin(pch))) * 0.6
    aim(back, target)


def silhouette_box():
    """The can's outline in the frame: the top and bottom rims sampled round, projected.
    Returns (x0, y0, x1, y1), 0..1 from the top left. Call it after the render, when
    the camera's world matrix is evaluated."""
    bpy.context.view_layer.update()
    xs, ys = [], []
    for z in (0.0, CAN_H):
        for k in range(64):
            t = 2 * math.pi * k / 64
            co = Vector((CAN_R * math.cos(t), CAN_R * math.sin(t), z))
            v = world_to_camera_view(scene, cam, co)
            xs.append(v.x)
            ys.append(1.0 - v.y)
    return (min(xs), min(ys), max(xs), max(ys))


# ---------- Frames ----------
n = a.frames
first = a.start
last = n if a.count == 0 else min(n, a.start + a.count)
if a.preview:
    first, last = n // 2, n // 2 + 1
for i in range(first, last):
    # One frame is the end of the move; a sequence runs from its start to its end.
    t = 1.0 if n <= 1 else i / (n - 1)
    yaw = a.yaw_from + (a.yaw_to - a.yaw_from) * t
    pitch = a.pitch_from + (a.pitch_to - a.pitch_from) * smoothstep(t)
    # glTF +Z (the record) lands on Blender -Y; the camera is on +Y, so turn the can round.
    pivot.rotation_euler = (0.0, 0.0, math.radians(yaw + 180.0))
    place_camera(pitch)
    scene.render.filepath = f"{a.out}/frame-{i:03d}.png"
    # A frame already on disk is kept (a resumed run); its box is still reported.
    if os.path.exists(scene.render.filepath):
        box = silhouette_box()
        print(f"BBOX {i} {box[0]:.4f} {box[1]:.4f} {box[2]:.4f} {box[3]:.4f}", flush=True)
        print(f"KEPT frame {i}", flush=True)
        continue
    bpy.ops.render.render(write_still=True)
    box = silhouette_box()
    print(f"BBOX {i} {box[0]:.4f} {box[1]:.4f} {box[2]:.4f} {box[3]:.4f}", flush=True)
    print(f"RENDERED frame {i} yaw {yaw:.1f} pitch {pitch:.1f}", flush=True)
