# AGENTS.md — working on bloodrig

Recipes (JSON) to rigged, animated characters, creatures, things and skills, in Blood `v0.0.25`. Read `README.md` first for what it does.

## Working
```sh
tools/check.sh                                       # before every commit: types, tests, schema files, the samples in tests/, same file twice
tools/blood.sh blood --all-errors check              # quick
tools/blood.sh blood bench                           # what each step costs; compare before and after a change
tools/blood.sh ./target/bloodrig build tests/person.json --sheet out/check.png    # look at it, always
```
Blood changes fast: `blood guide`, `blood guide std` and `blood map --sig 'std.json.*'` know this version, older examples do not.
- A closure that captures something can only be passed straight to a call, not kept in a variable: make it a function.
- Library calls that touch the system live in `src/io.blood` only.

- Films: `film/`. Somebody who wants a film gets a `story.json` (`film/README.md`), never a change in `film/src`. Something a story cannot say yet is a new key in `script.blood`
  and `play.blood`, for every story, with a line in that README and a check.

## Rules
- **Same recipe, same bytes.** No clock or chance in geometry, movement or files.
- **One list of options** (`src/spec.blood`, `src/shapes.blood`, `src/style.blood`, `src/skill.blood`): the reader and the schema both use it. After a change write the
  schema files again with `bloodrig schema character|outfit|monster|creature|thing|skill`.
- **Refuse, never guess**: unknown keys, values and flags are errors that name the choices.
- **The skeleton stays KayKit's** (`src/rig.blood`): names, order of the first 23 bones, rest rotations. Extra bones come after them.
- No KayKit meshes in here, only skeleton and movements (CC0). `src/clips.blood` is written by `tools/clips/extract.blood`.

## Making parts (`src/figure.blood`, `src/gear.blood`)
- Work in **base units**: a KayKit adventurer in T-pose, soles at y 0, hips 0.41, shoulders 1.11, chin 1.21, top of the head 2.23. Front is
  +Z, its left is +X. `emit` warps a part to the body of the recipe, so never use recipe measures yourself.
- Tools in `src/build.blood`: `add_loft` (rounded boxes), `add_shell` (anything with an opening or an edge: helmets, hair, skirts, capes,
  shields), `add_tube` (horns, locks, straps), `add_plate`, `add_box`, `add_ball`. Each makes something closed.
- `head_sheet` and `torso_sheet` follow the skull and the body at a distance: use them for whatever lies on top.
- `crease` is the angle above which an edge is hard: 20–35 for blades and visors, about 45 for clothes, 60 for round things.
- Bones: `rigid(bone)` for armour and gear, `torso_skin()`, `arm_skin()`, `leg_skin()` for what bends.
- Gear is made in the hand's slot: +Y along the blade, X across it; a shield faces +Z.
- Parts of the body that stand on the floor come before `body_verts` is set, gear after it.

## Kinds, and where they live
| kind | source | what it is |
|---|---|---|
| character | `spec`, `rig`, `figure`, `plate`, `gear`, `extras` | a person on the KayKit skeleton |
| outfit | `outfit` | pieces of characters by slot; `look_in(spec, slot)` gives the look that goes for a slot |
| monster | `monster`, `beasts`, `bugs`, `odd`, `heads` | 62 species with dials |
| creature, thing | `free`, `shapes` | parts from the recipe; bones and movement follow from their `role` |
| skill | `skill` | layers of pieces in time |

`hold.blood` puts arms and hands where they belong with what they hold (a new weapon needs a line in `way_of`). `sense.blood` looks at a finished model for what cannot be (floating, falling, in the way); its words go to an AI, so give a place, a measure and what to do. `drape.blood` finds out what hangs: soft parts with a free lower end, plates in a circle, chains, and what sits on them; nobody has to say so. `loose.blood` gives that its bones and swings it while a movement is baked, with every limb of the body as something solid (`physics` on a part overrules). `touch.blood` looks a whole movement through for what the weapon goes through (the other hand, what it holds, the body), finds the hands another way round, smoothly, and tries another blow when that is not enough. `trunk.blood` measures the body behind what hangs, with belt and plates, and a robe that swings itself, and keeps scarves and beards outside; `drape.blood` also finds small wings that beat. `tame.blood` does for creatures what `touch.blood` does for people: every movement is looked at with the real shape and goes only as far as that body can; it also lets what has real wings fly. **All of this goes by shape, never by name or species**: try a change on bodies nobody made before. `mix.blood` makes recipes from recipes: crowds, morphs, lighter ones; it works on
the JSON itself, so a new option takes part by itself when it is a number, a colour or a list of them. `page.blood` fills the pages of `web/` that `tools/viewer.sh` puts into `viewer.blood`.

`web.blood` + `web/bloodrig.js`: the engine in a page. `web/index.html` (studio, with the recipes of `recipes/`) and `web/mix.html` are the public page on GitHub Pages: look at both in a browser after a change to them. `stage.blood` + `web/artist.js` draw on the graphics chip: they repeat the light of `render.blood`, so change both and
compare their pictures. After any change to the engine run `tools/wasm.sh`; `check.sh` compares.
In `figure.blood` never read `spec.look` for something that belongs to a slot, and draw inside `dye`, or a hybrid gets the wrong shape or colour.

`style.blood` holds light and surface: **free numbers, never a list of looks.** `guide.blood` is what an AI reads; `make.blood` asks it.
`surface.blood` holds the materials; `web/artist.js` has the same tiles and numbers (`surfaces`, `FEEL`): change both, then write `web/surfaces.webp` anew from `surfaces()`.
A new option is only finished when the guide explains it: the guide is the real interface.
Every fault message must tell an AI how to do it right, because it goes straight back to it.

`bloodrig make` runs on the host (it needs an AI), not in the toolchain container. Every wish is a few calls to an AI that
somebody pays for: try a handful at a time, not a batch.

## The house look
Without `style` everything looks like a toy with big shapes, soft edges and matte colours. If a detail does not read at 100 pixels, leave it out.

## Checking a character
1. Sheet (`--sheet`): four turns, then four moments of each movement. Nothing through anything, nothing loose, feet on the ground.
2. Hero with `--transparent --outline 3`: does the outline alone tell who it is?
3. Something new in the `.glb` itself: open it in Blender and run the Khronos validator.
