# Homepage graduation comparison — 2026-12-18

Skylight Views, [Three Female Graduates in Traditional Attire](https://www.pexels.com/photo/three-female-graduates-in-traditional-attire-33568693/). The asset plan's [CDN rendition](https://images.pexels.com/photos/33568693/pexels-photo-33568693.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940) and `public/images/graduation.jpg` match (SHA256 0b48a4c2cbacc53976ed86a53dfa55343b9bc90afb32756f940f3997922da179, 948×1300). [Pexels License](https://www.pexels.com/license/): commercial website illustration and edited comparison, not stock resale or endorsement. Direct photo/license HTML returned 403; checked indexed Pexels help on [commercial projects](https://help.pexels.com/hc/en-us/articles/360042295214-Can-I-use-the-photos-and-videos-for-a-commercial-project) and [edited use and restrictions](https://help.pexels.com/hc/en-us/articles/360042790573-Can-I-sell-photos-or-videos-from-Pexels). Credit included in the example.

Before editing, ran the local editor baseline from verify-live.mjs (selection, three detections, toggle/undo, drag and download). Separate evidence run: Chromium 1440×900 on the unchanged static build, default Blur 75, Oval, fit. Original-pixel coordinates from upper left, mapped through the displayed 262.515625 × 359.984375 image at (588.734375,199.875). Three automatic masks in order left, right, middle. Clicked mask 3 off. The left oval begins at x≈191; part of the face contour around x177–190 y170–190 lay outside it. Not a missed face or exposed eye. Dragged (149,125) to (227,226); pressed states true,true,false,true. Prepared and downloaded PNG. Copied download unchanged to `public/images/graduation-blurred.png` (1288593 bytes, SHA256 e0582d0942cc9fb8efd9c1351624ad8ddb5912b94db95aad9ba44f7533fd92ba).

Independently decoded both files with Sharp to raw grayscale at 948×1300. Compared face patches and measured mean absolute difference to the next pixel on the right (x,y,w,h; original → PNG):

- Left eye band 208,155,102,24: 9.36 → 1.25
- Right eye band 650,220,95,24: 8.05 → 0.69
- Center 450,325,110,65: 5.03 → 5.03
- Left contour 177,170,13,20: 10.88 → 2.69

In decoded detail the middle face stays clear, neither outer face shows distinct eyes, and the left contour is softened. Measurements describe this export only, not an anonymity threshold.
