import { Accordion, Checkbox, SimpleGrid, Stack, TextInput } from '@mantine/core'
import { useShallow } from 'zustand/react/shallow'
import { useStory } from '../store'

/** Settings for the optional intro and outro cards. */
export function StoryCards() {
  const { intro, outro, setIntro, setOutro } = useStory(
    useShallow((s) => ({ intro: s.project.intro, outro: s.project.outro, setIntro: s.setIntro, setOutro: s.setOutro })),
  )

  return (
    <Accordion variant="separated" multiple>
      <Accordion.Item value="intro">
        <Accordion.Control>Intro card {intro.enabled ? '(on)' : '(off)'}</Accordion.Control>
        <Accordion.Panel>
          <Stack>
            <Checkbox
              label="Show an intro card before the slides"
              checked={intro.enabled}
              onChange={(e) => setIntro({ enabled: e.currentTarget.checked })}
            />
            <SimpleGrid cols={2}>
              <TextInput label="Title" value={intro.title} onChange={(e) => setIntro({ title: e.currentTarget.value })} />
              <TextInput
                label="Year"
                value={intro.year}
                inputMode="numeric"
                onChange={(e) => setIntro({ year: e.currentTarget.value })}
              />
            </SimpleGrid>
            <TextInput label="Subtitle" value={intro.subtitle} onChange={(e) => setIntro({ subtitle: e.currentTarget.value })} />
            <TextInput
              label="Handle"
              value={intro.handle}
              placeholder="@yourhandle"
              onChange={(e) => setIntro({ handle: e.currentTarget.value })}
            />
          </Stack>
        </Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="outro">
        <Accordion.Control>Outro card {outro.enabled ? '(on)' : '(off)'}</Accordion.Control>
        <Accordion.Panel>
          <Stack>
            <Checkbox
              label="Show an outro card after the slides"
              checked={outro.enabled}
              onChange={(e) => setOutro({ enabled: e.currentTarget.checked })}
            />
            <TextInput label="Closing line" value={outro.line} onChange={(e) => setOutro({ line: e.currentTarget.value })} />
            <TextInput
              label="Handle"
              value={outro.handle}
              placeholder="@yourhandle"
              onChange={(e) => setOutro({ handle: e.currentTarget.value })}
            />
          </Stack>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  )
}
