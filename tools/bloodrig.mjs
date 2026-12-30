#!/usr/bin/env node
// bloodrig on any computer with Node 18 or newer (Mac, Windows, Linux): the same engine as WebAssembly, so the same files.
// The program for Linux does more: pictures, sprites, a page to turn the model round in, crowds, morphs.
import { readFile, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { load } from '../web/bloodrig.js'

const HELP = `Usage:
  node tools/bloodrig.mjs make "a vampire with a spear" [--glb out.glb] [--ai "command"]
  node tools/bloodrig.mjs build recipe.json [--glb out.glb]
  node tools/bloodrig.mjs check recipe.json
  node tools/bloodrig.mjs guide`

const [what, first, ...rest] = process.argv.slice(2)
const option = (name) => { const i = rest.indexOf(name); return i < 0 ? undefined : rest[i + 1] }
const stop = (why) => { console.error(why); process.exit(1) }

/** Asks the AI: the question goes in on stdin, the answer comes out on stdout. */
const ask = (command, question) => new Promise((done, fail) => {
  const p = spawn(command, { shell: true, stdio: ['pipe', 'pipe', 'inherit'] })
  let out = ''
  p.stdout.setEncoding('utf8').on('data', (d) => { out += d })
  p.stdin.on('error', () => {})
  p.on('error', fail).on('close', (code) => (code ? fail(new Error(`the AI stopped with ${code}: ${command}`)) : done(out)))
  p.stdin.end(question)
})

const recipeIn = (answer) => answer.slice(answer.indexOf('{'), answer.lastIndexOf('}') + 1)

try {
  if (what === '--help' || !['make', 'build', 'check', 'guide'].includes(what) || (what !== 'guide' && !first)) stop(HELP)
  const rig = await load(await readFile(new URL('../web/bloodrig.wasm', import.meta.url)))
  const build = async (recipe, out) => {
    const t = performance.now()
    const glb = rig.glb(recipe)
    await writeFile(out, glb)
    console.log(`glb:    ${out} (${Math.round(glb.length / 1000)} kB, ${Math.round(performance.now() - t)} ms)`)
  }
  if (what === 'guide') {
    console.log(rig.guide())
  } else if (what === 'check') {
    console.log(rig.check(await readFile(first, 'utf8')) || 'fine')
  } else if (what === 'build') {
    await build(await readFile(first, 'utf8'), option('--glb') ?? first.replace(/\.json$/, '') + '.glb')
  } else {
    const ai = option('--ai') ?? process.env.BLOODRIG_AI ?? 'claude -p --tools "" --no-session-persistence'
    const question = `${rig.guide()}\n# The request\n${first}\n\nAnswer with the recipe alone: one JSON object, no words round it.`
    let recipe = '', wrong = ''
    // twice it may mend what the engine finds
    for (let round = 0; round < 3; round++) {
      recipe = recipeIn(await ask(ai, wrong ? `${question}\n\nYou wrote this:\n${recipe}\n\nThis is wrong with it:\n${wrong}\nMend it.` : question))
      wrong = rig.check(recipe)
      if (!wrong) break
    }
    if (wrong) console.error(`still not right: ${wrong}`)
    const out = option('--glb') ?? `${JSON.parse(recipe).name || 'model'}.glb`
    await writeFile(out.replace(/\.glb$/, '') + '.json', recipe)
    await build(recipe, out)
  }
} catch (e) { stop(`error: ${e.message}`) }
