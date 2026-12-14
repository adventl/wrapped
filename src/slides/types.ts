import type { Slide } from '../model/schema'
import type { RenderContext } from '../render/context'

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

/** Everything the app needs to know about one slide type. Add a type = add a module. */
export interface SlideTypeModule<S extends Slide = Slide> {
  type: S['type']
  label: string
  create(id: string): S
  /** Seconds the slide lasts, if the type computes it; otherwise the slide's own duration. */
  duration?(slide: S): number
  /** Ids of the images (and other assets) the slide uses. */
  assets(slide: S): string[]
  /** Names of required fields that are still empty. */
  missingFields(slide: S): string[]
  /** Draws the slide's content (not its background) at `localT` seconds into the slide. */
  draw(ctx: Ctx, slide: S, localT: number, rc: RenderContext): void
}
