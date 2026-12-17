import { Anchor, ColorInput, Group, SegmentedControl, Select, Text, TextInput, UnstyledButton } from '@mantine/core'
import { useEffect, useState } from 'react'
import type { IconElement } from '../model/schema'
import { iconNames, loadIcons } from '../render/icons'
import type { FormParts } from './ElementForm'

/** Emoji offered with one click; any other can be typed or pasted. */
const COMMON_EMOJI = ['❤️', '🔥', '✨', '🎉', '⭐', '😍', '😂', '👏', '🙌', '💯', '📸', '🎵', '☕', '🌅', '✈️', '🏆']

/** A Tabler icon drawn small, for the picker. */
function IconSvg({ name }: { name: string }) {
  const [paths, setPaths] = useState<string[]>([])
  useEffect(() => {
    loadIcons().then((all) => setPaths((all[name] ?? []).map(([, attrs]) => attrs.d)))
  }, [name])
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  )
}

/** A searchable list of the Tabler icons, loaded when it first shows. */
function TablerPicker({ value, onChange }: { value: string; onChange: (icon: string) => void }) {
  const [names, setNames] = useState<string[]>([])
  useEffect(() => {
    loadIcons().then((all) => setNames(iconNames(all)))
  }, [])
  return (
    <Select
      label="Icon"
      searchable
      limit={60}
      allowDeselect={false}
      nothingFoundMessage="No icon by that name"
      value={value}
      onChange={(icon) => icon && onChange(icon)}
      data={names}
      leftSection={<IconSvg name={value} />}
      renderOption={({ option }) => (
        <Group gap="xs" wrap="nowrap">
          <IconSvg name={option.value} />
          <Text size="sm">{option.value}</Text>
        </Group>
      )}
    />
  )
}

/** The settings of an Icon element, by section: a Tabler icon or an emoji. */
export function iconParts(element: IconElement, onChange: (patch: Partial<IconElement>) => void): FormParts {
  return {
    content: (
      <>
        <SegmentedControl
          fullWidth
          value={element.source}
          onChange={(source) => onChange(source === 'emoji' ? { source, icon: COMMON_EMOJI[0] } : { source: 'tabler', icon: 'star' })}
          data={[
            { value: 'tabler', label: 'Icon' },
            { value: 'emoji', label: 'Emoji' },
          ]}
        />
        {element.source === 'tabler' ? (
          <TablerPicker value={element.icon} onChange={(icon) => onChange({ icon })} />
        ) : (
          <>
            <TextInput label="Emoji" description="Type or paste one" value={element.icon} onChange={(e) => onChange({ icon: e.currentTarget.value })} />
            <Group gap={4}>
              {COMMON_EMOJI.map((emoji) => (
                <UnstyledButton key={emoji} fz={24} ff="Twemoji" px={4} onClick={() => onChange({ icon: emoji })} aria-label={`Use ${emoji}`}>
                  {emoji}
                </UnstyledButton>
              ))}
            </Group>
            <Text size="xs" c="dimmed">
              Emoji by{' '}
              <Anchor href="https://github.com/jdecked/twemoji" target="_blank" size="xs">
                Twemoji
              </Anchor>
              , CC-BY 4.0
            </Text>
          </>
        )}
      </>
    ),
    // Emoji keep their own colours.
    style: element.source === 'tabler' ? <ColorInput label="Colour" format="hexa" value={element.color} onChange={(color) => onChange({ color })} /> : undefined,
  }
}
