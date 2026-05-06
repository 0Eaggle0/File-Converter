<script setup lang="ts">
import { useConversionStore } from '../stores/conversion'

const store = useConversionStore()

async function pick() {
  const folder = await window.api.selectOutputFolder()
  if (folder) store.setOutputFolder(folder)
}
</script>

<template>
  <div class="folder-picker">
    <span class="label">Сохранить в:</span>
    <span class="path" :title="store.outputFolder || 'Не выбрана'">
      {{ store.outputFolder || 'Папка не выбрана' }}
    </span>
    <button class="pick-btn" @click="pick">Обзор</button>
  </div>
</template>

<style scoped>
.folder-picker {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
}
.label { font-size: 12px; color: var(--text-muted); flex-shrink: 0; }
.path {
  flex: 1; font-size: 12px; color: var(--text);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  direction: rtl; text-align: left;
}
.pick-btn {
  flex-shrink: 0;
  padding: 4px 12px;
  font-size: 12px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 5px;
  color: var(--text);
  cursor: pointer;
  transition: border-color 0.15s;
}
.pick-btn:hover { border-color: var(--accent); color: var(--accent); }
</style>
