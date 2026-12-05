import * as Dialog from '@radix-ui/react-dialog'
import { useEffect, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { FormProvider } from 'react-hook-form'
import type { DefaultValues, FieldValues, Path, UseFormReturn } from 'react-hook-form'
import { ApiError, errorMessage } from '../api/client'
import { useReturnFocus } from './useReturnFocus'

type Props<TValues extends FieldValues, TOutput> = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: ReactNode
  submitLabel: string
  form: UseFormReturn<TValues, unknown, TOutput>
  /** Values to start from each time the dialog opens. */
  values: DefaultValues<TValues>
  onSubmit: (values: TOutput) => Promise<unknown>
  children: ReactNode
}

/**
 * A form in a dialog (T3, Q2): focus starts on the first field, Enter submits
 * (Ctrl+Enter in a text area), Esc cancels, and focus returns to the trigger.
 * Server field errors (422) appear under their fields.
 */
export function FormDialog<TValues extends FieldValues, TOutput>({
  open,
  onOpenChange,
  title,
  description,
  submitLabel,
  form,
  values,
  onSubmit,
  children,
}: Props<TValues, TOutput>) {
  const [formError, setFormError] = useState<string | null>(null)
  const onCloseAutoFocus = useReturnFocus(open)

  useEffect(() => {
    // Reset only when the dialog opens, not when the caller passes a new `values` object.
    if (open) form.reset(values)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const changeOpen = (next: boolean) => {
    if (!next) setFormError(null)
    onOpenChange(next)
  }

  const submit = form.handleSubmit(async (output) => {
    setFormError(null)
    try {
      await onSubmit(output)
      changeOpen(false)
    } catch (error) {
      const fields = error instanceof ApiError ? error.fieldErrors : {}
      const known = new Set(Object.keys(form.getValues()))
      let focused = false
      let unplaced: string | null = null
      for (const [field, message] of Object.entries(fields)) {
        if (known.has(field)) {
          form.setError(field as Path<TValues>, { type: 'server', message }, { shouldFocus: !focused })
          focused = true
        } else {
          unplaced ??= message
        }
      }
      if (!focused) setFormError(unplaced ?? errorMessage(error))
    }
  })

  const onKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && event.target instanceof HTMLTextAreaElement) {
      event.preventDefault()
      void submit()
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={changeOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog" onCloseAutoFocus={onCloseAutoFocus}>
          <Dialog.Title>{title}</Dialog.Title>
          {description ? (
            <Dialog.Description className="dialog-description">{description}</Dialog.Description>
          ) : (
            <Dialog.Description className="visually-hidden">Fill in the fields and save.</Dialog.Description>
          )}
          <FormProvider {...form}>
            <form onSubmit={submit} onKeyDown={onKeyDown} noValidate>
              <div className="dialog-fields">
                {formError ? (
                  <div className="form-error" role="alert">
                    {formError}
                  </div>
                ) : null}
                {children}
              </div>
              <div className="dialog-actions">
                <Dialog.Close asChild>
                  <button type="button" className="btn btn-quiet">
                    Cancel
                  </button>
                </Dialog.Close>
                <button type="submit" className="btn btn-primary" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? 'Saving' : submitLabel}
                </button>
              </div>
            </form>
          </FormProvider>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
