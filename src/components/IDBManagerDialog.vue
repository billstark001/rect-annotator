<!-- src/components/IDBManagerDialog.vue -->
<template>
  <Teleport to="body">
    <div v-if="visible" class="dialog-backdrop" @click.self="$emit('close')">
      <div class="dialog" style="min-width:400px">
        <h2>{{ t('idbDialog.title') }}</h2>

        <div class="section-title">{{ t('idbDialog.saveCurrent') }}</div>
        <div class="form-group row" style="gap:8px">
          <input type="text" v-model="saveName" :placeholder="t('idbDialog.projectName')" style="flex:1" />
          <button class="primary" @click="doSave" :disabled="!saveName.trim()">{{ t('idbDialog.save') }}</button>
        </div>

        <div class="section-title" style="margin-top:16px">{{ t('idbDialog.savedProjects') }}</div>
        <div v-if="keys.length === 0" style="color:#8b949e;font-size:13px;padding:8px 0">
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

        <div class="dialog-footer">
          <button @click="$emit('close')">{{ t('idbDialog.close') }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import type { AnnotationData } from '../types/annotation'
import { idbSave, idbLoad, idbListKeys, idbDelete } from '../composables/useIDB'
import { t } from '../composables/useI18n'

const props = defineProps<{
  visible: boolean
  currentData: AnnotationData | null
}>()

const emit = defineEmits<{
  'close': []
  'load': [data: AnnotationData]
  'message': [msg: string]
}>()

const saveName = ref('')
const keys = ref<string[]>([])

watch(() => props.visible, async (v) => {
  if (v) {
    keys.value = await idbListKeys()
    saveName.value = props.currentData?.name ?? ''
  }
})

async function doSave() {
  if (!props.currentData || !saveName.value.trim()) return
  const data = { ...props.currentData, name: saveName.value.trim() }
  await idbSave(data)
  keys.value = await idbListKeys()
  emit('message', t('messages.saved', { name: saveName.value }))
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
}
</script>

<style scoped>
.key-list { display: flex; flex-direction: column; gap: 6px; max-height: 240px; overflow-y: auto; }
.key-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 8px 10px;
  background: #0d1117;
  border: 1px solid #21262d;
  border-radius: 6px;
}
.key-item span { font-size: 13px; }
.key-actions { display: flex; gap: 6px; }
</style>