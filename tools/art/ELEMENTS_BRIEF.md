# Scrap Arena · map elements brief

## Paste this into chat

> I'm attaching the map elements from my game Scrap Arena: hazards, pickups, obstacles and props. Please redraw them as sprites in the same clay toy style as the new cars, following this brief. Start with the **hazards** (barrel, oil, puddle, crusher) and send them as one zip before doing the rest.

---

## What's in the pack

- `current/` has a screenshot of every element as it looks in the game now, plus the existing obstacle and boss pictures.
- `current/phone_screenshot_junkyard.jpg` shows how small things look in play. A car is about 52 game units long.
- Most of these elements are drawn by code today, as flat shapes and gradients. That's why they look plainer than the new cars. Your sprites will replace that code.

## Rules for every sprite

1. **PNG with a transparent background.** No floor, no background colour.
2. **The same view as the cars:** top-down with a slight lean, so you see the top and a little of the south face of tall things. Light from the upper left.
3. **No ground shadow.** The game draws its own. The exception is flat decals (oil, puddles, goo), which are just the decal.
4. **Scale: 8 px per game unit**, the same as the new cars. The sizes below are already worked out.
5. Clean edges against the transparency, with no halo or glow, unless the item says otherwise.
6. **Keep each item's footprint.** The collision size in the game stays the same, so the solid part of the sprite must fill the size given.
7. Same clay look as the cars: satin surfaces, soft bevels, chunky shapes, readable at small size.

## 1 · Hazards (do first)

| File | Canvas (px) | What it is |
|---|---|---|
| `barrel.png` | 256 × 320 | Explosive red barrel, 26 units across. The top shows a yellow warning triangle; a yellow band runs round the side. The game handles the explosion. |
| `oil_1.png`, `oil_2.png`, `oil_3.png` | 768 × 768 | Flat oil slick decal, about 80–90 units across. Glossy black with a faint rainbow sheen and a few small separate drops. An irregular blob, filling about 85% of the canvas. Three different shapes. |
| `puddle_1.png`, `puddle_2.png`, `puddle_3.png` | 832 × 448 | Flat water puddle decal, an oval about 100 × 48 units. Clear blue-grey water with a soft darker damp rim. The game adds the ripples and splashes, so draw it still. Three different shapes. |
| `crusher_base.png` | 1104 × 784 | The Junkyard car crusher's **floor plate**: 124 × 84 units of grooved steel, inside a yellow and black hazard-stripe border 7 units wide. Seen from above, flush with the ground. |
| `crusher_base_warn.png` | 1104 × 784 | The same plate with the stripe border in **red and black**. It flashes between the two before the crusher drops. |
| `crusher_head.png` | 992 × 672 | The **crushing block** that comes down on the plate: 124 × 84 units of heavy steel, with a yellow and black stripe along its front edge and bolts at the corners. The game draws it raised and lowers it. |
| `crusher_pillar.png` | 96 × 912 | One of the two upright side pillars the head slides on: 12 units wide and about 114 units tall in this view. The game uses it on both sides. |

## 2 · Pickups

| File | Canvas (px) | What it is |
|---|---|---|
| `pickup_repair.png` | 256 × 256 | A **green** round token, 28 units across, with a wrench icon. |
| `pickup_armor.png` | 256 × 256 | The same token in **light blue** with a shield icon. |
| `pickup_nitro.png` | 256 × 256 | The same token in **orange** with a lightning icon. |
| `scrap_1.png`, `scrap_2.png`, `scrap_3.png` | 128 × 128 | Small scrap bits that wrecked cars drop: a hex nut, a bolt and a small gear, about 12 units across. |
| `bomb.png` | 192 × 224 | Bomb Run's bomb: a round black bomb about 20 units across with an orange band, standing upright, with a short fuse and no flame. The game adds the glowing fuse, the amber ring and the arrow. |

Keep the three pickup colours (green, light blue, orange). Players learn them.

## 3 · Obstacles (Town, Junkyard, Docks)

Redraw the 18 files in `current/obstacles/` (tires, crates, wrecks, barriers, drums, slabs, crushed cars), with the same names.
- **Make each one 5× the pixel size of the current file**, with the same proportions. For example, `town_tires.png` is 77 × 66 now, so make it 385 × 330.
- Keep the same arrangement of pieces: a tyre stack stays the same stack, a barrier the same long barrier. The game's collision is built from those shapes.
- Each map has its own flavour: Town is tidy city clutter, Junkyard is rusty scrap, Docks is shipping gear.

## 4 · Optional

| File | Canvas (px) | What it is |
|---|---|---|
| `boss_crane.png`, `boss_dozer.png`, `boss_twin.png` | 1200 × 750 | Redraws of the three boss vehicles in `current/bosses/`, at 2× size, facing the same way, same silhouette. |
| `spikes.png` | 576 × 128 | A dropped spike strip: 70 × 14 units, a dark strip with silver spikes and a thin yellow edge. |
| `goo.png` | 720 × 720 | A sticky green goo puddle decal, about 88 units across. |
| `smoke.png` | 512 × 512 | A soft grey smoke-bomb cloud. Soft edges are fine for this one. |

## Checks before sending

1. Every file is the exact canvas size listed and has real transparency, not a white or checkered background.
2. No drop shadows, except where the item says otherwise.
3. Put everything in a contact sheet (`elements_check.png`) on a mid-grey background, at the same scale side by side, with a 52-unit car outline for reference (416 px long).

Send in this order: `hazards.zip`, then `pickups.zip`, then `obstacles.zip`, then `optional.zip`.
