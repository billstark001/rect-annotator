<!-- src/components/StylePresetManagerDialog.vue -->
<template>
  <Teleport to="body">
    <div v-if="visible" class="dialog-backdrop" @click.self="$emit('close')">
      <div class="dialog" style="max-width:520px;max-height:90vh;overflow-y:auto">
        <h2>{{ t('presetManager.title') }}</h2>

        <!-- 内建预设（只读） -->
        <div class="section-title">{{ t('presetManager.builtinPresets') }}</div>
        <div class="preset-list">
          <div v-for="p in builtinPresets" :key="p.id" class="preset-item builtin">
            <span class="preset-name">{{ t('presets.' + p.name) }}</span>
            <span class="preset-badge">{{ t('presetManager.builtin') }}</span>
            <span class="preset-preview" :style="getPresetPreviewStyle(p.style)" />
          </div>
        </div>

        <!-- 用户预设 -->
        <div class="section-title" style="margin-top:16px">{{ t('presetManager.userPresets') }}</div>
        <div class="preset-list">
          <div v-if="userPresets.length === 0" style="color:var(--text-muted);font-size:13px;padding:8px 0">
            {{ t('presetManager.noUserPresets') }}
          </div>
          <div v-for="p in userPresets" :key="p.id" class="preset-item custom">
            <span class="preset-name">{{ p.name }}</span>
            <span class="preset-preview" :style="getPresetPreviewStyle(p.style)" />
            <div class="preset-actions">
              <button @click="editPreset(p)">{{ t('presetManager.edit') }}</button>
              <button class="danger" @click="doDelete(p.id)">{{ t('presetManager.delete') }}</button>
            </div>
          </div>
        </div>

        <div style="margin-top:12px">
          <button class="primary" @click="startCreate">{{ t('presetManager.createNew') }}</button>
        </div>

        <!-- 编辑/创建表单 -->
        <div v-if="editing" class="edit-form" style="margin-top:16px">
          <div class="section-title">{{ editingId ? t('presetManager.editPreset') : t('presetManager.newPreset') }}</div>
          <div class="form-group">
            <label>{{ t('presetManager.presetName') }}</label>
            <input type="text" v-model="editName" />
          </div>
          <div class="form-group">
            <label>{{ t('presetManager.presetId') }}</label>
            <input type="text" v-model="editId" :readonly="!!editingId" :style="{ opacity: editingId ? '.6' : '1' }" />
          </div>
          <StyleEditor
            :model-value="editStyle"
            @update:model-value="(s) => editStyle = s"
            :preset-only="false"
          />
          <div class="dialog-footer">
            <button @click="editing = false">{{ t('presetManager.cancel') }}</button>
            <button class="primary" @click="saveEdit">{{ t('presetManager.save') }}</button>
          </div>
        </div>

        <div class="dialog-footer">
          <button @click="$emit('close')">{{ t('presetManager.close') }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { v4 as uuidv4 } from 'uuid'
import type { BoxStyle } from '../types/annotation'
import { STYLE_PRESETS, DEFAULT_STYLE, type StylePreset } from '../constants/stylePresets'
import { loadAllPresets, savePreset, deletePreset } from '../composables/useIDB'
import { hexToRgba } from '../utils/color'
import StyleEditor from './StyleEditor.vue'
import { t } from '../composables/useI18n'

const props = defineProps<{ visible: boolean }>()
const emit = defineEmits<{ 'close': [] }>()

const builtinPresets = STYLE_PRESETS
const userPresets = ref<StylePreset[]>([])

// 编辑状态
const editing = ref(false)
const editingId = ref<string | null>(null)
const editName = ref('')
const editId = ref('')
const editStyle = ref<BoxStyle>({ ...DEFAULT_STYLE })

watch(() => props.visible, async (v) => {
  if (v) {
    userPresets.value = await loadAllPresets()
    editing.value = false
  }
})

function getPresetPreviewStyle(style: BoxStyle) {
  return {
    borderColor: style.borderColor,
    borderWidth: `${Math.max(1, style.borderWidth)}px`,
    borderStyle: style.borderStyle,
    borderRadius: style.borderRadius,
    backgroundColor: hexToRgba(style.backgroundColor, style.backgroundOpacity),
  }
}

function startCreate() {
  editingId.value = null
  editName.value = ''
  editId.value = ''
  editStyle.value = { ...DEFAULT_STYLE }
  editing.value = true
}

function editPreset(p: StylePreset) {
  editingId.value = p.id
  editName.value = p.name
  editId.value = p.id
  editStyle.value = { ...p.style }
  editing.value = true
}

async function saveEdit() {
  if (!editName.value.trim() || !editId.value.trim()) return
  const preset: StylePreset = {
    id: editId.value.trim(),
    name: editName.value.trim(),
    style: { ...editStyle.value },
    builtin: false,
  }
  await savePreset(preset)
  userPresets.value = await loadAllPresets()
  editing.value = false
}

async function doDelete(id: string) {
  await deletePreset(id)
  userPresets.value = await loadAllPresets()
}
</script>

<style scoped>
.preset-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 200px;
  overflow-y: auto;
}
.preset-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  background: var(--box-item-bg);
  border: 1px solid var(--panel-border);
  border-radius: 6px;
  font-size: 13px;
}
.preset-item.builtin { opacity: 0.8; }
.preset-name { flex: 1; }
.preset-badge {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 10px;
  background: var(--hover-bg);
  color: var(--text-muted);
}
.preset-preview {
  width: 24px; height: 16px;
  border-radius: 3px;
  flex-shrink: 0;
}
.preset-actions { display: flex; gap: 4px; }
.preset-actions button { font-size: 11px; padding: 3px 8px; }
.edit-form {
  background: var(--box-item-bg);
  border: 1px solid var(--panel-border);
  border-radius: 8px;
  padding: 12px;
}
</style>