// Typed fetch wrapper. Validation failures (422) carry field-level messages.

export const FORM_ERROR = 'form'

export class ApiError extends Error {
  status: number
  fieldErrors: Record<string, string>

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check that Accountable is running.')
  }
  if (response.status === 204) return undefined as T
  const data: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const payload = (data ?? {}) as { detail?: unknown; errors?: Record<string, string> }
    const message =
      typeof payload.detail === 'string' ? payload.detail : 'Something went wrong. Try again.'
    throw new ApiError(response.status, message, payload.errors ?? {})
  }
  return data as T
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  delete: (path: string) => request<void>('DELETE', path),
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.fieldErrors[FORM_ERROR] ?? error.message
  }
  return 'Something went wrong. Try again.'
}
