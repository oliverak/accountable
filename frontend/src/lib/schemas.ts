// Form schemas. They mirror the backend rules (V1, V2) and use the same messages,
// so a field shows the same text whether the browser or the server caught it.
import { z } from 'zod'
import { localInputToISO } from './dates'

export const MESSAGES = {
  name: 'Enter a name',
  organization: 'Choose an organization',
  stage: 'Choose a stage',
  valueRequired: 'Enter a value',
  value: 'Enter an amount of 0 or more, with at most 2 decimals',
  probability: 'Enter a whole number from 0 to 100',
  email: 'Enter a valid email address',
  website: 'Enter a valid website, such as acme.com',
  type: 'Choose note, call or email',
  description: 'Enter a description',
  occurredAt: 'Enter a date and time',
} as const

const MAX_VALUE = 1_000_000_000

const required = (message: string) => z.string().trim().min(1, message)
const optionalText = z
  .string()
  .trim()
  .transform((v) => v || null)

/** Same rule as the backend: a bare domain gets https://. Returns null when invalid. */
export function normalizeWebsite(input: string): string | null {
  const url = input.includes('://') ? input : `https://${input}`
  if (/\s/.test(url)) return null
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }
  const host = parsed.hostname
  if (!['http:', 'https:'].includes(parsed.protocol)) return null
  if (!host.includes('.') || host.startsWith('.') || host.endsWith('.')) return null
  return url
}

const website = z
  .string()
  .trim()
  .refine((v) => v === '' || normalizeWebsite(v) !== null, MESSAGES.website)
  .transform((v) => (v === '' ? null : normalizeWebsite(v)))

const email = z
  .string()
  .trim()
  .refine((v) => v === '' || z.email().safeParse(v).success, MESSAGES.email)
  .transform((v) => v || null)

const optionalId = z.string().transform((v) => (v === '' ? null : Number(v)))
const optionalDate = z.string().transform((v) => v || null)

const money = z
  .string()
  .trim()
  .min(1, MESSAGES.valueRequired)
  .refine((v) => /^\d+(\.\d{1,2})?$/.test(v) && Number(v) <= MAX_VALUE, MESSAGES.value)
  .transform(Number)

const probability = z
  .string()
  .trim()
  .refine((v) => v === '' || (/^\d+$/.test(v) && Number(v) <= 100), MESSAGES.probability)
  .transform((v) => (v === '' ? null : Number(v)))

// ---------- organizations ----------

export const organizationSchema = z.object({
  name: required(MESSAGES.name),
  website,
  industry: optionalText,
  notes: optionalText,
})
export type OrganizationForm = z.input<typeof organizationSchema>
export const emptyOrganization: OrganizationForm = { name: '', website: '', industry: '', notes: '' }

// ---------- contacts ----------

export const contactSchema = z.object({
  name: required(MESSAGES.name),
  email,
  phone: optionalText,
  job_title: optionalText,
  organization_id: optionalId,
  status: z.enum(['lead', 'qualified', 'customer']),
})
export type ContactForm = z.input<typeof contactSchema>
export const emptyContact: ContactForm = {
  name: '',
  email: '',
  phone: '',
  job_title: '',
  organization_id: '',
  status: 'lead',
}

// ---------- deals ----------

export const dealSchema = z.object({
  name: required(MESSAGES.name),
  organization_id: z
    .string()
    .min(1, MESSAGES.organization)
    .transform(Number),
  main_contact_id: optionalId,
  stage: z.enum(['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost'], MESSAGES.stage),
  value: money,
  probability,
  close_date: optionalDate,
  closed_reason: optionalText,
})
export type DealForm = z.input<typeof dealSchema>
export const emptyDeal: DealForm = {
  name: '',
  organization_id: '',
  main_contact_id: '',
  stage: 'new',
  value: '',
  probability: '',
  close_date: '',
  closed_reason: '',
}

// ---------- activities ----------

export const activitySchema = z.object({
  type: z.enum(['note', 'call', 'email'], MESSAGES.type),
  description: required(MESSAGES.description),
  occurred_at: z.string().min(1, MESSAGES.occurredAt).transform(localInputToISO),
  follow_up_date: optionalDate,
  follow_up_done: z.boolean().optional(),
})
export type ActivityForm = z.input<typeof activitySchema>
