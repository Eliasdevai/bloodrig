export interface Look { zoom: number; yaw?: number; pitch?: number; outline?: number }
export interface Rect { x?: number; y?: number; wide: number; high: number; footX: number; footY: number }
export interface Box { left: number; top: number; wide: number; high: number; edge: number }
export interface Light { [k: string]: number | number[] | boolean }
export interface FigureIndex { name: string; height: number; bones: number; clips: Record<string, { seconds: number; loop: boolean }>; light: Light; palette: number[][] }
export interface FigureData { points: Float32Array; tris: Uint32Array; bones: Float32Array; index: FigureIndex }
export interface Figure {
  index: FigureIndex
  moments: number
  box(moment: number, look: Look): Box
  reach(from: number, to: number): { across: number; up: number; floor: number }
  draw(moment: { from?: number; to?: number; mix?: number }, look: Look, rect: Rect, how?: { quick?: boolean | 'fine'; anew?: boolean; pulse?: readonly number[]; over?: boolean }): void
  sheet(look: Look, widest?: number): { wide: number; high: number; frames: (Box & { x: number; y: number })[] }
  pose(bones: Float32Array, moment?: number): void
  outline(moment?: number): number[][][]
  /** through a lens, as film.js does: where its points are, what it covers, its light, and then the picture */
  moves(moment: { from?: number; to?: number; mix?: number }, fresh?: boolean): void
  covers(lens: Float32Array): void
  lights(lamp: number[], behind: number[], anew?: boolean): void
  shows(view: Record<string, unknown>, strong?: number[][], mirrored?: boolean): void
  drop(): void
}
export interface Artist { gl: WebGL2RenderingContext; load(data: FigureData): Figure; clear(): void }
export interface Programs { tiles?: Uint8Array }
export function warmUp(canvas: HTMLCanvasElement | OffscreenCanvas, from?: string): Promise<Programs | undefined>
/** the programs for film.js, for `createArtist(canvas, { ...warm, ...lenses(gl) })` */
export function lenses(gl: WebGL2RenderingContext): Programs
/** the surfaces as 256 by 2560 pixels, for surfaces.webp */
export function surfaces(): Uint8Array
export function createArtist(canvas: HTMLCanvasElement | OffscreenCanvas, programs?: Programs): Artist | null

/** what a surface is made of, as the eighth number of an entry in `palette` */
export const MATERIALS: Record<'smooth' | 'cloth' | 'metal' | 'leather' | 'skin' | 'fur' | 'bone' | 'wood' | 'scales' | 'stone' | 'slime', number>
