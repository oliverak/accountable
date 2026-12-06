import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useCreateContact, useOrganizations, useUpdateContact } from '../../api/hooks'
import type { Contact, ContactInput } from '../../api/types'
import { SelectField, TextField } from '../../components/Fields'
import { FormDialog } from '../../components/FormDialog'
import { useToast } from '../../components/useToast'
import { STATUS_LABELS } from '../../lib/deals'
import { contactSchema, emptyContact } from '../../lib/schemas'
import type { ContactForm } from '../../lib/schemas'

const STATUS_OPTIONS = Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label }))

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  contact?: Contact | null
  /** Pre-filled values for a new contact, such as its organization. */
  initial?: Partial<ContactForm>
}

export function ContactDialog({ open, onOpenChange, contact, initial }: Props) {
  const form = useForm<ContactForm, unknown, ContactInput>({
    resolver: zodResolver(contactSchema),
    mode: 'onTouched',
  })
  const organizations = useOrganizations()
  const create = useCreateContact()
  const update = useUpdateContact()
  const toast = useToast()
  const orgOptions = (organizations.data ?? []).map((o) => ({ value: String(o.id), label: o.name }))

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={contact ? 'Edit contact' : 'Add contact'}
      submitLabel={contact ? 'Save changes' : 'Add contact'}
      form={form}
      values={
        contact
          ? {
              name: contact.name,
              email: contact.email ?? '',
              phone: contact.phone ?? '',
              job_title: contact.job_title ?? '',
              organization_id:
                contact.organization_id === null ? '' : String(contact.organization_id),
              status: contact.status,
            }
          : { ...emptyContact, ...initial }
      }
      onSubmit={async (values) => {
        if (contact) {
          await update.mutateAsync({ id: contact.id, ...values })
          toast.show('Changes saved')
        } else {
          await create.mutateAsync(values)
          toast.show(`${values.name} added`)
        }
      }}
    >
      <TextField name="name" label="Name" />
      <div className="dialog-row">
        <TextField name="email" label="Email" type="email" optional inputMode="email" />
        <TextField name="phone" label="Phone" type="tel" optional />
      </div>
      <div className="dialog-row">
        <TextField name="job_title" label="Job title" optional />
        <SelectField name="status" label="Status" options={STATUS_OPTIONS} />
      </div>
      <SelectField
        name="organization_id"
        label="Organization"
        optional
        options={orgOptions}
        placeholder="No organization"
      />
    </FormDialog>
  )
}
