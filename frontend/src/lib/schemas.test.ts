// The accept and reject cases match backend/tests/test_validation.py.
import { describe, expect, it } from 'vitest'
import {
  MESSAGES,
  activitySchema,
  contactSchema,
  dealSchema,
  emptyContact,
  emptyDeal,
  emptyOrganization,
  organizationSchema,
} from './schemas'

function fieldErrors(result: {
  success: boolean
  error?: { issues: { path: PropertyKey[]; message: string }[] }
}) {
  const errors: Record<string, string> = {}
  for (const issue of result.error?.issues ?? []) errors[String(issue.path[0])] ??= issue.message
  return errors
}

describe('required fields (V1)', () => {
  it('organization and contact need a name', () => {
    for (const name of ['', '   ']) {
      expect(fieldErrors(organizationSchema.safeParse({ ...emptyOrganization, name }))).toEqual({
        name: MESSAGES.name,
      })
      expect(fieldErrors(contactSchema.safeParse({ ...emptyContact, name }))).toEqual({
        name: MESSAGES.name,
      })
    }
  })

  it('deal needs name, organization, stage and value', () => {
    expect(fieldErrors(dealSchema.safeParse({ ...emptyDeal, stage: '' }))).toEqual({
      name: MESSAGES.name,
      organization_id: MESSAGES.organization,
      stage: MESSAGES.stage,
      value: MESSAGES.valueRequired,
    })
  })

  it('activity needs type, description and time', () => {
    const result = activitySchema.safeParse({
      type: '',
      description: ' ',
      occurred_at: '',
      follow_up_date: '',
    })
    expect(Object.keys(fieldErrors(result)).sort()).toEqual(['description', 'occurred_at', 'type'])
  })
})

describe('formats and ranges (V2)', () => {
  it.each(['ann', 'ann@', 'ann@acme', 'ann @acme.com'])('rejects email %s', (email) => {
    expect(fieldErrors(contactSchema.safeParse({ ...emptyContact, name: 'Ann', email }))).toEqual({
      email: MESSAGES.email,
    })
  })

  it('accepts a good or blank email', () => {
    expect(
      contactSchema.parse({ ...emptyContact, name: 'Ann', email: 'Ann.Lee@Acme.com' }).email,
    ).toBe('Ann.Lee@Acme.com')
    expect(contactSchema.parse({ ...emptyContact, name: 'Ann', email: '' }).email).toBeNull()
  })

  it.each(['acme', 'ftp://acme.com', 'http://', 'acme .com', 'https://.com'])(
    'rejects website %s',
    (website) => {
      expect(
        fieldErrors(organizationSchema.safeParse({ ...emptyOrganization, name: 'A', website })),
      ).toEqual({
        website: MESSAGES.website,
      })
    },
  )

  it.each([
    ['acme.com', 'https://acme.com'],
    ['http://acme.com', 'http://acme.com'],
    ['https://www.acme.co.uk/about', 'https://www.acme.co.uk/about'],
    ['  acme.com  ', 'https://acme.com'],
    ['', null],
  ])('saves website %s as %s', (website, saved) => {
    expect(organizationSchema.parse({ ...emptyOrganization, name: 'A', website }).website).toBe(
      saved,
    )
  })

  const deal = { ...emptyDeal, name: 'D', organization_id: '1' }

  it.each(['-1', '1.234', 'abc'])('rejects value %s', (value) => {
    expect(fieldErrors(dealSchema.safeParse({ ...deal, value }))).toEqual({ value: MESSAGES.value })
  })

  it.each([
    ['0', 0],
    ['12.5', 12.5],
    ['12.34', 12.34],
    ['99.10', 99.1],
    ['120000', 120000],
  ])('accepts value %s', (value, parsed) => {
    expect(dealSchema.parse({ ...deal, value }).value).toBe(parsed)
  })

  it.each(['-1', '101', '12.5', 'x'])('rejects probability %s', (probability) => {
    expect(fieldErrors(dealSchema.safeParse({ ...deal, value: '1', probability }))).toEqual({
      probability: MESSAGES.probability,
    })
  })

  it('turns blanks into nulls and ids into numbers', () => {
    expect(
      dealSchema.parse({ ...deal, value: '10', probability: '', main_contact_id: '4' }),
    ).toMatchObject({
      organization_id: 1,
      main_contact_id: 4,
      probability: null,
      close_date: null,
      closed_reason: null,
    })
  })

  it('sends activity times as UTC ISO strings', () => {
    const parsed = activitySchema.parse({
      type: 'call',
      description: 'Called',
      occurred_at: '2026-12-05T14:30',
      follow_up_date: '',
    })
    expect(parsed.occurred_at).toBe(new Date('2026-12-05T14:30').toISOString())
    expect(parsed.follow_up_date).toBeNull()
  })
})
