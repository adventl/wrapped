import type { Slide } from '../../model/schema'
import { MetricForm } from './MetricForm'
import { RankingForm } from './RankingForm'

type FormFor<S extends Slide> = (props: { slide: S; onChange: (patch: Partial<S>) => void }) => React.ReactNode

/** The editing form of each slide type. */
const forms: { [T in Slide['type']]: FormFor<Extract<Slide, { type: T }>> } = {
  metric: MetricForm,
  ranking: RankingForm,
}

export function SlideForm({ slide, onChange }: { slide: Slide; onChange: (patch: Partial<Slide>) => void }) {
  const Form = forms[slide.type] as FormFor<Slide>
  return <Form slide={slide} onChange={onChange} />
}
