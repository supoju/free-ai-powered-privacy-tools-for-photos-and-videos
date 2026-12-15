import {copyFileSync} from 'node:fs';
for (const name of ['ort.webgpu.min.mjs','ort.wasm.min.mjs', ...['','jsep.'].flatMap(type=>['mjs','wasm'].map(ext=>`ort-wasm-simd-threaded.${type}${ext}`))]) copyFileSync(`node_modules/onnxruntime-web/dist/${name}`,`dist/vision/${name}`);
// WebKit can reject a 4 GiB shared reservation even before inference.
// The fixed 640px YuNet tiles fit comfortably within 512 MiB.
import { readFileSync, writeFileSync } from 'node:fs';
for (const type of ['', 'jsep.']) {
 const path=`dist/vision/ort-wasm-simd-threaded.${type}mjs`;
 const js=readFileSync(path,'utf8');
 writeFileSync(path,js.replace('maximum:65536,shared:', 'maximum:8192,shared:'));
}
