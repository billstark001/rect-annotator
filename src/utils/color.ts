// src/utils/color.ts
export function hexToRgba(hex: string, alpha: number): string {
  const c = hex.replace('#', '')
  const r = parseInt(c.slice(0, 2), 16)
  const g = parseInt(c.slice(2, 4), 16)
  const b = parseInt(c.slice(4, 6), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

export function boxStyleToCSS(style: import('../types/annotation').BoxStyle): Record<string, string> {
  return {
    borderColor: style.borderColor,
    borderWidth: `${style.borderWidth}px`,
    borderStyle: style.borderStyle,
    borderRadius: style.borderRadius,
    backgroundColor: hexToRgba(style.backgroundColor, style.backgroundOpacity),
    outline:
      style.outlineStyle !== 'none'
        ? `${style.outlineWidth}px ${style.outlineStyle} ${style.outlineColor}`
        : 'none',
    outlineOffset: `${style.outlineOffset}px`,
  }
}

export function anchorToTransform(anchor: import('../types/annotation').AnchorPoint): string {
  const map: Record<string, string> = {
    'top-left': 'translate(0%,0%)',
    top: 'translate(-50%,0%)',
    'top-right': 'translate(-100%,0%)',
    left: 'translate(0%,-50%)',
    center: 'translate(-50%,-50%)',
    right: 'translate(-100%,-50%)',
    'bottom-left': 'translate(0%,-100%)',
    bottom: 'translate(-50%,-100%)',
    'bottom-right': 'translate(-100%,-100%)',
  }
  return map[anchor]
}