import type { Intro, MetricSlide, Outro, Project } from './schema'
import { SCHEMA_VERSION } from './schema'
import { metricSlide } from '../slides/metric'

export function newId(): string {
  return crypto.randomUUID()
}

const NO_INTRO: Intro = { enabled: false, title: '', subtitle: '', handle: '', year: '' }
const NO_OUTRO: Outro = { enabled: false, line: '', handle: '' }

/** An empty story: one blank Metric slide. */
export function blankProject(): Project {
  return {
    schemaVersion: SCHEMA_VERSION,
    size: '9:16',
    themeId: 'bold-gradients',
    intro: NO_INTRO,
    slides: [metricSlide.create(newId())],
    outro: NO_OUTRO,
  }
}

function metric(id: string, fields: Partial<MetricSlide>): MetricSlide {
  return { ...metricSlide.create(id), ...fields }
}

/** The story a new user starts from: placeholder numbers to overwrite. */
export function sampleProject(): Project {
  return {
    ...blankProject(),
    intro: { enabled: true, title: 'My year in review', subtitle: 'The highlights, in numbers', handle: '@yourhandle', year: '2026' },
    slides: [
      metric('slide-1', {
        value: 1_240_000,
        format: 'millions',
        metricName: 'Total views',
        text: 'Your posts were seen more than ever this year.',
        label: 'Your year in views',
      }),
      metric('slide-2', {
        value: 3_870,
        metricName: 'New followers',
        text: 'Welcome to everyone who joined along the way.',
        prefix: '+',
        label: 'Your community grew',
      }),
      metric('slide-3', { value: 8.4, format: 'percent', metricName: 'Engagement rate', label: 'Your best month' }),
    ],
    outro: { enabled: true, line: 'Thanks for a great year', handle: '@yourhandle' },
  }
}
