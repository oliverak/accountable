import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  pointerWithin,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type {
  Announcements,
  CollisionDetection,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  UniqueIdentifier,
} from '@dnd-kit/core'
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useEffect, useMemo, useRef, useState } from 'react'
import { usePipeline } from '../../api/hooks'
import type { Deal, Stage } from '../../api/types'
import { PageHeader } from '../../components/layout/PageHeader'
import { LoadError, Loading } from '../../components/QueryState'
import { todayISO } from '../../lib/dates'
import { STAGES, STAGE_LABELS, isClosed } from '../../lib/deals'
import { plural } from '../../lib/format'
import { DealDialog } from '../deals/DealDialog'
import { CloseDealDialog } from './CloseDealDialog'
import { Column } from './Column'
import { DealCard } from './DealCard'
import { StageStrip } from './StageStrip'
import { useMoveDeal } from './useMoveDeal'

type Order = Record<Stage, number[]>

const stageOfColumn = (id: UniqueIdentifier): Stage | null => {
  const text = String(id)
  return text.startsWith('column-') ? (text.slice('column-'.length) as Stage) : null
}

const findStage = (order: Order, id: UniqueIdentifier): Stage | null =>
  stageOfColumn(id) ?? STAGES.find((stage) => order[stage].includes(Number(id))) ?? null

/**
 * With the mouse, the target is whatever is under the pointer (a card before a column),
 * which does not shift as cards move between columns. The keyboard has no pointer,
 * so it falls back to the nearest corners.
 */
const collisionDetection: CollisionDetection = (args) => {
  const underPointer = pointerWithin(args)
  if (underPointer.length > 0) {
    const cards = underPointer.filter((c) => stageOfColumn(c.id) === null)
    return cards.length > 0 ? cards : underPointer
  }
  return closestCorners(args)
}

export function PipelinePage() {
  const query = usePipeline()
  const move = useMoveDeal()
  const today = todayISO()
  const [dragOrder, setDragOrder] = useState<Order | null>(null)
  const [activeId, setActiveId] = useState<number | null>(null)
  const [placeholderHeight, setPlaceholderHeight] = useState(96)
  const [closing, setClosing] = useState<{ deal: Deal; stage: 'won' | 'lost' } | null>(null)
  const [addingTo, setAddingTo] = useState<Stage | null>(null)
  // At most one move between columns per frame, so a card on the edge of two columns cannot flip back and forth.
  const movedThisFrame = useRef(false)
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      movedThisFrame.current = false
    })
    return () => cancelAnimationFrame(frame)
  }, [dragOrder])

  const sensors = useSensors(
    // A small movement threshold keeps a plain click on a card for opening it.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] },
    }),
  )

  const deals = useMemo(() => {
    const map = new Map<number, Deal>()
    for (const column of query.data?.columns ?? [])
      for (const deal of column.deals) map.set(deal.id, deal)
    return map
  }, [query.data])

  const serverOrder = useMemo(() => {
    const order = Object.fromEntries(STAGES.map((s) => [s, [] as number[]])) as Order
    for (const column of query.data?.columns ?? [])
      order[column.stage] = column.deals.map((d) => d.id)
    return order
  }, [query.data])

  const toColumns = (order: Order) =>
    STAGES.map((stage) => ({
      stage,
      deals: order[stage].map((id) => deals.get(id)).filter((d): d is Deal => d !== undefined),
    }))
  // Cards follow the drag; totals follow the cache, so they change on drop (P4).
  const columns = toColumns(dragOrder ?? serverOrder)
  const committed = toColumns(serverOrder)

  const onDragStart = ({ active }: DragStartEvent) => {
    setActiveId(Number(active.id))
    setPlaceholderHeight(active.rect.current.initial?.height ?? 96)
    setDragOrder(serverOrder)
  }

  // Moving over another column carries the card across, so the placeholder shows where it will land.
  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over || !dragOrder || movedThisFrame.current) return
    const from = findStage(dragOrder, active.id)
    const to = findStage(dragOrder, over.id)
    if (!from || !to || from === to) return
    const id = Number(active.id)
    const target = dragOrder[to]
    const overIndex = stageOfColumn(over.id) ? target.length : target.indexOf(Number(over.id))
    movedThisFrame.current = true
    setDragOrder({
      ...dragOrder,
      [from]: dragOrder[from].filter((x) => x !== id),
      [to]: [...target.slice(0, overIndex), id, ...target.slice(overIndex)],
    })
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const current = dragOrder
    setActiveId(null)
    setDragOrder(null)
    if (!over || !current) return
    const id = Number(active.id)
    const stage = findStage(current, active.id)
    if (!stage) return
    let list = current[stage]
    if (!stageOfColumn(over.id)) {
      list = arrayMove(list, list.indexOf(id), list.indexOf(Number(over.id)))
    }
    const index = list.indexOf(id)
    const deal = deals.get(id)
    if (!deal) return
    if (deal.stage === stage && serverOrder[stage].indexOf(id) === index) return

    // The close dialog opens only once the move is saved, so a reason is never saved
    // against a deal the server still has open (a failed move rolls back instead).
    const closes = isClosed(stage) && deal.stage !== stage
    move.mutate(
      { deal, stage, index },
      { onSuccess: () => closes && setClosing({ deal, stage: stage as 'won' | 'lost' }) },
    )
  }

  const describe = (id: UniqueIdentifier) => deals.get(Number(id))?.name ?? 'Deal'
  const place = (id: UniqueIdentifier, overId: UniqueIdentifier | undefined) => {
    if (overId === undefined || !dragOrder) return ''
    const stage = findStage(dragOrder, overId)
    if (!stage) return ''
    const position = dragOrder[stage].indexOf(Number(id)) + 1
    return `${STAGE_LABELS[stage]}, position ${position || dragOrder[stage].length + 1} of ${Math.max(dragOrder[stage].length, 1)}`
  }
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${describe(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${describe(active.id)} is over ${place(active.id, over.id)}.` : '',
    onDragEnd: ({ active, over }) =>
      over
        ? `${describe(active.id)} dropped in ${place(active.id, over.id)}.`
        : `${describe(active.id)} dropped.`,
    onDragCancel: ({ active }) => `Moving ${describe(active.id)} was cancelled.`,
  }

  const activeDeal = activeId !== null ? deals.get(activeId) : undefined

  return (
    <>
      <PageHeader
        title="Pipeline"
        note={query.data ? `${plural(query.data.open_count, 'open deal')}` : undefined}
      />
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <LoadError error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <>
          <StageStrip columns={committed} today={today} />
          <DndContext
            sensors={sensors}
            collisionDetection={collisionDetection}
            onDragStart={onDragStart}
            onDragOver={onDragOver}
            onDragEnd={onDragEnd}
            onDragCancel={() => {
              setActiveId(null)
              setDragOrder(null)
            }}
            accessibility={{
              announcements,
              screenReaderInstructions: {
                draggable:
                  'To move a deal, press Space to pick it up, use the arrow keys to move it, then Space to drop it or Escape to cancel. Press Enter to open it.',
              },
            }}
          >
            <div className="board-scroll">
              <div className="board">
                {columns.map((column) => (
                  <Column
                    key={column.stage}
                    stage={column.stage}
                    deals={column.deals}
                    totalsOf={committed.find((c) => c.stage === column.stage)!.deals}
                    placeholderHeight={placeholderHeight}
                    onAddDeal={setAddingTo}
                  />
                ))}
              </div>
            </div>
            <DragOverlay>
              {activeDeal ? (
                // dnd-kit measures the overlay's first child; keeping the tilt on an inner element
                // stops the tilted corners from skewing keyboard moves left and right.
                <div>
                  <DealCard deal={activeDeal} lifted />
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        </>
      )}
      <CloseDealDialog closing={closing} onClose={() => setClosing(null)} />
      <DealDialog
        open={addingTo !== null}
        onOpenChange={(open) => !open && setAddingTo(null)}
        initial={addingTo ? { stage: addingTo } : undefined}
      />
    </>
  )
}
