import type { FigureData } from './artist.js'
export interface Shot { clip: string; at?: number; of?: number }
export interface Picture { left: number; top: number; wide: number; high: number; rgba: Uint8ClampedArray<ArrayBuffer> }
export interface ShotLook { pixels_per_metre?: number; pitch?: number; yaw?: number; outline?: number }
export interface Shots { pictures: Picture[]; clips: Record<string, { seconds: number; loop: boolean }> }
export interface Rig { guide(): string; check(recipe: object | string): string; mix(recipe: object | string, wish: { crowd: number; seed?: number; amount?: number } | { to: object; at: number }): object; glb(recipe: object | string): Uint8Array<ArrayBuffer>; figure(recipe: object | string, shots: Shot[]): FigureData; shots(recipe: object | string, shots: Shot[], look?: ShotLook): Shots }
export function load(from?: URL | string | BufferSource | WebAssembly.Module): Promise<Rig>
export function moments(counts: Record<string, number>): Required<Shot>[]
export interface Crew { shots(recipe: object | string, shots: Shot[], look?: ShotLook, o?: { key?: string; each?: (p: Picture, i: number) => void }): Promise<Shots>; stop(): void }
export function crew(size?: number, from?: URL | string): Promise<Crew>
