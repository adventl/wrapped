import {
  closestCenter,
  DndContext,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { restrictToHorizontalAxis, restrictToVerticalAxis } from '@dnd-kit/modifiers'
import { rectSortingStrategy, SortableContext, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Button, ScrollArea, Text } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import type { KeyboardEvent } from 'react'
import type { Slide } from '../model/schema'
import { slideModule } from '../slides/registry'
import { SlideThumb } from './SlideThumb'

interface Props {
  slides: Slide[]
  selected: number
  onSelect: (index: number) => void
  onMove: (from: number, to: number) => void
}

const REORDER_HINT = 'Drag, or press Alt+arrow keys, to reorder'

/** Matches the width in index.css above which the slides form a column rather than a row. */
const COLUMN_QUERY = '(min-width: 1101px)'

/**
 * The slides in story order: a column on wide screens, a scrolling row on phones
 * (the rect strategy sorts either way). Drag to reorder (touch: press and hold first).
 * Keyboard users reorder with Alt+arrow keys, so Enter and Space keep selecting.
 */
export function SlideStrip({ slides, selected, onSelect, onMove }: Props) {
  const column = useMediaQuery(COLUMN_QUERY)
  const sensors = useSensors(
    // A short move starts a drag, so a plain click still selects.
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // On touch, a press and hold starts a drag, so swiping still scrolls the strip.
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 6 } }),
  )

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const from = slides.findIndex((s) => s.id === active.id)
    const to = slides.findIndex((s) => s.id === over.id)
    onMove(from, to)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      // Slides move only along the strip, never sideways out of it.
      modifiers={[column ? restrictToVerticalAxis : restrictToHorizontalAxis]}
      // dnd-kit's default tells screen readers to press Space, which here selects instead.
      accessibility={{ screenReaderInstructions: { draggable: REORDER_HINT } }}
    >
      <SortableContext items={slides.map((s) => s.id)} strategy={rectSortingStrategy}>
        <ScrollArea className="slide-scroll" scrollbars={column ? 'y' : 'x'} offsetScrollbars="present">
          <ol className="slide-strip" aria-label="Slides">
            {slides.map((s, i) => (
              <StripItem
                key={s.id}
                slide={s}
                index={i}
                active={i === selected}
                onSelect={() => onSelect(i)}
                onMove={(to) => onMove(i, to)}
              />
            ))}
          </ol>
        </ScrollArea>
      </SortableContext>
    </DndContext>
  )
}

interface ItemProps {
  slide: Slide
  index: number
  active: boolean
  onSelect: () => void
  onMove: (to: number) => void
}

function StripItem({ slide, index, active, onSelect, onMove }: ItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: slide.id })
  const module = slideModule(slide)
  const missing = module.missingFields(slide)

  const onKeyDown = (e: KeyboardEvent) => {
    if (!e.altKey) return
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') onMove(index - 1)
    else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') onMove(index + 1)
    else return
    e.preventDefault()
  }

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition, zIndex: isDragging ? 1 : undefined }}
    >
      <Button
        variant={active ? 'filled' : 'default'}
        fullWidth
        h="auto"
        p={6}
        styles={{ label: { flexDirection: 'column', gap: 6 } }}
        aria-current={active ? 'true' : undefined}
        onClick={onSelect}
        title={missing.length ? `Missing: ${missing.join(', ')}` : REORDER_HINT}
        {...attributes}
        {...listeners}
        onKeyDown={onKeyDown}
      >
        <SlideThumb index={index} />
        <Text component="span" size="sm">
          {index + 1} · {module.label}
          {missing.length > 0 && (
            <Text component="span" c="yellow" aria-label="has missing fields">
              {' '}⚠
            </Text>
          )}
        </Text>
      </Button>
    </li>
  )
}
