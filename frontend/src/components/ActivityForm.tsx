import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useCreateActivity, useUpdateActivity } from '../api/hooks'
import type { Activity, ActivityInput, LoggedType } from '../api/types'
import { isoToLocalInput, toLocalInput } from '../lib/dates'
import { activitySchema } from '../lib/schemas'
import type { ActivityForm as ActivityFormValues } from '../lib/schemas'
import { CheckboxField, SelectField, TextAreaField, TextField } from './Fields'
import { FormDialog } from './FormDialog'
import { useToast } from './useToast'

type Output = Omit<ActivityInput, 'contact_id' | 'deal_id'>

const TYPE_OPTIONS: { value: LoggedType; label: string }[] = [
  { value: 'note', label: 'Note' },
  { value: 'call', label: 'Call' },
  { value: 'email', label: 'Email' },
]

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Where a new activity is logged. */
  subject: { contact_id: number } | { deal_id: number }
  /** The activity to edit; leave out to log a new one. */
  activity?: Activity | null
}

/** R4: log or edit a note, call or email, with an optional follow-up date. */
export function ActivityDialog({ open, onOpenChange, subject, activity }: Props) {
  const form = useForm<ActivityFormValues, unknown, Output>({
    resolver: zodResolver(activitySchema),
    mode: 'onTouched',
  })
  const create = useCreateActivity()
  const update = useUpdateActivity()
  const toast = useToast()
  const editing = Boolean(activity)

  const values: ActivityFormValues = activity
    ? {
        type: activity.type === 'stage_change' ? 'note' : activity.type,
        description: activity.description,
        occurred_at: isoToLocalInput(activity.occurred_at),
        follow_up_date: activity.follow_up_date ?? '',
        follow_up_done: activity.follow_up_done,
      }
    : {
        type: 'note',
        description: '',
        occurred_at: toLocalInput(),
        follow_up_date: '',
        follow_up_done: false,
      }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? 'Edit activity' : 'Log activity'}
      submitLabel={editing ? 'Save changes' : 'Log activity'}
      form={form}
      values={values}
      onSubmit={async (output) => {
        if (activity) {
          // The time field shows minutes only. If it was not changed, keep the stored
          // time with its seconds, so entries in the same minute keep their order.
          const unchanged = form.getValues('occurred_at') === isoToLocalInput(activity.occurred_at)
          await update.mutateAsync({
            id: activity.id,
            ...output,
            occurred_at: unchanged ? activity.occurred_at : output.occurred_at,
          })
          toast.show('Activity saved')
        } else {
          await create.mutateAsync({ ...output, ...subject })
          toast.show('Activity logged')
        }
      }}
    >
      <SelectField name="type" label="Type" options={TYPE_OPTIONS} />
      <TextAreaField name="description" label="Description" placeholder="What happened" />
      <div className="dialog-row">
        <TextField name="occurred_at" label="When" type="datetime-local" />
        <TextField name="follow_up_date" label="Follow up on" type="date" optional />
      </div>
      {editing && activity?.follow_up_date ? (
        <CheckboxField name="follow_up_done" label="Follow-up done" />
      ) : null}
    </FormDialog>
  )
}
