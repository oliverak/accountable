import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'

// Pages render against a fake API; on a busy machine the first render can take over a second.
configure({ asyncUtilTimeout: 5000 })

afterEach(() => {
  cleanup()
  // A test that switches to dark mode must not leave the next one in it.
  localStorage.clear()
  document.documentElement.removeAttribute('data-mode')
})
