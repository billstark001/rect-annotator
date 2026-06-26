<!-- src/components/EditDialog.vue -->
<template>
  <Teleport to="body">
    <div v-if="visible" class="dialog-backdrop" @click.self="$emit('close')">
      <div class="dialog edit-dialog">
        <h2>{{ t('editDialog.title') }}</h2>

        <div class="edit-dialog-body">
          <div class="edit-column">
            <section class="edit-section">
              <div class="section-title">{{ t('editDialog.basicInfo') }}</div>
              <div class="basic-grid">
                <div class="form-group">
                  <label>{{ t('editDialog.idReadOnly') }}</label>
                  <input type="text" :value="form.id" readonly class="readonly-input" />
                </div>
                <div class="form-group">
                  <label>{{ t('editDialog.label') }}</label>
                  <input type="text" v-model="form.label" />
                </div>
              </div>
            </section>

            <section class="edit-section">
              <div class="section-title">{{ t('editDialog.posSizeTitle') }}</div>
              <div class="position-grid">
                <div class="form-group">
                  <label>{{ t('editDialog.x') }}</label>
                  <input type="number" v-model.number="posX" />
                </div>
                <div class="form-group">
                  <label>{{ t('editDialog.y') }}</label>
                  <input type="number" v-model.number="posY" />
                </div>
                <div class="form-group">
                  <label>{{ t('editDialog.w') }}</label>
                  <input type="number" :min="1" v-model.number="posW" />
                </div>
                <div class="form-group">
                  <label>{{ t('editDialog.h') }}</label>
                  <input type="number" :min="1" v-model.number="posH" />
                </div>
              </div>
            </section>

            <section class="edit-section">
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

                <div class="attachment-grid">
                  <div class="form-group">
                    <label>{{ t('editDialog.slotAnchorLabel') }}</label>
                    <select v-model="localAtt.slotAnchor" @change="updatePreview">
                      <option v-for="a in ANCHOR_POINTS" :key="a" :value="a">{{ a }}</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label>{{ t('editDialog.boxAnchorLabel') }}</label>
                    <select v-model="localAtt.boxAnchor" @change="updatePreview">
                      <option v-for="a in ANCHOR_POINTS" :key="a" :value="a">{{ a }}</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label>{{ t('editDialog.paddingXLabel') }}</label>
                    <input type="number" v-model.number="localAtt.paddingX" @change="updatePreview" />
                  </div>
                  <div class="form-group">
                    <label>{{ t('editDialog.paddingYLabel') }}</label>
                    <input type="number" v-model.number="localAtt.paddingY" @change="updatePreview" />
                  </div>
                </div>
              </template>
            </section>
          </div>

          <div class="edit-column">
            <section class="edit-section">
              <div class="section-title">{{ t('editDialog.styleSection') }}</div>
              <StyleEditor
                v-if="styleModel"
                :model-value="styleModel"
                @update:model-value="(s) => styleModel = s"
                :preset-only="false"
              />
              <div v-else class="muted-note">
                {{ t('editDialog.noBoxForStyle') }}
              </div>
            </section>

            <section class="edit-section">
              <div class="section-title">{{ t('editDialog.labelStyleSection') }}</div>
              <div class="label-style-grid">
                <div class="form-group">
                  <label>{{ t('editDialog.lsColor') }}</label>
                  <div class="row">
                    <input type="color" :value="ls.color" @input="patchLS('color', ($event.target as HTMLInputElement).value)" />
                    <span class="hex-label">{{ ls.color }}</span>
                  </div>
                </div>
                <div class="form-group">
                  <label>{{ t('editDialog.lsFontSize') }}</label>
                  <input type="number" :min="6" :max="48" v-model.number="ls.fontSize" @change="commitLS" />
                </div>
                <div class="form-group">
                  <label>{{ t('editDialog.lsFontWeight') }}</label>
                  <select :value="ls.fontWeight" @change="patchLS('fontWeight', ($event.target as HTMLSelectElement).value); commitLS()">
                    <option value="normal">Normal</option>
                    <option value="bold">Bold</option>
                    <option value="500">500</option>
                    <option value="600">600</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>{{ t('editDialog.lsFontFamily') }}</label>
                  <input type="text" v-model="ls.fontFamily" @change="commitLS" />
                </div>
                <div class="form-group">
                  <label>{{ t('editDialog.lsBgColor') }}</label>
                  <div class="row">
                    <input type="color" :value="ls.backgroundColor" @input="patchLS('backgroundColor', ($event.target as HTMLInputElement).value)" />
                    <span class="hex-label">{{ ls.backgroundColor }}</span>
                  </div>
                </div>
                <div class="form-group">
                  <label>{{ t('editDialog.lsBgOpacity', { opacity: Math.round(ls.backgroundOpacity * 100) }) }}</label>
                  <input type="range" min="0" max="1" step="0.05" :value="ls.backgroundOpacity" @input="patchLS('backgroundOpacity', +($event.target as HTMLInputElement).value); commitLS()" />
                </div>
                <div class="form-group">
                  <label>{{ t('editDialog.lsBorderRadius') }}</label>
                  <input type="text" :value="ls.borderRadius" @change="patchLS('borderRadius', ($event.target as HTMLInputElement).value); commitLS()" />
                </div>
                <div class="form-group">
                  <label>{{ t('editDialog.lsPaddingX') }}</label>
                  <input type="number" :min="0" :max="40" v-model.number="ls.paddingX" @change="commitLS" />
                </div>
                <div class="form-group">
                  <label>{{ t('editDialog.lsPaddingY') }}</label>
                  <input type="number" :min="0" :max="40" v-model.number="ls.paddingY" @change="commitLS" />
                </div>
              </div>
            </section>

            <section v-if="useOverride" class="edit-section preview-section">
              <div class="att-preview">
                <div class="att-preview-canvas">
                  <div class="att-preview-img">
                    <div class="att-preview-box-shape" />
                    <div
                      class="att-preview-slot-shape"
                      :style="previewSlotCSS"
                    >{{ form.label || 'Label' }}</div>
                  </div>
                </div>
                <div class="att-preview-text">
                  {{ t('editDialog.previewAlign', { slot: localAtt.slotAnchor, box: localAtt.boxAnchor }) }}
                  + ({{ localAtt.paddingX }}, {{ localAtt.paddingY }})
                </div>
              </div>
            </section>
          </div>
        </div>

        <div class="dialog-footer">
          <button @click="$emit('close')">{{ t('editDialog.cancel') }}</button>
          <button class="primary" @click="confirm">{{ t('editDialog.confirm') }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from 'vue'
import type { AnnotationBox, BoxStyle, LabelStyle, SlotAttachment, AnchorPoint } from '../types/annotation'
import { ATTACHMENT_PRESETS, type AttachmentPreset } from '../constants/attachmentPresets'
import { DEFAULT_LABEL_STYLE } from '../constants/stylePresets'
import { getSlotStyle, labelStyleToCSS } from '../utils/annotationLayout'
import StyleEditor from './StyleEditor.vue'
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
const styleModel = ref<BoxStyle | null>(null)

// Label 样式
const ls = reactive<LabelStyle>({ ...DEFAULT_LABEL_STYLE })

// Slot 吸附
const useOverride = ref(false)
const localAtt = reactive<SlotAttachment>({ slotAnchor: 'bottom-left', boxAnchor: 'top-right', paddingX: 4, paddingY: -4 })

// 预览用吸附位置
const previewSlotCSS = ref<Record<string, string>>({})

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
  styleModel.value = { ...box.style }
  // Label style
  const boxLs = box.labelStyle ?? DEFAULT_LABEL_STYLE
  Object.assign(ls, JSON.parse(JSON.stringify(boxLs)))
  useOverride.value = props.hasAttachmentOverride
  Object.assign(localAtt, props.currentAttachment)
  updatePreview()
})

function updatePreview() {
  // 构建一个虚拟 box 用于预览
  const previewBox: AnnotationBox = {
    id: '_preview',
    x: 70 / 320, y: 48 / 220,
    width: 160 / 320, height: 70 / 220,
    label: form.label || 'Label',
    style: styleModel.value ?? { borderColor: '#ff4444', borderWidth: 2, borderStyle: 'solid' as const, borderRadius: '0px', backgroundColor: '#ff4444', backgroundOpacity: 0.1, outlineColor: '#ffffff', outlineWidth: 0, outlineStyle: 'none' as const, outlineOffset: 0 },
    labelStyle: { ...ls },
  }
  const w = 320, h = 220
  const att: SlotAttachment = { ...localAtt }
  const slotStyle = getSlotStyle(previewBox, att, w, h)
  previewSlotCSS.value = {
    ...slotStyle,
    ...labelStyleToCSS(ls),
    whiteSpace: 'nowrap',
    background: ls.backgroundColor + Math.round(ls.backgroundOpacity * 255).toString(16).padStart(2, '0'),
  }
}

function applyAttPreset(p: AttachmentPreset) {
  Object.assign(localAtt, p.attachment)
  updatePreview()
}

function patchLS<K extends keyof LabelStyle>(key: K, value: LabelStyle[K]) {
  (ls as any)[key] = value
}

function commitLS() {
  // 实时同步 label style
  updatePreview()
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
  if (styleModel.value) {
    (updates as any).style = styleModel.value
  }
  // Label style
  (updates as any).labelStyle = { ...ls }
  emit('confirm', updates, useOverride.value ? { ...localAtt } : null)
}
</script>

<style scoped>
.edit-dialog {
  width: min(960px, 92vw);
  max-height: min(88vh, 920px);
  min-width: min(360px, 92vw);
  padding: 0;
  overflow: hidden;
}
.edit-dialog h2 {
  padding: 20px 24px 14px;
  margin-bottom: 0;
  border-bottom: 1px solid var(--panel-border);
}
.edit-dialog-body {
  display: grid;
  grid-template-columns: minmax(280px, 0.92fr) minmax(320px, 1.08fr);
  gap: 14px;
  padding: 16px 20px;
  overflow-y: auto;
}
.edit-column {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}
.edit-section {
  border: 1px solid var(--panel-border);
  border-radius: 8px;
  background: var(--box-item-bg);
  padding: 14px;
}
.basic-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
  gap: 10px;
}
.position-grid,
.attachment-grid,
.label-style-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 12px;
}
.readonly-input {
  opacity: 0.62;
}
.muted-note {
  color: var(--text-muted);
  font-size: 12px;
  padding: 8px 0;
}
.checkbox-row {
  display: flex; align-items: center; gap: 8px;
  font-size: 13px; color: var(--text-color); cursor: pointer;
}
.att-presets {
  display: flex; flex-wrap: wrap; gap: 6px;
  margin-bottom: 12px;
}
.att-presets button { font-size: 11px; padding: 4px 8px; }
.att-preview {
  background: var(--preview-bg);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  overflow: hidden;
}
.att-preview-canvas {
  padding: 14px;
}
.att-preview-img {
  position: relative;
  width: min(100%, 320px);
  height: 220px;
  background: #1a1a2e;
  border-radius: 4px;
  margin: 0 auto;
  overflow: visible;
}
.att-preview-box-shape {
  position: absolute;
  left: 70px; top: 48px;
  width: 160px; height: 70px;
  border: 2px solid #ff4444;
  background: rgba(255, 68, 68, 0.1);
  border-radius: 0;
  max-width: 100%;
}
.att-preview-slot-shape {
  position: absolute;
  width: max-content;
  height: max-content;
  font-size: 12px;
  padding: 4px 8px;
  color: #fff;
  background: rgba(0,0,0,0.65);
  border-radius: 3px 3px 0 0;
  pointer-events: none;
}
.att-preview-text {
  padding: 8px 16px;
  border-top: 1px solid var(--border-color);
  font-size: 12px;
  color: var(--text-muted);
  text-align: center;
  font-family: monospace;
}

.hex-label { font-size: 12px; color: var(--text-muted); font-family: monospace; }
.edit-dialog :deep(.dialog-footer),
.edit-dialog .dialog-footer {
  margin-top: 0;
  padding: 12px 20px;
  border-top: 1px solid var(--panel-border);
  background: var(--dialog-bg);
}
@media (max-width: 820px) {
  .edit-dialog {
    width: min(620px, 94vw);
    max-height: 90vh;
  }
  .edit-dialog-body {
    grid-template-columns: 1fr;
    padding: 14px;
  }
}
@media (max-width: 560px) {
  .basic-grid,
  .position-grid,
  .attachment-grid,
  .label-style-grid {
    grid-template-columns: 1fr;
  }
  .edit-section {
    padding: 12px;
  }
  .edit-dialog h2 {
    padding: 16px 16px 12px;
  }
}
</style>
