<!-- src/components/StyleEditor.vue -->
<template>
  <div class="style-editor">
    <!-- 预设样式 -->
    <div class="section-title">{{ t('styleEditor.presetStyle') }}</div>
    <div class="presets-grid">
      <button
        v-for="p in STYLE_PRESETS"
        :key="p.id"
        class="preset-btn"
        :title="t('presets.' + p.name)"
        :style="getPresetBtnStyle(p.style)"
        @click="applyPreset(p.style)"
      >{{ t('presets.' + p.name) }}</button>
    </div>

    <template v-if="!presetOnly && modelValue">
      <!-- 边框 -->
      <div class="section-title" style="margin-top:16px">{{ t('styleEditor.borderSection') }}</div>

      <div class="form-group">
        <label>{{ t('styleEditor.borderCol') }}</label>
        <div class="row">
          <input type="color" :value="modelValue.borderColor"
            @input="emit('update:modelValue', { ...modelValue, borderColor: ($event.target as HTMLInputElement).value })" />
          <span class="hex-label">{{ modelValue.borderColor }}</span>
        </div>
      </div>

      <div class="form-group">
        <label>{{ t('styleEditor.borderWidth', { width: modelValue.borderWidth }) }}</label>
        <input type="range" min="0" max="20" step="1" :value="modelValue.borderWidth"
          @input="patch('borderWidth', +($event.target as HTMLInputElement).value)" />
      </div>

      <div class="form-group">
        <label>{{ t('styleEditor.borderStyle') }}</label>
        <select :value="modelValue.borderStyle"
          @change="patch('borderStyle', ($event.target as HTMLSelectElement).value as BorderStyle)">
          <option v-for="s in BORDER_STYLES" :key="s" :value="s">{{ s }}</option>
        </select>
      </div>

      <div class="form-group">
        <label>{{ t('styleEditor.borderRadius') }}</label>
        <div class="row" style="gap:6px">
          <input type="range" min="0" max="200" step="1"
            :value="parseFloat(modelValue.borderRadius) || 0"
            @input="patch('borderRadius', ($event.target as HTMLInputElement).value + 'px')"
            style="flex:1" />
          <input type="text" :value="modelValue.borderRadius" style="width:80px;flex:none"
            @change="patch('borderRadius', ($event.target as HTMLInputElement).value)" />
        </div>
      </div>

      <!-- 背景 -->
      <div class="section-title">{{ t('styleEditor.backgroundSection') }}</div>

      <div class="form-group">
        <label>{{ t('styleEditor.bgCol') }}</label>
        <div class="row">
          <input type="color" :value="modelValue.backgroundColor"
            @input="patch('backgroundColor', ($event.target as HTMLInputElement).value)" />
          <span class="hex-label">{{ modelValue.backgroundColor }}</span>
        </div>
      </div>

      <div class="form-group">
        <label>{{ t('styleEditor.bgOpacity', { opacity: Math.round(modelValue.backgroundOpacity * 100) }) }}</label>
        <input type="range" min="0" max="1" step="0.01" :value="modelValue.backgroundOpacity"
          @input="patch('backgroundOpacity', +($event.target as HTMLInputElement).value)" />
      </div>

      <!-- 描边 -->
      <div class="section-title">{{ t('styleEditor.outlineSection') }}</div>

      <div class="form-group">
        <label>{{ t('styleEditor.outlineStyle') }}</label>
        <select :value="modelValue.outlineStyle"
          @change="patch('outlineStyle', ($event.target as HTMLSelectElement).value as OutlineStyle)">
          <option v-for="s in OUTLINE_STYLES" :key="s" :value="s">{{ s }}</option>
        </select>
      </div>

      <template v-if="modelValue.outlineStyle !== 'none'">
        <div class="form-group">
          <label>{{ t('styleEditor.outlineCol') }}</label>
          <div class="row">
            <input type="color" :value="modelValue.outlineColor"
              @input="patch('outlineColor', ($event.target as HTMLInputElement).value)" />
            <span class="hex-label">{{ modelValue.outlineColor }}</span>
          </div>
        </div>
        <div class="form-group">
          <label>{{ t('styleEditor.outlineWidth', { width: modelValue.outlineWidth }) }}</label>
          <input type="range" min="0" max="20" step="1" :value="modelValue.outlineWidth"
            @input="patch('outlineWidth', +($event.target as HTMLInputElement).value)" />
        </div>
        <div class="form-group">
          <label>{{ t('styleEditor.outlineOffset', { offset: modelValue.outlineOffset }) }}</label>
          <input type="range" min="-20" max="20" step="1" :value="modelValue.outlineOffset"
            @input="patch('outlineOffset', +($event.target as HTMLInputElement).value)" />
        </div>
      </template>
    </template>

    <div v-if="!presetOnly && !modelValue" class="no-selection">{{ t('sidebar.noSelectionHint') }}</div>
  </div>
</template>

<script setup lang="ts">
import type { BoxStyle, BorderStyle, OutlineStyle } from '../types/annotation'
import { STYLE_PRESETS } from '../constants/stylePresets'
import { hexToRgba } from '../utils/color'
import { t } from '../composables/useI18n'

const props = defineProps<{
  modelValue: BoxStyle | null
  /** 仅显示预设，不显示细项编辑 */
  presetOnly?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [style: BoxStyle]
}>()

const BORDER_STYLES: BorderStyle[] = ['solid', 'dashed', 'dotted', 'double', 'groove', 'ridge', 'none']
const OUTLINE_STYLES: OutlineStyle[] = ['none', 'solid', 'dashed', 'dotted']

function patch<K extends keyof BoxStyle>(key: K, value: BoxStyle[K]) {
  if (!props.modelValue) return
  emit('update:modelValue', { ...props.modelValue, [key]: value })
}

function applyPreset(style: BoxStyle) {
  emit('update:modelValue', { ...style })
}

function getPresetBtnStyle(style: BoxStyle) {
  return {
    borderColor: style.borderColor,
    borderWidth: `${Math.max(1, style.borderWidth)}px`,
    borderStyle: style.borderStyle,
    borderRadius: style.borderRadius,
    backgroundColor: hexToRgba(style.backgroundColor, style.backgroundOpacity),
    color: '#c9d1d9',
  }
}
</script>

<style scoped>
.style-editor { padding: 0; }
.presets-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}
.preset-btn {
  font-size: 11px;
  padding: 6px 8px;
  text-align: center;
  border-radius: 6px;
  cursor: pointer;
  transition: filter 0.15s;
}
.preset-btn:hover { filter: brightness(1.3); }
.hex-label { font-size: 12px; color: var(--text-muted); font-family: monospace; }
.no-selection { color: var(--text-muted); font-size: 13px; text-align: center; padding: 24px 0; }
</style>