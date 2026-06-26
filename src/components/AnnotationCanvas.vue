<!-- src/components/AnnotationCanvas.vue -->
<template>
  <div class="canvas-outer" ref="outerRef" @keydown="onKeyDown" tabindex="0">
    <!-- 空状态 -->
    <div v-if="!imageDataUrl" class="empty-state" @click="$emit('request-upload')">
      <div class="empty-icon">🖼️</div>
      <p>{{ t('canvas.uploadPrompt') }}</p>
    </div>

    <template v-else>
      <div class="zoom-toolbar" @mousedown.stop>
        <button type="button" @click="zoomOut" :title="t('canvas.zoomOut')">−</button>
        <button type="button" @click="setZoom(1)" :title="t('canvas.zoomReset')">{{ zoomPercent }}</button>
        <button type="button" @click="zoomIn" :title="t('canvas.zoomIn')">＋</button>
        <button type="button" :class="{ active: fitMode === 'auto' }" @click="fitToView" :title="t('canvas.zoomAuto')">{{ t('canvas.zoomAuto') }}</button>
      </div>

      <!-- 图片 + 标注区域 -->
      <div class="canvas-scroll" ref="scrollRef" @mousedown.left="onScrollMouseDown">
        <div class="image-container" ref="containerRef" :style="containerStyle">
          <img
            ref="imgRef"
            :src="imageDataUrl"
            class="ann-img"
            draggable="false"
            :style="{ ...imageStyle, cursor: drawMode ? 'crosshair' : 'default' }"
            @load="onImageLoad"
            @mousedown.left.prevent="onContainerMouseDown"
          />

          <!-- 标注框 -->
          <div
            v-for="box in boxes"
            :key="box.id"
            class="ann-box"
            :class="{ 'is-selected': box.id === selectedId }"
            :style="{ ...getBoxRect(box), ...getBoxCSS(box) }"
            @mousedown.left.stop.prevent="onBoxMouseDown($event, box.id)"
            @contextmenu.prevent.stop="onBoxContextMenu($event, box.id)"
          >
            <!-- 选中时：8个缩放手柄 -->
            <template v-if="box.id === selectedId">
              <div
                v-for="h in HANDLES"
                :key="h.key"
                class="resize-handle"
                :style="{ ...h.pos, cursor: h.cursor }"
                @mousedown.left.stop.prevent="onHandleMouseDown($event, box.id, h.key)"
              />
            </template>
          </div>

          <!-- 标签（Slot 吸附定位） -->
          <div
            v-for="box in boxes"
            :key="'label-' + box.id"
            class="ann-label-slot"
            :style="getLabelSlotStyle(box)"
          >
            <span class="ann-label-inner" :style="getLabelCSS(box)">{{ box.label }}</span>
          </div>

          <!-- 绘制预览 -->
          <div v-if="isDrawing" class="draw-preview" :style="drawPreviewStyle" />
        </div>
      </div>
    </template>

    <!-- 右键上下文菜单 -->
    <div
      v-if="contextMenu.visible"
      class="context-menu"
      :style="{ left: contextMenu.x + 'px', top: contextMenu.y + 'px' }"
      @mouseleave="contextMenu.visible = false"
    >
      <div class="ctx-item" @click="onCtxEdit">{{ t('canvas.editContextMenu') }}</div>
      <div class="ctx-item danger" @click="onCtxDelete">{{ t('canvas.deleteContextMenu') }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import type { AnnotationBox, SlotAttachment, AnchorPoint } from '../types/annotation'
import { boxStyleToCSS } from '../utils/color'
import { getSlotStyle, labelStyleToCSS, getBoxRectPx } from '../utils/annotationLayout'
import { DEFAULT_GLOBAL_ATTACHMENT } from '../constants/attachmentPresets'
import { DEFAULT_LABEL_STYLE } from '../constants/stylePresets'
import { t } from '../composables/useI18n'

type ResizeKey = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'

const HANDLES: { key: ResizeKey; pos: Record<string, string>; cursor: string }[] = [
  { key: 'nw', pos: { top: '0', left: '0' },       cursor: 'nw-resize' },
  { key: 'n',  pos: { top: '0', left: '50%' },      cursor: 'n-resize' },
  { key: 'ne', pos: { top: '0', left: '100%' },     cursor: 'ne-resize' },
  { key: 'e',  pos: { top: '50%', left: '100%' },   cursor: 'e-resize' },
  { key: 'se', pos: { top: '100%', left: '100%' },  cursor: 'se-resize' },
  { key: 's',  pos: { top: '100%', left: '50%' },   cursor: 's-resize' },
  { key: 'sw', pos: { top: '100%', left: '0' },     cursor: 'sw-resize' },
  { key: 'w',  pos: { top: '50%', left: '0' },      cursor: 'w-resize' },
]

const props = defineProps<{
  boxes: AnnotationBox[]
  selectedId: string | null
  imageDataUrl: string
  drawMode: boolean
  /** 全局吸附样式（默认标签位置） */
  globalAttachment?: SlotAttachment
  /** 各框独立吸附样式 */
  slotAttachments?: Record<string, SlotAttachment>
}>()

const emit = defineEmits<{
  'box-add': [x: number, y: number, w: number, h: number]
  /** 临时更新（拖动中） */
  'box-update': [id: string, patch: Partial<Pick<AnnotationBox, 'x'|'y'|'width'|'height'>>]
  /** 提交变换（鼠标松开时，产生 undo 记录），携带 before（初始）/ after（最终） */
  'box-transform-commit': [id: string, payload: {
    before: Partial<Pick<AnnotationBox, 'x'|'y'|'width'|'height'>>
    after: Partial<Pick<AnnotationBox, 'x'|'y'|'width'|'height'>>
  }]
  'box-select': [id: string | null]
  'box-delete': [id: string]
  'box-edit': [id: string]
  'request-upload': []
}>()

const outerRef = ref<HTMLDivElement>()
const scrollRef = ref<HTMLDivElement>()
const containerRef = ref<HTMLDivElement>()
const imgRef = ref<HTMLImageElement>()
const displaySize = ref({ w: 0, h: 0 })
const naturalSize = ref({ w: 0, h: 0 })
const zoom = ref(1)
const fitMode = ref<'auto' | 'manual'>('auto')
const ZOOM_MIN = 0.1
const ZOOM_MAX = 4
const CANVAS_PADDING = 24

const zoomPercent = computed(() => `${Math.round(zoom.value * 100)}%`)
const containerStyle = computed(() => ({
  width: `${displaySize.value.w}px`,
  height: `${displaySize.value.h}px`,
}))
const imageStyle = computed(() => ({
  width: `${displaySize.value.w}px`,
  height: `${displaySize.value.h}px`,
}))

// 交互状态
type Mode = 'idle' | 'drawing' | 'moving' | 'resizing'
const interactMode = ref<Mode>('idle')
const isDrawing = computed(() => interactMode.value === 'drawing')
const drawStart = ref({ x: 0, y: 0 })
const drawCurrent = ref({ x: 0, y: 0 })

// 拖动/缩放状态（保存初始值，mouseup 时计算最终 patch）
const moveState = ref({ mx: 0, my: 0, bx: 0, by: 0, id: '' })
const resizeState = ref({ mx: 0, my: 0, bx: 0, by: 0, bw: 0, bh: 0, id: '', dir: 'se' as ResizeKey })

// 右键菜单
const contextMenu = reactive({ visible: false, x: 0, y: 0, boxId: '' })

function updateDisplaySize() {
  const w = naturalSize.value.w
  const h = naturalSize.value.h
  if (!w || !h) return
  displaySize.value = {
    w: Math.max(1, Math.round(w * zoom.value)),
    h: Math.max(1, Math.round(h * zoom.value)),
  }
}

function calcFitZoom() {
  const w = naturalSize.value.w
  const h = naturalSize.value.h
  const scroll = scrollRef.value
  if (!w || !h || !scroll) return 1
  const availableW = Math.max(1, scroll.clientWidth - CANVAS_PADDING * 2)
  const availableH = Math.max(1, scroll.clientHeight - CANVAS_PADDING * 2)
  return clampZoom(Math.min(availableW / w, availableH / h, 1))
}

function applyAutoZoom() {
  zoom.value = calcFitZoom()
  updateDisplaySize()
}

function setZoom(nextZoom: number) {
  fitMode.value = 'manual'
  zoom.value = clampZoom(nextZoom)
  updateDisplaySize()
}

function zoomIn() {
  setZoom(zoom.value * 1.2)
}

function zoomOut() {
  setZoom(zoom.value / 1.2)
}

function fitToView() {
  fitMode.value = 'auto'
  applyAutoZoom()
}

function clampZoom(value: number) {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, value))
}

function onImageLoad() {
  if (imgRef.value) {
    naturalSize.value = {
      w: imgRef.value.naturalWidth || imgRef.value.offsetWidth || 1,
      h: imgRef.value.naturalHeight || imgRef.value.offsetHeight || 1,
    }
  }
  afterImageReady()
}

function getImgRelPos(clientX: number, clientY: number) {
  const rect = imgRef.value!.getBoundingClientRect()
  const w = displaySize.value.w || rect.width || 1
  const h = displaySize.value.h || rect.height || 1
  return {
    x: (clientX - rect.left) / w,
    y: (clientY - rect.top) / h,
  }
}

function getBoxRect(box: AnnotationBox) {
  const rect = getBoxRectPx(box, displaySize.value.w, displaySize.value.h)
  return {
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  }
}

function getBoxCSS(box: AnnotationBox) {
  return boxStyleToCSS(box.style)
}

function getLabelSlotStyle(box: AnnotationBox) {
  const att: SlotAttachment =
    props.slotAttachments?.[box.id] ?? props.globalAttachment ?? DEFAULT_GLOBAL_ATTACHMENT
  return getSlotStyle(box, att, displaySize.value.w, displaySize.value.h)
}

function getLabelCSS(box: AnnotationBox) {
  const ls = box.labelStyle ?? DEFAULT_LABEL_STYLE
  return labelStyleToCSS(ls)
}

const drawPreviewStyle = computed(() => {
  const { w, h } = displaySize.value
  const x = Math.min(drawStart.value.x, drawCurrent.value.x)
  const y = Math.min(drawStart.value.y, drawCurrent.value.y)
  const dw = Math.abs(drawCurrent.value.x - drawStart.value.x)
  const dh = Math.abs(drawCurrent.value.y - drawStart.value.y)
  return {
    left: `${x * w}px`, top: `${y * h}px`,
    width: `${dw * w}px`, height: `${dh * h}px`,
  }
})

// ── 鼠标事件 ──

function onScrollMouseDown(e: MouseEvent) {
  const target = e.target as HTMLElement
  if (target === scrollRef.value || target === containerRef.value) {
    contextMenu.visible = false
    if (!props.drawMode) emit('box-select', null)
  }
}

function onContainerMouseDown(e: MouseEvent) {
  contextMenu.visible = false
  if (props.drawMode) {
    const pos = getImgRelPos(e.clientX, e.clientY)
    drawStart.value = pos
    drawCurrent.value = pos
    interactMode.value = 'drawing'
    bindGlobal()
  } else {
    emit('box-select', null)
  }
}

function onBoxMouseDown(e: MouseEvent, id: string) {
  contextMenu.visible = false
  emit('box-select', id)
  if (props.drawMode) return
  const pos = getImgRelPos(e.clientX, e.clientY)
  const box = props.boxes.find(b => b.id === id)!
  moveState.value = { mx: pos.x, my: pos.y, bx: box.x, by: box.y, id }
  interactMode.value = 'moving'
  bindGlobal()
}

function onHandleMouseDown(e: MouseEvent, id: string, dir: ResizeKey) {
  const pos = getImgRelPos(e.clientX, e.clientY)
  const box = props.boxes.find(b => b.id === id)!
  resizeState.value = { mx: pos.x, my: pos.y, bx: box.x, by: box.y, bw: box.width, bh: box.height, id, dir }
  interactMode.value = 'resizing'
  bindGlobal()
}

function onBoxContextMenu(e: MouseEvent, id: string) {
  emit('box-select', id)
  const rect = outerRef.value!.getBoundingClientRect()
  contextMenu.x = e.clientX - rect.left
  contextMenu.y = e.clientY - rect.top
  contextMenu.boxId = id
  contextMenu.visible = true
}

function onCtxEdit() {
  contextMenu.visible = false
  emit('box-edit', contextMenu.boxId)
}

function onCtxDelete() {
  contextMenu.visible = false
  emit('box-delete', contextMenu.boxId)
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Delete' || e.key === 'Backspace') {
    const tag = (e.target as HTMLElement)?.tagName?.toLowerCase()
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return
    if (props.selectedId) emit('box-delete', props.selectedId)
  }
  if (e.key === 'Escape') emit('box-select', null)
}

// ── 全局 mousemove / mouseup ──

function onGlobalMouseMove(e: MouseEvent) {
  if (!imgRef.value) return
  const pos = getImgRelPos(e.clientX, e.clientY)

  if (interactMode.value === 'drawing') {
    drawCurrent.value = pos
  } else if (interactMode.value === 'moving') {
    const { mx, my, bx, by, id } = moveState.value
    emit('box-update', id, { x: bx + pos.x - mx, y: by + pos.y - my })
  } else if (interactMode.value === 'resizing') {
    const { mx, my, bx, by, bw, bh, id, dir } = resizeState.value
    const dx = pos.x - mx, dy = pos.y - my
    const MIN = 0.01
    let nx = bx, ny = by, nw = bw, nh = bh

    if (dir.includes('e')) nw = Math.max(MIN, bw + dx)
    if (dir.includes('s')) nh = Math.max(MIN, bh + dy)
    if (dir.includes('w')) { nx = bx + dx; nw = Math.max(MIN, bw - dx) }
    if (dir.includes('n')) { ny = by + dy; nh = Math.max(MIN, bh - dy) }

    emit('box-update', id, { x: nx, y: ny, width: nw, height: nh })
  }
}

function onGlobalMouseUp() {
  if (interactMode.value === 'drawing') {
    const x = Math.min(drawStart.value.x, drawCurrent.value.x)
    const y = Math.min(drawStart.value.y, drawCurrent.value.y)
    const w = Math.abs(drawCurrent.value.x - drawStart.value.x)
    const h = Math.abs(drawCurrent.value.y - drawStart.value.y)
    if (w > 0.01 && h > 0.01) emit('box-add', x, y, w, h)
  } else if (interactMode.value === 'moving') {
    const { mx, my, bx, by, id } = moveState.value
    // 从未自 props 读取最新值，因为 box-update 已实时同步到 props.boxes
    const box = props.boxes.find(b => b.id === id)
    if (box && (box.x !== bx || box.y !== by)) {
      // 始终提交结构化 { before, after }，让 useAnnotations 的 commitTransform 正确记录 undo 快照
      emit('box-transform-commit', id, {
        before: { x: bx, y: by },
        after: { x: box.x, y: box.y },
      })
    }
  } else if (interactMode.value === 'resizing') {
    const { bx, by, bw, bh, id } = resizeState.value
    const box = props.boxes.find(b => b.id === id)
    if (box && (box.width !== bw || box.height !== bh)) {
      emit('box-transform-commit', id, {
        before: { x: bx, y: by, width: bw, height: bh },
        after: { x: box.x, y: box.y, width: box.width, height: box.height },
      })
    }
  }
  interactMode.value = 'idle'
  unbindGlobal()
}

function bindGlobal() {
  window.addEventListener('mousemove', onGlobalMouseMove)
  window.addEventListener('mouseup', onGlobalMouseUp)
}
function unbindGlobal() {
  window.removeEventListener('mousemove', onGlobalMouseMove)
  window.removeEventListener('mouseup', onGlobalMouseUp)
}

// 图片加载后：更新尺寸 + 重新 attach ResizeObserver
function afterImageReady() {
  if (fitMode.value === 'auto') applyAutoZoom()
  else updateDisplaySize()
  nextTick(() => {
    if (fitMode.value === 'auto') applyAutoZoom()
    else updateDisplaySize()
    setupResizeObserver()
  })
}

let resizeObserver: ResizeObserver | null = null
function onWindowResize() {
  if (fitMode.value === 'auto') applyAutoZoom()
  else updateDisplaySize()
}

function setupResizeObserver() {
  if (resizeObserver) resizeObserver.disconnect()
  resizeObserver = new ResizeObserver(() => {
    if (fitMode.value === 'auto') applyAutoZoom()
    else updateDisplaySize()
  })
  if (scrollRef.value) resizeObserver.observe(scrollRef.value)
}

onMounted(() => {
  window.addEventListener('resize', onWindowResize)
  // 如果挂载时已有图片（例如从 IDB 加载），初始化尺寸 + observer
  if (imgRef.value) afterImageReady()
  outerRef.value?.focus()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onWindowResize)
  if (resizeObserver) resizeObserver.disconnect()
  unbindGlobal()
})

watch(() => props.imageDataUrl, () => {
  fitMode.value = 'auto'
  naturalSize.value = { w: 0, h: 0 }
  displaySize.value = { w: 0, h: 0 }
})
</script>

<style scoped>
.canvas-outer {
  flex: 1;
  overflow: hidden;
  position: relative;
  outline: none;
  background: var(--bg-color, #0d1117);
}
.zoom-toolbar {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 40;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px;
  background: color-mix(in srgb, var(--dialog-bg) 92%, transparent);
  border: 1px solid var(--dialog-border);
  border-radius: 8px;
  box-shadow: 0 8px 20px var(--context-menu-shadow);
}
.zoom-toolbar button {
  min-width: 34px;
  height: 30px;
  padding: 4px 8px;
}
.zoom-toolbar button.active {
  background: var(--active-bg);
  border-color: var(--active-border);
}
.canvas-scroll {
  width: 100%; height: 100%;
  overflow: auto;
  padding: 24px;
  display: grid;
  align-items: center;
  justify-items: center;
}
.image-container {
  position: relative;
  display: block;
  line-height: 0;
  overflow: visible;
}
.ann-img {
  display: block;
  user-select: none;
}
.ann-box {
  position: absolute;
  box-sizing: border-box;
  cursor: move;
  min-width: 4px;
  min-height: 4px;
}
.ann-box.is-selected {
  z-index: 10;
}
.ann-box.is-selected::after {
  content: '';
  position: absolute;
  inset: -1px;
  border: 1px dashed #58a6ff;
  pointer-events: none;
}
/* 标签浮层 */
.ann-label-slot {
  position: absolute;
  pointer-events: none;
  width: max-content;
  height: max-content;
  z-index: 5;
}
.ann-label-inner {
  display: inline-block;
  white-space: nowrap;
  pointer-events: none;
  line-height: 1.6;
}
.resize-handle {
  position: absolute;
  width: 10px; height: 10px;
  background: #58a6ff;
  border: 2px solid var(--bg-color, #0d1117);
  border-radius: 2px;
  transform: translate(-50%, -50%);
  z-index: 20;
}
.draw-preview {
  position: absolute;
  border: 2px dashed #58a6ff;
  background: rgba(88,166,255,0.1);
  pointer-events: none;
  z-index: 5;
}
.empty-state {
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  height: 100%; color: #484f58;
  cursor: pointer; gap: 12px;
  transition: color 0.2s;
}
.empty-state:hover { color: #8b949e; }
.empty-icon { font-size: 48px; }
.empty-state p { font-size: 15px; }
.context-menu {
  position: absolute;
  background: var(--context-menu-bg);
  border: 1px solid var(--context-menu-border);
  border-radius: 8px;
  overflow: hidden;
  z-index: 100;
  box-shadow: 0 8px 24px var(--context-menu-shadow);
  min-width: 120px;
}
.ctx-item {
  padding: 9px 16px;
  cursor: pointer;
  font-size: 13px;
  display: flex; align-items: center; gap: 8px;
}
.ctx-item:hover { background: var(--hover-bg); }
.ctx-item.danger { color: var(--danger); }
.ctx-item.danger:hover { background: var(--context-menu-danger-bg); }
</style>
