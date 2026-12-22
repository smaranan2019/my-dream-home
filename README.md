# My Dream Home

A 15 × 16 m home, modelled in [Sculta](https://www.npmjs.com/package/sculta-3d) from a hand-drawn plan.

- `floor-plan.svg` / `.png` – the labelled layout
- `model/lib.sculta` – shared shapes, colours and materials
- `model/<room>.sculta` – one file per room, in floor-plan coordinates (`shell` is the walls and windows)
- `glb/` – the built models
- `stills/` – rendered photos of each room

## Walk through it

```bash
python3 tools/serve.py
```

Open http://localhost:8770. It starts as a walk-through, with 3D and Plan views at the top right.

- `index.html`, `css/home.css` – the page
- `js/home.js` – views, walking, doors and lighting
- `js/plan.js` – rooms, starting spots, lamps and doors
- `js/walkmap.js` – where you can and cannot walk

## Rebuild the models

```bash
model/build.sh            # everything
model/build.sh kitchen    # one room
```

## Render the stills

```bash
python3 tools/serve.py
```

Open http://localhost:8770/stills.html?shot=kitchen&samples=260&w=1200 and the picture is saved to `stills/`.
Shots: entry, kitchen, living, music, gym, gymwindow, alley, office, closet, master, lounge, massage, bath, guest, wet, laundry, partner, partnerbed.
Add `&then=living,gym` to render more afterwards. http://localhost:8770/stills/ shows them all.

## Modelling note

Give each `inst()` its own shape. If two `inst()` lines in a room share one, only the last is exported.
