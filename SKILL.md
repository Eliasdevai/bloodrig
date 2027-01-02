---
name: bloodrig
description: Make rigged, animated 3D game models (characters, monsters, creatures, weapons, props) and spell effects from a short JSON recipe, as .glb, sprite sheets, a web page or a short film. Use when somebody asks for a 3D model, game character, enemy, creature, item, sprite sheet, spell effect or animated scene in a stylised look. Not for realistic people or for editing an existing mesh.
---

# Using bloodrig

You write a recipe, a small JSON file. `bloodrig` checks it and builds the model with bones, movements and materials. You never touch vertices.

## Once
The program is `target/bloodrig` in this folder, or `bloodrig` where it was downloaded (Linux: the release on GitHub). If it is nowhere, build it (needs Docker):
```sh
docker build -t bloodrig-toolchain:0.0.25 tools/docker
tools/blood.sh blood build --release -o target/bloodrig
```

## Every model
1. **Read the guide first:** `target/bloodrig guide`. It has every key, its reach and examples. Do not write a recipe from memory.
2. **Write the recipe** to a file. Start from the nearest example in the guide or from a preset (`{"spec": 1, "name": "grok", "preset": "orc"}`) and change only what the request asks for.
3. **Check it:** `target/bloodrig check my.json`. A wrong key is refused with the choices. What floats, falls over, or goes through the floor or the head is told with a place and a measure. Mend it until it says `fine`.
4. **Build and look:** `target/bloodrig build my.json --hero my.png --sheet my_sheet.png`, then open the pictures. The hero shows it standing, the sheet shows it from four sides and in every movement.
5. **Improve it** once or twice, largest things first: outline and proportions, then the main shapes, colours, surfaces, small things.
6. **Hand it over:** `target/bloodrig build my.json --glb my.glb --view my.html`. Give the recipe too: it is what can be changed later.

Do not use `bloodrig make` yourself: that starts another AI to write the recipe, and you are the one writing it.

## Which kind
| asked for | `kind` |
|---|---|
| a person, or anything that stands and fights like one | leave it out (character) |
| a known animal or monster: wolf, dragon, slime | `monster` |
| any other body | `creature` |
| weapon, chest, tree, building | `thing` |
| parts of several characters on one body | `outfit` |
| a spell, blow or trap | `skill`: build it with `bloodrig skill my.json --glb my.glb --sheet my.png` |

## What goes wrong most
- **Non-humanoid heads & elemental/organic bodies.** Do not try to hide the round human skull or cloth suit under stacked parts. Use `look.head: "none"` to sculpt any custom head shape on `head` (flared tree-stump, robot, alien, pumpkin, crystal), `look.mesh_style: "plain"` with `look.hide` (`wood`, `stone`, `slime`, `metal`, `scales`, etc.) for a clean bare body with no belt/loincloth/shoes, and `style.crag` (0.3..1.0) for rugged bark or stone across the whole body.
- **Arms.** Leave them alone in an `idle` of your own. `look.hold` and `look.hold_l` place the hands; `tray` is the open palm. Guessed degrees look forced.
- **Too plain.** A likeness of a picture takes 50 to 120 parts, not five.
- **Too much glow.** A few small parts, never a whole body.
- **Cracks, lava and rust** are for requests they fit. A farmer has none.
- **Gold under blue light** turns green: use a warm or white rim.

## A film
Asked for a video, a trailer or a scene? **Do not change any code.** Write a `story.json` beside the recipes and read `film/README.md` first: it has every key and an example. Then
`film/check.sh my/story.json` until it finds nothing wrong, `film/look.sh my/story.json 2,5,9` and look at the pictures, and `film/make.sh my/story.json my.mp4`. Linux with an Intel or AMD chip, and Docker.

## More
```sh
bloodrig crowd orc.json --count 50 --seed 42 --out orcs     # many of a kind, nobody the same
bloodrig morph a.json b.json --steps 8 --out steps          # from one to another of the same kind
bloodrig build hero.json --wear axe.json --glb hero.glb     # a thing with "worn" on a character
bloodrig build hero.json --frames sprites --outline 3       # sprites and frames.json
bloodrig build hero.json --glb hero.glb --lod 3             # lighter versions beside it
```
In a game: `web/three.js` for Three.js, `tools/godot/bloodrig.gd` for Godot 4. To change the engine itself, read `AGENTS.md`.
