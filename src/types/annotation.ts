// src/types/annotation.ts
export type BorderStyle = 'solid' | 'dashed' | 'dotted' | 'double' | 'groove' | 'ridge' | 'none'
export type OutlineStyle = 'solid' | 'dashed' | 'dotted' | 'none'

export interface BoxStyle {
  borderColor: string
  borderWidth: number
  borderStyle: BorderStyle
  borderRadius: string      // e.g. "0px", "8px", "50%", "8px 4px"
  backgroundColor: string   // hex
  backgroundOpacity: number // 0–1
  outlineColor: string
  outlineWidth: number
  outlineStyle: OutlineStyle
  outlineOffset: number
}

export interface LabelStyle {
  color: string
  fontSize: number
  fontWeight: string
  fontFamily: string
  lineHeight: number
  paddingX: number
  paddingY: number
  borderRadius: string
  backgroundColor: string
  backgroundOpacity: number
  borderColor: string
  borderWidth: number
  borderStyle: BorderStyle | 'none'
  whiteSpace: 'nowrap' | 'normal'
}

/** 坐标系：相对于图片自然尺寸的归一化坐标，可为负数或 >1（延伸到图片外） */
export interface AnnotationBox {
  id: string
  x: number
  y: number
  width: number
  height: number
  label: string
  style: BoxStyle
  labelStyle?: LabelStyle
}

export type AnchorPoint =
  | 'top-left' | 'top' | 'top-right'
  | 'left' | 'center' | 'right'
  | 'bottom-left' | 'bottom' | 'bottom-right'

export interface SlotAttachment {
  /** slot 元素上的哪个锚点 */
  slotAnchor: AnchorPoint
  /** 对齐 box 上的哪个锚点 */
  boxAnchor: AnchorPoint
  paddingX: number  // px
  paddingY: number  // px
}

export interface AnnotationData {
  version: '1.0'
  name: string
  imageDataUrl: string
  imageNaturalWidth: number
  imageNaturalHeight: number
  boxes: AnnotationBox[]
  globalSlotAttachment: SlotAttachment
  slotAttachments: Record<string, SlotAttachment>
}