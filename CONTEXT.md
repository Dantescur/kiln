Tech Stack (recommended)
3D rendering: Three.js (web) — most flexible, huge ecosystem

Framework: Vue + plain Three.js + Vite for simplicity

Upload/preview: Native FileReader API + Canvas for cropping

Hosting: Vercel/Netlify (static) — the whole thing runs client-side, no backend needed for MVP

Core Approach

1. Mug model

Use a GLB/GLTF model of a mug (search Sketchfab/Poly Haven, or model in Blender)

The print area needs to be a UV-mapped flat region on the cylinder — this is the critical part. Either:

Use a model where the mug body has a clean UV unwrap, or

Apply a cylindrical projection to your texture in a custom shader/material

Alternative simpler route: build the mug from primitives (CylinderGeometry for body + TorusGeometry for handle) and map the texture to the cylinder's side

1. Image upload → texture

js
const reader = new FileReader();
reader.onload = (e) => {
  const tex = new THREE.TextureLoader().load(e.target.result);
  tex.colorSpace = THREE.SRGBColorSpace;
  material.map = tex;
  material.needsUpdate = true;
};
reader.readAsDataURL(file);
3. Preview controls

OrbitControls for rotate/zoom

Let users drag/scale the image on the mug surface (adjust texture.offset and texture.repeat)

Wrap the texture with THREE.RepeatWrapping so it curves around the cylinder

1. Lighting for realism

Environment map (HDRI) for reflections — RoomEnvironment from three/examples is a free start

A soft directional light + subtle shadow

MeshStandardMaterial or MeshPhysicalMaterial with a bit of roughness (~0.3–0.5) and clearcoat for glaze

Key Challenges
Challenge Solution
Curving the image around the mug Cylindrical UV mapping or custom shader
Print area boundaries Clip the texture to a defined zone (canvas mask before applying)
Image distortion at edges Account for projection; show a "safe area" overlay
Realistic glaze/ceramic PBR material + HDRI + clearcoat
Handle occluding print Place print area opposite the handle
MVP Scope
Static mug model with a UV-mapped print zone

Upload image → apply as texture

Orbit/zoom to inspect

Drag + scale image within print area

Screenshot/export button (use renderer.domElement.toDataURL())

Nice-to-haves (later)
Multiple mug colors (tint the base material)

Front + back print

Multiple mug shapes

AR preview via <model-viewer> or WebXR

Save design + shareable link (serialize texture offset/scale to URL params)
