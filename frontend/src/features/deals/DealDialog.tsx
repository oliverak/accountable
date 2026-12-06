import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { Link } from 'react-router'
import { useContacts, useCreateDeal, useOrganizations, useUpdateDeal } from '../../api/hooks'
import type { Contact, Deal, DealInput, Stage } from '../../api/types'
import { SelectField, TextAreaField, TextField } from '../../components/Fields'
import { FormDialog } from '../../components/FormDialog'
import { useToast } from '../../components/useToast'
import { DEFAULT_PROBABILITY, STAGES, STAGE_LABELS, isClosed } from '../../lib/deals'
import { dealSchema, emptyDeal } from '../../lib/schemas'
import type { DealForm } from '../../lib/schemas'

const STAGE_OPTIONS = STAGES.map((stage) => ({ value: stage, label: STAGE_LABELS[stage] }))

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  deal?: Deal | null
  /** Pre-filled values for a new deal, such as its organization or stage. */
  initial?: Partial<DealForm>
}

function dealValues(deal: Deal): DealForm {
  return {
    name: deal.name,
    organization_id: deal.organization_id === null ? '' : String(deal.organization_id),
    main_contact_id: deal.main_contact_id === null ? '' : String(deal.main_contact_id),
    stage: deal.stage,
    value: String(deal.value),
    probability: String(deal.probability),
    close_date: deal.close_date ?? '',
    closed_reason: deal.closed_reason ?? '',
  }
}

/** Contacts at the chosen organization come first, then everyone else. */
function contactOptionsFor(contacts: Contact[], orgId: string | undefined) {
  const atOrg = (contact: Contact) => Number(String(contact.organization_id) === orgId)
  return [...contacts]
    .sort((a, b) => atOrg(b) - atOrg(a))
    .map((c) => ({
      value: String(c.id),
      label: c.organization_name ? `${c.name} (${c.organization_name})` : c.name,
    }))
}

function requestBody(values: DealInput): DealInput {
  const closed = isClosed(values.stage)
  return {
    ...values,
    closed_reason: closed ? values.closed_reason : null,
    // The server sets a closed deal's probability from its stage.
    probability: closed ? null : values.probability,
  }
}

function ProbabilityField({ stage }: { stage: Stage }) {
  if (isClosed(stage)) {
    // C1: a closed deal's probability is fixed by its stage, so it is shown, not edited.
    return (
      <div className="field">
        <label htmlFor="deal-probability-fixed">Probability (%)</label>
        <input id="deal-probability-fixed" value={DEFAULT_PROBABILITY[stage]} readOnly disabled />
      </div>
    )
  }
  return (
    <TextField
      name="probability"
      label="Probability (%)"
      optional
      inputMode="numeric"
      placeholder={`${DEFAULT_PROBABILITY[stage]} for ${STAGE_LABELS[stage]}`}
    />
  )
}

/** The reason field of a Won or Lost deal, and what closing it changes. */
function ClosedFields({ stage, closing }: { stage: Stage; closing: boolean }) {
  const won = stage === 'won'
  return (
    <>
      <TextAreaField
        name="closed_reason"
        label={won ? 'Reason won' : 'Reason lost'}
        optional
        placeholder={won ? 'What made them say yes' : 'What made them say no'}
      />
      {closing ? (
        <p className="muted" style={{ margin: 0, fontSize: 12.5 }}>
          Probability becomes {DEFAULT_PROBABILITY[stage]}% and the close date is set to today
          unless you change it here.
          {won ? ' The main contact becomes a customer.' : ''}
        </p>
      ) : null}
    </>
  )
}

export function DealDialog({ open, onOpenChange, deal, initial }: Props) {
  const form = useForm<DealForm, unknown, DealInput>({
    resolver: zodResolver(dealSchema),
    mode: 'onTouched',
  })
  const organizations = useOrganizations()
  const contacts = useContacts()
  const create = useCreateDeal()
  const update = useUpdateDeal()
  const toast = useToast()
  const stage = (useWatch({ control: form.control, name: 'stage' }) ?? 'new') as Stage
  const orgId = useWatch({ control: form.control, name: 'organization_id' })

  const orgOptions = (organizations.data ?? []).map((o) => ({ value: String(o.id), label: o.name }))
  const contactOptions = contactOptionsFor(contacts.data ?? [], orgId)

  const closing = isClosed(stage) && (!deal || deal.stage !== stage)

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={deal ? 'Edit deal' : 'Add deal'}
      submitLabel={deal ? 'Save changes' : 'Add deal'}
      form={form}
      values={deal ? dealValues(deal) : { ...emptyDeal, ...initial }}
      onSubmit={async (values) => {
        const body = requestBody(values)
        if (deal) {
          await update.mutateAsync({ id: deal.id, ...body })
          toast.show('Changes saved')
        } else {
          await create.mutateAsync(body)
          toast.show(`${values.name} added`)
        }
      }}
    >
      {organizations.data && organizations.data.length === 0 ? (
        <div className="form-error" role="status">
          A deal needs an organization. <Link to="/organizations">Add an organization</Link> first.
        </div>
      ) : null}
      <TextField name="name" label="Name" />
      <div className="dialog-row">
        <SelectField
          name="organization_id"
          label="Organization"
          options={orgOptions}
          placeholder="Choose an organization"
        />
        <SelectField
          name="main_contact_id"
          label="Main contact"
          optional
          options={contactOptions}
          placeholder="No main contact"
        />
      </div>
      <div className="dialog-row">
        <SelectField name="stage" label="Stage" options={STAGE_OPTIONS} />
        <TextField name="close_date" label="Close date" type="date" optional />
      </div>
      <div className="dialog-row">
        <TextField name="value" label="Value ($)" inputMode="decimal" placeholder="12500" />
        <ProbabilityField stage={stage} />
      </div>
      {isClosed(stage) ? <ClosedFields stage={stage} closing={closing} /> : null}
    </FormDialog>
  )
}
