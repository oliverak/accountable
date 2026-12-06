import * as Dialog from '@radix-ui/react-dialog'
import { useState } from 'react'
import { errorMessage } from '../api/client'
import { useReturnFocus } from './useReturnFocus'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  name: string
  /** What else the delete affects. Undefined while it is still loading. */
  description: string | undefined
  onConfirm: () => Promise<unknown>
}

export function ConfirmDelete({ open, onOpenChange, name, description, onConfirm }: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const onCloseAutoFocus = useReturnFocus(open)

  const confirm = async () => {
    setBusy(true)
    setError(null)
    try {
      await onConfirm()
      onOpenChange(false)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) setError(null)
        onOpenChange(next)
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog" role="alertdialog" onCloseAutoFocus={onCloseAutoFocus}>
          <Dialog.Title>Delete {name}?</Dialog.Title>
          <Dialog.Description className="dialog-description">
            {description ?? 'Checking linked records'}
          </Dialog.Description>
          {error ? (
            <div className="form-error" role="alert" style={{ marginBottom: 16 }}>
              {error}
            </div>
          ) : null}
          <div className="dialog-actions">
            <Dialog.Close asChild>
              <button type="button" className="btn btn-quiet">
                Cancel
              </button>
            </Dialog.Close>
            <button
              type="button"
              className="btn btn-danger"
              onClick={confirm}
              disabled={busy || description === undefined}
            >
              {busy ? 'Deleting' : 'Delete'}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
