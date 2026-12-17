import { ActionIcon, Button, Checkbox, ColorInput, Group, Input, SegmentedControl, Slider, Stack } from '@mantine/core'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import { MAX_BACKGROUND_COLORS, SPEEDS, type Background, type ColorStop, type Speed } from '../model/schema'
import { ImagePicker } from './ImagePicker'

const SPEED_OPTIONS = SPEEDS.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))

interface Props {
  background: Background
  onChange: (background: Background) => void
  /** Copies this background to every card. */
  onApplyToAll: () => void
}

/** A card's background: its gradient's colours and their positions, its motion, an optional photo, and effects. */
export function BackgroundForm({ background, onChange, onApplyToAll }: Props) {
  const { colors } = background
  const set = (patch: Partial<Background>) => onChange({ ...background, ...patch })
  const setStop = (i: number, patch: Partial<ColorStop>) => set({ colors: colors.map((old, j) => (j === i ? { ...old, ...patch } : old)) })
  const gradient = colors.length > 1

  return (
    <Input.Wrapper label="Background">
      <Stack gap="xs" mt={4}>
        {gradient && (
          <SegmentedControl
            aria-label="Gradient shape"
            data={[
              { value: 'linear', label: 'Linear' },
              { value: 'radial', label: 'Radial' },
            ]}
            value={background.kind}
            onChange={(kind) => set({ kind: kind as Background['kind'] })}
          />
        )}
        {colors.map((stop, i) => (
          <Stack key={i} gap={2}>
            <Group gap={4} wrap="nowrap">
              <ColorInput
                style={{ flex: 1 }}
                aria-label={`Background colour ${i + 1}`}
                format="hexa"
                value={stop.color}
                onChange={(color) => setStop(i, { color })}
              />
              <ActionIcon
                variant="subtle"
                disabled={colors.length === 1}
                onClick={() => set({ colors: colors.filter((_, j) => j !== i) })}
                aria-label={`Remove background colour ${i + 1}`}
              >
                <IconTrash size={16} />
              </ActionIcon>
            </Group>
            {gradient && (
              <Slider
                thumbLabel={`Position of colour ${i + 1}`}
                label={(v) => `${v}%`}
                min={0}
                max={100}
                value={Math.round(stop.at * 100)}
                onChange={(v) => setStop(i, { at: v / 100 })}
              />
            )}
          </Stack>
        ))}
        {colors.length < MAX_BACKGROUND_COLORS && (
          <Button variant="default" size="xs" leftSection={<IconPlus size={14} />} onClick={() => set({ colors: [...colors, { ...colors.at(-1)!, at: 1 }] })}>
            Add colour
          </Button>
        )}
        {gradient && background.kind === 'linear' && (
          <>
            <Input.Wrapper label={`Angle: ${background.angle}°`}>
              <Slider thumbLabel="Angle" label={null} min={0} max={360} step={5} value={background.angle} onChange={(angle) => set({ angle })} />
            </Input.Wrapper>
            <Input.Wrapper label="Turn">
              <SegmentedControl fullWidth size="xs" data={SPEED_OPTIONS} value={background.turn} onChange={(turn) => set({ turn: turn as Speed })} />
            </Input.Wrapper>
          </>
        )}
        {gradient && (
          <Input.Wrapper label="Breathe">
            <SegmentedControl fullWidth size="xs" data={SPEED_OPTIONS} value={background.breathe} onChange={(breathe) => set({ breathe: breathe as Speed })} />
          </Input.Wrapper>
        )}
        <Input.Wrapper label="Photo">
          <ImagePicker label="Background photo" assetId={background.photo} onChange={(photo) => set({ photo })} />
        </Input.Wrapper>
        {background.photo && (
          <Input.Wrapper label={`Dim: ${Math.round(background.dim * 100)}%`}>
            <Slider thumbLabel="Dim" label={null} min={0} max={100} step={5} value={Math.round(background.dim * 100)} onChange={(v) => set({ dim: v / 100 })} />
          </Input.Wrapper>
        )}
        <Checkbox.Group label="Effects" value={background.effects} onChange={(effects) => set({ effects: effects as Background['effects'] })}>
          <Group gap="md" mt={4}>
            <Checkbox value="grain" label="Grain" />
            <Checkbox value="ripple" label="Ripple" />
          </Group>
        </Checkbox.Group>
        <Button variant="default" size="xs" onClick={onApplyToAll}>
          Apply to all cards
        </Button>
      </Stack>
    </Input.Wrapper>
  )
}
