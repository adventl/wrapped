import type { Slide } from '../../model/schema'
import { MetricForm } from './MetricForm'
import { RankingForm } from './RankingForm'

/** A change to a slide, or a function that makes one from the slide as it is when the change is applied. */
export type SlidePatch<S extends Slide> = Partial<S> | ((slide: S) => Partial<S>)

type FormFor<S extends Slide> = (props: { slide: S; onChange: (patch: SlidePatch<S>) => void }) => React.ReactNode

/** The editing form of each slide type. */
const forms: { [T in Slide['type']]: FormFor<Extract<Slide, { type: T }>> } = {
  metric: MetricForm,
  ranking: RankingForm,
}

export function SlideForm({ slide, onChange }: { slide: Slide; onChange: (patch: SlidePatch<Slide>) => void }) {
  const Form = forms[slide.type] as FormFor<Slide>
  return <Form slide={slide} onChange={onChange} />
}
