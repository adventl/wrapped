import type { Slide } from '../model/schema'
import { metricSlide } from './metric'
import { rankingSlide } from './ranking'
import type { SlideTypeModule } from './types'

/** Every slide type, by its type id. */
export const slideTypes: { [T in Slide['type']]: SlideTypeModule<Extract<Slide, { type: T }>> } = {
  metric: metricSlide,
  ranking: rankingSlide,
}

export function slideModule<S extends Slide>(slide: S): SlideTypeModule<S> {
  return slideTypes[slide.type as S['type']] as unknown as SlideTypeModule<S>
}
