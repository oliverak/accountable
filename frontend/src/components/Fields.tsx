import { useId } from 'react'
import type { HTMLInputTypeAttribute, KeyboardEvent } from 'react'
import { useFormContext } from 'react-hook-form'

type Base = { name: string; label: string; optional?: boolean }

function useField(name: string) {
  const id = useId()
  const {
    register,
    formState: { errors },
  } = useFormContext()
  const error = errors[name]?.message
  const message = typeof error === 'string' ? error : undefined
  const errorId = `${id}-error`
  return {
    id,
    message,
    errorId,
    props: {
      id,
      className: 'input',
      'aria-invalid': message ? ('true' as const) : ('false' as const),
      'aria-describedby': message ? errorId : undefined,
      ...register(name),
    },
  }
}

function Label({
  htmlFor,
  label,
  optional,
}: {
  htmlFor: string
  label: string
  optional?: boolean
}) {
  return (
    <label htmlFor={htmlFor}>
      {label}
      {optional ? <span className="optional"> (optional)</span> : null}
    </label>
  )
}

function ErrorText({ id, message }: { id: string; message?: string }) {
  return message ? (
    <span id={id} className="field-error">
      {message}
    </span>
  ) : null
}

export function TextField({
  name,
  label,
  optional,
  type = 'text',
  placeholder,
  inputMode,
}: Base & {
  type?: HTMLInputTypeAttribute
  placeholder?: string
  inputMode?: 'decimal' | 'numeric' | 'email' | 'url'
}) {
  const { id, message, errorId, props } = useField(name)
  return (
    <div className="field">
      <Label htmlFor={id} label={label} optional={optional} />
      <input
        type={type}
        placeholder={placeholder}
        inputMode={inputMode}
        autoComplete="off"
        {...props}
      />
      <ErrorText id={errorId} message={message} />
    </div>
  )
}

/** Enter adds a line in a text area, so Ctrl+Enter (Cmd+Enter on a Mac) saves the form. */
function submitOnCtrlEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault()
    event.currentTarget.form?.requestSubmit()
  }
}

export function TextAreaField({
  name,
  label,
  optional,
  placeholder,
}: Base & { placeholder?: string }) {
  const { id, message, errorId, props } = useField(name)
  return (
    <div className="field">
      <Label htmlFor={id} label={label} optional={optional} />
      <textarea placeholder={placeholder} {...props} onKeyDown={submitOnCtrlEnter} />
      <ErrorText id={errorId} message={message} />
    </div>
  )
}

export type Option = { value: string; label: string }

export function SelectField({
  name,
  label,
  optional,
  options,
  placeholder,
}: Base & { options: Option[]; placeholder?: string }) {
  const { id, message, errorId, props } = useField(name)
  return (
    <div className="field">
      <Label htmlFor={id} label={label} optional={optional} />
      <select {...props}>
        {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ErrorText id={errorId} message={message} />
    </div>
  )
}

export function CheckboxField({ name, label }: { name: string; label: string }) {
  const id = useId()
  const { register } = useFormContext()
  return (
    <div className="field field-checkbox">
      <input id={id} type="checkbox" {...register(name)} />
      <label htmlFor={id}>{label}</label>
    </div>
  )
}
