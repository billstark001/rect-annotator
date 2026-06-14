<!-- src/components/AnnotationCanvas.vue -->
<template>
  <div class="canvas-outer" ref="outerRef" @keydown="onKeyDown" tabindex="0">
    <!-- 空状态 -->
    <div v-if="!imageDataUrl" class="empty-state" @click="$emit('request-upload')">
      <div class="empty-icon">🖼️</div>
      <p>{{ t('canvas.uploadPrompt') }}</p>
    </div>

    <!-- 图片 + 标注区域 -->
    <div v-else class="canvas-scroll">
      <div class="image-container" ref="containerRef">
        <img
          ref="imgRef"
          :src="imageDataUrl"
          class="ann-img"
          draggable="false"
          :style="{ cursor: drawMode ? 'crosshair' : 'default' }"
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
          <span class="box-label">{{ box.label }}</span>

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

        <!-- 绘制预览 -->
        <div v-if="isDrawing" class="draw-preview" :style="drawPreviewStyle" />
      </div>
    </div>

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
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import type { AnnotationBox } from '../types/annotation'
import { boxStyleToCSS } from '../utils/color'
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
}>()

const emit = defineEmits<{
  'box-add': [x: number, y: number, w: number, h: number]
  'box-update': [id: string, patch: Partial<Pick<AnnotationBox, 'x'|'y'|'width'|'height'>>]
  'box-select': [id: string | null]
  'box-delete': [id: string]
  'box-edit': [id: string]
  'request-upload': []
}>()

const outerRef = ref<HTMLDivElement>()
const containerRef = ref<HTMLDivElement>()
const imgRef = ref<HTMLImageElement>()
const displaySize = ref({ w: 0, h: 0 })

// 交互状态
type Mode = 'idle' | 'drawing' | 'moving' | 'resizing'
const interactMode = ref<Mode>('idle')
const isDrawing = computed(() => interactMode.value === 'drawing')
const drawStart = ref({ x: 0, y: 0 })
const drawCurrent = ref({ x: 0, y: 0 })
const moveState = ref({ mx: 0, my: 0, bx: 0, by: 0, id: '' })
const resizeState = ref({ mx: 0, my: 0, bx: 0, by: 0, bw: 0, bh: 0, id: '', dir: 'se' as ResizeKey })

// 右键菜单
const contextMenu = reactive({ visible: false, x: 0, y: 0, boxId: '' })

function onImageLoad() {
  const img = imgRef.value!
  displaySize.value = { w: img.offsetWidth, h: img.offsetHeight }
}

function getImgRelPos(clientX: number, clientY: number) {
  const rect = imgRef.value!.getBoundingClientRect()
  return {
    x: (clientX - rect.left) / displaySize.value.w,
    y: (clientY - rect.top) / displaySize.value.h,
  }
}

function getBoxRect(box: AnnotationBox) {
  const { w, h } = displaySize.value
  return {
    left:   `${box.x * w}px`,
    top:    `${box.y * h}px`,
    width:  `${box.width * w}px`,
    height: `${box.height * h}px`,
  }
}

function getBoxCSS(box: AnnotationBox) {
  return boxStyleToCSS(box.style)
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

// ── 鼠标事件 ──────────────────────────────────────────────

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
    if (props.selectedId) emit('box-delete', props.selectedId)
  }
  if (e.key === 'Escape') emit('box-select', null)
}

// ── 全局 mousemove / mouseup ────────────────────────────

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

// ResizeObserver 响应容器尺寸变化
onMounted(() => {
  const ro = new ResizeObserver(() => {
    if (imgRef.value) displaySize.value = { w: imgRef.value.offsetWidth, h: imgRef.value.offsetHeight }
  })
  if (containerRef.value) ro.observe(containerRef.value)
  onBeforeUnmount(() => ro.disconnect())
  outerRef.value?.focus()
})
</script>

<style scoped>
.canvas-outer {
  flex: 1;
  overflow: hidden;
  position: relative;
  outline: none;
  background: #0d1117;
}
.canvas-scroll {
  width: 100%; height: 100%;
  overflow: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}
.image-container {
  position: relative;
  display: inline-block;
  line-height: 0;
  overflow: visible;
}
.ann-img {
  display: block;
  max-width: 100%;
  max-height: calc(100vh - 120px);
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
.box-label {
  position: absolute;
  bottom: 100%;
  left: 0;
  background: rgba(0,0,0,0.65);
  color: #fff;
  font-size: 11px;
  padding: 1px 5px;
  border-radius: 3px 3px 0 0;
  white-space: nowrap;
  pointer-events: none;
  line-height: 1.6;
}
.resize-handle {
  position: absolute;
  width: 10px; height: 10px;
  background: #58a6ff;
  border: 2px solid #0d1117;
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
  background: #161b22;
  border: 1px solid #30363d;
  border-radius: 8px;
  overflow: hidden;
  z-index: 100;
  box-shadow: 0 8px 24px rgba(0,0,0,0.5);
  min-width: 120px;
}
.ctx-item {
  padding: 9px 16px;
  cursor: pointer;
  font-size: 13px;
  display: flex; align-items: center; gap: 8px;
}
.ctx-item:hover { background: #21262d; }
.ctx-item.danger { color: #f85149; }
.ctx-item.danger:hover { background: #3d1a18; }
</style>