import type { Api } from './index'

// Derived from the preload implementation, so the two can no longer drift:
// a method added there is immediately visible to the renderer's typecheck.
declare global {
  interface Window {
    api: Api
  }
}

export {}
