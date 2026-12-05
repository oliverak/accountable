import { useDeleteImpact, useDeleteRecord } from '../api/hooks'
import type { RecordKind } from '../api/types'
import { impactMessage } from '../lib/impact'
import { ConfirmDelete } from './ConfirmDelete'
import { useToast } from './useToast'

type Props = {
  kind: RecordKind
  record: { id: number; name: string } | null
  onClose: () => void
  onDeleted?: () => void
}

/** Delete an organization, contact or deal after showing what it affects (T5, C7). */
export function DeleteRecordDialog({ kind, record, onClose, onDeleted }: Props) {
  const impact = useDeleteImpact(kind, record?.id ?? null)
  const remove = useDeleteRecord(kind)
  const toast = useToast()

  return (
    <ConfirmDelete
      open={record !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      name={record?.name ?? ''}
      description={impact.data ? impactMessage(kind, impact.data) : undefined}
      onConfirm={async () => {
        if (!record) return
        await remove.mutateAsync(record.id)
        toast.show(`${record.name} deleted`)
        onDeleted?.()
      }}
    />
  )
}
