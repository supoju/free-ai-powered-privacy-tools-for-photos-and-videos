# Isolated model screen — not a release approval

Build first. Copy dependencies.json to .cache/lab/package.json, run npm install --prefix .cache/lab --ignore-scripts, then node checks/lab/probe.mjs from root. Local Chromium, 1440 / 390 viewport, not phone silicon. One run including initialization, no accuracy or latency guarantee. Only YuNet ships; vendor files stay outside public.

* Graduation photo: YuNet WASM 3 face proposals (840 / 839 ms), emoji PNG 948×1300, 1,240,392 bytes. MediaPipe Selfie Segmentation general model WebGL 1788 / 1933 ms, inverse background 1767 / 1773 ms. Explicit modelSelection 0 required; default aborted. Decoded foreground/background PNGs 857725 / 1291637 bytes. One combined mask, not individual people. Check hair, bystanders and low light against labeled masks before approval. Connected-color point selection (119 / 117 ms) is not semantic object detection; can leak across edges.
* Controlled English card only: Tesseract sparse OCR 2 lines (637 / 617 ms), plate pattern 1 (450 / 452), screenshot pattern 2 (451 / 434). Pattern hits do not establish sensitive-field recall or road plate detection. Single generated QR located (67 / 67 ms), PNG 512×512. Test oblique, multiple and partially hidden codes before shipping.
* Package manifests: @mediapipe/selfie_segmentation, tesseract.js and jsqr Apache-2.0, @tesseract.js-data/eng wrapper MIT. Commercial redistribution possible subject to license, notices, modification and attribution requirements; wrapper license alone does not clear weights. Hold pending upstream model provenance, device memory and recall review. No visitor media sent to inference services.
249024 .cache/lab/node_modules/@mediapipe/selfie_segmentation/selfie_segmentation.tflite
249792 .cache/lab/node_modules/@mediapipe/selfie_segmentation/selfie_segmentation_landscape.tflite
2952873 .cache/lab/node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz
Video prototype: 2 s zoom of graduation.jpg, Chromium 1440/390, 26 proposals in 8 sampled frames each. Watched to unlock and downloaded silent VP8 474×650, 41025/41026 bytes; last packet timestamps 1.765/1.789 s. Not frame accurate, no audio or tracking, not accepted. Do not publish.

## Local export and request audit

Rerun with probe.mjs; only GET to the local origin permitted by Playwright. R>12 counts pixels whose red channel changed by more than 12 after decoding the actual download; this measures editing, not accuracy. Desktop browser at two widths, not physical phone timings.

```text
1440 Text 2 regions • check coverage before saving • 735 ms
png 850 300 6313 changed R>12 40088
1440 Plate 1 regions • check coverage before saving • 484 ms
png 850 300 17473 changed R>12 18376
1440 Screenshot 2 regions • check coverage before saving • 476 ms
png 850 300 6313 changed R>12 40088
1440 QR 1 regions • check coverage before saving • 83 ms
png 512 512 7215 changed R>12 148225
1440 Emoji 3 regions • check coverage before saving • 872 ms
png 948 1300 1240392 changed R>12 74464
1440 Person 1 regions • check coverage before saving • 1976 ms
png 948 1300 857725 changed R>12 552321
1440 Background 1 regions • check coverage before saving • 1840 ms
png 948 1300 1291637 changed R>12 157037
1440 Object 1 regions • check coverage before saving • 132 ms
png 948 1300 1346736 changed R>12 18125
blocked requests 0
390 Text 2 regions • check coverage before saving • 627 ms
png 850 300 6313 changed R>12 40088
390 Plate 1 regions • check coverage before saving • 452 ms
png 850 300 17473 changed R>12 18376
390 Screenshot 2 regions • check coverage before saving • 453 ms
png 850 300 6313 changed R>12 40088
390 QR 1 regions • check coverage before saving • 90 ms
png 512 512 7215 changed R>12 148225
390 Emoji 3 regions • check coverage before saving • 851 ms
png 948 1300 1240392 changed R>12 74464
390 Person 1 regions • check coverage before saving • 1913 ms
png 948 1300 857725 changed R>12 552321
390 Background 1 regions • check coverage before saving • 1797 ms
png 948 1300 1291637 changed R>12 157037
390 Object 1 regions • check coverage before saving • 115 ms
png 948 1300 1346736 changed R>12 18125
blocked requests 0
```
