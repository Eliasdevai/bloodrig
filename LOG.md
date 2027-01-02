# Changelog

## 0.13.0 — 2027-01-02

- Films from a file: `film/make.sh story.json film.mp4`. Who, what they do, the camera, text, music and the world round them in JSON; any recipe can play in it. Wide, screen or
  portrait. `film/check.sh story.json` plays it without drawing and tells what will look wrong, where in the file, and what to write instead. `film/stories/blue_wyrm` is an example.
- Blows in a film count when the blade meets the real skin, and no longer the air under somebody who flies.
- The rune paladin carries his sword beside his leg, in the studio and the arena too; he walked with it over his head.
- A logo: a b of three bones (`docs/logo`).

## 0.12.1 — 2027-01-02

- `rig.live(recipe)`: a figure that somebody plays, made anew for every picture. Feet stay where they stand, blows go through the whole body and land when the blade is there,
  archers draw the bow, a dragon breathes fire.
- `web/arena.html`: a small example of it, to walk and fight in: https://eliasdevai.github.io/bloodrig/web/arena.html

## 0.12.0 — 2027-01-02

- One way of moving for everything that is exported, drawn or filmed: people walk on straight legs over heel and toes, their run leaves the floor, empty arms hang, and
  what they carry goes along with the body (`src/gait.blood`, `src/natural.blood`). Arms and what they hold stay out of the clothes (`src/aware.blood`).
- Half bones at every joint for figures in a film: an elbow stays round (`src/fine.blood`).
- `bloodrig facts`: when and where the blows of a model land and how far its steps go, for whoever plays the clips of a `.glb`.
- `film/`: a film program. It draws with the graphics chip, composes the music and writes the `.mp4` itself (H.264 by the chip, AAC and the file in Blood). Staged fights
  (`src/duel.blood`), bodies that are solid (`src/contact.blood`), crowds, fire, text that melts. Linux with an Intel or AMD chip; the story is still written in code.
- Building is a little slower than before: an orc takes 0.25 s instead of 0.21, fifty of them 8.9 s instead of 6.5.

## 0.11.0 — 2026-12-31

- `look.mesh_style` `plain`: a bare body of its hide alone, for treefolk, golems, statues, robots.
- `look.head` `none`: no ready-made skull, so any head can be built from parts and still moves along. Helmets and horns can go on it, or be empty: living armour.
- `style.crag`: the whole body rugged, with a grain in wood; what the hands hold stays as it is. Rugged wood of a part has that grain too.
- The studio and the mixer are a page to try in the browser: `index.html`, with 26 recipes, and a slider for `crag`.
- `tools/validate-glb.sh`: `check.sh` runs the glTF-Validator of Khronos when it is there.
- License: AGPL-3.0 since 2026-12-30, with an exception for all that bloodrig makes (`LICENSE-EXCEPTION`).

## 0.10.0 — 2026-12-30

- Creatures go no further than their own body allows: `src/tame.blood` looks at every movement with the real shape and shortens steps, passes paws beside each other,
  opens arms or folds wings less where parts would go through each other. By shape, so it holds for bodies nobody has made yet.
- What has real wings flies: always on two legs or none, and to get anywhere on more. `flies` false (monster) or gait `ground` keeps it down; gait `soar`.
- Strike `beam` with a part of role `beam`: a ray that is only there in the blow. For a UFO, burning eyes, breath.
- `src/trunk.blood`: scarves, ties, stoles and long beards stay outside the body, the belt, and a robe that swings itself. Ribbons no longer spin like strings.
- Small wings on what lies in an open hand beat; `physics` flap does it anywhere.
- Every movement begins and ends exactly as the figure stands. Arms that a recipe's own `idle` puts where no arm can be are put right.
- A weapon finds its way round in smaller steps where it still touched. Long shafts for two hands stand on the floor.

## 0.9.5 — 2026-12-30

- Hard things keep out of each other's way: `src/touch.blood` looks through every movement of a person for a weapon that goes through the other hand, what that
  holds, or the body, and moves the hands round it in time.
- A blow from above on one's own side, for whoever carries something in the other hand or has a head too big for a sweep; the better of the two is chosen by measuring.
- `check` tells what still goes through something in a movement.

## 0.9.4 — 2026-12-30

- What is held `shoulder` lies on the shoulder, wherever that is, with the edge away from the head; in a run it slants beside the body.
- Any long shaft of one's own stands on the floor and goes along like a staff, not only a spear or a staff.
- What lies on a palm keeps clear of gloves and bracers: the forearm goes down from it and it moves out onto the fingers.
- `check` and `make` see more: a weapon nobody could hold like that, and what goes through the head in a walk or a run.

## 0.9.3 — 2026-12-30

- Cloth that a recipe draws through a body is laid over it, with its trims, before anything moves; and it rubs against the body it lies on.
- A sheet hangs when there is air behind its lower edge, not only when it ends below the body: a cloak on the back of a spider swings now.
- Trims bend with their cloth.

## 0.9.2 — 2026-12-30

- What hangs gets bones by itself, on anything: `src/drape.blood` looks at shape and stuff and finds skirts, aprons, cloaks, rags, braids, chains and hip plates in
  the parts of a recipe. Pockets, buttons and trims go along, and so does whatever a recipe hangs on them. `physics` is only needed to get something else; new: `none`.
- Every limb of every being is solid for cloth and chains, not only the legs of people. Flat plates of cloth can bend.
- A part of a character can hang on another part by its name.
- `tools/bloodrig.mjs`: the engine with Node, for Mac and Windows.

## 0.9.1 — 2026-12-30

- Legs no longer go through clothes. The ready-made robe, tunic, loincloth and hip plates hang on a ring of twelve strips with bones, and the cape on five;
  thighs, shins and feet (and arms, for a cape) are solid and push the cloth out before them.
- A spear or staff is carried upright in a walk, like a walking stick, and leans ahead in a run; it used to swing round like a baton.
- A cape over plate armour hangs clear of the shoulder blades.

## 0.9.0 — 2026-12-30
First public version.
- Characters, monsters, creatures, things, outfits and skills from one JSON recipe, as `.glb`, sprites, pictures or a page to turn them round in.
- Ten materials with relief, in pictures, on the graphics chip and in the `.glb`. Cracks that hold lava or rust.
- Chains, cloth and hair are simulated while a movement is baked.
- Hands hold what they have as it should be held; `bloodrig check` tells what floats, falls or is in the way.
- `make` from a sentence or a picture, `crowd`, `morph`, `--lod`.
- The same engine as WebAssembly, loaders for Three.js and Godot 4, and `SKILL.md` for AI agents.
