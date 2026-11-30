"""Backdrop for the step-by-step method figure: method.png with only the three dashed panels and their titles.

static/js/method_anim.js lays pieces of method.png over this image one step at a time. Coordinates are pixels of
method.png (2000 x 808), the render of writing/overleaf/fig/main.pdf at 2000 px wide.

  python3 src/method_panels.py   # static/images/method.png -> static/images/method_panels.png
"""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / "static" / "images"
FILL, WHITE = 242, 255
PANELS = [(14, 15, 785, 429), (803, 15, 1985, 429), (480, 451, 1985, 793)]      # scene, actor, deploy
TITLES = [(26, 27, 400, 71), (814, 27, 1178, 71), (491, 464, 726, 507)]
DASH = 106                    # 5 dash periods (6 + 4.5 pt at 2000/990 px/pt): a border copied this far lines up

src = np.asarray(Image.open(ROOT / "method.png").convert("RGB"))
out = src.copy()
for (x0, y0, x1, y1) in PANELS:
  out[y0 + 3:y1 - 2, x0 + 3:x1 - 2] = FILL
for (x0, y0, x1, y1) in TITLES:
  out[y0:y1, x0:x1] = src[y0:y1, x0:x1]
out[460:800, 0:477] = WHITE                                  # the Privileged / Onboard key: its own step
# the two arrows that cross from one panel to the next: clear the white gap, patch the dashed borders they cross
out[183:205, 789:800] = WHITE
out[433:448, 1565:1586] = WHITE
for x0, x1 in ((779, 790), (798, 809)):                      # vertical borders at x 785 and 803, arrow at y 193
  out[183:205, x0:x1] = src[183 - DASH:205 - DASH, x0:x1]
for y0, y1 in ((424, 434), (446, 457)):                      # horizontal borders at y 429 and 451, arrow at x 1575
  out[y0:y1, 1565:1586] = src[y0:y1, 1565 - DASH:1586 - DASH]
Image.fromarray(out).save(ROOT / "method_panels.png", optimize=True)
print("wrote", ROOT / "method_panels.png")
