import {NodeIO} from '@gltf-transform/core';import {weld,simplify,prune,dedup,quantize} from '@gltf-transform/functions';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptSimplifier} from 'meshoptimizer';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);const d=await io.read(process.argv[2]);
for(const m of d.getRoot().listMaterials()){m.setBaseColorTexture(null).setNormalTexture(null).setMetallicRoughnessTexture(null).setEmissiveTexture(null).setOcclusionTexture(null)}
for(const n of d.getRoot().listNodes()){const m=n.getMesh();if(m&&/^(3d-model|Plane\.03)/.test(m.getName()))n.setMesh(null)}
for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives())for(const s of p.listSemantics())if(!/POSITION|NORMAL/.test(s))p.setAttribute(s,null);
await MeshoptSimplifier.ready;await d.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:+process.argv[4],error:0.0006}),prune(),dedup(),quantize({quantizePosition:16,quantizeNormal:12}));
await io.write(process.argv[3],d);
