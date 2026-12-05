import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useCreateOrganization, useUpdateOrganization } from '../../api/hooks'
import type { Organization, OrganizationInput } from '../../api/types'
import { TextAreaField, TextField } from '../../components/Fields'
import { FormDialog } from '../../components/FormDialog'
import { useToast } from '../../components/useToast'
import { emptyOrganization, organizationSchema } from '../../lib/schemas'
import type { OrganizationForm } from '../../lib/schemas'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  organization?: Pick<Organization, 'id' | 'name' | 'website' | 'industry' | 'notes'> | null
}

export function OrganizationDialog({ open, onOpenChange, organization }: Props) {
  const form = useForm<OrganizationForm, unknown, OrganizationInput>({
    resolver: zodResolver(organizationSchema),
    mode: 'onTouched',
  })
  const create = useCreateOrganization()
  const update = useUpdateOrganization()
  const toast = useToast()

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={organization ? 'Edit organization' : 'Add organization'}
      submitLabel={organization ? 'Save changes' : 'Add organization'}
      form={form}
      values={
        organization
          ? {
              name: organization.name,
              website: organization.website ?? '',
              industry: organization.industry ?? '',
              notes: organization.notes ?? '',
            }
          : emptyOrganization
      }
      onSubmit={async (values) => {
        if (organization) {
          await update.mutateAsync({ id: organization.id, ...values })
          toast.show('Changes saved')
        } else {
          await create.mutateAsync(values)
          toast.show(`${values.name} added`)
        }
      }}
    >
      <TextField name="name" label="Name" />
      <div className="dialog-row">
        <TextField name="industry" label="Industry" optional />
        <TextField name="website" label="Website" optional placeholder="acme.com" inputMode="url" />
      </div>
      <TextAreaField name="notes" label="Notes" optional />
    </FormDialog>
  )
}
