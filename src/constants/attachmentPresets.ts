// src/constants/attachmentPresets.ts
import type { SlotAttachment } from '../types/annotation'

export interface AttachmentPreset { name: string; attachment: SlotAttachment }

export const DEFAULT_GLOBAL_ATTACHMENT: SlotAttachment = {
  slotAnchor: 'bottom-left',
  boxAnchor: 'top-right',
  paddingX: 4,
  paddingY: -4,
}

export const ATTACHMENT_PRESETS: AttachmentPreset[] = [
  { name: '右上角外', attachment: { slotAnchor: 'bottom-left', boxAnchor: 'top-right', paddingX: 4, paddingY: -4 } },
  { name: '左上角外', attachment: { slotAnchor: 'bottom-right', boxAnchor: 'top-left', paddingX: -4, paddingY: -4 } },
  { name: '顶部外居中', attachment: { slotAnchor: 'bottom', boxAnchor: 'top', paddingX: 0, paddingY: -4 } },
  { name: '底部外居中', attachment: { slotAnchor: 'top', boxAnchor: 'bottom', paddingX: 0, paddingY: 4 } },
  { name: '右侧外居中', attachment: { slotAnchor: 'left', boxAnchor: 'right', paddingX: 4, paddingY: 0 } },
  { name: '左侧外居中', attachment: { slotAnchor: 'right', boxAnchor: 'left', paddingX: -4, paddingY: 0 } },
  { name: '内部右上', attachment: { slotAnchor: 'top-right', boxAnchor: 'top-right', paddingX: -4, paddingY: 4 } },
  { name: '内部左上', attachment: { slotAnchor: 'top-left', boxAnchor: 'top-left', paddingX: 4, paddingY: 4 } },
  { name: '居中', attachment: { slotAnchor: 'center', boxAnchor: 'center', paddingX: 0, paddingY: 0 } },
]