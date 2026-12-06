import { act, renderHook, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { keys } from '../../api/hooks'
import { createQueryClient } from '../../api/queryClient'
import type { Pipeline } from '../../api/types'
import { Providers } from '../../Providers'
import { makeBoard, makeDeal } from '../../test/factories'
import { applyMove, useMoveDeal } from './useMoveDeal'

const TODAY = '2026-12-05'

const column = (board: Pipeline, stage: string) => board.columns.find((c) => c.stage === stage)!

function board() {
  return makeBoard({
    new: [
      makeDeal({ id: 1, value: 1000 }),
      makeDeal({ id: 2, value: 2000 }),
      makeDeal({ id: 3, value: 3000 }),
    ],
    proposal: [makeDeal({ id: 4, value: 4000, probability: 50, expected_revenue: 2000 })],
  })
}

describe('applyMove', () => {
  it('moves a card to another column and recomputes every total', () => {
    const result = applyMove(board(), 2, 'proposal', 0, TODAY)
    expect(column(result, 'new').deals.map((d) => d.id)).toEqual([1, 3])
    expect(column(result, 'new').deals.map((d) => d.position)).toEqual([0, 1])
    expect(column(result, 'proposal').deals.map((d) => d.id)).toEqual([2, 4])
    expect(column(result, 'proposal').deals.map((d) => d.position)).toEqual([0, 1])

    const movedDeal = column(result, 'proposal').deals[0]
    expect(movedDeal).toMatchObject({ stage: 'proposal', probability: 50, expected_revenue: 1000 })
    expect(column(result, 'new')).toMatchObject({
      count: 2,
      total_value: 4000,
      expected_revenue: 400,
    })
    expect(column(result, 'proposal')).toMatchObject({
      count: 2,
      total_value: 6000,
      expected_revenue: 3000,
    })
    expect(result).toMatchObject({ open_count: 4, open_value: 10000, open_expected_revenue: 3400 })
  })

  it('reorders within a column and keeps a hand-set probability', () => {
    const start = makeBoard({
      new: [makeDeal({ id: 1 }), makeDeal({ id: 2, probability: 40 }), makeDeal({ id: 3 })],
    })
    const result = applyMove(start, 2, 'new', 2, TODAY)
    expect(column(result, 'new').deals.map((d) => d.id)).toEqual([1, 3, 2])
    expect(column(result, 'new').deals[2].probability).toBe(40)
  })

  it('closing sets probability and close date and clears the late flag', () => {
    const start = makeBoard({ new: [makeDeal({ id: 1, close_date: '2026-11-01', is_late: true })] })
    const result = applyMove(start, 1, 'won', 0, TODAY)
    expect(column(result, 'won').deals[0]).toMatchObject({
      probability: 100,
      close_date: TODAY,
      is_late: false,
    })
    expect(column(result, 'won').expected_revenue).toBe(0)
    expect(result).toMatchObject({ open_count: 0, late_count: 0 })
  })
})

describe('useMoveDeal', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  function setup() {
    const client = createQueryClient()
    client.setQueryData(keys.pipeline, board())
    const wrapper = ({ children }: { children: ReactNode }) => (
      <Providers client={client}>{children}</Providers>
    )
    const { result } = renderHook(() => useMoveDeal(), { wrapper })
    return { client, result }
  }

  const deal = () => column(board(), 'new').deals[1]

  it('moves the card at once and then takes the server board', async () => {
    let answer: (value: Response) => void = () => {}
    vi.stubGlobal('fetch', () => new Promise<Response>((resolve) => (answer = resolve)))
    const { client, result } = setup()

    act(() => result.current.mutate({ deal: deal(), stage: 'proposal', index: 1 }))
    await waitFor(() => {
      const optimistic = client.getQueryData<Pipeline>(keys.pipeline)!
      expect(column(optimistic, 'proposal').deals.map((d) => d.id)).toEqual([4, 2])
      expect(optimistic.open_value).toBe(10000)
      expect(column(optimistic, 'new').count).toBe(2)
    })

    const server = applyMove(board(), 2, 'proposal', 1, TODAY)
    server.columns[2].label = 'From server'
    answer(new Response(JSON.stringify(server), { status: 200 }))
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(column(client.getQueryData<Pipeline>(keys.pipeline)!, 'proposal').label).toBe(
      'From server',
    )
  })

  it('puts the card back and says so when saving fails', async () => {
    vi.stubGlobal(
      'fetch',
      async () => new Response(JSON.stringify({ detail: 'Server error' }), { status: 500 }),
    )
    const { client, result } = setup()

    act(() => result.current.mutate({ deal: deal(), stage: 'proposal', index: 0 }))
    await waitFor(() => expect(result.current.isError).toBe(true))
    const after = client.getQueryData<Pipeline>(keys.pipeline)!
    expect(column(after, 'new').deals.map((d) => d.id)).toEqual([1, 2, 3])
    expect(column(after, 'proposal').deals.map((d) => d.id)).toEqual([4])
    expect(after.open_value).toBe(10000)
    expect(
      await screen.findByText('Could not move Deal 2. It is back where it was.'),
    ).toBeInTheDocument()
  })
})
