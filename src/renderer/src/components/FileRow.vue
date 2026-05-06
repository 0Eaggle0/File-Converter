<script setup lang="ts">
import { computed } from 'vue'
import FormatSelector from './FormatSelector.vue'
import { formatBytes } from '../lib/utils'
import type { ConversionJob, FormatCategory } from '../types'

const props = defineProps<{ job: ConversionJob; disabled: boolean }>()
const emit = defineEmits<{
  remove: [id: string]
  'update:targetFormat': [id: string, format: string]
}>()

const CATEGORY_ICON: Record<FormatCategory, string> = {
  image: '🖼',
  document: '📄',
  spreadsheet: '📊',
  presentation: '📽',
  drawing: '🎨',
  audio: '🎵',
  video: '🎬',
}

const CATEGORY_COLOR: Record<FormatCategory, string> = {
  image: '#3b82f6',
  document: '#f59e0b',
  spreadsheet: '#10b981',
  presentation: '#8b5cf6',
  drawing: '#ec4899',
  audio: '#06b6d4',
  video: '#f97316',
}

const statusLabel = computed(() => ({
  waiting: 'Ожидание',
  converting: 'Конвертация',
  done: 'Готово',
  failed: 'Ошибка',
  cancelled: 'Отменено',
}[props.job.status]))

const statusColor = computed(() => ({
  waiting: 'var(--text-muted)',
  converting: 'var(--accent)',
  done: 'var(--success)',
  failed: 'var(--error)',
  cancelled: 'var(--text-muted)',
}[props.job.status]))
</script>

<template>
  <div class="file-row animate-slide-in">
    <span class="cat-icon" :title="job.category" :style="{ background: CATEGORY_COLOR[job.category] + '22', color: CATEGORY_COLOR[job.category] }">
      {{ CATEGORY_ICON[job.category] }}
    </span>

    <div class="file-info">
      <span class="file-name" :title="job.sourcePath">{{ job.fileName }}</span>
      <span v-if="job.fileSize" class="file-size">{{ formatBytes(job.fileSize) }}</span>
    </div>

    <span class="arrow">→</span>

    <FormatSelector
      :source-ext="job.sourceExt"
      :model-value="job.targetFormat"
      :disabled="disabled"
      @update:model-value="emit('update:targetFormat', job.id, $event)"
    />

    <div class="progress-cell">
      <div v-if="job.status === 'converting'" class="progress-bar">
        <div class="progress-fill" :style="{ width: job.progress + '%' }" />
      </div>
      <span v-else class="status-badge" :style="{ color: statusColor }">{{ statusLabel }}</span>
    </div>

    <span
      v-if="job.status === 'failed'"
      class="error-hint"
      :title="job.errorMessage"
    >⚠</span>

    <button
      v-if="!disabled"
      class="remove-btn"
      title="Удалить"
      @click="emit('remove', job.id)"
    >×</button>
  </div>
</template>

<style scoped>
.file-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border-radius: 8px;
  background: var(--surface);
  border: 1px solid var(--border);
}
.cat-icon {
  width: 30px; height: 30px; border-radius: 6px;
  display: flex; align-items: center; justify-content: center;
  font-size: 14px; flex-shrink: 0;
}
.file-info {
  flex: 1; min-width: 0;
  display: flex; flex-direction: column; gap: 1px;
}
.file-name {
  font-size: 13px; font-weight: 500;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.file-size { font-size: 11px; color: var(--text-muted); }
.arrow { color: var(--text-muted); font-size: 14px; flex-shrink: 0; }
.progress-cell {
  width: 120px; flex-shrink: 0;
  display: flex; align-items: center;
}
.progress-bar {
  width: 100%; height: 6px;
  background: var(--surface-2); border-radius: 3px; overflow: hidden;
}
.progress-fill {
  height: 100%; background: var(--accent); border-radius: 3px;
  transition: width 0.3s ease;
}
.status-badge { font-size: 12px; }
.error-hint { font-size: 14px; cursor: help; flex-shrink: 0; }
.remove-btn {
  width: 24px; height: 24px; border-radius: 4px;
  background: none; border: none; color: var(--text-muted);
  cursor: pointer; font-size: 16px; line-height: 1;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
  transition: background 0.15s, color 0.15s;
}
.remove-btn:hover { background: var(--error); color: #fff; }
</style>
