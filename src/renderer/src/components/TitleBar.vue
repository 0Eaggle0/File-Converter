<script setup lang="ts">
function ctrl(action: 'minimize' | 'maximize' | 'close') {
  window.api.windowControl(action)
}
</script>

<template>
  <div class="titlebar">
    <div class="titlebar-drag">
      <span class="app-name">File Converter</span>
    </div>
    <div class="titlebar-buttons">
      <button class="tb-btn" title="Свернуть" @click="ctrl('minimize')">
        <svg width="10" height="1" viewBox="0 0 10 1"><rect width="10" height="1" fill="currentColor"/></svg>
      </button>
      <button class="tb-btn" title="Развернуть" @click="ctrl('maximize')">
        <svg width="10" height="10" viewBox="0 0 10 10"><rect x="0.5" y="0.5" width="9" height="9" fill="none" stroke="currentColor"/></svg>
      </button>
      <button class="tb-btn close" title="Закрыть" @click="ctrl('close')">
        <svg width="10" height="10" viewBox="0 0 10 10">
          <line x1="0" y1="0" x2="10" y2="10" stroke="currentColor" stroke-width="1.2"/>
          <line x1="10" y1="0" x2="0" y2="10" stroke="currentColor" stroke-width="1.2"/>
        </svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.titlebar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 36px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}
.titlebar-drag {
  flex: 1;
  -webkit-app-region: drag;
  padding-left: 14px;
  display: flex;
  align-items: center;
}
.app-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.titlebar-buttons {
  display: flex;
  -webkit-app-region: no-drag;
}
.tb-btn {
  width: 46px;
  height: 36px;
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s, color 0.15s;
}
.tb-btn:hover { background: var(--surface-2); color: var(--text); }
.tb-btn.close:hover { background: var(--error); color: #fff; }
</style>
