<!-- src/App.vue -->
<template>
  <div class="app">
    <!-- ── 顶部工具栏 ── -->
    <div class="toolbar">
      <div class="toolbar-left">
        <input
          type="file" ref="fileInput" accept="image/*" style="display:none"
          @change="onFileChange"
        />
        <button @click="fileInput?.click()">{{ t('toolbar.uploadImage') }}</button>

        <div class="mode-toggle">
          <button
            :class="{ active: !drawMode }"
            @click="drawMode = false"
            :title="t('toolbar.selectModeTooltip')"
          >{{ t('toolbar.selectMode') }}</button>
          <button
            :class="{ active: drawMode }"
            @click="drawMode = true"
            :title="t('toolbar.drawModeTooltip')"
          >{{ t('toolbar.drawMode') }}</button>
        </div>

        <button
          :disabled="!selectedBox"
          class="danger"
          @click="selectedBox && removeBox(selectedBox.id)"
        >{{ t('toolbar.deleteBox') }}</button>
      </div>

      <div class="toolbar-center">
        <input
          type="text"
          v-model="projectName"
          :placeholder="t('toolbar.projectNamePlaceholder')"
          style="width:160px"
        />
        <span class="box-count">{{ t('toolbar.boxCount', { count: boxes.length }) }}</span>
      </div>

      <div class="toolbar-right">
        <button @click="toggleLocale">🌐 {{ locale === 'zh' ? 'English' : '中文' }}</button>
        <button @click="showIDBDialog = true">{{ t('toolbar.manageArchive') }}</button>
        <button @click="doDownload">{{ t('toolbar.downloadJson') }}</button>
        <button @click="doUpload">{{ t('toolbar.importJson') }}</button>
      </div>
    </div>

    <!-- ── 主体区域 ── -->
    <div class="main">
      <!-- 画布 -->
      <AnnotationCanvas
        class="canvas-area"
        :boxes="boxes"
        :selected-id="selectedId"
        :image-data-url="imageDataUrl"
        :draw-mode="drawMode"
        @request-upload="fileInput?.click()"
        @box-add="(x,y,w,h) => { addBox(x,y,w,h); drawMode = false }"
        @box-update="(id, patch) => updateBox(id, patch)"
        @box-select="selectBox"
        @box-delete="removeBox"
        @box-edit="openEditDialog"
      />

      <!-- 右侧面板 -->
      <div class="sidebar">
        <!-- 标注框列表 -->
        <div class="panel">
          <div class="section-title">{{ t('sidebar.boxListTitle') }}</div>
          <div class="box-list">
            <div
              v-if="boxes.length === 0"
              style="color:#8b949e;font-size:12px;padding:8px 0"
            >{{ t('sidebar.noBoxesEmptyHint') }}</div>
            <div
              v-for="box in boxes"
              :key="box.id"
              class="box-item"
              :class="{ 'box-item--active': box.id === selectedId }"
              @click="selectBox(box.id)"
            >
              <span
                class="box-color-dot"
                :style="{ background: box.style.borderColor }"
              />
              <span class="box-item-label">{{ box.label }}</span>
              <span class="box-item-id">{{ box.id }}</span>
              <button class="icon-btn" @click.stop="openEditDialog(box.id)" :title="t('sidebar.editTooltip')">✏️</button>
              <button class="icon-btn danger-txt" @click.stop="removeBox(box.id)" :title="t('sidebar.deleteTooltip')">✕</button>
            </div>
          </div>
        </div>

        <!-- 样式编辑器（选中框时） -->
        <div class="panel" style="flex:1;overflow-y:auto">
          <div class="section-title">{{ t('sidebar.styleEditorTitle') }}</div>
          <StyleEditor
            :model-value="selectedBox?.style ?? null"
            @update:model-value="(s) => selectedBox && updateBoxStyle(selectedBox.id, s)"
          />
        </div>

        <!-- 全局 Slot 吸附配置 -->
        <div class="panel">
          <div class="section-title">{{ t('sidebar.globalSlotTitle') }}</div>
          <div class="att-presets">
            <button
              v-for="p in ATTACHMENT_PRESETS"
              :key="p.name"
              style="font-size:11px;padding:3px 7px"
              @click="Object.assign(globalSlotAttachment, p.attachment)"
            >{{ t('presets.' + p.name) }}</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px">
            <div class="form-group">
              <label>{{ t('sidebar.slotAnchor') }}</label>
              <select v-model="globalSlotAttachment.slotAnchor">
                <option v-for="a in ANCHOR_POINTS" :key="a" :value="a">{{ a }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>{{ t('sidebar.boxAnchor') }}</label>
              <select v-model="globalSlotAttachment.boxAnchor">
                <option v-for="a in ANCHOR_POINTS" :key="a" :value="a">{{ a }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>{{ t('sidebar.paddingX') }}</label>
              <input type="number" v-model.number="globalSlotAttachment.paddingX" />
            </div>
            <div class="form-group">
              <label>{{ t('sidebar.paddingY') }}</label>
              <input type="number" v-model.number="globalSlotAttachment.paddingY" />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Toast 消息 -->
    <div v-if="toast" class="toast">{{ toast }}</div>

    <!-- 编辑 Dialog -->
    <EditDialog
      :visible="editDialogVisible"
      :box="editTargetBox"
      :image-natural-width="imageNaturalSize.width"
      :image-natural-height="imageNaturalSize.height"
      :has-attachment-override="editTargetBox ? hasSlotAttachmentOverride(editTargetBox.id) : false"
      :current-attachment="editTargetBox
        ? getSlotAttachment(editTargetBox.id)
        : { ...globalSlotAttachment }"
      @close="editDialogVisible = false"
      @confirm="onEditConfirm"
    />

    <!-- IDB 管理 Dialog -->
    <IDBManagerDialog
      :visible="showIDBDialog"
      :current-data="toData()"
      @close="showIDBDialog = false"
      @load="(data) => { fromData(data); showMsg(t('messages.loaded', { name: data.name })) }"
      @message="showMsg"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import type { AnnotationBox, AnchorPoint } from './types/annotation'
import { useAnnotations } from './composables/useAnnotations'
import { downloadJSON, uploadJSON } from './composables/useIDB'
import { ATTACHMENT_PRESETS } from './constants/attachmentPresets'
import AnnotationCanvas from './components/AnnotationCanvas.vue'
import StyleEditor from './components/StyleEditor.vue'
import EditDialog from './components/EditDialog.vue'
import IDBManagerDialog from './components/IDBManagerDialog.vue'
import { t, locale, toggleLocale } from './composables/useI18n'

const ANCHOR_POINTS: AnchorPoint[] = [
  'top-left', 'top', 'top-right',
  'left', 'center', 'right',
  'bottom-left', 'bottom', 'bottom-right',
]

const {
  boxes, selectedId, selectedBox,
  imageDataUrl, imageNaturalSize, projectName,
  globalSlotAttachment, slotAttachments,
  addBox, removeBox, updateBox, updateBoxStyle,
  getSlotAttachment, setSlotAttachment, clearSlotAttachment, hasSlotAttachmentOverride,
  toData, fromData, selectBox,
} = useAnnotations()

const drawMode = ref(false)
const fileInput = ref<HTMLInputElement>()
const editDialogVisible = ref(false)
const editTargetId = ref<string | null>(null)
const showIDBDialog = ref(false)
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout>

const editTargetBox = computed(() =>
  editTargetId.value ? boxes.value.find(b => b.id === editTargetId.value) ?? null : null
)

function showMsg(msg: string) {
  toast.value = msg
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 2500)
}

function onFileChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (ev) => {
    const dataUrl = ev.target!.result as string
    imageDataUrl.value = dataUrl
    const img = new Image()
    img.onload = () => {
      imageNaturalSize.width = img.naturalWidth
      imageNaturalSize.height = img.naturalHeight
    }
    img.src = dataUrl
    boxes.value = []
    selectBox(null)
  }
  reader.readAsDataURL(file)
}

function openEditDialog(boxId: string) {
  editTargetId.value = boxId
  editDialogVisible.value = true
}

function onEditConfirm(
  updates: Partial<AnnotationBox>,
  attachment: import('./types/annotation').SlotAttachment | null
) {
  if (!editTargetId.value) return
  updateBox(editTargetId.value, updates as any)
  if (attachment) {
    setSlotAttachment(editTargetId.value, attachment)
  } else {
    clearSlotAttachment(editTargetId.value)
  }
  editDialogVisible.value = false
}

function doDownload() {
  if (!imageDataUrl.value) return showMsg(t('messages.pleaseUpload'))
  downloadJSON(toData())
}

async function doUpload() {
  try {
    const data = await uploadJSON()
    fromData(data)
    showMsg(t('messages.imported', { name: data.name }))
  } catch {
    showMsg(t('messages.importFailed'))
  }
}
</script>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
}

/* ── 工具栏 ── */
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 14px;
  background: #161b22;
  border-bottom: 1px solid #30363d;
  gap: 10px;
  flex-shrink: 0;
  flex-wrap: wrap;
}
.toolbar-left, .toolbar-right { display: flex; align-items: center; gap: 8px; }
.toolbar-center { display: flex; align-items: center; gap: 8px; }
.mode-toggle {
  display: flex;
  border: 1px solid #30363d;
  border-radius: 6px;
  overflow: hidden;
}
.mode-toggle button {
  border-radius: 0;
  border: none;
  border-right: 1px solid #30363d;
  padding: 5px 10px;
}
.mode-toggle button:last-child { border-right: none; }
.mode-toggle button.active { background: #1f6feb; color: #fff; }
.box-count { font-size: 12px; color: #8b949e; }

/* ── 主体 ── */
.main {
  display: flex;
  flex: 1;
  overflow: hidden;
}
.canvas-area {
  flex: 1;
  overflow: hidden;
}

/* ── 侧边栏 ── */
.sidebar {
  width: 280px;
  flex-shrink: 0;
  background: #161b22;
  border-left: 1px solid #30363d;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.panel {
  border-bottom: 1px solid #21262d;
  padding: 12px;
  flex-shrink: 0;
}
.panel:last-child { flex: 1; overflow-y: auto; }

/* 标注框列表 */
.box-list { display: flex; flex-direction: column; gap: 4px; max-height: 160px; overflow-y: auto; }
.box-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
  background: #0d1117;
  transition: background 0.15s;
}
.box-item:hover { background: #21262d; }
.box-item--active { background: #1c2d41; border: 1px solid #1f6feb; }
.box-color-dot {
  width: 10px; height: 10px;
  border-radius: 2px;
  flex-shrink: 0;
}
.box-item-label { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.box-item-id { font-family: monospace; font-size: 10px; color: #484f58; }
.icon-btn {
  background: none; border: none; padding: 2px 4px;
  font-size: 12px; cursor: pointer; opacity: 0.6;
}
.icon-btn:hover { opacity: 1; }
.danger-txt { color: #f85149; }

/* 吸附预设 */
.att-presets { display: flex; flex-wrap: wrap; gap: 4px; }

/* Toast */
.toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: #1f6feb;
  color: #fff;
  padding: 8px 20px;
  border-radius: 20px;
  font-size: 13px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.4);
  z-index: 9999;
  pointer-events: none;
}
</style>