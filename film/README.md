# film

A film program in Blood. It draws with the graphics chip (OpenGL ES), composes the music, and writes the `.mp4` itself: H.264 by the part of the
chip that makes video, AAC and the file by its own code. No browser, no ffmpeg, no C.

```sh
film/make.sh promo.mp4          # the whole film, into out/film/
film/look.sh 2.6,7.8,21.5       # only the pictures at those moments (ffmpeg lays them side by side)
film/check.sh                   # goes through all of it without drawing: who is inside whom?
```

`make.sh` refuses to make a film that `check.sh` finds something wrong with.

What it needs: Linux and an Intel or AMD graphics chip that makes H.264 (VA-API). The programs of the chip (`glsl/`) are in its own language.
`src/story.blood` is the film: who does what when, what he feels, and where the eye is. `cast/` and `set/` are ordinary bloodrig recipes.
`data/letters.gz` is a picture of the letters of DejaVu Sans Mono; everything else is made while it runs.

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
