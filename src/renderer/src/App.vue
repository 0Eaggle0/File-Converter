<script setup lang="ts">
import { onMounted, computed, ref } from 'vue'
import { useConversionStore } from './stores/conversion'
import { useConversion } from './composables/useConversion'
import TitleBar from './components/TitleBar.vue'
import DropZone from './components/DropZone.vue'
import FileRow from './components/FileRow.vue'
import OutputFolderPicker from './components/OutputFolderPicker.vue'

const store = useConversionStore()
const { startConversions, cancelAll } = useConversion()

const converting = computed(() => store.appStatus === 'converting')
const canConvert = computed(() =>
  store.jobs.length > 0 &&
  store.outputFolder &&
  store.appStatus === 'queued'
)

onMounted(async () => {
  const [folder, loStatus] = await Promise.all([
    window.api.getOutputFolder(),
    window.api.getLibreOfficeStatus(),
  ])
  if (folder) store.setOutputFolder(folder)
  store.setLibreOfficeStatus(loStatus)
})

function onFiles(paths: string[]) {
  store.addFiles(paths)
}

function openOutput() {
  if (store.outputFolder) {
    // Open folder via shell — use electron shell through a data URL trick
    const a = document.createElement('a')
    a.href = `file://${store.outputFolder}`
    a.click()
  }
}

const showLibreWarning = computed(() =>
  !store.libreOfficeStatus.available &&
  store.jobs.some(j => j.status === 'failed' && j.errorMessage?.includes('LibreOffice'))
)
</script>

<template>
  <div class="app-shell">
    <TitleBar />

    <div class="content">
      <!-- LibreOffice banner -->
      <div v-if="!store.libreOfficeStatus.available && store.jobs.some(j => ['odt','ods','odp','odg','pptx','rtf'].includes(j.sourceExt))" class="lo-banner">
        <span>⚠ Для конвертации LibreOffice-форматов установите <a href="https://www.libreoffice.org/" target="_blank">LibreOffice</a></span>
      </div>

      <!-- Idle / Drop zone -->
      <DropZone
        v-if="store.appStatus === 'idle'"
        class="full-drop"
        @files="onFiles"
      />

      <template v-else>
        <!-- Compact drop zone at top -->
        <DropZone
          v-if="store.appStatus === 'queued'"
          class="compact-drop"
          @files="onFiles"
        />

        <!-- Converting progress header -->
        <div v-if="store.appStatus === 'converting'" class="progress-header">
          <div class="ph-text">
            <span>Конвертируется... {{ store.doneCount + store.failedCount }}/{{ store.jobs.length }}</span>
            <span class="ph-pct">{{ store.overallProgress }}%</span>
          </div>
          <div class="ph-bar">
            <div class="ph-fill" :style="{ width: store.overallProgress + '%' }" />
          </div>
        </div>

        <!-- File list -->
        <div class="file-list">
          <FileRow
            v-for="job in store.jobs"
            :key="job.id"
            :job="job"
            :disabled="converting"
            @remove="store.removeFile($event)"
            @update:target-format="(id: string, fmt: string) => store.setTargetFormat(id, fmt)"
          />
        </div>

        <!-- Complete summary -->
        <div v-if="store.appStatus === 'complete'" class="summary">
          <span class="sum-ok">✓ {{ store.doneCount }} конвертировано</span>
          <span v-if="store.failedCount" class="sum-err">✗ {{ store.failedCount }} ошибок</span>
        </div>

        <!-- Footer actions -->
        <div class="footer">
          <OutputFolderPicker />
          <div class="actions">
            <button
              v-if="store.appStatus === 'complete'"
              class="btn secondary"
              @click="openOutput"
            >Открыть папку</button>
            <button
              v-if="store.appStatus === 'complete'"
              class="btn secondary"
              @click="store.reset()"
            >Конвертировать ещё</button>
            <button
              v-if="store.appStatus === 'converting'"
              class="btn danger"
              @click="cancelAll"
            >Отмена</button>
            <button
              v-if="store.appStatus === 'queued'"
              class="btn secondary"
              @click="store.reset()"
            >Очистить всё</button>
            <button
              v-if="canConvert"
              class="btn primary"
              @click="startConversions"
            >Конвертировать всё</button>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: var(--bg);
}
.content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  overflow: hidden;
}
.full-drop { flex: 1; }
.compact-drop {
  min-height: 72px !important;
  padding: 0 16px;
}
.compact-drop :deep(.dz-title) { font-size: 13px; }
.compact-drop :deep(.dz-sub), .compact-drop :deep(.dz-hint) { display: none; }
.compact-drop :deep(.dz-icon) { width: 28px; height: 28px; margin: 0 8px 0 0; }
.compact-drop :deep(.dz-content) { flex-direction: row; display: flex; align-items: center; }

.lo-banner {
  padding: 8px 12px;
  background: rgba(245,158,11,0.12);
  border: 1px solid rgba(245,158,11,0.3);
  border-radius: 7px;
  font-size: 12px;
  color: var(--warning);
}
.lo-banner a { color: var(--warning); }

.progress-header {
  padding: 10px 12px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
}
.ph-text { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 6px; }
.ph-pct { color: var(--accent); font-weight: 600; }
.ph-bar { height: 4px; background: var(--surface-2); border-radius: 2px; overflow: hidden; }
.ph-fill { height: 100%; background: var(--accent); border-radius: 2px; transition: width 0.4s ease; }

.file-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.summary {
  display: flex;
  gap: 16px;
  padding: 0 4px;
  font-size: 13px;
  font-weight: 500;
}
.sum-ok { color: var(--success); }
.sum-err { color: var(--error); }

.footer {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex-shrink: 0;
}
.actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}
.btn {
  padding: 8px 18px;
  border-radius: 7px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  border: none;
  transition: background 0.15s, opacity 0.15s;
}
.btn.primary { background: var(--accent); color: #fff; }
.btn.primary:hover { background: var(--accent-hover); }
.btn.secondary { background: var(--surface-2); color: var(--text); border: 1px solid var(--border); }
.btn.secondary:hover { border-color: var(--accent); color: var(--accent); }
.btn.danger { background: rgba(239,68,68,0.15); color: var(--error); border: 1px solid rgba(239,68,68,0.3); }
.btn.danger:hover { background: var(--error); color: #fff; }
</style>
