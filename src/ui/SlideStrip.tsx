import {
  closestCenter,
  DndContext,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { rectSortingStrategy, SortableContext, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Slide } from '../model/schema'
import { slideModule } from '../slides/registry'

interface Props {
  slides: Slide[]
  selected: number
  onSelect: (index: number) => void
  onMove: (from: number, to: number) => void
}

/**
 * The slides in story order: a column on wide screens, a scrolling row on phones
 * (the rect strategy sorts either way). Drag to reorder (touch: press and hold first).
 * Keyboard users reorder with the move buttons, so Enter and Space keep selecting.
 */
export function SlideStrip({ slides, selected, onSelect, onMove }: Props) {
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
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={slides.map((s) => s.id)} strategy={rectSortingStrategy}>
        <ol className="slide-strip" aria-label="Slides">
          {slides.map((s, i) => (
            <StripItem key={s.id} slide={s} index={i} active={i === selected} onSelect={() => onSelect(i)} />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  )
}

function StripItem({ slide, index, active, onSelect }: { slide: Slide; index: number; active: boolean; onSelect: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: slide.id })
  const module = slideModule(slide)
  const missing = module.missingFields(slide)

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition, zIndex: isDragging ? 1 : undefined }}
    >
      <button
        className={active ? 'active' : ''}
        aria-current={active ? 'true' : undefined}
        onClick={onSelect}
        title={missing.length ? `Missing: ${missing.join(', ')}` : undefined}
        {...attributes}
        {...listeners}
      >
        {index + 1} · {module.label}
        {missing.length > 0 && <span className="warn" aria-label="has missing fields"> ⚠</span>}
      </button>
    </li>
  )
}
