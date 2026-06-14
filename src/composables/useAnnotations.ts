// src/composables/useAnnotations.ts
import { ref, reactive, computed } from 'vue'
import { v4 as uuidv4 } from 'uuid'
import type { AnnotationBox, BoxStyle, SlotAttachment, AnnotationData } from '../types/annotation'
import { DEFAULT_STYLE } from '../constants/stylePresets'
import { DEFAULT_GLOBAL_ATTACHMENT } from '../constants/attachmentPresets'
import { t } from './useI18n'

export function useAnnotations() {
  const boxes = ref<AnnotationBox[]>([])
  const selectedId = ref<string | null>(null)
  const imageDataUrl = ref('')
  const imageNaturalSize = reactive({ width: 0, height: 0 })
  const projectName = ref(t('messages.untitledProject'))
  const globalSlotAttachment = reactive<SlotAttachment>({ ...DEFAULT_GLOBAL_ATTACHMENT })
  const slotAttachments = reactive<Record<string, SlotAttachment>>({})

  const selectedBox = computed(() => boxes.value.find(b => b.id === selectedId.value))

  function addBox(x: number, y: number, width: number, height: number): AnnotationBox {
    const id = uuidv4().replace(/-/g, '').slice(0, 8)
    const box: AnnotationBox = { id, x, y, width, height, label: `Box-${id}`, style: { ...DEFAULT_STYLE } }
    boxes.value.push(box)
    selectedId.value = id
    return box
  }

  function removeBox(id: string) {
    boxes.value = boxes.value.filter(b => b.id !== id)
    if (selectedId.value === id) selectedId.value = null
    delete slotAttachments[id]
  }

  function updateBox(id: string, updates: Partial<Omit<AnnotationBox, 'id' | 'style'>>) {
    const box = boxes.value.find(b => b.id === id)
    if (box) Object.assign(box, updates)
  }

  function updateBoxStyle(id: string, patch: Partial<BoxStyle>) {
    const box = boxes.value.find(b => b.id === id)
    if (box) Object.assign(box.style, patch)
  }

  function getSlotAttachment(boxId: string): SlotAttachment {
    return slotAttachments[boxId] ?? { ...globalSlotAttachment }
  }

  function setSlotAttachment(boxId: string, att: SlotAttachment) {
    slotAttachments[boxId] = { ...att }
  }

  function clearSlotAttachment(boxId: string) {
    delete slotAttachments[boxId]
  }

  function hasSlotAttachmentOverride(boxId: string) {
    return boxId in slotAttachments
  }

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

  function fromData(data: AnnotationData) {
    projectName.value = data.name ?? t('messages.untitledProject')
    imageDataUrl.value = data.imageDataUrl
    imageNaturalSize.width = data.imageNaturalWidth
    imageNaturalSize.height = data.imageNaturalHeight
    boxes.value = data.boxes
    Object.assign(globalSlotAttachment, data.globalSlotAttachment)
    Object.keys(slotAttachments).forEach(k => delete slotAttachments[k])
    Object.assign(slotAttachments, data.slotAttachments)
    selectedId.value = null
  }

  function clear() {
    boxes.value = []
    selectedId.value = null
    imageDataUrl.value = ''
    imageNaturalSize.width = 0
    imageNaturalSize.height = 0
    Object.assign(globalSlotAttachment, DEFAULT_GLOBAL_ATTACHMENT)
    Object.keys(slotAttachments).forEach(k => delete slotAttachments[k])
  }

  return {
    boxes, selectedId, selectedBox,
    imageDataUrl, imageNaturalSize, projectName,
    globalSlotAttachment, slotAttachments,
    addBox, removeBox, updateBox, updateBoxStyle,
    getSlotAttachment, setSlotAttachment, clearSlotAttachment, hasSlotAttachmentOverride,
    toData, fromData, clear,
  }
}