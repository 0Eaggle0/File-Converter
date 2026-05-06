import { onMounted, onUnmounted } from 'vue'
import { useConversionStore } from '../stores/conversion'

const BATCH_SIZE = 2
const TIMEOUT_MS = 5 * 60 * 1000 // 5 min

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('Превышено время конвертации')), ms)
    ),
  ])
}

export function useConversion() {
  const store = useConversionStore()
  let unsubProgress: (() => void) | null = null

  onMounted(() => {
    unsubProgress = window.api.onProgress(({ jobId, progress }) => {
      store.updateProgress(jobId, progress)
    })
  })

  onUnmounted(() => unsubProgress?.())

  async function startConversions(): Promise<void> {
    if (!store.outputFolder) return
    store.setAppStatus('converting')

    const queue = [...store.pendingJobs]

    const worker = async (): Promise<void> => {
      while (queue.length) {
        const job = queue.shift()!
        store.markConverting(job.id)
        try {
          // spread to plain object so Vue Proxy doesn't cause IPC serialization issues
          const plainJob = { ...job }
          const result = await withTimeout(
            window.api.convertFile(plainJob, store.outputFolder),
            TIMEOUT_MS,
          )
          if (result.success && result.outputPath) {
            store.markDone(job.id, result.outputPath)
          } else {
            store.markFailed(job.id, result.error ?? 'Unknown error')
          }
        } catch (err) {
          store.markFailed(job.id, String(err))
        }
      }
    }

    try {
      const workers = Array.from({ length: BATCH_SIZE }, () => worker())
      await Promise.all(workers)
    } finally {
      store.setAppStatus('complete')
    }
  }

  function cancelAll(): void {
    store.jobs.forEach(j => {
      if (j.status === 'converting' || j.status === 'waiting') {
        window.api.cancelConversion(j.id)
      }
    })
    store.setAppStatus('complete')
  }

  return { startConversions, cancelAll }
}
