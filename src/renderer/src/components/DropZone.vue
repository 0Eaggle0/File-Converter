<script setup lang="ts">
import { ref } from 'vue'
import { ACCEPTED_EXTENSIONS } from '../lib/format-registry'

const emit = defineEmits<{ files: [paths: string[]] }>()
const isDragOver = ref(false)

function onDragOver(e: DragEvent) {
  e.preventDefault()
  isDragOver.value = true
}

function onDragLeave() {
  isDragOver.value = false
}

function onDrop(e: DragEvent) {
  e.preventDefault()
  isDragOver.value = false
  const files = Array.from(e.dataTransfer?.files ?? [])
  const valid = files
    .filter(f => {
      const ext = f.name.split('.').pop()?.toLowerCase() ?? ''
      return ACCEPTED_EXTENSIONS.includes(ext)
    })
    .map(f => (f as File & { path: string }).path)
  if (valid.length) emit('files', valid)
}

async function onClick() {
  const input = document.createElement('input')
  input.type = 'file'
  input.multiple = true
  input.accept = ACCEPTED_EXTENSIONS.map(e => `.${e}`).join(',')
  input.onchange = () => {
    const files = Array.from(input.files ?? [])
    const paths = files.map(f => (f as File & { path: string }).path).filter(Boolean)
    if (paths.length) emit('files', paths)
  }
  input.click()
}
</script>

<template>
  <div
    class="drop-zone"
    :class="{ 'drag-over': isDragOver }"
    @dragover="onDragOver"
    @dragleave="onDragLeave"
    @drop="onDrop"
    @click="onClick"
  >
    <div class="dz-content">
      <svg class="dz-icon" viewBox="0 0 48 48" fill="none">
        <path d="M24 8v24M14 18l10-10 10 10" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M8 36h32" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
      </svg>
      <p class="dz-title">Перетащите файлы сюда</p>
      <p class="dz-sub">или нажмите для выбора</p>
      <p class="dz-hint">Изображения, документы, таблицы, презентации, аудио, видео</p>
    </div>
  </div>
</template>

<style scoped>
.drop-zone {
  border: 2px dashed var(--border);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;
  min-height: 200px;
}
.drop-zone:hover { border-color: var(--accent); background: rgba(99,102,241,0.04); }
.drag-over {
  border-color: var(--accent);
  background: rgba(99,102,241,0.08);
  animation: pulse-border 1s ease infinite;
}
.dz-content { text-align: center; pointer-events: none; }
.dz-icon {
  width: 48px; height: 48px;
  color: var(--text-muted);
  margin: 0 auto 12px;
  display: block;
}
.drag-over .dz-icon { color: var(--accent); }
.dz-title { font-size: 15px; font-weight: 600; margin: 0 0 4px; }
.dz-sub { font-size: 13px; color: var(--text-muted); margin: 0 0 10px; }
.dz-hint { font-size: 11px; color: var(--text-muted); margin: 0; opacity: 0.6; }
</style>
