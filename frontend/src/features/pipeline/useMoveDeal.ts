import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { keys } from '../../api/hooks'
import type { Deal, MoveInput, Pipeline, Stage } from '../../api/types'
import { useToast } from '../../components/useToast'
import { todayISO } from '../../lib/dates'
import {
  DEFAULT_PROBABILITY,
  boardTotals,
  columnTotals,
  expectedRevenue,
  isClosed,
  isLate,
} from '../../lib/deals'

/**
 * The board as it will look once the server applies the move: the card sits at
 * `index` in its new column, stage rules C1 to C3 are applied to the card, and
 * every count and total is recomputed. The server's answer replaces this.
 */
export function applyMove(
  board: Pipeline,
  dealId: number,
  stage: Stage,
  index: number,
  today: string,
): Pipeline {
  const deal = board.columns.flatMap((c) => c.deals).find((d) => d.id === dealId)
  if (!deal) return board

  let moved: Deal = deal
  if (stage !== deal.stage) {
    const probability = DEFAULT_PROBABILITY[stage]
    moved = {
      ...deal,
      stage,
      probability,
      expected_revenue: expectedRevenue(deal.value, probability),
      close_date: isClosed(stage) ? today : deal.close_date,
      closed_reason: isClosed(stage) ? null : isClosed(deal.stage) ? null : deal.closed_reason,
    }
    moved = { ...moved, is_late: isLate(moved, today) }
  }

  const columns = board.columns.map((column) => {
    const deals = column.deals.filter((d) => d.id !== dealId)
    if (column.stage === stage) deals.splice(Math.min(index, deals.length), 0, moved)
    const positioned = deals.map((d, position) =>
      d.position === position ? d : { ...d, position },
    )
    const totals = columnTotals(positioned)
    return { ...column, deals: positioned, ...totals }
  })
  return { columns, ...boardTotals(columns, today) }
}

type Move = { deal: Deal } & MoveInput

/** P4: move a card at once, save it, and put it back with a message if saving fails. */
export function useMoveDeal() {
  const client = useQueryClient()
  const toast = useToast()

  return useMutation({
    mutationFn: ({ deal, ...body }: Move) => api.post<Pipeline>(`/deals/${deal.id}/move`, body),
    onMutate: async ({ deal, stage, index }) => {
      await client.cancelQueries({ queryKey: keys.pipeline })
      const previous = client.getQueryData<Pipeline>(keys.pipeline)
      if (previous)
        client.setQueryData(keys.pipeline, applyMove(previous, deal.id, stage, index, todayISO()))
      return { previous }
    },
    onError: (_error, { deal }, context) => {
      if (context?.previous) client.setQueryData(keys.pipeline, context.previous)
      toast.show(`Could not move ${deal.name}. It is back where it was.`, 'error')
    },
    onSuccess: (board) => {
      // The server is the source of truth for order and totals.
      client.setQueryData(keys.pipeline, board)
    },
    onSettled: () =>
      client.invalidateQueries({ predicate: (query) => query.queryKey[0] !== 'pipeline' }),
  })
}
