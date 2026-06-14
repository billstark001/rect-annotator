<!-- src/components/EditDialog.vue -->
<template>
  <Teleport to="body">
    <div v-if="visible" class="dialog-backdrop" @click.self="$emit('close')">
      <div class="dialog" style="max-width:480px">
        <h2>{{ t('editDialog.title') }}</h2>

        <!-- 基本信息 -->
        <div class="section-title">{{ t('editDialog.basicInfo') }}</div>
        <div class="form-group row" style="gap:12px">
          <div style="flex:1">
            <label>{{ t('editDialog.idReadOnly') }}</label>
            <input type="text" :value="form.id" readonly style="opacity:.6" />
          </div>
          <div style="flex:2">
            <label>{{ t('editDialog.label') }}</label>
            <input type="text" v-model="form.label" />
          </div>
        </div>

        <!-- 位置与尺寸（自然像素） -->
        <div class="section-title">{{ t('editDialog.posSizeTitle') }}</div>
        <div class="form-group" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div>
            <label>{{ t('editDialog.x') }}</label>
            <input type="number" v-model.number="posX" />
          </div>
          <div>
            <label>{{ t('editDialog.y') }}</label>
            <input type="number" v-model.number="posY" />
          </div>
          <div>
            <label>{{ t('editDialog.w') }}</label>
            <input type="number" :min="1" v-model.number="posW" />
          </div>
          <div>
            <label>{{ t('editDialog.h') }}</label>
            <input type="number" :min="1" v-model.number="posH" />
          </div>
        </div>

        <!-- Slot 吸附 -->
        <div class="section-title">{{ t('editDialog.slotAttTitle') }}</div>
        <div class="form-group">
          <label class="checkbox-row">
            <input type="checkbox" v-model="useOverride" />
            {{ t('editDialog.overrideGlobal') }}（{{ t('editDialog.currentStatus', { status: useOverride ? t('editDialog.statusCustom') : t('editDialog.statusGlobal') }) }}）
          </label>
        </div>

        <template v-if="useOverride">
          <div class="att-presets">
            <button
              v-for="p in ATTACHMENT_PRESETS"
              :key="p.name"
              @click="applyAttPreset(p)"
            >{{ t('presets.' + p.name) }}</button>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <div class="form-group">
              <label>{{ t('editDialog.slotAnchorLabel') }}</label>
              <select v-model="localAtt.slotAnchor">
                <option v-for="a in ANCHOR_POINTS" :key="a" :value="a">{{ a }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>{{ t('editDialog.boxAnchorLabel') }}</label>
              <select v-model="localAtt.boxAnchor">
                <option v-for="a in ANCHOR_POINTS" :key="a" :value="a">{{ a }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>{{ t('editDialog.paddingXLabel') }}</label>
              <input type="number" v-model.number="localAtt.paddingX" />
            </div>
            <div class="form-group">
              <label>{{ t('editDialog.paddingYLabel') }}</label>
              <input type="number" v-model.number="localAtt.paddingY" />
            </div>
          </div>

          <!-- 吸附预览示意 -->
          <div class="att-preview">
            <span class="att-preview-box">Box</span>
            <span class="att-arrow">→</span>
            <span class="att-preview-slot">
              {{ t('editDialog.previewAlign', { slot: localAtt.slotAnchor, box: localAtt.boxAnchor }) }}
              + ({{ localAtt.paddingX }}, {{ localAtt.paddingY }})
            </span>
          </div>
        </template>

        <div class="dialog-footer">
          <button @click="$emit('close')">{{ t('editDialog.cancel') }}</button>
          <button class="primary" @click="confirm">{{ t('editDialog.confirm') }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, reactive, watch, computed } from 'vue'
import type { AnnotationBox, SlotAttachment, AnchorPoint } from '../types/annotation'
import { ATTACHMENT_PRESETS, type AttachmentPreset } from '../constants/attachmentPresets'
import { t } from '../composables/useI18n'

const ANCHOR_POINTS: AnchorPoint[] = [
  'top-left', 'top', 'top-right',
  'left', 'center', 'right',
  'bottom-left', 'bottom', 'bottom-right',
]

const props = defineProps<{
  visible: boolean
  box: AnnotationBox | null
  imageNaturalWidth: number
  imageNaturalHeight: number
  hasAttachmentOverride: boolean
  currentAttachment: SlotAttachment
}>()

const emit = defineEmits<{
  'close': []
  'confirm': [updates: Partial<AnnotationBox>, attachment: SlotAttachment | null]
}>()

const form = reactive({ id: '', label: '' })
const posX = ref(0), posY = ref(0), posW = ref(100), posH = ref(100)
const useOverride = ref(false)
const localAtt = reactive<SlotAttachment>({ slotAnchor: 'bottom-left', boxAnchor: 'top-right', paddingX: 4, paddingY: -4 })

watch(() => [props.visible, props.box] as const, ([v, box]) => {
  if (!v || !box) return
  form.id = box.id
  form.label = box.label
  const nw = props.imageNaturalWidth || 1
  const nh = props.imageNaturalHeight || 1
  posX.value = Math.round(box.x * nw)
  posY.value = Math.round(box.y * nh)
  posW.value = Math.round(box.width * nw)
  posH.value = Math.round(box.height * nh)
  useOverride.value = props.hasAttachmentOverride
  Object.assign(localAtt, props.currentAttachment)
})

function applyAttPreset(p: AttachmentPreset) {
  Object.assign(localAtt, p.attachment)
}

function confirm() {
  const nw = props.imageNaturalWidth || 1
  const nh = props.imageNaturalHeight || 1
  const updates: Partial<AnnotationBox> = {
    label: form.label,
    x: posX.value / nw,
    y: posY.value / nh,
    width: Math.max(0.001, posW.value / nw),
    height: Math.max(0.001, posH.value / nh),
  }
  emit('confirm', updates, useOverride.value ? { ...localAtt } : null)
}
</script>

<style scoped>
.checkbox-row {
  display: flex; align-items: center; gap: 8px;
  font-size: 13px; color: #c9d1d9; cursor: pointer;
}
.att-presets {
  display: flex; flex-wrap: wrap; gap: 6px;
  margin-bottom: 12px;
}
.att-presets button { font-size: 11px; padding: 4px 8px; }
.att-preview {
  background: #0d1117;
  border: 1px dashed #30363d;
  border-radius: 6px;
  padding: 10px;
  font-size: 12px;
  color: #8b949e;
  display: flex; align-items: center; gap: 8px;
  margin-bottom: 8px;
}
.att-preview-box {
  background: #21262d;
  border: 1px solid #388bfd;
  padding: 3px 8px;
  border-radius: 4px;
  color: #388bfd;
  white-space: nowrap;
}
.att-preview-slot {
  background: #21262d;
  border: 1px solid #3fb950;
  padding: 3px 8px;
  border-radius: 4px;
  color: #3fb950;
  font-family: monospace;
  font-size: 11px;
}
.att-arrow { color: #484f58; }
</style>