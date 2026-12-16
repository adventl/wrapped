import { ActionIcon, Button, ColorInput, Group, Input, Slider, Stack } from '@mantine/core'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import { MAX_BACKGROUND_COLORS, type Background } from '../model/schema'

/** A card's background: its gradient colours, top to bottom of the list, and the gradient's angle. */
export function BackgroundForm({ background, onChange }: { background: Background; onChange: (background: Background) => void }) {
  const { colors } = background
  const setColors = (next: string[]) => onChange({ ...background, colors: next })

  return (
    <Input.Wrapper label="Background">
      <Stack gap="xs" mt={4}>
        {colors.map((c, i) => (
          <Group key={i} gap={4} wrap="nowrap">
            <ColorInput
              style={{ flex: 1 }}
              aria-label={`Background colour ${i + 1}`}
              format="hexa"
              value={c}
              onChange={(value) => setColors(colors.map((old, j) => (j === i ? value : old)))}
            />
            <ActionIcon
              variant="subtle"
              disabled={colors.length === 1}
              onClick={() => setColors(colors.filter((_, j) => j !== i))}
              aria-label={`Remove background colour ${i + 1}`}
            >
              <IconTrash size={16} />
            </ActionIcon>
          </Group>
        ))}
        {colors.length < MAX_BACKGROUND_COLORS && (
          <Button variant="default" size="xs" leftSection={<IconPlus size={14} />} onClick={() => setColors([...colors, colors.at(-1)!])}>
            Add colour
          </Button>
        )}
        {colors.length > 1 && (
          <Input.Wrapper label={`Angle: ${background.angle}°`}>
            <Slider thumbLabel="Angle" label={null} min={0} max={360} step={5} value={background.angle} onChange={(angle) => onChange({ ...background, angle })} />
          </Input.Wrapper>
        )}
      </Stack>
    </Input.Wrapper>
  )
}
