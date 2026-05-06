import { onMounted, onUnmounted } from 'vue'
import { useConversionStore } from '../stores/conversion'

const BATCH_SIZE = 2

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
        const result = await window.api.convertFile(job, store.outputFolder)
        if (result.success && result.outputPath) {
          store.markDone(job.id, result.outputPath)
        } else {
          store.markFailed(job.id, result.error ?? 'Unknown error')
        }
      }
    }

    const workers = Array.from({ length: BATCH_SIZE }, () => worker())
    await Promise.all(workers)
    store.setAppStatus('complete')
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
