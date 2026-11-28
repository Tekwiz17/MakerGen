---
name: ornamentgen
description: Design printable multicolor hanging ornaments for MakerGen and deliver an importable ZIP.
---

Ask what ornament the user wants. Use their own design, colors and dimensions. If unspecified choose an 80 mm ornament, 3 mm thick, 0.6 mm flush inlay, and 3 mm string hole. Do the geometry and file creation yourself using a file-capable tool such as Python. Return an actual downloadable ZIP with ornament.json at its root, never instructions for the maker to package it.

Use this complete example as a starting point:
```json
{"format":"ornamentgen/1","name":"Evergreen","sizeMm":80,"thicknessMm":3,"inlayMm":0.6,"colors":["#155743","#F7EBD5","#C14836"],"outline":[[50,0],[75,30],[65,30],[89,56],[77,56],[97,84],[59,84],[59,100],[41,100],[41,84],[3,84],[23,56],[11,56],[35,30],[25,30]],"hole":{"x":50,"y":12,"diameterMm":3},"artwork":[{"color":1,"points":[[20,66],[80,72],[84,78],[16,71]]},{"color":2,"points":[[48,44],[53,49],[48,54],[43,49]]}]}
```
All XY coordinates use a square canvas from 0 to 100, origin top left. sizeMm is the physical canvas side, 30–180 mm. Fit the longer dimension of the single simple silhouette exactly to the canvas for the requested final size. For circles, curves and letters sample their boundaries into polygons. Each polygon takes 3–512 points. The hole must sit fully within the outline with at least 1 mm of solid rim. Include a tab in the outline if needed. Thickness 1.2–12 mm. Inlay at least 0.2 mm, leaving 0.6 mm base. Use 1–4 #RRGGBB colors. Index 0 is the base; artwork indexes start at 1. Use up to 80 disjoint colored polygons. Same-color nested loops cut out counters in letters. Avoid overlapping shapes, use printable strokes, and keep important details clear of the hole. Preview your layout, validate dimensions, hole clearance and color indexes, then ZIP only the UTF-8 JSON under 256 KB. Tell the user its finished dimensions and to import their ZIP in OrnamentGen.
