/* Carga un .glb (empaquetado en un módulo base64) con three r170 y lo convierte a la versión de la escena principal (R). */
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
export async function loadAsR(url, R) {
  const m = await import(url);
  const bin = atob(m.default), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await new Promise((ok, err) => loader.parse(u.buffer, '', ok, err));
  gltf.scene.updateMatrixWorld(true);
  const g = new R.Group();
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    const geo = new R.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) {
      const a = o.geometry.attributes[k]; if (!a) continue;
      const n = a.count, s = a.itemSize, arr = new Float32Array(n * s), get = ['getX', 'getY', 'getZ', 'getW'];
      for (let i = 0; i < n; i++) for (let c = 0; c < s; c++) arr[i * s + c] = a[get[c]](i);
      geo.setAttribute(k, new R.BufferAttribute(arr, s));
    }
    if (o.geometry.index) geo.setIndex(new R.BufferAttribute(Uint32Array.from(o.geometry.index.array), 1));
    if (!o.geometry.attributes.normal) geo.computeVertexNormals();
    const mt = o.material, col = mt.color ? mt.color.clone().convertLinearToSRGB().getHex() : 0xffffff;
    const mat = new R.MeshStandardMaterial({ color: col, metalness: mt.metalness ?? 0, roughness: mt.roughness ?? .6, side: mt.side === 2 ? R.DoubleSide : R.FrontSide });
    if (mt.map && mt.map.image) { const t = new R.Texture(mt.map.image); t.flipY = false; if ('colorSpace' in t) t.colorSpace = 'srgb'; else t.encoding = R.sRGBEncoding; t.needsUpdate = true; mat.map = t; mat.color.set(0xffffff); }
    if (mt.emissive) mat.emissive.setHex(mt.emissive.clone().convertLinearToSRGB().getHex());
    const mesh = new R.Mesh(geo, mat); mesh.matrixAutoUpdate = false; mesh.matrix.fromArray(o.matrixWorld.elements); g.add(mesh);
  });
  return g;
}
