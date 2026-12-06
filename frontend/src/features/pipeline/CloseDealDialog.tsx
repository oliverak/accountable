import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useUpdateDeal } from '../../api/hooks'
import type { Deal } from '../../api/types'
import { TextAreaField } from '../../components/Fields'
import { FormDialog } from '../../components/FormDialog'
import { useToast } from '../../components/useToast'

const schema = z.object({
  closed_reason: z
    .string()
    .trim()
    .transform((v) => v || null),
})
type Values = z.input<typeof schema>
type Output = z.output<typeof schema>

type Props = {
  /** The deal just dropped on Won or Lost; null when closed. */
  closing: { deal: Deal; stage: 'won' | 'lost' } | null
  onClose: () => void
}

/**
 * C1 / P6: after a drop on Won or Lost, ask for an optional reason.
 * The move is already saved; this saves only the reason, so cancelling keeps the move.
 */
export function CloseDealDialog({ closing, onClose }: Props) {
  const form = useForm<Values, unknown, Output>({ resolver: zodResolver(schema) })
  const update = useUpdateDeal()
  const toast = useToast()
  const won = closing?.stage === 'won'

  return (
    <FormDialog
      open={closing !== null}
      onOpenChange={(open) => !open && onClose()}
      title={closing ? `${closing.deal.name} ${won ? 'won' : 'lost'}` : ''}
      description={
        closing
          ? [
              'Close date set to today.',
              won && closing.deal.main_contact_name
                ? `${closing.deal.main_contact_name} is now a customer.`
                : '',
              'Add a reason if you like.',
            ]
              .filter(Boolean)
              .join(' ')
          : undefined
      }
      submitLabel="Save reason"
      form={form}
      values={{ closed_reason: '' }}
      onSubmit={async ({ closed_reason }) => {
        if (!closing || !closed_reason) return
        await update.mutateAsync({ id: closing.deal.id, closed_reason })
        toast.show('Reason saved')
      }}
    >
      <TextAreaField
        name="closed_reason"
        label={won ? 'Reason won' : 'Reason lost'}
        optional
        placeholder={won ? 'What made them say yes' : 'What made them say no'}
      />
    </FormDialog>
  )
}
