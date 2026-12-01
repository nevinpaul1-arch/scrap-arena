# Scrap Arena · Foundry District brief

## Paste this into chat

> Here's the last map for Scrap Arena: **Foundry District**, used for Hide & Run and Delivery Run. You already made a style frame for it (`style_ref_foundry_frame.png`), and the other four maps are now in the game in that style (`style_ref_other_maps_ingame.jpg`). Please repaint Foundry at full size in the same look, **as an edit of the current image**, so every building, road, ramp and roof stays exactly where it is. This map is built from **layers**, so I need a **full scene** and a **ground** layer that line up pixel for pixel. Follow the brief, run the alignment check in Python, and send the files with the check images and numbers.

---

## Files in this pack

| File | What it is |
|---|---|
| `foundry_current.jpg` | The full scene exactly as the game uses it now, 4114 × 2732. **This is the image to edit.** |
| `foundry_current_ground.jpg` | The same floor with every structure removed. The structures' shadows are kept. |
| `foundry_current_lit.jpg` | The ground layer with those shadows removed as well. |
| `foundry_structures.jpg` | The 32 structures highlighted in pink. These are the pieces the game cuts out. |
| `foundry_layout.jpg` | The gameplay layout drawn over the map: what must stay put. The key is top left. |
| `foundry_ingame.jpg` | A phone screenshot, so you can see how small things appear in play. |
| `style_ref_foundry_frame.png` | Your own Foundry style frame. This is the approved look. |
| `style_ref_other_maps_ingame.jpg` | The other four maps, already repainted and in the game. Foundry should sit with them. |
| `tiles/` | The full scene, ground and lit layers cut into 9 tiles each, with `tiles.json`. |

## What went wrong on the other four maps (please avoid)

1. **They came back too small.** The style frames were about 1500 px wide, so I had to upscale them, and they're soft. Foundry needs to come back at **full size: 4114 × 2732**, or as the tiles.
2. **The Depot came back about 3% smaller** than the original, so the walls no longer matched their hitboxes and cars drove over containers. Edit the current image rather than redrawing it, and run the alignment check below.
3. **Things that cars hit were left out.** The Depot lost its tyre stacks and drums, and the Docks lost two lamp posts. Those became invisible walls. **Everything solid on the layout must still be there, in the same place and at the same size.**

## How the game builds Foundry

Cars drive behind buildings, under roofs and gantries, and over the bridge and parking deck. To do that, the game:
- draws the **ground** layer;
- cuts **every pink structure** out of the **full scene** along its outline, and stacks those pieces with the cars;
- fades a roof when a car drives under it, and shows the **lit floor** underneath.

So the structures must keep **exactly the same outlines**, including the strip of south face you can see. Small changes are fine, because I recut the pieces from the difference between the full scene and the ground.

## What must stay exactly in place, same size

- Every building footprint, wall and tank (red on the layout), and the upper parking deck and bridge (blue).
- The ramps (white) and the covers cars hide under (purple).
- All roads, junctions and lot entrances.
- **Every solid prop:** the scrap piles, tyre stacks, the digger, containers, trucks, planters, rail wagons and the gantry legs.
- **The 21 Delivery addresses** (yellow). Each must still look like its name, because players memorise them: red-awning bakery, yellow diner, blue bookshop, corner florist, market pharmacy, hardware store, green garage, blue repair shop, red body shop, grey tyre bay, warehouse loading bay, silver tank farm, copper tank works, pump house, storage shed door, parking deck roof and lower level, yellow wash bays, scrapyard office, yellow gantry crane, container gate.
- The **STAGING** lot in the middle (the Delivery depot) and its lettering.

**Free to change:** colours, materials, textures, roof details, the style of every building and prop, trees, and everything outside the outer fence.

## Look

- Match `style_ref_foundry_frame.png` and the four finished maps: clay and toy look, soft bevels, satin surfaces, muted floors, with colour in the buildings.
- Same camera as now: top-down with a slight lean, so you see the tops and a little of each south face.
- Light from the upper left, with shadows falling to the lower right, the same direction as the other four maps.
- **Shadows must touch the ground at the base of each object.** Right now the scrap piles, crate stacks and tyre stacks look like they're floating, because their shadows start too far below them. A shadow should begin right where the object meets the ground, then fall to the lower right.
- No cars, people, UI, logos or extra text. Keep the existing floor markings: lane lines, crossings, parking bays, STAGING.

## Deliverables

All layers at **exactly 4114 × 2732**, lined up pixel for pixel:

1. **`foundry_new.png` (required):** the repainted full scene, made as an edit of `foundry_current.jpg`.
2. **`foundry_new_ground.png` (required):** an **edit of your `foundry_new.png`** with every pink structure removed. Paint the floor that would be underneath, and **keep the shadows** the structures cast on the floor. Roads, lot floors, markings, trees and planters stay.
3. **`foundry_new_lit.png` (optional):** your ground layer with only those structure shadows removed. If you skip it, I'll make it myself from the ground layer, as long as the shadows sit where they are now.

**If your image tool can't output 4114 × 2732, use the tiles instead:**
- `tiles/foundry_tile_r1c1.png` to `r3c3` are the full scene, `foundry_ground_tile_*` are the ground, and `foundry_lit_tile_*` are the lit floor. Each tile is 1457 × 996 and overlaps its neighbours by 128 px. Positions are in `tiles/tiles.json`.
- Return every tile at **exactly its original pixel size**, with `_new` added to the name, e.g. `foundry_tile_r2c2_new.png` and `foundry_ground_tile_r2c2_new.png`. If your tool changes the size, resize back with Python.
- Make each ground tile from **your new full-scene tile at the same position**, so the two layers match.
- Keep the style the same across all tiles so the seams blend. I'll stitch them.

## Alignment check (run in Python before sending)

1. **Size:** every file is exactly 4114 × 2732, or every tile is exactly 1457 × 996.
2. **Layout:** draw the coloured outlines from `foundry_layout.jpg` over `foundry_new.png` and save it as `foundry_check_layout.jpg`. Every footprint, wall, ramp, cover, road edge and prop should sit on the same feature as before. Measure the outer fence and the four outer road edges in both images and report the offsets. All of them should be **within 4 px**.
3. **Structures:** compare `foundry_new.png` with `foundry_new_ground.png`. Pixels that differ by more than 24 levels must fall almost entirely inside the pink structures in `foundry_structures.jpg`, or in their shadows. Report the share outside; it should be **under 1%**. Save the differences in pink over the guide as `foundry_check_structures.jpg`.
4. **Lit floor (if you made it):** compare ground with lit. The only differences should be the structure shadows.
5. **Nothing missing:** confirm every solid prop listed above is still in the full scene.

Send everything as one zip, `foundry_maps.zip`. If it's too big, send one zip per layer: `foundry_full.zip`, `foundry_ground.zip` and `foundry_lit.zip`. Include the check images and the numbers.

## Not needed
No code, collision data, sprite cut-outs, night versions or separate prop sprites.
