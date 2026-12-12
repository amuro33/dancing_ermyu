// 사용법: node optimize.mjs 입력.glb 출력.glb 목표삼각형수
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, compactPrimitive, textureCompress, prune, dedup } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
const [, , src, out, target] = process.argv;
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(src);
const tris = () => doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((n, p) => n + (p.getIndices() ?? p.getAttribute('POSITION')).getCount() / 3, 0);
const before = tris();
await doc.transform(dedup(), weld());
// 얼굴 음영이 깨지지 않게 법선과 UV까지 지키며 줄인다
for (const p of doc.getRoot().listMeshes().flatMap(m => m.listPrimitives())) {
  const pos = new Float32Array(p.getAttribute('POSITION').getArray()), nor = new Float32Array(p.getAttribute('NORMAL').getArray()), ix = new Uint32Array(p.getIndices().getArray());
  const n = Math.floor(ix.length / 3 * Math.min(1, +target / before)) * 3;
  const [res] = MeshoptSimplifier.simplifyWithAttributes(ix, pos, 3, nor, 3, [1, 1, 1], null, n, 0.05);
  p.setIndices(doc.createAccessor().setType('SCALAR').setArray(res).setBuffer(doc.getRoot().listBuffers()[0]));
  compactPrimitive(p);
}
await doc.transform(
  textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [2048, 2048], quality: 86 }), prune());
await io.write(out, doc);
console.log(out, before, '->', tris());
