import { onMounted, onUnmounted } from 'vue'
import { useConversionStore } from '../stores/conversion'

const BATCH_SIZE = 2

export function useConversion() {
  const store = useConversionStore()
  let unsubProgress: (() => void) | null = null
  let cancelled = false

  onMounted(() => {
    unsubProgress = window.api.onProgress(({ jobId, progress }) => {
      store.updateProgress(jobId, progress)
    })
  })

  onUnmounted(() => unsubProgress?.())

  async function startConversions(): Promise<void> {
    if (!store.outputFolder) return
    cancelled = false
    store.setAppStatus('converting')

    const queue = [...store.pendingJobs]

    const worker = async (): Promise<void> => {
      while (queue.length) {
        const job = queue.shift()!
        // Cancelling must also stop everything still waiting in line, not just
        // whatever happens to be running at that moment.
        if (cancelled) {
          store.markCancelled(job.id)
          continue
        }
        store.markConverting(job.id)
        try {
          // Spread to a plain object so the Vue proxy is not sent over IPC.
          const result = await window.api.convertFile({ ...job }, store.outputFolder)
          if (result.success && result.outputPath) {
            store.markDone(job.id, result.outputPath)
          } else if (result.cancelled) {
            store.markCancelled(job.id)
          } else {
            store.markFailed(job.id, result.error ?? 'Неизвестная ошибка')
          }
        } catch (err) {
          store.markFailed(job.id, err instanceof Error ? err.message : String(err))
        }
      }
    }

    try {
      await Promise.all(Array.from({ length: BATCH_SIZE }, () => worker()))
    } finally {
      store.setAppStatus('complete')
    }
  }

  function cancelAll(): void {
    cancelled = true
    for (const job of store.jobs) {
      if (job.status === 'converting') window.api.cancelConversion(job.id)
      else if (job.status === 'waiting') store.markCancelled(job.id)
    }
  }

  return { startConversions, cancelAll }
}
