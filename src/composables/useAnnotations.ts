// src/composables/useAnnotations.ts
import { ref, reactive, computed } from 'vue'
import { v4 as uuidv4 } from 'uuid'
import type { AnnotationBox, BoxStyle, SlotAttachment, AnnotationData } from '../types/annotation'
import { DEFAULT_STYLE, DEFAULT_LABEL_STYLE } from '../constants/stylePresets'
import { DEFAULT_GLOBAL_ATTACHMENT } from '../constants/attachmentPresets'
import { t } from './useI18n'
import { useCommandHistory } from './useCommandHistory'

/** 项目来源标识 */
export type ProjectSource = { kind: 'idb'; name: string } | { kind: 'external' } | { kind: 'unsaved' }

interface Snapshot {
  boxes: AnnotationBox[]
  globalSlotAttachment: SlotAttachment
  slotAttachments: Record<string, SlotAttachment>
  imageDataUrl: string
  imageNaturalWidth: number
  imageNaturalHeight: number
  projectName: string
}

export function useAnnotations() {
  const boxes = ref<AnnotationBox[]>([])
  const selectedId = ref<string | null>(null)
  const imageDataUrl = ref('')
  const imageNaturalSize = reactive({ width: 0, height: 0 })
  const projectName = ref(t('messages.untitledProject'))
  const globalSlotAttachment = reactive<SlotAttachment>({ ...DEFAULT_GLOBAL_ATTACHMENT })
  const slotAttachments = reactive<Record<string, SlotAttachment>>({})

  // 命令式撤销/恢复
  const { canUndo, canRedo, executeCommand, undo, redo, clearHistory } = useCommandHistory()

  // ── 保存状态 ──
  const projectSource = ref<ProjectSource>({ kind: 'unsaved' })
  const saveBaseline = ref<Snapshot | null>(null)

  // ── dirty 判定 ──
  const isDirty = computed(() => {
    if (!saveBaseline.value) {
      return !!imageDataUrl.value || boxes.value.length > 0
    }
    const b = saveBaseline.value
    return (
      b.imageDataUrl !== imageDataUrl.value ||
      b.imageNaturalWidth !== imageNaturalSize.width ||
      b.imageNaturalHeight !== imageNaturalSize.height ||
      b.projectName !== projectName.value ||
      b.boxes.length !== boxes.value.length ||
      JSON.stringify(b.boxes) !== JSON.stringify(boxes.value) ||
      JSON.stringify(b.globalSlotAttachment) !== JSON.stringify(globalSlotAttachment) ||
      JSON.stringify(b.slotAttachments) !== JSON.stringify(slotAttachments)
    )
  })

  const selectedBox = computed(() => boxes.value.find(b => b.id === selectedId.value))

  // ── 快照工具 ──
  function takeSnapshot(): Snapshot {
    return {
      boxes: JSON.parse(JSON.stringify(boxes.value)),
      globalSlotAttachment: { ...globalSlotAttachment },
      slotAttachments: JSON.parse(JSON.stringify(slotAttachments)),
      imageDataUrl: imageDataUrl.value,
      imageNaturalWidth: imageNaturalSize.width,
      imageNaturalHeight: imageNaturalSize.height,
      projectName: projectName.value,
    }
  }

  function restoreSnapshot(s: Snapshot) {
    boxes.value = s.boxes
    imageDataUrl.value = s.imageDataUrl
    imageNaturalSize.width = s.imageNaturalWidth
    imageNaturalSize.height = s.imageNaturalHeight
    projectName.value = s.projectName
    Object.assign(globalSlotAttachment, s.globalSlotAttachment)
    Object.keys(slotAttachments).forEach(k => delete slotAttachments[k])
    Object.assign(slotAttachments, s.slotAttachments)
    selectedId.value = null
  }

  // ── 标注操作（命令式） ──
  function addBox(x: number, y: number, width: number, height: number): AnnotationBox {
    const id = uuidv4().replace(/-/g, '').slice(0, 8)
    const box: AnnotationBox = {
      id, x, y, width, height,
      label: `Box-${id}`,
      style: { ...DEFAULT_STYLE },
      labelStyle: { ...DEFAULT_LABEL_STYLE },
    }
    executeCommand({
      execute: () => { boxes.value.push(box); selectedId.value = id },
      undo: () => { boxes.value = boxes.value.filter(b => b.id !== id); selectedId.value = null },
    })
    return box
  }

  function removeBox(id: string) {
    const idx = boxes.value.findIndex(b => b.id === id)
    if (idx < 0) return
    const removed = boxes.value[idx]
    const hadAtt = id in slotAttachments
    const oldAtt = slotAttachments[id]
    executeCommand({
      execute: () => {
        boxes.value = boxes.value.filter(b => b.id !== id)
        if (selectedId.value === id) selectedId.value = null
        delete slotAttachments[id]
      },
      undo: () => {
        boxes.value.splice(idx, 0, JSON.parse(JSON.stringify(removed)))
        selectedId.value = id
        if (hadAtt) slotAttachments[id] = { ...oldAtt }
      },
    })
  }

  // updateBox 不产生历史记录（用于拖拽/缩放时的临时更新）
  function updateBox(id: string, updates: Partial<Omit<AnnotationBox, 'id' | 'style'>>) {
    const box = boxes.value.find(b => b.id === id)
    if (!box) return
    Object.assign(box, updates)
  }

  // 拖拽/缩放完成时提交一条命令
  // 必须由调用方提供 before（交互开始前的状态）和 after（交互结束后的状态）
  function commitTransform(
    id: string,
    payload: {
      before: Partial<Pick<AnnotationBox, 'x' | 'y' | 'width' | 'height'>>
      after: Partial<Pick<AnnotationBox, 'x' | 'y' | 'width' | 'height'>>
    }
  ) {
    const box = boxes.value.find(b => b.id === id)
    if (!box) return
    const { before, after } = payload
    // 如果 before 和 after 相同，跳过（无净变化）
    if (JSON.stringify(before) === JSON.stringify(after)) return
    executeCommand({
      execute: () => { Object.assign(box, after) },
      undo: () => { Object.assign(box, before) },
      mergeKey: `box-transform-${id}`,
    })
  }

  function updateBoxStyle(id: string, patch: BoxStyle) {
    const box = boxes.value.find(b => b.id === id)
    if (!box) return
    const before = { ...box.style }
    executeCommand({
      execute: () => { Object.assign(box.style, patch) },
      undo: () => { Object.assign(box.style, before) },
      mergeKey: `box-style-${id}`,
    })
  }

  function updateLabelStyle(id: string, patch: import('../types/annotation').LabelStyle) {
    const box = boxes.value.find(b => b.id === id)
    if (!box) return
    const before = { ...(box.labelStyle ?? DEFAULT_LABEL_STYLE) }
    executeCommand({
      execute: () => {
        if (!box.labelStyle) box.labelStyle = { ...DEFAULT_LABEL_STYLE }
        Object.assign(box.labelStyle!, patch)
      },
      undo: () => {
        box.labelStyle = { ...before }
      },
      mergeKey: `label-style-${id}`,
    })
  }

  function selectBox(id: string | null) {
    selectedId.value = id
  }

  function setProjectName(name: string) {
    const before = projectName.value
    executeCommand({
      execute: () => { projectName.value = name },
      undo: () => { projectName.value = before },
    })
  }

  function setGlobalSlotAttachment(att: Partial<SlotAttachment>) {
    const before = { ...globalSlotAttachment }
    executeCommand({
      execute: () => { Object.assign(globalSlotAttachment, att) },
      undo: () => { Object.assign(globalSlotAttachment, before) },
      mergeKey: 'global-attachment',
    })
  }

  function setSlotAttachment(boxId: string, att: SlotAttachment) {
    const hadOverride = boxId in slotAttachments
    const old = hadOverride ? { ...slotAttachments[boxId] } : null
    executeCommand({
      execute: () => { slotAttachments[boxId] = { ...att } },
      undo: () => {
        if (old) slotAttachments[boxId] = old
        else delete slotAttachments[boxId]
      },
    })
  }

  function clearSlotAttachment(boxId: string) {
    const hadOverride = boxId in slotAttachments
    const old = hadOverride ? { ...slotAttachments[boxId] } : null
    executeCommand({
      execute: () => { delete slotAttachments[boxId] },
      undo: () => { if (old) slotAttachments[boxId] = old },
    })
  }

  function hasSlotAttachmentOverride(boxId: string) {
    return boxId in slotAttachments
  }

  function getSlotAttachment(boxId: string): SlotAttachment {
    return slotAttachments[boxId] ?? { ...globalSlotAttachment }
  }

  // ── 加载/重置操作（不产生可撤销历史） ──
  function setImage(imgDataUrl: string, naturalW: number, naturalH: number, clearBoxes = true) {
    imageDataUrl.value = imgDataUrl
    imageNaturalSize.width = naturalW
    imageNaturalSize.height = naturalH
    if (clearBoxes) {
      boxes.value = []
      Object.keys(slotAttachments).forEach(k => delete slotAttachments[k])
    }
    selectedId.value = null
    clearHistory()
  }

  function fromData(data: AnnotationData) {
    projectName.value = data.name ?? t('messages.untitledProject')
    imageDataUrl.value = data.imageDataUrl
    imageNaturalSize.width = data.imageNaturalWidth
    imageNaturalSize.height = data.imageNaturalHeight
    boxes.value = data.boxes
    Object.assign(globalSlotAttachment, data.globalSlotAttachment)
    Object.keys(slotAttachments).forEach(k => delete slotAttachments[k])
    Object.assign(slotAttachments, data.slotAttachments ?? {})
    selectedId.value = null
    clearHistory()
  }

  function clear() {
    boxes.value = []
    selectedId.value = null
    imageDataUrl.value = ''
    imageNaturalSize.width = 0
    imageNaturalSize.height = 0
    projectName.value = t('messages.untitledProject')
    Object.assign(globalSlotAttachment, DEFAULT_GLOBAL_ATTACHMENT)
    Object.keys(slotAttachments).forEach(k => delete slotAttachments[k])
    projectSource.value = { kind: 'unsaved' }
    saveBaseline.value = null
    clearHistory()
  }

  // ── 序列化 ──
  function toData(): AnnotationData {
    return {
      version: '1.0',
      name: projectName.value,
      imageDataUrl: imageDataUrl.value,
      imageNaturalWidth: imageNaturalSize.width,
      imageNaturalHeight: imageNaturalSize.height,
      boxes: JSON.parse(JSON.stringify(boxes.value)),
      globalSlotAttachment: { ...globalSlotAttachment },
      slotAttachments: JSON.parse(JSON.stringify(slotAttachments)),
    }
  }

  // ── 保存状态管理 ──
  function markSaved(source: ProjectSource) {
    projectSource.value = source
    saveBaseline.value = takeSnapshot()
  }

  function getProjectSource(): ProjectSource {
    return projectSource.value
  }

  return {
    // 状态
    boxes, selectedId, selectedBox,
    imageDataUrl, imageNaturalSize, projectName,
    globalSlotAttachment, slotAttachments,
    // 撤销/恢复
    canUndo, canRedo,
    undo, redo, clearHistory,
    // dirty / 保存
    isDirty, projectSource, saveBaseline,
    markSaved, getProjectSource,
    // 操作
    addBox, removeBox, updateBox, commitTransform,
    updateBoxStyle, updateLabelStyle,
    selectBox, setProjectName, setImage,
    getSlotAttachment, setSlotAttachment, clearSlotAttachment, hasSlotAttachmentOverride,
    setGlobalSlotAttachment,
    toData, fromData, clear,
  }
}