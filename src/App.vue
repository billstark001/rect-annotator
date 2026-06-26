<!-- src/App.vue -->
<template>
  <div class="app" :data-theme="theme">
    <!-- ── 顶部工具栏 ── -->
    <div class="toolbar">
      <div class="toolbar-left">
        <input
          type="file" ref="fileInput" accept="image/*" style="display:none"
          @change="onFileChange"
        />
        <button @click="triggerUpload">{{ t('toolbar.uploadImage') }}</button>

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

        <!-- 撤销/恢复 -->
        <button :disabled="!canUndo" @click="undo" :title="t('toolbar.undoTooltip')">{{ t('toolbar.undo') }}</button>
        <button :disabled="!canRedo" @click="redo" :title="t('toolbar.redoTooltip')">{{ t('toolbar.redo') }}</button>

        <!-- 保存 -->
        <button class="primary" @click="doSave" :title="t('toolbar.saveTooltip')">{{ t('toolbar.save') }}</button>
      </div>

      <div class="toolbar-center">
        <input
          type="text"
          v-model="projectName"
          :placeholder="t('toolbar.projectNamePlaceholder')"
          style="width:160px"
          @change="onProjectNameChange"
        />
        <span class="box-count">{{ t('toolbar.boxCount', { count: boxes.length }) }}</span>
        <span v-if="isDirty" class="dirty-badge">●</span>
      </div>

      <div class="toolbar-right">
        <button @click="showSettingsDialog = true" :title="t('toolbar.settingsTooltip')">{{ t('toolbar.settings') }}</button>
        <button @click="showIDBDialog = true">{{ t('toolbar.manageArchive') }}</button>
        <select v-model="exportFormat" class="format-select" :title="t('toolbar.exportFormatTooltip')">
          <option value="json">{{ t('toolbar.formatJson') }}</option>
          <option value="msgpack">{{ t('toolbar.formatMsgPack') }}</option>
        </select>
        <button @click="doDownload">{{ t('toolbar.exportProject') }}</button>
        <button @click="doUpload">{{ t('toolbar.importProject') }}</button>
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
        :global-attachment="globalSlotAttachment"
        :slot-attachments="slotAttachments"
        @request-upload="triggerUpload"
        @box-add="(x,y,w,h) => { addBox(x,y,w,h); drawMode = false }"
        @box-update="(id, patch) => updateBox(id, patch)"
        @box-transform-commit="(id, patch) => commitTransform(id, patch)"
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

        <!-- 样式预设选择器（仅预设） -->
        <div class="panel" style="flex:1;overflow-y:auto">
          <div class="section-title">{{ t('sidebar.stylePresetsTitle') }}</div>
          <StyleEditor
            :model-value="selectedBox?.style ?? null"
            @update:model-value="(s) => selectedBox && updateBoxStyle(selectedBox.id, s)"
            :preset-only="true"
          />
          <button class="manage-preset-btn" @click="showPresetDialog = true">
            {{ t('sidebar.managePresets') }}
          </button>
        </div>

        <!-- 全局 Slot 吸附配置 -->
        <div class="panel">
          <div class="section-title">{{ t('sidebar.globalSlotTitle') }}</div>
          <div class="att-presets">
            <button
              v-for="p in ATTACHMENT_PRESETS"
              :key="p.name"
              style="font-size:11px;padding:3px 7px"
              @click="setGlobalSlotAttachment(p.attachment)"
            >{{ t('presets.' + p.name) }}</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px">
            <div class="form-group">
              <label>{{ t('sidebar.slotAnchor') }}</label>
              <select v-model="globalSlotAttachment.slotAnchor" @change="onGlobalSlotChange">
                <option v-for="a in ANCHOR_POINTS" :key="a" :value="a">{{ a }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>{{ t('sidebar.boxAnchor') }}</label>
              <select v-model="globalSlotAttachment.boxAnchor" @change="onGlobalSlotChange">
                <option v-for="a in ANCHOR_POINTS" :key="a" :value="a">{{ a }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>{{ t('sidebar.paddingX') }}</label>
              <input type="number" v-model.number="globalSlotAttachment.paddingX" @change="onGlobalSlotChange" />
            </div>
            <div class="form-group">
              <label>{{ t('sidebar.paddingY') }}</label>
              <input type="number" v-model.number="globalSlotAttachment.paddingY" @change="onGlobalSlotChange" />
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
      :current-source="getProjectSource()"
      :is-dirty="isDirty"
      @close="showIDBDialog = false"
      @load="onLoadFromIDB"
      @save="onSaveToIDB"
      @message="showMsg"
    />

    <!-- 样式预设管理 Dialog -->
    <StylePresetManagerDialog
      :visible="showPresetDialog"
      @close="showPresetDialog = false"
    />

    <!-- 设置 Dialog -->
    <SettingsDialog
      :visible="showSettingsDialog"
      @close="showSettingsDialog = false"
    />

    <!-- 未保存确认 Dialog -->
    <ConfirmDialog
      :visible="confirmDialog.visible"
      :title="confirmDialog.title"
      :message="confirmDialog.message"
      @confirm="confirmDialog.resolve(true); confirmDialog.visible = false"
      @cancel="confirmDialog.resolve(false); confirmDialog.visible = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import type { AnnotationBox, AnchorPoint } from './types/annotation'
import { useAnnotations } from './composables/useAnnotations'
import type { ProjectSource } from './composables/useAnnotations'
import { downloadProject, uploadProject, idbSave, loadAllPresets } from './composables/useIDB'
import type { ExportFormat } from './composables/useIDB'
import { ATTACHMENT_PRESETS } from './constants/attachmentPresets'
import { STYLE_PRESETS } from './constants/stylePresets'
import type { StylePreset } from './constants/stylePresets'
import AnnotationCanvas from './components/AnnotationCanvas.vue'
import StyleEditor from './components/StyleEditor.vue'
import EditDialog from './components/EditDialog.vue'
import IDBManagerDialog from './components/IDBManagerDialog.vue'
import StylePresetManagerDialog from './components/StylePresetManagerDialog.vue'
import ConfirmDialog from './components/ConfirmDialog.vue'
import SettingsDialog from './components/SettingsDialog.vue'
import { t } from './composables/useI18n'
import { theme } from './composables/usePreferences'

const ANCHOR_POINTS: AnchorPoint[] = [
  'top-left', 'top', 'top-right',
  'left', 'center', 'right',
  'bottom-left', 'bottom', 'bottom-right',
]

const {
  boxes, selectedId, selectedBox,
  imageDataUrl, imageNaturalSize, projectName,
  globalSlotAttachment, slotAttachments,
  undo, redo, canUndo, canRedo,
  isDirty, getProjectSource, markSaved,
  addBox, removeBox, updateBox, updateBoxStyle,
  selectBox, setProjectName, setImage,
  getSlotAttachment, setSlotAttachment, clearSlotAttachment, hasSlotAttachmentOverride,
  setGlobalSlotAttachment,
  toData, fromData, clear,
  commitTransform, updateLabelStyle,
} = useAnnotations()

const drawMode = ref(false)
const fileInput = ref<HTMLInputElement>()
const editDialogVisible = ref(false)
const editTargetId = ref<string | null>(null)
const showIDBDialog = ref(false)
const showPresetDialog = ref(false)
const showSettingsDialog = ref(false)
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout>

const exportFormat = ref<ExportFormat>('json')

// 用户预设（从 IDB 加载）
const userPresets = ref<StylePreset[]>([])

// 合并所有预设
const allPresets = computed(() => [...STYLE_PRESETS, ...userPresets.value])

const editTargetBox = computed(() =>
  editTargetId.value ? boxes.value.find(b => b.id === editTargetId.value) ?? null : null
)

// 确认对话框
const confirmDialog = reactive({
  visible: false,
  title: '',
  message: '',
  resolve: (_: boolean) => {},
})

function showConfirm(title: string, message: string): Promise<boolean> {
  return new Promise((resolve) => {
    confirmDialog.title = title
    confirmDialog.message = message
    confirmDialog.resolve = resolve
    confirmDialog.visible = true
  })
}

function showMsg(msg: string) {
  toast.value = msg
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 2500)
}

// ── 图片上传 ──
function triggerUpload() {
  if (fileInput.value) {
    fileInput.value.value = '' // 重置，允许重复选同一文件
    fileInput.value.click()
  }
}

async function onFileChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return

  // 如有未保存更改，先确认
  if (isDirty.value) {
    const ok = await showConfirm(t('messages.unsavedTitle'), t('messages.unsavedMessage'))
    if (!ok) {
      // 重置 input 以便下次重新选择
      if (fileInput.value) fileInput.value.value = ''
      return
    }
  }

  const reader = new FileReader()
  reader.onload = (ev) => {
    const dataUrl = ev.target!.result as string
    const img = new Image()
    img.onload = () => {
      setImage(dataUrl, img.naturalWidth, img.naturalHeight, true)
      projectSourceNew()
    }
    img.src = dataUrl
  }
  reader.readAsDataURL(file)
}

// ── 项目名称修改 ──
function onProjectNameChange() {
  setProjectName(projectName.value)
}

function projectSourceNew() {
  // 新图片上传后，标记为新的未保存项目
  // saveBaseline 已在 setImage(clearBoxes=true) 中通过 pushHistory 更新
  // 但我们需要显式重置为 unsaved 状态
  markSaved({ kind: 'unsaved' })
}

// ── 全局 slot 变更 ──
function onGlobalSlotChange() {
  setGlobalSlotAttachment({ ...globalSlotAttachment })
}

// ── 编辑框 ──
function openEditDialog(boxId: string) {
  editTargetId.value = boxId
  editDialogVisible.value = true
}

function onEditConfirm(
  updates: Partial<AnnotationBox>,
  attachment: import('./types/annotation').SlotAttachment | null
) {
  if (!editTargetId.value) return
  // 使用 updateBox 更新基础属性（不含 style — 因为 EditDialog 已通过 updateBoxStyle 提交历史）
  const { style, labelStyle, ...rest } = updates as any
  if (Object.keys(rest).length > 0) updateBox(editTargetId.value, rest as any)
  if (style) updateBoxStyle(editTargetId.value, style)
  if (labelStyle) updateLabelStyle(editTargetId.value, labelStyle)
  if (attachment) {
    setSlotAttachment(editTargetId.value, attachment)
  } else {
    clearSlotAttachment(editTargetId.value)
  }
  editDialogVisible.value = false
}

// ── 保存逻辑 ──
async function doSave() {
  if (!imageDataUrl.value) {
    showMsg(t('messages.pleaseUpload'))
    return
  }
  const src = getProjectSource()
  if (src.kind === 'idb') {
    // 直接覆盖
    await idbSave({ ...toData(), name: src.name })
    markSaved({ kind: 'idb', name: src.name })
    showMsg(t('messages.saved', { name: src.name }))
  } else {
    // 需要弹出保存对话框
    showIDBDialog.value = true
  }
}

async function onSaveToIDB(name: string) {
  const data = { ...toData(), name }
  await idbSave(data)
  markSaved({ kind: 'idb', name })
  showMsg(t('messages.saved', { name }))
}

async function onLoadFromIDB(data: import('./types/annotation').AnnotationData) {
  if (!await confirmDiscard()) return
  fromData(data)
  markSaved({ kind: 'idb', name: data.name ?? t('messages.untitledProject') })
  showMsg(t('messages.loaded', { name: data.name }))
}

// ── 脏状态确认 ──
async function confirmDiscard(): Promise<boolean> {
  if (!isDirty.value) return true
  return showConfirm(t('messages.unsavedTitle'), t('messages.unsavedMessage'))
}

// ── 导入/导出 ──
function doDownload() {
  if (!imageDataUrl.value) return showMsg(t('messages.pleaseUpload'))
  downloadProject(toData(), exportFormat.value)
  showMsg(t('messages.exported', { name: projectName.value || t('messages.untitledProject') }))
}

async function doUpload() {
  if (!await confirmDiscard()) return
  try {
    const data = await uploadProject()
    fromData(data)
    showMsg(t('messages.imported', { name: data.name }))
  } catch {
    showMsg(t('messages.importFailed'))
  }
}

// ── 快捷键 ──
function onKeyDown(e: KeyboardEvent) {
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0
  const mod = isMac ? e.metaKey : e.ctrlKey

  // 不在输入框中处理
  const tag = (e.target as HTMLElement)?.tagName?.toLowerCase()
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return

  if (mod && e.key === 'z' && !e.shiftKey) {
    e.preventDefault()
    undo()
  } else if (mod && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
    e.preventDefault()
    redo()
  } else if (mod && e.key === 's') {
    e.preventDefault()
    doSave()
  }
}

// ── beforeunload ──
function onBeforeUnload(e: BeforeUnloadEvent) {
  if (isDirty.value) {
    e.preventDefault()
    e.returnValue = '' // Chrome 需要
  }
}

// ── 生命周期 ──
onMounted(async () => {
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('beforeunload', onBeforeUnload)

  // 加载用户预设
  userPresets.value = await loadAllPresets()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('beforeunload', onBeforeUnload)
})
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
  background: var(--toolbar-bg);
  border-bottom: 1px solid var(--border-color);
  gap: 10px;
  flex-shrink: 0;
  flex-wrap: wrap;
}
.toolbar-left, .toolbar-right { display: flex; align-items: center; gap: 8px; }
.toolbar-center { display: flex; align-items: center; gap: 8px; }
.format-select {
  width: auto;
  min-width: 96px;
}
.mode-toggle {
  display: flex;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  overflow: hidden;
}
.mode-toggle button {
  border-radius: 0;
  border: none;
  border-right: 1px solid var(--border-color);
  padding: 5px 10px;
}
.mode-toggle button:last-child { border-right: none; }
.mode-toggle button.active { background: #1f6feb; color: #fff; }
.box-count { font-size: 12px; color: var(--text-muted); }
.dirty-badge {
  color: #f85149;
  font-size: 12px;
  line-height: 1;
}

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
  background: var(--sidebar-bg);
  border-left: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.panel {
  border-bottom: 1px solid var(--panel-border);
  padding: 12px;
  flex-shrink: 0;
}
.panel:last-child { flex: 1; overflow-y: auto; }

/* 管理预设按钮 */
.manage-preset-btn {
  width: 100%;
  margin-top: 12px;
  font-size: 11px;
  padding: 5px 8px;
  background: transparent;
  border: 1px dashed var(--border-color);
  color: var(--text-muted);
  cursor: pointer;
  border-radius: 6px;
  transition: all 0.15s;
}
.manage-preset-btn:hover {
  border-color: #58a6ff;
  color: #58a6ff;
}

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
  background: var(--box-item-bg);
  transition: background 0.15s;
}
.box-item:hover { background: var(--hover-bg); }
.box-item--active { background: var(--active-bg); border: 1px solid var(--active-border); }
.box-color-dot {
  width: 10px; height: 10px;
  border-radius: 2px;
  flex-shrink: 0;
}
.box-item-label { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.box-item-id { font-family: monospace; font-size: 10px; color: var(--text-muted); }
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
