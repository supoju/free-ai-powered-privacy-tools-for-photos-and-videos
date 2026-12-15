import {copyFileSync} from 'node:fs';
for (const name of ['ort.webgpu.min.mjs','ort.wasm.min.mjs', ...['','jsep.'].flatMap(type=>['mjs','wasm'].map(ext=>`ort-wasm-simd-threaded.${type}${ext}`))]) copyFileSync(`node_modules/onnxruntime-web/dist/${name}`,`dist/vision/${name}`);
