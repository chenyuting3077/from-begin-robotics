"""Builds the still life of the 3DGS lecture in Blender and renders its photos with their true cameras. Usage: blender -b -P scripts/blender-scene.py -- out_dir [--preview | --parts]"""
import json
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

args = sys.argv[sys.argv.index('--') + 1:]
OUT, PREVIEW, PARTS = args[0], '--preview' in args, '--parts' in args
stems: list[list[list[float]]] = []
W, H, FOCAL_MM, SENSOR_MM = 960, 640, 30, 36
TARGET = Vector((0, 0, 0.85))

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def material(name, color, roughness=0.6, metallic=0.0, texture=None, coat=0.0):
    """A Principled material; `texture(nodes, links)` returns a colour socket that replaces `color`."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    bsdf = nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Coat Weight'].default_value = coat
    if texture:
        links.new(texture(nodes, links), bsdf.inputs['Base Color'])
    return m


def ramp(nodes, links, fac, stops):
    r = nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position, r.color_ramp.elements[0].color = stops[0][0], (*stops[0][1], 1)
    r.color_ramp.elements[1].position, r.color_ramp.elements[1].color = stops[-1][0], (*stops[-1][1], 1)
    for p, c in stops[1:-1]:
        e = r.color_ramp.elements.new(p)
        e.color = (*c, 1)
    links.new(fac, r.inputs['Fac'])
    return r.outputs['Color']


def wood(nodes, links):
    wave = nodes.new('ShaderNodeTexWave')
    wave.wave_type, wave.bands_direction = 'RINGS', 'Z'
    wave.inputs['Scale'].default_value, wave.inputs['Distortion'].default_value = 3, 2.5
    return ramp(nodes, links, wave.outputs['Fac'], [(0, (0.22, 0.11, 0.05)), (0.5, (0.45, 0.26, 0.12)), (1, (0.3, 0.16, 0.07))])


def tiles(nodes, links):
    brick = nodes.new('ShaderNodeTexBrick')
    brick.inputs['Scale'].default_value = 9
    brick.inputs['Color1'].default_value = (0.32, 0.29, 0.25, 1)
    brick.inputs['Color2'].default_value = (0.22, 0.21, 0.2, 1)
    brick.inputs['Mortar'].default_value = (0.08, 0.08, 0.08, 1)
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 40
    mix = nodes.new('ShaderNodeMix')
    mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
    mix.inputs['Factor'].default_value = 0.6
    links.new(brick.outputs['Color'], mix.inputs['A'])
    links.new(noise.outputs['Fac'], mix.inputs['B'])
    return mix.outputs['Result']


def plaster(nodes, links):
    stripes = nodes.new('ShaderNodeTexWave')
    stripes.wave_type, stripes.bands_direction = 'BANDS', 'Z'
    stripes.inputs['Scale'].default_value, stripes.inputs['Distortion'].default_value = 4, 1.5
    mottle = nodes.new('ShaderNodeTexNoise')
    mottle.inputs['Scale'].default_value, mottle.inputs['Detail'].default_value = 20, 12
    mix = nodes.new('ShaderNodeMix')
    mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
    mix.inputs['Factor'].default_value = 0.7
    links.new(ramp(nodes, links, stripes.outputs['Fac'], [(0, (0.55, 0.42, 0.3)), (0.5, (0.35, 0.4, 0.45)), (1, (0.5, 0.3, 0.25))]), mix.inputs['A'])
    links.new(mottle.outputs['Fac'], mix.inputs['B'])
    return mix.outputs['Result']


def cover(nodes, links):
    v = nodes.new('ShaderNodeTexVoronoi')
    v.inputs['Scale'].default_value = 18
    return v.outputs['Color']


def peel(nodes, links):
    n = nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 25
    return ramp(nodes, links, n.outputs['Fac'], [(0.3, (0.9, 0.35, 0.02)), (0.7, (1.0, 0.55, 0.1))])


def place(obj, mat, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), smooth=True):
    obj.location, obj.rotation_euler, obj.scale = loc, rot, scale
    obj.data.materials.append(mat)
    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = True
    return obj


def cylinder(r, depth, mat, loc, rot=(0, 0, 0), n=64):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, vertices=n)
    return place(bpy.context.object, mat, loc, rot)


def sphere(r, mat, loc, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=48, ring_count=24)
    return place(bpy.context.object, mat, loc, scale=scale)


bpy.ops.mesh.primitive_plane_add(size=5)
place(bpy.context.object, material('floor', (0.5, 0.5, 0.5), 0.8, texture=tiles), smooth=False)
# Textured walls give SfM features behind the table and leave no blank background where floaters go unpenalized.
walls = material('walls', (0.5, 0.5, 0.5), 0.9, texture=plaster)
for k in range(4):
    bpy.ops.mesh.primitive_plane_add(size=5)
    wall = bpy.context.object
    wall.scale = (1, 0.6, 1)
    angle = k * math.pi / 2
    place(wall, walls, (2.5 * math.cos(angle), 2.5 * math.sin(angle), 1.5), (math.pi / 2, 0, angle + math.pi / 2), wall.scale, smooth=False)
oak = material('wood', (0.4, 0.2, 0.1), 0.45, texture=wood)
cylinder(0.6, 0.04, oak, (0, 0, 0.73))
cylinder(0.05, 0.7, oak, (0, 0, 0.36))
cylinder(0.3, 0.03, oak, (0, 0, 0.015))

bpy.ops.curve.primitive_bezier_curve_add()
profile = bpy.context.object
pts = [(0.06, 0), (0.11, 0.08), (0.09, 0.2), (0.035, 0.28), (0.045, 0.32)]
spline = profile.data.splines[0]
spline.bezier_points.add(len(pts) - 2)
for bp, (x, z) in zip(spline.bezier_points, pts):
    bp.co, bp.handle_left_type, bp.handle_right_type = (x, 0, z), 'AUTO', 'AUTO'
screw = profile.modifiers.new('lathe', 'SCREW')
screw.axis, screw.steps, screw.render_steps = 'Z', 64, 64
bpy.ops.object.convert(target='MESH')
vase = place(bpy.context.object, material('glaze', (0.05, 0.18, 0.45), 0.08, coat=1.0), (-0.12, 0.08, 0.75))

stem = material('stem', (0.18, 0.35, 0.08), 0.5)
leaf = material('leaf', (0.12, 0.45, 0.1), 0.35)
for k, (tilt, turn, length) in enumerate([(0.25, 0.3, 0.42), (0.4, 2.2, 0.36), (0.15, 4.0, 0.5), (0.5, 5.2, 0.32), (0.3, 1.2, 0.46)]):
    d = Vector((math.sin(tilt) * math.cos(turn), math.sin(tilt) * math.sin(turn), math.cos(tilt)))
    base = Vector((-0.12, 0.08, 1.02))
    cylinder(0.004, length, stem, base + d * (length / 2), d.to_track_quat('Z', 'Y').to_euler(), n=8)
    stems.append([list(base), list(base + d * length)])
    for j in range(3):
        at = base + d * (length * (0.45 + 0.25 * j))
        side = Vector((math.cos(turn + 1.6 * j + k), math.sin(turn + 1.6 * j + k), 0.2)).normalized()
        sphere(1, leaf, at + side * 0.035, (0.04, 0.014, 0.0025)).rotation_euler = side.to_track_quat('X', 'Z').to_euler()

sphere(0.08, material('brass', (0.95, 0.7, 0.35), 0.15, metallic=1.0), (0.22, -0.12, 0.83))
for i, (x, y) in enumerate([(0.18, 0.25), (0.27, 0.19), (0.23, 0.31)]):
    sphere(0.045, material(f'orange{i}', (1, 0.5, 0.05), 0.55, texture=peel), (x, y, 0.795))
bpy.ops.mesh.primitive_cube_add(size=1)
place(bpy.context.object, material('book', (0.7, 0.1, 0.1), 0.6, texture=cover), (-0.18, -0.25, 0.77), (0, 0, 0.5), (0.22, 0.15, 0.04), smooth=False)

world = bpy.data.worlds.new('world')
scene.world = world
world.use_nodes = True
wn, wl = world.node_tree.nodes, world.node_tree.links
sky, dark, mix, path = wn['Background'], wn.new('ShaderNodeBackground'), wn.new('ShaderNodeMixShader'), wn.new('ShaderNodeLightPath')
sky.inputs['Color'].default_value, sky.inputs['Strength'].default_value = (0.55, 0.62, 0.75, 1), 0.6
dark.inputs['Color'].default_value = (0.02, 0.02, 0.025, 1)
wl.new(path.outputs['Is Camera Ray'], mix.inputs['Fac'])
wl.new(sky.outputs['Background'], mix.inputs[1])
wl.new(dark.outputs['Background'], mix.inputs[2])
wl.new(mix.outputs['Shader'], wn['World Output'].inputs['Surface'])
bpy.ops.object.light_add(type='SUN', rotation=(0.7, 0.2, 0.9))
bpy.context.object.data.energy, bpy.context.object.data.angle = 2.5, 0.08
bpy.ops.object.light_add(type='AREA', location=(-1.5, -1.0, 2.4))
bpy.context.object.data.energy, bpy.context.object.data.size = 150, 1.5
bpy.context.object.rotation_euler = (Vector((0, 0, 0.8)) - Vector((-1.5, -1.0, 2.4))).to_track_quat('-Z', 'Y').to_euler()

if PARTS:
    json.dump({'stems': stems, 'vase': {'center': [-0.12, 0.08, 0.91], 'radius': 0.12}, 'brass': {'center': [0.22, -0.12, 0.83], 'radius': 0.08}}, open(f'{OUT}/parts.json', 'w'), indent=1)
    sys.exit(0)

scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'METAL'
prefs.get_devices()
for d in prefs.devices:
    d.use = True
scene.cycles.device = 'GPU'
scene.cycles.samples = 16 if PREVIEW else 64
scene.cycles.use_denoising = True
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = W, H, 100
scene.render.film_transparent = False
scene.view_settings.view_transform = 'Standard'
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'

cam = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
scene.collection.objects.link(cam)
scene.camera = cam
cam.data.lens, cam.data.sensor_width, cam.data.sensor_fit = FOCAL_MM, SENSOR_MM, 'HORIZONTAL'

rings = [(2.0, 1.05, 48), (2.1, 1.65, 48), (1.4, 2.3, 24)]
views = [(r, z, 2 * math.pi * (i + 0.5 * k) / n) for k, (r, z, n) in enumerate(rings) for i in range(n)]
if PREVIEW:
    views = views[::12]
fx = FOCAL_MM / SENSOR_MM * W
frames = []
os.makedirs(f'{OUT}/images', exist_ok=True)
for i, (r, z, a) in enumerate(views):
    cam.location = Vector((r * math.cos(a), r * math.sin(a), z))
    cam.rotation_euler = (TARGET - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = f'{OUT}/images/{i:04d}.png'
    bpy.ops.render.render(write_still=True)
    c2w = cam.matrix_world @ Matrix.Diagonal((1, -1, -1, 1))
    frames.append({'file': f'images/{i:04d}.png', 'camera_to_world': [list(row) for row in c2w]})
json.dump({'convention': 'OpenCV: x right, y down, z forward; world z up, metres', 'width': W, 'height': H, 'fx': fx, 'fy': fx, 'cx': W / 2, 'cy': H / 2, 'frames': frames}, open(f'{OUT}/cameras_true.json', 'w'), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/scene.blend')
