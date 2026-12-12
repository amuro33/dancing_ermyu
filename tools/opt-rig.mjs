// 리깅 모델용: 뼈대와 동작은 그대로 두고 텍스처만 줄인다. node opt-rig.mjs 입력 출력
import { NodeIO } from '@gltf-transform/core';import { ALL_EXTENSIONS } from '@gltf-transform/extensions';import { textureCompress, prune, dedup, resample } from '@gltf-transform/functions';import sharp from 'sharp';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),d=await io.read(process.argv[2]);
await d.transform(dedup(),resample(),textureCompress({encoder:sharp,targetFormat:'jpeg',quality:90,resize:[2048,2048]}),prune({keepLeaves:true}));await io.write(process.argv[3],d);
