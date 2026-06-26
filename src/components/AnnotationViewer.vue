<!-- src/components/AnnotationViewer.vue -->
<!--
  可复用组件：接收图片 URL 与标注数据，为每个 box.id 提供具名 slot。
  每个 slot 的内容将根据 attachment 配置吸附到对应的 box 旁边。

  用法示例：
  <AnnotationViewer :image="img" :boxes="boxes" :global-attachment="globalAtt" :slot-attachments="slotAtts">
    <template #box-id-here="{ box }">
      <div class="label">{{ box.label }}</div>
    </template>
  </AnnotationViewer>
-->
<template>
  <div class="viewer-root" ref="rootRef">
    <div class="viewer-container" ref="containerRef">
      <img
        ref="imgRef"
        :src="image"
        class="viewer-img"
        draggable="false"
        @load="onImageLoad"
      />

      <!-- 渲染 box 边框 -->
      <div
        v-if="showBoxes"
        v-for="box in boxes"
        :key="'box-' + box.id"
        class="viewer-box"
        :style="{ ...getBoxRect(box), ...getBoxCSS(box) }"
      />

      <!-- 为每个 box 渲染 slot 容器，吸附到对应位置 -->
      <div
        v-for="box in boxes"
        :key="'slot-' + box.id"
        class="viewer-slot"
        :style="getSlotStyle(box)"
      >
        <slot :name="box.id" :box="box" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import type { AnnotationBox, SlotAttachment, AnchorPoint, LabelStyle } from '../types/annotation'
import { DEFAULT_GLOBAL_ATTACHMENT } from '../constants/attachmentPresets'
import { getAnchorPosPixel, getSlotStyle as getSlotStyleShared, anchorToTransform } from '../utils/annotationLayout'
import { boxStyleToCSS } from '../utils/color'

interface Props {
  image: string
  boxes: AnnotationBox[]
  /** 全局吸附样式（每个 slot 的默认吸附方式） */
  globalAttachment?: SlotAttachment
  /** 每个 boxId 单独配置的吸附样式，会覆盖 global */
  slotAttachments?: Record<string, SlotAttachment>
  /** 是否显示 box 边框 */
  showBoxes?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  showBoxes: true,
  globalAttachment: () => ({ ...DEFAULT_GLOBAL_ATTACHMENT }),
  slotAttachments: () => ({}),
})

const imgRef = ref<HTMLImageElement>()
const containerRef = ref<HTMLDivElement>()
const displaySize = ref({ w: 0, h: 0 })

function onImageLoad() {
  updateDisplaySize()
}

function updateDisplaySize() {
  if (imgRef.value) {
    displaySize.value = { w: imgRef.value.offsetWidth, h: imgRef.value.offsetHeight }
  }
}

// 坐标辅助
function getBoxRect(box: AnnotationBox) {
  const { w, h } = displaySize.value
  return {
    left:   `${box.x * w}px`,
    top:    `${box.y * h}px`,
    width:  `${box.width * w}px`,
    height: `${box.height * h}px`,
  }
}


function getSlotStyle(box: AnnotationBox): Record<string, string> {
  const att: SlotAttachment =
    props.slotAttachments?.[box.id] ?? props.globalAttachment ?? DEFAULT_GLOBAL_ATTACHMENT
  return getSlotStyleShared(box, att, displaySize.value.w, displaySize.value.h)
}

// ResizeObserver
onMounted(() => {
  const ro = new ResizeObserver(updateDisplaySize)
  if (containerRef.value) ro.observe(containerRef.value)
  onBeforeUnmount(() => ro.disconnect())
})
</script>

<style scoped>
.viewer-root {
  display: inline-block;
}
.viewer-container {
  position: relative;
  display: inline-block;
  line-height: 0;
  overflow: visible;
}
.viewer-img {
  display: block;
  max-width: 100%;
}
.viewer-box {
  position: absolute;
  box-sizing: border-box;
  pointer-events: none;
}
.viewer-slot {
  position: absolute;
  /* 不要 overflow: hidden，slot 内容可任意尺寸 */
  pointer-events: auto;
  /* 让 slot 内容按自身尺寸布局 */
  width: max-content;
  height: max-content;
}
</style>