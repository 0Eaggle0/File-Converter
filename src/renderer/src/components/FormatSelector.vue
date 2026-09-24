<script setup lang="ts">
import { computed } from 'vue'
import { getCompatibleTargets, CATEGORY_LABELS, needsLibreOffice } from '../../../shared/formats'
import type { FormatCategory } from '../types'

const props = defineProps<{
  sourceExt: string
  modelValue: string
  disabled?: boolean
}>()

const emit = defineEmits<{ 'update:modelValue': [v: string] }>()

const targets = computed(() => getCompatibleTargets(props.sourceExt))

const grouped = computed(() => {
  const map = new Map<FormatCategory, typeof targets.value>()
  for (const t of targets.value) {
    if (!map.has(t.category)) map.set(t.category, [])
    map.get(t.category)!.push(t)
  }
  return map
})
</script>

<template>
  <select
    :value="modelValue"
    :disabled="disabled"
    class="format-select"
    @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)"
  >
    <template v-for="[cat, fmts] in grouped" :key="cat">
      <optgroup :label="CATEGORY_LABELS[cat]">
        <option v-for="f in fmts" :key="f.ext" :value="f.ext">
          {{ f.label }}{{ needsLibreOffice(sourceExt, f.ext) ? ' *' : '' }}
        </option>
      </optgroup>
    </template>
  </select>
</template>

<style scoped>
.format-select {
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 6px;
  color: var(--text);
  font-size: 13px;
  padding: 5px 28px 5px 10px;
  cursor: pointer;
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M2 4l4 4 4-4' stroke='%236b6b7a' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 8px center;
  min-width: 90px;
  transition: border-color 0.15s;
}
.format-select:hover:not(:disabled) { border-color: var(--accent); }
.format-select:focus { outline: none; border-color: var(--accent); }
.format-select:disabled { opacity: 0.4; cursor: not-allowed; }
optgroup { color: var(--text-muted); font-size: 11px; }
option { background: var(--surface); color: var(--text); }
</style>
