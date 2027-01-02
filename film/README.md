# film

A film program in Blood. It draws with the graphics chip (OpenGL ES), composes the music, and writes the `.mp4` itself: H.264 by the part of the
chip that makes video, AAC and the file by its own code. No browser, no ffmpeg, no C.

## A film of your own: `story.json`

**Never change the code for a film.** Write one file, next to the recipes of who is in it, and let the checker tell what is wrong:

```sh
film/check.sh my/story.json                      # plays it in a second or two without drawing, and says what will look wrong and how to put it right
film/look.sh  my/story.json 2.6,7.8,21.5         # pictures at those moments → out/film/look.jpg. Look at them
film/make.sh  my/story.json my.mp4               # the film → out/film/my.mp4
film/make.sh  my/story.json my.mp4 - - portrait  # the same story for a phone; check it in that shape too: film/check.sh my/story.json portrait
```

`stories/blue_wyrm` is a whole film to start from. Say *what* happens; steps, blows, wounds, splashes, sound and music follow from it.

```json
{
  "film": 1, "seconds": 12,
  "world": {"moon": "#8FD0FF", "night": "#1E3A6A", "water": "#0A4A6A", "light": 1.5},
  "set": [{"recipe": "pillar", "at": [-6, -4]}],
  "cast": {
    "knight": {"recipe": "knight.json", "at": [0, 4], "looks": "orc"},
    "orc": {"recipe": "orc.json", "at": [0, -3], "looks": "knight", "from": 2}
  },
  "acts": [
    {"at": 4, "who": "knight", "do": "run", "to": "orc"},
    {"at": 7.5, "who": "knight", "do": "attack", "on": "orc", "kills": true},
    {"at": 9.5, "who": "knight", "do": "cheer"}
  ],
  "camera": [{"at": 0, "see": "knight", "far": 7, "round": 30}, {"at": 5, "see": ["knight", "orc"], "far": 9, "round": 80}],
  "texts": [{"text": "one of them owes money.", "from": 0.5, "to": 3}],
  "music": [{"at": 0, "mood": "dread"}, {"at": 4, "mood": "fight"}, {"at": 9, "mood": "triumph"}]
}
```

Seconds are those of their world (slow motion makes the film itself longer). Places are metres, `[x, z]` on the floor or `[x, y, z]`; the floor is a pool at y 0. `+z` is
in front, `-z` the background, `+x` to the right. Turning is in degrees: 0 looks to `+z`, 90 to `+x`.

| | |
|---|---|
| `shape` | `wide` (2.35:1), `screen` (16:9) or `portrait` (9:16). The same height is seen in all of them |
| `world` | colours `moon`, `night`, `water`, `key` (light on who plays), `back` (from behind), `fill` (shadows), `fire`; `moon_size`, `moon_at` [round, high] in degrees (0 is behind the stage, 90 right); `mountains`, `town` true or false; `light` 0.1–4, `haze` 0–1, `ash` 0–3; `thunder` [moments] |
| `set` | `recipe`, `at`, `turn`, `size`, `deep` (how far it stands in the water). `pillar`, `arch`, `blade`, `tree`, `ribs` come with the program; anything of kind `thing` works |
| `lamps` | at most 3: `at` [x, y, z], `power` |
| `cast` | at most 8: `recipe` (a file beside the story, or the recipe itself), `at`, `looks` (a name, a place or degrees), `from` (when he comes), `comes` `rises` out of the pool or `stands`, `ends` `lies` or `melts` when he dies, `bleeds` `blood` or `sparks` |
| `acts` | `at`, `who`, `do`; in order of time. `walk`, `run` need `to` (a name or a place; `stop`: how many metres before it). `attack`, `shoot` (`shots`), `breathe` (`seconds`; who has a mouth) need `on`; `hard` 0–1, `kills` true. `look` `to`; `cast`, `cheer`, `hit`, `die`, `stand`, or a clip of his own recipe |
| `camera` | `at`, `see` (a name, several names or a place); then `far`, `round`, `up` from there (`round` 0 looks from `+z`), or `from` [x, y, z]; `wide` in degrees, `blur` 0–1, `roll`. It goes smoothly from one to the next; `"cut": true` jumps |
| `crowd` | `recipe`, `many`, `at` (the middle of the front row), `wide`, `looks` [x, z], `from`, `vary` 0–1 (nobody the same), `cheers` [[from, to]] |
| `slow` | `from`, `to`, `speed` |
| `texts` | `text` (one line, plain letters), `from`, `to`, `where` `top`, `middle` or `bottom`, `size` (part of the height of the picture) |
| `music` | `at`, `mood`: `silence`, `quiet`, `dread`, `march`, `fight` (every blow lands on a beat), `sad`, `triumph` |
| `sounds` | `at`, `sound`: `roar`, `splash`, `steel`, `fire`, `boom`, `crowd`; `loud`. Steps, blows, shots, fire and thunder make their own |

The checker knows: who does not get there in time or stands too far away for a blow, a blade that misses the real skin, acts for the dead and for who is not there yet, a head
out of the picture, scenery or a body in front of the lens, text that does not fit, a weapon carried over the head. At the end it says how fast everybody walks and how far he
reaches: plan with those numbers. It does not know whether a film is beautiful, whether a picture is too dark, or whether an arm grazes a robe: look at the pictures.

Not in a story yet: faces that change, what somebody has in his hands changing, and floors other than water. The first film (`src/story.blood`) has those, in code.

## The first film

```sh
film/make.sh promo.mp4          # the whole film, into out/film/
film/look.sh 2.6,7.8,21.5       # only the pictures at those moments (ffmpeg lays them side by side)
film/check.sh                   # goes through all of it without drawing: who is inside whom?
```

`make.sh` refuses to make a film that `check.sh` finds something wrong with.

What it needs: Linux and an Intel or AMD graphics chip that makes H.264 (VA-API). The programs of the chip (`glsl/`) are in its own language.
`src/story.blood` is that film, in code: who does what when, what he feels, and where the eye is. `cast/` and `set/` are ordinary bloodrig recipes.
`src/script.blood` reads a story, `src/play.blood` plays it. `data/letters.gz` is a picture of the letters of DejaVu Sans Mono; everything else is made while it runs.

## Before the first draft of a new film
What was learnt the hard way, so that the first draft is good:
1. **One story, told by causes.** Write it in six sentences first. Every line of text on the screen changes what can happen next. Never swap the story for an effect.
2. **Everybody is solid.** A blow lands, is stopped or misses; what lands leaves a mark and hurts. Nothing goes through anybody, not even one's own sword.
3. **One eye that never cuts**, close enough to see a face. Heads and texts stay inside the picture.
4. **A face for every moment:** look, feel, then move. Somebody without a mood is a doll.
5. **Two colours of light** that answer each other, and something far away behind everything: a place, not a void.
6. **The speed of real bodies.** Movements take as long as their clips (`clip_frames`, never `frames_in`), a crowd is never in step, and no more than six steps a second.
7. **Music last**, laid on the blows, with silence before the greatest one.
8. Look at a sheet of the whole film (`look.sh`), not at the finest pictures of it. A build that fails must stop the script.
