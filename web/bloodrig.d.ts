import type { FigureData } from './artist.js'
export interface Shot { clip: string; at?: number; of?: number }
export interface Picture { left: number; top: number; wide: number; high: number; rgba: Uint8ClampedArray<ArrayBuffer> }
export interface ShotLook { pixels_per_metre?: number; pitch?: number; yaw?: number; outline?: number }
export interface Shots { pictures: Picture[]; clips: Record<string, { seconds: number; loop: boolean }> }
export interface Rig { guide(): string; check(recipe: object | string): string; mix(recipe: object | string, wish: { crowd: number; seed?: number; amount?: number } | { to: object; at: number }): object; glb(recipe: object | string): Uint8Array<ArrayBuffer>; figure(recipe: object | string, shots: Shot[]): FigureData; shots(recipe: object | string, shots: Shot[], look?: ShotLook): Shots; live(recipe: object | string): Live }
export interface Blow { at: number; from: number; to: number; reach: number; high: number; bone: string; far: boolean }
export interface Facts { paces: Record<string, { stride: number; ahead: number }>; blows: Record<string, Blow> }
/** a figure that somebody plays */
export interface Live {
  figure: FigureData; facts: Facts; bones: Float32Array; x: number; z: number; yaw: number; speed: number; busy: boolean; mouth: [number, number, number]; ahead: [number, number, number]
  tick(dt: number, go?: { x?: number; z?: number; run?: boolean }): { step: boolean; swing: boolean; loose: boolean; over: boolean; breath: boolean; nocked: boolean }
  does(clip: string, at?: { x: number; z: number; wide: number; high?: number }): boolean
  breathe(at: [number, number, number], seconds?: number): boolean
  touches(body: { x: number; z: number; wide: number; high: number }): [number, number, number] | null
  struck(x: number, z: number, hard?: number, dead?: boolean): void
  rises(): void
  place(x: number, z: number, yaw?: number): void
  drop(): void
}
export function load(from?: URL | string | BufferSource | WebAssembly.Module): Promise<Rig>
export function moments(counts: Record<string, number>): Required<Shot>[]
export interface Crew { shots(recipe: object | string, shots: Shot[], look?: ShotLook, o?: { key?: string; each?: (p: Picture, i: number) => void }): Promise<Shots>; stop(): void }
export function crew(size?: number, from?: URL | string): Promise<Crew>
