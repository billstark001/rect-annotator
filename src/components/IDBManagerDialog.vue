<!-- src/components/IDBManagerDialog.vue -->
<template>
  <Teleport to="body">
    <div v-if="visible" class="dialog-backdrop" @click.self="$emit('close')">
      <div class="dialog" style="min-width:440px;max-height:90vh;overflow-y:auto">
        <h2>{{ t('idbDialog.title') }}</h2>

        <!-- 保存当前项目 -->
        <div class="section-title">{{ t('idbDialog.saveCurrent') }}</div>
        <div class="form-group row" style="gap:8px">
          <input type="text" v-model="saveName" :placeholder="t('idbDialog.projectName')" style="flex:1" />
          <button class="primary" @click="doSave" :disabled="!saveName.trim()">{{ t('idbDialog.save') }}</button>
        </div>

        <!-- 已保存的项目 -->
        <div class="section-title" style="margin-top:16px">{{ t('idbDialog.savedProjects') }}</div>
        <div v-if="keys.length === 0" style="color:var(--text-muted);font-size:13px;padding:8px 0">
          {{ t('idbDialog.noSavedProjects') }}
        </div>
        <div v-else class="key-list">
          <div v-for="k in keys" :key="k" class="key-item">
            <span>{{ k }}</span>
            <div class="key-actions">
              <button @click="doLoad(k)">{{ t('idbDialog.load') }}</button>
              <button class="danger" @click="doDelete(k)">{{ t('idbDialog.delete') }}</button>
            </div>
          </div>
        </div>

        <!-- 导入/导出分区 -->
        <div class="section-title" style="margin-top:16px">{{ t('idbDialog.exportImportSection') }}</div>

        <!-- 单项目导出 -->
        <div class="subsection-title">{{ t('idbDialog.singleProject') }}</div>
        <div class="format-actions">
          <div class="format-card">
            <div>
              <strong>{{ t('idbDialog.exportProject') }}</strong>
              <p>{{ t('idbDialog.jsonHint') }}</p>
            </div>
            <button @click="doExportProjectJson" :disabled="!hasCurrentData">{{ t('idbDialog.exportProjectJson') }}</button>
          </div>
          <div class="format-card">
            <div>
              <strong>{{ t('idbDialog.exportProject') }}</strong>
              <p>{{ t('idbDialog.msgpackHint') }}</p>
            </div>
            <button @click="doExportProjectMsgPack" :disabled="!hasCurrentData">{{ t('idbDialog.exportProjectMsgPack') }}</button>
          </div>
          <div class="format-card format-card--wide">
            <div>
              <strong>{{ t('idbDialog.importProjectAuto') }}</strong>
              <p>{{ t('idbDialog.importProjectAutoHint') }}</p>
            </div>
            <button class="primary" @click="doImportProject">{{ t('idbDialog.importProjectAuto') }}</button>
          </div>
        </div>

        <!-- 整库导出/导入 -->
        <div class="subsection-title" style="margin-top:12px">{{ t('idbDialog.wholeDatabase') }}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button @click="doExportAllJson">{{ t('idbDialog.exportAllJson') }}</button>
          <button @click="doExportAllMsgPack">{{ t('idbDialog.exportAllMsgPack') }}</button>
          <button @click="doImportAll">{{ t('idbDialog.importAll') }}</button>
        </div>

        <div class="dialog-footer">
          <button @click="$emit('close')">{{ t('idbDialog.close') }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import type { AnnotationData } from '../types/annotation'
import type { ProjectSource } from '../composables/useAnnotations'
import {
  idbSave, idbLoad, idbListKeys, idbDelete,
  downloadProject, uploadProject,
  downloadAllDB, uploadAllDB, importAllDB,
} from '../composables/useIDB'
import { t } from '../composables/useI18n'

const props = defineProps<{
  visible: boolean
  currentData: AnnotationData | null
  currentSource: ProjectSource
  isDirty: boolean
}>()

const emit = defineEmits<{
  'close': []
  'load': [data: AnnotationData]
  'save': [name: string]
  'message': [msg: string]
}>()

const saveName = ref('')
const keys = ref<string[]>([])

const hasCurrentData = computed(() => !!props.currentData?.imageDataUrl)

watch(() => props.visible, async (v) => {
  if (v) {
    keys.value = await idbListKeys()
    saveName.value = props.currentData?.name ?? ''
  }
})

async function doSave() {
  if (!saveName.value.trim()) return
  emit('save', saveName.value.trim())
  keys.value = await idbListKeys()
}

async function doLoad(key: string) {
  const data = await idbLoad(key)
  if (data) {
    emit('load', data)
    emit('close')
  }
}

async function doDelete(key: string) {
  await idbDelete(key)
  keys.value = await idbListKeys()
  emit('message', t('messages.deleted', { name: key }))
}

// ── 单项目导出/导入 ──
function doExportProjectJson() {
  if (!props.currentData) return
  downloadProject(props.currentData, 'json')
  emit('message', t('messages.exported', { name: props.currentData.name || 'project' }))
}

function doExportProjectMsgPack() {
  if (!props.currentData) return
  downloadProject(props.currentData, 'msgpack')
  emit('message', t('messages.exported', { name: props.currentData.name || 'project' }))
}

async function doImportProject() {
  try {
    const data = await uploadProject()
    emit('load', data)
    emit('close')
  } catch {
    emit('message', t('messages.importFailed'))
  }
}

// ── 整库导出/导入 ──
async function doExportAllJson() {
  try {
    await downloadAllDB('json')
    emit('message', t('messages.dbExported'))
  } catch {
    emit('message', t('messages.exportFailed'))
  }
}

async function doExportAllMsgPack() {
  try {
    await downloadAllDB('msgpack')
    emit('message', t('messages.dbExported'))
  } catch {
    emit('message', t('messages.exportFailed'))
  }
}

async function doImportAll() {
  try {
    const data = await uploadAllDB()
    await importAllDB(data)
    keys.value = await idbListKeys()
    emit('message', t('messages.dbImported'))
  } catch {
    emit('message', t('messages.importFailed'))
  }
}
</script>

<style scoped>
.key-list { display: flex; flex-direction: column; gap: 6px; max-height: 240px; overflow-y: auto; }
.key-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 8px 10px;
  background: var(--box-item-bg);
  border: 1px solid var(--panel-border);
  border-radius: 6px;
}
.key-item span { font-size: 13px; }
.key-actions { display: flex; gap: 6px; }
.subsection-title {
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: 8px;
  font-weight: 600;
}
.format-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.format-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 10px;
  border: 1px solid var(--panel-border);
  border-radius: 8px;
  background: var(--box-item-bg);
}
.format-card--wide {
  grid-column: 1 / -1;
}
.format-card strong {
  display: block;
  font-size: 13px;
  color: var(--text-color);
  margin-bottom: 3px;
}
.format-card p {
  font-size: 12px;
  color: var(--text-muted);
}
@media (max-width: 560px) {
  .format-actions {
    grid-template-columns: 1fr;
  }
  .format-card--wide {
    grid-column: auto;
  }
}
</style>
