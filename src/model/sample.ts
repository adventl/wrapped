import type { Project } from './schema'

/** The story a new user starts from: placeholder numbers to overwrite. */
export function sampleProject(): Project {
  return {
    schemaVersion: 1,
    size: '9:16',
    themeId: 'bold-gradients',
    slides: [
      {
        id: 'slide-1',
        type: 'metric',
        duration: 4,
        value: 1_240_000,
        format: 'millions',
        metricName: 'Total views',
        text: 'Your posts were seen more than ever this year.',
        prefix: '',
        suffix: '',
        label: 'Your year in views',
      },
      {
        id: 'slide-2',
        type: 'metric',
        duration: 4,
        value: 3_870,
        format: 'plain',
        metricName: 'New followers',
        text: 'Welcome to everyone who joined along the way.',
        prefix: '+',
        suffix: '',
        label: 'Your community grew',
      },
      {
        id: 'slide-3',
        type: 'metric',
        duration: 4,
        value: 8.4,
        format: 'percent',
        metricName: 'Engagement rate',
        text: '',
        prefix: '',
        suffix: '',
        label: 'Your best month',
      },
    ],
  }
}
