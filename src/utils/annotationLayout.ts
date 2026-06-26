// src/utils/annotationLayout.ts
import type { AnnotationBox, SlotAttachment, AnchorPoint, BoxStyle, LabelStyle } from '../types/annotation'
import { boxStyleToCSS } from './color'

/** 计算指定锚点在显示坐标系（px）中的位置 */
export function getAnchorPosPixel(
  box: AnnotationBox,
  anchor: AnchorPoint,
  displayW: number,
  displayH: number
): { x: number; y: number } {
  const l = box.x * displayW
  const t = box.y * displayH
  const r = l + box.width * displayW
  const b = t + box.height * displayH
  const cx = (l + r) / 2
  const cy = (t + b) / 2

  const map: Record<AnchorPoint, { x: number; y: number }> = {
    'top-left':     { x: l,  y: t  },
    'top':          { x: cx, y: t  },
    'top-right':    { x: r,  y: t  },
    'left':         { x: l,  y: cy },
    'center':       { x: cx, y: cy },
    'right':        { x: r,  y: cy },
    'bottom-left':  { x: l,  y: b  },
    'bottom':       { x: cx, y: b  },
    'bottom-right': { x: r,  y: b  },
  }
  return map[anchor]
}

export interface BoxRectPx {
  left: number
  top: number
  width: number
  height: number
}

/** 计算框在显示坐标系中的像素矩形 */
export function getBoxRectPx(box: AnnotationBox, displayW: number, displayH: number): BoxRectPx {
  return {
    left:   box.x * displayW,
    top:    box.y * displayH,
    width:  box.width * displayW,
    height: box.height * displayH,
  }
}

/** 框的样式 CSS */
export function getBoxCSS(box: AnnotationBox): Record<string, string> {
  return boxStyleToCSS(box.style)
}

/**
 * 计算 slot（标签）容器的 CSS position + transform
 */
export function getSlotStyle(
  box: AnnotationBox,
  attachment: SlotAttachment,
  displayW: number,
  displayH: number
): Record<string, string> {
  const boxPos = getAnchorPosPixel(box, attachment.boxAnchor, displayW, displayH)
  const finalX = boxPos.x + attachment.paddingX
  const finalY = boxPos.y + attachment.paddingY
  const transform = anchorToTransform(attachment.slotAnchor)

  return {
    left: `${finalX}px`,
    top: `${finalY}px`,
    transform,
    position: 'absolute',
  }
}

/**
 * 将 slotAnchor 转换为 CSS transform
 * 例如 slotAnchor='top-right' → translate(-100%, 0)
 */
export function anchorToTransform(anchor: AnchorPoint): string {
  const mx = anchor.includes('left') ? '0%'
    : anchor.includes('right') ? '-100%'
    : '-50%'
  const my = anchor.includes('top') ? '0%'
    : anchor.includes('bottom') ? '-100%'
    : '-50%'
  return `translate(${mx}, ${my})`
}

/** 将 LabelStyle 转为 CSS 对象 */
export function labelStyleToCSS(style: LabelStyle): Record<string, string> {
  return {
    color: style.color,
    fontSize: `${style.fontSize}px`,
    fontWeight: style.fontWeight,
    fontFamily: style.fontFamily,
    lineHeight: String(style.lineHeight),
    padding: `${style.paddingY}px ${style.paddingX}px`,
    borderRadius: style.borderRadius,
    backgroundColor: `${style.backgroundColor}${Math.round(style.backgroundOpacity * 255).toString(16).padStart(2, '0')}`,
    border: style.borderWidth > 0 ? `${style.borderWidth}px ${style.borderStyle} ${style.borderColor}` : 'none',
    whiteSpace: style.whiteSpace,
  }
}