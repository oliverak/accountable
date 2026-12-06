import { vi } from 'vitest'
import type { Activity, Contact, Dashboard, Deal, Organization, Stage } from '../api/types'
import { DEFAULT_PROBABILITY, isOpen } from '../lib/deals'
import { makeBoard, makeDeal } from './factories'

/**
 * An in-memory stand-in for the backend's JSON API, installed as `fetch`, so page
 * tests can render real routes and click through them. It keeps only what the
 * pages read: linked names, counts and totals are worked out on each request.
 */

type Row = { id: number; name?: string }
type Tables = {
  organizations: Organization[]
  contacts: Contact[]
  deals: Deal[]
  activities: Activity[]
}
type Request = { method: string; path: string; body: unknown }
type Handler = (match: RegExpMatchArray, body: Record<string, unknown>) => Response

const TODAY = '2026-12-05'
const STAMP = '2026-11-01T09:00:00Z'

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })
const noContent = () => new Response(null, { status: 204 })
const notFound = () => json({ detail: 'Not found' }, 404)

export function organization(overrides: Partial<Organization> & { id: number }): Organization {
  return {
    name: `Organization ${overrides.id}`,
    website: null,
    industry: null,
    notes: null,
    contact_count: 0,
    open_deal_count: 0,
    open_value: 0,
    created_at: STAMP,
    updated_at: STAMP,
    ...overrides,
  }
}

export function contact(overrides: Partial<Contact> & { id: number }): Contact {
  return {
    name: `Contact ${overrides.id}`,
    email: null,
    phone: null,
    job_title: null,
    organization_id: null,
    organization_name: null,
    status: 'lead',
    created_at: STAMP,
    updated_at: STAMP,
    ...overrides,
  }
}

export function activity(overrides: Partial<Activity> & { id: number }): Activity {
  return {
    type: 'note',
    description: `Note ${overrides.id}`,
    occurred_at: '2026-12-01T10:00:00Z',
    contact_id: null,
    contact_name: null,
    deal_id: null,
    deal_name: null,
    subject_label: '',
    follow_up_date: null,
    follow_up_done: false,
    created_at: STAMP,
    updated_at: STAMP,
    ...overrides,
  }
}

/** Two organizations, three contacts, three deals (one late, one won) and a short timeline. */
export function sampleData(): Tables {
  return {
    organizations: [
      organization({ id: 1, name: 'Acme', industry: 'Retail', website: 'https://acme.com' }),
      organization({ id: 2, name: 'Northwind', notes: 'Met at the fair' }),
    ],
    contacts: [
      contact({
        id: 1,
        name: 'Ann Lee',
        organization_id: 1,
        status: 'customer',
        email: 'ann@acme.com',
        job_title: 'Buyer',
      }),
      contact({ id: 2, name: 'Bo Chen', organization_id: 2, status: 'qualified' }),
      contact({ id: 3, name: 'Cy Diaz', phone: '+1 555 100 2000' }),
    ],
    deals: [
      makeDeal({ id: 1, name: 'Acme renewal', stage: 'proposal', probability: 50, value: 4000 }),
      makeDeal({
        id: 2,
        name: 'Northwind pilot',
        organization_id: 2,
        main_contact_id: 2,
        close_date: '2026-11-20',
      }),
      makeDeal({
        id: 3,
        name: 'Acme rollout',
        stage: 'won',
        probability: 100,
        closed_reason: 'Best price',
      }),
    ],
    activities: [
      activity({ id: 1, contact_id: 1, description: 'Intro call', type: 'call' }),
      activity({
        id: 2,
        contact_id: 1,
        description: 'Send the quote',
        type: 'email',
        occurred_at: '2026-12-02T10:00:00Z',
        follow_up_date: '2026-12-01',
      }),
      activity({
        id: 3,
        deal_id: 1,
        type: 'stage_change',
        description: 'Stage changed from New to Proposal',
      }),
    ],
  }
}

/** `dashboard` is what GET /dashboard answers; the fake does not work the figures out. */
export function installFakeApi(seed: Partial<Tables> & { dashboard?: Dashboard } = {}) {
  const tables: Tables = {
    organizations: [...(seed.organizations ?? [])],
    contacts: [...(seed.contacts ?? [])],
    deals: [...(seed.deals ?? [])],
    activities: [...(seed.activities ?? [])],
  }
  const requests: Request[] = []
  const failures: { method: string; path: RegExp; response: () => Response }[] = []
  let nextId = 1000

  const nameOf = (rows: Row[], id: unknown) => rows.find((r) => r.id === id)?.name ?? null

  const withOrganization = (c: Contact): Contact => ({
    ...c,
    organization_name: nameOf(tables.organizations, c.organization_id),
  })

  const withLinks = (d: Deal): Deal => ({
    ...d,
    organization_name: nameOf(tables.organizations, d.organization_id),
    main_contact_name: nameOf(tables.contacts, d.main_contact_id),
    expected_revenue: isOpen(d.stage) ? (d.value * d.probability) / 100 : 0,
    is_late: isOpen(d.stage) && d.close_date !== null && d.close_date < TODAY,
  })

  const withSubject = (a: Activity): Activity => ({
    ...a,
    contact_name: nameOf(tables.contacts, a.contact_id),
    deal_name: nameOf(tables.deals, a.deal_id),
  })

  const withCounts = (o: Organization): Organization => {
    const open = tables.deals.filter((d) => d.organization_id === o.id && isOpen(d.stage))
    return {
      ...o,
      contact_count: tables.contacts.filter((c) => c.organization_id === o.id).length,
      open_deal_count: open.length,
      open_value: open.reduce((sum, d) => sum + d.value, 0),
    }
  }

  const newestFirst = (rows: Activity[]) =>
    rows.map(withSubject).sort((a, b) => b.occurred_at.localeCompare(a.occurred_at))

  const find = <T extends Row>(rows: T[], id: string) => rows.find((r) => r.id === Number(id))

  const create = <T extends Row>(rows: T[], body: Record<string, unknown>, base: T): T => {
    const row = { ...base, ...body, id: nextId++ } as T
    rows.push(row)
    return row
  }

  const update = <T extends Row>(rows: T[], id: string, body: Record<string, unknown>) => {
    const row = find(rows, id)
    if (row) Object.assign(row, body, { updated_at: STAMP })
    return row
  }

  const remove = <T extends Row>(rows: T[], id: string) => {
    const index = rows.findIndex((r) => r.id === Number(id))
    if (index >= 0) rows.splice(index, 1)
  }

  const dealBody = (body: Record<string, unknown>) => {
    const stage = (body.stage ?? 'new') as Stage
    return { ...body, probability: body.probability ?? DEFAULT_PROBABILITY[stage] }
  }

  const routes: [string, RegExp, Handler][] = [
    ['GET', /^\/organizations$/, () => json(tables.organizations.map(withCounts))],
    [
      'GET',
      /^\/organizations\/(\d+)$/,
      ([, id]) => {
        const org = find(tables.organizations, id)
        if (!org) return notFound()
        return json({
          ...withCounts(org),
          contacts: tables.contacts.filter((c) => c.organization_id === org.id),
          deals: tables.deals.filter((d) => d.organization_id === org.id).map(withLinks),
        })
      },
    ],
    [
      'POST',
      /^\/organizations$/,
      (_, body) => json(create(tables.organizations, body, organization({ id: 0 })), 201),
    ],
    [
      'PATCH',
      /^\/organizations\/(\d+)$/,
      ([, id], body) => json(update(tables.organizations, id, body)),
    ],
    ['GET', /^\/contacts$/, () => json(tables.contacts.map(withOrganization))],
    [
      'GET',
      /^\/contacts\/(\d+)$/,
      ([, id]) => {
        const found = find(tables.contacts, id)
        if (!found) return notFound()
        const c = withOrganization(found)
        const deals = tables.deals.filter((d) => d.main_contact_id === c.id)
        const dealIds = new Set(deals.map((d) => d.id))
        const timeline = tables.activities.filter(
          (a) => a.contact_id === c.id || (a.deal_id !== null && dealIds.has(a.deal_id)),
        )
        return json({
          ...c,
          organization:
            c.organization_id === null
              ? null
              : { id: c.organization_id, name: c.organization_name },
          deals: deals.map(withLinks),
          timeline: newestFirst(timeline),
        })
      },
    ],
    [
      'POST',
      /^\/contacts$/,
      (_, body) => json(create(tables.contacts, body, contact({ id: 0 })), 201),
    ],
    ['PATCH', /^\/contacts\/(\d+)$/, ([, id], body) => json(update(tables.contacts, id, body))],
    ['GET', /^\/deals$/, () => json(tables.deals.map(withLinks))],
    [
      'GET',
      /^\/deals\/(\d+)$/,
      ([, id]) => {
        const deal = find(tables.deals, id)
        if (!deal) return notFound()
        const timeline = tables.activities.filter((a) => a.deal_id === deal.id)
        return json({ ...withLinks(deal), timeline: newestFirst(timeline) })
      },
    ],
    [
      'POST',
      /^\/deals$/,
      (_, body) => {
        const base = makeDeal({ id: 0, position: tables.deals.length })
        return json(withLinks(create(tables.deals, dealBody(body), base)), 201)
      },
    ],
    [
      'PATCH',
      /^\/deals\/(\d+)$/,
      ([, id], body) =>
        json(update(tables.deals, id, dealBody({ ...find(tables.deals, id), ...body }))),
    ],
    [
      'POST',
      /^\/deals\/(\d+)\/move$/,
      ([, id], body) => {
        update(tables.deals, id, dealBody({ stage: body.stage }))
        return json(board())
      },
    ],
    ['GET', /^\/pipeline$/, () => json(board())],
    ['GET', /^\/dashboard$/, () => (seed.dashboard ? json(seed.dashboard) : notFound())],
    [
      'GET',
      /^\/(organizations|contacts|deals)\/(\d+)\/delete-impact$/,
      ([, kind, id]) => {
        const row = find(tables[kind as keyof Tables] as Row[], id)
        return row ? json({ name: row.name, contacts: 0, deals: 0, activities: 0 }) : notFound()
      },
    ],
    [
      'DELETE',
      /^\/(organizations|contacts|deals|activities)\/(\d+)$/,
      ([, kind, id]) => {
        remove(tables[kind as keyof Tables] as Row[], id)
        return noContent()
      },
    ],
    [
      'POST',
      /^\/activities$/,
      (_, body) => json(withSubject(create(tables.activities, body, activity({ id: 0 }))), 201),
    ],
    ['PATCH', /^\/activities\/(\d+)$/, ([, id], body) => json(update(tables.activities, id, body))],
  ]

  function board() {
    const byStage: Partial<Record<Stage, Deal[]>> = {}
    for (const deal of [...tables.deals].sort((a, b) => a.position - b.position)) {
      ;(byStage[deal.stage] ??= []).push(withLinks(deal))
    }
    return makeBoard(byStage, TODAY)
  }

  vi.stubGlobal('fetch', async (input: string, init: RequestInit = {}) => {
    const method = init.method ?? 'GET'
    const path = input.replace(/^\/api/, '').replace(/\?.*$/, '')
    const body = init.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {}
    requests.push({ method, path, body })
    const failure = failures.findIndex((f) => f.method === method && f.path.test(path))
    if (failure >= 0) return failures.splice(failure, 1)[0].response()
    for (const [routeMethod, pattern, handler] of routes) {
      const match = path.match(pattern)
      if (routeMethod === method && match) return handler(match, body)
    }
    return notFound()
  })

  return {
    tables,
    requests,
    /** The next matching request answers with this status and body instead. */
    failNext(method: string, path: RegExp, status: number, data: unknown) {
      failures.push({ method, path, response: () => json(data, status) })
    },
  }
}
