import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { nanoid } from 'nanoid'
import {
  getFormatByExt,
  getCompatibleTargets,
  needsLibreOffice,
  normalizeExt,
} from '../../../shared/formats'
import type { ConversionJob, AppStatus, LibreOfficeStatus } from '../types'

export const useConversionStore = defineStore('conversion', () => {
  const jobs = ref<ConversionJob[]>([])
  const outputFolder = ref<string>('')
  const appStatus = ref<AppStatus>('idle')
  const libreOfficeStatus = ref<LibreOfficeStatus>({ available: false })

  const pendingJobs = computed(() => jobs.value.filter(j => j.status === 'waiting'))
  const doneCount = computed(() => jobs.value.filter(j => j.status === 'done').length)
  const failedCount = computed(() => jobs.value.filter(j => j.status === 'failed').length)
  const cancelledCount = computed(() => jobs.value.filter(j => j.status === 'cancelled').length)
  const hasRetryable = computed(() =>
    jobs.value.some(j => j.status === 'failed' || j.status === 'cancelled'),
  )
  const overallProgress = computed(() => {
    if (!jobs.value.length) return 0
    return Math.round(jobs.value.reduce((s, j) => s + j.progress, 0) / jobs.value.length)
  })
  const needsLibreOfficeNotice = computed(() =>
    !libreOfficeStatus.value.available &&
    jobs.value.some(j => needsLibreOffice(j.sourceExt, j.targetFormat)),
  )

  function addFiles(filePaths: string[]): void {
    const known = new Set(jobs.value.map(j => j.sourcePath))
    const added: ConversionJob[] = []

    for (const fp of filePaths) {
      if (known.has(fp)) continue
      const ext = normalizeExt(fp.split('.').pop() ?? '')
      const fmt = getFormatByExt(ext)
      if (!fmt) continue
      const targets = getCompatibleTargets(ext)
      if (!targets.length) continue
      known.add(fp)
      added.push({
        id: nanoid(),
        sourcePath: fp,
        sourceExt: ext,
        category: fmt.category,
        targetFormat: targets[0].ext,
        status: 'waiting',
        progress: 0,
        fileSize: 0,
        fileName: fp.split(/[\\/]/).pop() ?? fp,
      })
    }

    if (!added.length) return
    jobs.value.push(...added)
    if (appStatus.value !== 'converting') appStatus.value = 'queued'

    // Sizes come from the main process; the renderer has no filesystem access.
    window.api.getFileInfo(added.map(j => j.sourcePath)).then(infos => {
      const bySize = new Map(infos.map(i => [i.path, i.size]))
      for (const job of jobs.value) {
        const size = bySize.get(job.sourcePath)
        if (size !== undefined) job.fileSize = size
      }
    })
  }

  function removeFile(id: string): void {
    jobs.value = jobs.value.filter(j => j.id !== id)
    if (!jobs.value.length) appStatus.value = 'idle'
  }

  function setTargetFormat(id: string, format: string): void {
    const job = jobs.value.find(j => j.id === id)
    if (job) job.targetFormat = format
  }

  function setOutputFolder(path: string): void {
    outputFolder.value = path
  }

  function markConverting(id: string): void {
    const job = jobs.value.find(j => j.id === id)
    if (job) { job.status = 'converting'; job.progress = 0; job.errorMessage = undefined }
  }

  function updateProgress(id: string, pct: number): void {
    const job = jobs.value.find(j => j.id === id)
    if (job && job.status === 'converting') job.progress = pct
  }

  function markDone(id: string, outputPath: string): void {
    const job = jobs.value.find(j => j.id === id)
    if (job) { job.status = 'done'; job.progress = 100; job.outputPath = outputPath }
  }

  function markFailed(id: string, error: string): void {
    const job = jobs.value.find(j => j.id === id)
    if (job) { job.status = 'failed'; job.errorMessage = error }
  }

  function markCancelled(id: string): void {
    const job = jobs.value.find(j => j.id === id)
    if (job && job.status !== 'done') {
      job.status = 'cancelled'
      job.progress = 0
      job.errorMessage = undefined
    }
  }

  /** Puts failed and cancelled jobs back into the queue so they can be re-run. */
  function retryFailed(): void {
    for (const job of jobs.value) {
      if (job.status === 'failed' || job.status === 'cancelled') {
        job.status = 'waiting'
        job.progress = 0
        job.errorMessage = undefined
      }
    }
    appStatus.value = 'queued'
  }

  function setAppStatus(s: AppStatus): void {
    appStatus.value = s
  }

  function reset(): void {
    jobs.value = []
    appStatus.value = 'idle'
  }

  function setLibreOfficeStatus(s: LibreOfficeStatus): void {
    libreOfficeStatus.value = s
  }

  return {
    jobs, outputFolder, appStatus, libreOfficeStatus,
    pendingJobs, doneCount, failedCount, cancelledCount, hasRetryable,
    overallProgress, needsLibreOfficeNotice,
    addFiles, removeFile, setTargetFormat, setOutputFolder,
    markConverting, updateProgress, markDone, markFailed, markCancelled,
    retryFailed, setAppStatus, reset, setLibreOfficeStatus,
  }
})
