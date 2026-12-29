// Recipes straight into a Three.js scene:
//   import { bloodrig } from './three.js'
//   const orc = await bloodrig({ preset: 'orc' })
//   scene.add(orc.scene); orc.play('walk')             then orc.update(seconds) for every picture
// `three` and `three/addons/` are your own, through your bundler or an import map.
import { AnimationMixer, LoopOnce } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { load } from './bloodrig.js'

const ONCE = /^(attack|cast|hit|die|cheer|open|roar)$/
let engine
const reader = new GLTFLoader()

/** Builds a recipe on this device. The answer has scene, clips, play(name, seconds to change over) and update(seconds). */
export async function bloodrig(recipe) {
  const bytes = (await (engine ??= load())).glb(recipe)
  const { scene, animations } = await reader.parseAsync(bytes.buffer, '')
  const mixer = new AnimationMixer(scene), actions = Object.fromEntries(animations.map((a) => [a.name, mixer.clipAction(a)]))
  scene.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false } })
  let now
  const made = {
    scene, mixer, clips: Object.keys(actions),
    play(name, fade = 0.15) {
      const next = actions[name]
      if (!next) throw new Error(`there is no movement '${name}' (choose from: ${made.clips.join(', ')})`)
      if (ONCE.test(name)) { next.setLoop(LoopOnce); next.clampWhenFinished = true }
      next.reset().fadeIn(now ? fade : 0).play()
      if (now && now !== next) now.fadeOut(fade)
      now = next
      return made
    },
    update: (seconds) => mixer.update(seconds),
  }
  return actions.idle ? made.play('idle') : made
}
