import type { Project } from './schema'
import { SCHEMA_VERSION } from './schema'
import { metricCard, rankingCard, TEMPLATES } from './templates'

/** The story a new user starts from: placeholder numbers to overwrite. */
export function sampleProject(): Project {
  const size = '9:16'
  return {
    schemaVersion: SCHEMA_VERSION,
    size,
    slides: [
      metricCard(size, { label: 'Your year in views', value: '1.2M', name: 'Total views', text: 'Your posts were seen more than ever this year.' }),
      metricCard(size, { label: 'Your community grew', value: '+3,870', name: 'New followers', text: 'Welcome to everyone who joined along the way.' }),
      metricCard(size, { label: 'Your best month', value: '8.4%', name: 'Engagement rate', text: '' }),
      rankingCard(size, 'Your top hashtags', [
        ['#travel', '412'],
        ['#coffee', '287'],
        ['#sunset', '230'],
        ['#weekend', '164'],
        ['#friends', '121'],
      ]),
    ],
    music: null,
  }
}

/** An empty story: one blank card. */
export function blankProject(): Project {
  return { schemaVersion: SCHEMA_VERSION, size: '9:16', slides: [TEMPLATES.blank.create('9:16')], music: null }
}
