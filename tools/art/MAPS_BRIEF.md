# Scrap Arena · map art brief

## Paste this into chat

> I'm attaching the current maps from my game Scrap Arena, plus this brief. I want a new look for the maps, in the same clay toy style as the new cars. Start with **style frames** for all five maps so I can pick a direction. Then, once I approve, repaint **Town** at full size as an **edit of the current image**, so every road, wall and building stays exactly where it is. Run the alignment check before sending.

---

## The maps

| Map | Used in | Files |
|---|---|---|
| **Town** | Waves (arena 1) | `town_current.jpg`, `town_layout.jpg`, `town_ingame.jpg` |
| **Junkyard** | Waves (arena 2) | `junk_*` |
| **Sunset Docks** | Waves (arena 3) | `docks_*` |
| **The Depot** | Bomb Run (3v3) | `depot_*` |
| **Foundry District** | Hide & Run, Delivery Run | `foundry_*`. This map is **layered**; see its own section below. |

For each map:
- `*_current.jpg` is the background exactly as the game uses it now. **This is the image to edit.**
- `*_layout.jpg` is the same image with the gameplay layout drawn on top: what must stay where it is, and what's free to change. The key is in the top-left corner.
- `*_ingame.jpg` is a phone screenshot, so you can see how small everything appears in play. Cars are about 4% of the screen width.

The cars sit on top of these backgrounds. Damage, skid marks, pickups, hazards, obstacles, barrels and lights are all drawn by the game, so **don't paint any of those in**.

## What can change and what can't

**Free to change:** colours, materials, textures, lighting mood, the style of every building, tree, container and prop, and all decoration outside the playable area.

**Must stay exactly in place, same size:**
1. **The playable area.** Its edges are the green dashed line on the layout images.
   - **Town, Junkyard and Docks:** the green area is the arena floor. Keep it **flat, open and calm**, with no props, buildings or strong patterns inside it. Obstacles and hazards spawn there at random, and the cars must stand out against it.
2. **The Depot:** every container wall (red circles), both pairs of bomb sites A and B, the bomb drop points and the barrel spots (pink).
3. **Foundry District:**
   - every building footprint, wall and tank (red), and the upper parking deck and bridge (blue)
   - ramps (white) and covers cars hide under (purple)
   - roads and junctions
   - **The 21 Delivery addresses** (yellow) must still look like their names: red-awning bakery, yellow diner, blue bookshop, corner florist, market pharmacy, hardware store, green garage, blue repair shop, red body shop, grey tyre bay, warehouse loading bay, silver tank farm, copper tank works, pump house, storage shed door, parking deck roof and lower level, yellow wash bays, scrapyard office, yellow gantry crane, container gate. Players have to recognise these from memory.
   - The STAGING lot in the middle (the Delivery depot).

## Look

- The same view as now: top-down with a slight lean, so you see the tops and a little of the south face of tall things. Keep the same angle.
- Light from the upper left, with soft shadows falling to the lower right, as now.
- Match the new cars: a clay and toy look, soft bevels, satin surfaces, clean shapes. Muted floors, with colour in the scenery.
- **No cars, people, text, UI or logos.** The only exceptions are road and floor markings already there: lane lines, crossings, STAGING, and A/B on The Depot.

## Deliverables

### Step 1 · Style frames (all five maps)
One image per map, any size, showing the new look. These are for picking a direction only.

### Step 2 · Full-size repaint, one map at a time, Town first
- `town_new.png` at **exactly the same pixel size** as `town_current.jpg` (2752 × 1943). Make it as an edit of the current image so the layout lines up.
- **If your image tool can't output that size**, repaint the tiles in `tiles/` instead.
  - Each tile overlaps its neighbours by 128 px. Positions are in `tiles/tiles.json`.
  - Return every tile at **exactly its original pixel size**, using the same names with `_new` added, e.g. `town_tile_r1c1_new.png`. Resize back with Python if your tool changes the size.
  - Keep the style identical across tiles so the seams blend. I'll stitch them.
- **Foundry District is layered.** See the next section.
- **Optional, Waves maps only:** restyled obstacle sprites from `obstacles/`, at the same pixel size, on a transparent background, top-down with the same orientation.

## Foundry District: three aligned layers

Cars drive behind buildings, under roofs and gantries, and over the bridge and parking deck. To make that work, the game builds Foundry from layers:
- It draws the **ground**.
- It cuts **every structure** out of the **full scene** as its own piece, and stacks those pieces with the cars.
- When a car drives under a roof or cover, it fades that structure and shows the **lit floor** underneath.

The current version of each layer is in the pack:

| Layer | Current file | What it shows |
|---|---|---|
| Full scene | `foundry_current.jpg` | Everything: ground plus all structures. |
| Ground | `foundry_current_ground.jpg` | The floor with **every structure removed**: all buildings, sheds, tanks, containers, the gantry, the bridge, the parking deck, garages, shops, the wash bays and trucks. **Keep the shadows those structures cast on the floor.** Roads, lot floors, markings, trees and planters stay. |
| Lit floor | `foundry_current_lit.jpg` | The same floor as the ground layer, but **without the structure shadows**. This is what shows under a roof when a car is inside. |
| Structures guide | `foundry_structures.jpg` | Every structure highlighted in pink. These are the pieces that are removed in the ground and lit-floor layers. There are 32. |

Deliver all three, at exactly 4114 × 2732, or as tiles (`foundry_tile_*`, `foundry_ground_tile_*` and `foundry_lit_tile_*`, all at the same positions):
- `foundry_new.png`: the repainted full scene.
- `foundry_new_ground.png`: an **edit of `foundry_new.png`** with every pink structure removed. Paint the floor underneath and keep the structures' shadows.
- `foundry_new_lit.png`: an **edit of `foundry_new_ground.png`** with only those shadows removed.

Every structure must keep **exactly the same outline**, including the part of its south face you can see, because I cut the pieces out along those outlines. Small changes are OK; I recut the pieces from the difference between the full scene and the ground.

## Alignment check (run in Python before sending each map)

1. The output is exactly the same pixel size as `*_current.jpg`.
2. Draw the coloured outlines from `*_layout.jpg` over your new image and save it as `<map>_check.jpg`. Every wall, footprint, road edge and playable-area edge should sit on the same feature as before.
3. **Town, Junkyard and Docks:** inside the green area, the floor has no props, and its brightness varies by less than about 15%. Report the min and max brightness.
4. **Foundry:**
   - Compare full and ground. Pixels that differ (by more than 24 levels) must fall almost entirely inside the pink structures in `foundry_structures.jpg`, or in their shadows. Report the share outside; it should be under 1%.
   - Compare ground and lit. The only differences are the structure shadows.
   - Include a check image showing the differences between full and ground, in pink, over the guide.

Send each map as one zip: `town_maps.zip`, then `junk_maps.zip` and so on. Include the check image and the numbers.

## Not needed
No code, collision data, sprite packing, lighting passes or night versions.
