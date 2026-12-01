# Scrap Arena · Foundry fix: repaint 11 soft pieces

## Paste this into chat

> Your Foundry repaint is in the game. Most of it looks great: the garages, containers, shop fronts, wash bays and rail yard are crisp and detailed. But **11 pieces came out soft and low on detail**, as if they were painted small and then enlarged. On a phone they look blurry next to everything else (see `phone_screenshot.png`: the top row of shops against the bottom row). Please **repaint just those 11 pieces** at the same quality as the reference pieces, following this brief, and send them back as separate PNGs.

---

## What's wrong

`soft_vs_sharp.png` puts a soft piece on the left (the north shop row) next to a good piece on the right (the south shop row), at 2× zoom:
- **Soft:** blurry roof units, smeared edges, and a flat, plain back wall with simple boxes for windows. It reads as a placeholder.
- **Good:** crisp roof tiles, cracks, vents and AC units, a painted facade with depth, and clean edges.

I measured the detail in every piece. These 11 are clearly below the rest:

| File key | What it is |
|---|---|
| `shopn0` | North shop row, block 1 (left) |
| `shopn1` | North shop row, block 2 (middle): the **Market pharmacy** |
| `shopn2` | North shop row, block 3 (right): the **Hardware store** |
| `plant` | Copper tank works (north of the bridge, left) |
| `pump` | Pump house (north of the bridge, right) |
| `bridge` | The road bridge across the middle block |
| `shed` | Storage shed (south of the bridge, right) |
| `park` | Parking deck, top level: the roof, ramp and walls. Also remove the speckled noise patch near the ramp in the top-right corner. |
| `tanks` | Silver tank farm (the two tanks, top middle) |
| `office` | Scrapyard office |
| `skip` | The skip by the scrap yard |

`foundry_pieces_map.jpg` shows where each one is: red boxes for the pieces to repaint, green for the good references.

## Files

- `pieces/<key>_current.png`: the current art for each piece, cut from `foundry_new.png` with a 24 px margin.
- `pieces/<key>_outline.png`: the piece's outline, in white. **The repainted piece must fill exactly this shape.** The game cuts it out along this outline.
- `pieces/pieces.json`: each piece's position (x, y) and size (w, h) in the 4114 × 2732 map, plus the size to return it at.
- `reference/*_good.png`: four pieces at the quality to match: a garage, the south shop row, a container stack and the wash bays.

## Rules

1. **Same shape, same place.** Keep every outline exactly, including the strip of south face you can see. Don't move, resize or rotate anything.
2. **Paint at double resolution.** Return each piece at **2× the size of its `_current.png`**; the exact sizes are in `pieces.json` as `return_size`. Paint the detail at that size. **Don't upscale a smaller image**: that's what made these soft. I'll scale them down for the game.
3. **Match the good references:** the same clay-and-enamel look, roof detail, edge highlights, soft bevels, and light from the upper left.
4. **Painted facades, not flat panels.** On the north shop row, the face you see is the back of each shop. Make it a real painted back wall with depth: stucco or brick, back doors, a loading door, pipes, vents and bins.
5. **Keep them recognisable for Delivery:**
   - `shopn1` is the Market pharmacy. Add a green cross sign on its roof or back wall.
   - `shopn2` is the Hardware store. Add a hardware or tools sign on its roof or back wall.
   - `plant` must still read as copper tank works: copper tanks.
   - `pump` is the pump house, `shed` has the storage shed door, and `tanks` stays silver.
6. **Background:** paint the floor inside the 24 px margin to match the current image, or make it transparent. Either is fine; I only use what's inside the outline.
7. **No new shadows outside the outline.** The shadows on the ground are already in the ground layer.

## Check before sending

1. Each PNG is exactly its `return_size`, named `<key>_new.png`, e.g. `shopn1_new.png`.
2. Overlay each `_outline.png`, scaled up 2×, on your piece. The painted building should fill the white shape with no gaps and nothing outside it. Save one check image per piece as `<key>_check.png`.
3. Put your piece next to its `_current.png` and one reference in a single comparison image, `compare_all.png`, so I can see the quality jump.

Send everything as one zip, `foundry_pieces.zip`.

## Not needed

No full-map image, ground or lit layers, code, or collision data. Just the 11 pieces.
