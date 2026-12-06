import { useDroppable } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Plus } from 'lucide-react'
import type { KeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import type { Deal, Stage } from '../../api/types'
import { Money } from '../../components/Money'
import { STAGE_COLORS, STAGE_LABELS, columnTotals, isClosed } from '../../lib/deals'
import { DealCard } from './DealCard'
import { DropPlaceholder } from './DropPlaceholder'

const columnId = (stage: Stage) => `column-${stage}`

function SortableCard({ deal, placeholderHeight }: { deal: Deal; placeholderHeight: number }) {
  const navigate = useNavigate()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
  })
  const style = { transform: CSS.Translate.toString(transform), transition }

  if (isDragging) {
    return (
      <div ref={setNodeRef} style={style}>
        <DropPlaceholder height={placeholderHeight} />
      </div>
    )
  }
  const open = () => navigate(`/deals/${deal.id}`)
  return (
    <DealCard
      deal={deal}
      cardRef={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      aria-label={`${deal.name}, ${STAGE_LABELS[deal.stage]}`}
      onClick={open}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        listeners?.onKeyDown?.(event)
        if (event.key === 'Enter' && !event.defaultPrevented) open()
      }}
    />
  )
}

type Props = {
  stage: Stage
  deals: Deal[]
  /** The saved deals of this column, for the header figures. */
  totalsOf: Deal[]
  placeholderHeight: number
  onAddDeal: (stage: Stage) => void
}

/** P1: a column per stage; open columns end with "Add deal" (P5). */
export function Column({ stage, deals, totalsOf, placeholderHeight, onAddDeal }: Props) {
  const { setNodeRef } = useDroppable({ id: columnId(stage) })
  const totals = columnTotals(totalsOf)
  const closed = isClosed(stage)
  const label = STAGE_LABELS[stage]

  return (
    <section
      className={closed ? 'board-column closed' : 'board-column'}
      aria-label={`${label} column`}
    >
      <header className="column-header">
        <span className="column-title">
          <span className="dot" style={{ background: STAGE_COLORS[stage] }} aria-hidden="true" />
          {label}
          <span className="column-count num">{totals.count}</span>
        </span>
        <span className="column-value">
          <Money value={totals.total_value} short />
        </span>
      </header>
      <SortableContext
        id={columnId(stage)}
        items={deals.map((d) => d.id)}
        strategy={verticalListSortingStrategy}
      >
        <div ref={setNodeRef} className="column-cards">
          {deals.map((deal) => (
            <SortableCard key={deal.id} deal={deal} placeholderHeight={placeholderHeight} />
          ))}
        </div>
      </SortableContext>
      {closed ? null : (
        <button type="button" className="add-card" onClick={() => onAddDeal(stage)}>
          <Plus size={15} aria-hidden="true" /> Add deal
        </button>
      )}
    </section>
  )
}
