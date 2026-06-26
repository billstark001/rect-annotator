// src/constants/stylePresets.ts
import type { BoxStyle, LabelStyle } from '../types/annotation'

export interface StylePreset {
  id: string          // 唯一标识
  name: string        // 显示名称
  style: BoxStyle
  builtin: boolean    // 是否为内建预设
}

export const DEFAULT_STYLE: BoxStyle = {
  borderColor: '#ff4444',
  borderWidth: 2,
  borderStyle: 'solid',
  borderRadius: '0px',
  backgroundColor: '#ff4444',
  backgroundOpacity: 0.1,
  outlineColor: '#ffffff',
  outlineWidth: 0,
  outlineStyle: 'none',
  outlineOffset: 0,
}

export const DEFAULT_LABEL_STYLE: LabelStyle = {
  color: '#ffffff',
  fontSize: 11,
  fontWeight: 'normal',
  fontFamily: '-apple-system, BlinkMacSystemFont, Segoe UI, Noto Sans, Helvetica, Arial, sans-serif',
  lineHeight: 1.6,
  paddingX: 6,
  paddingY: 2,
  borderRadius: '3px 3px 0 0',
  backgroundColor: '#000000',
  backgroundOpacity: 0.65,
  borderColor: '#ffffff',
  borderWidth: 0,
  borderStyle: 'none',
  whiteSpace: 'nowrap',
}

export const STYLE_PRESETS: StylePreset[] = [
  { id: 'builtin-red-solid', name: '红色实线', style: { ...DEFAULT_STYLE }, builtin: true },
  {
    id: 'builtin-blue-dashed', name: '蓝色虚线',
    style: { ...DEFAULT_STYLE, borderColor: '#4488ff', borderStyle: 'dashed', backgroundColor: '#4488ff', backgroundOpacity: 0.1 },
    builtin: true,
  },
  {
    id: 'builtin-green-rounded', name: '绿色圆角',
    style: { ...DEFAULT_STYLE, borderColor: '#44cc66', backgroundColor: '#44cc66', backgroundOpacity: 0.15, borderRadius: '8px' },
    builtin: true,
  },
  {
    id: 'builtin-yellow-highlight', name: '黄色高亮',
    style: {
      ...DEFAULT_STYLE,
      borderColor: '#ffbb00', borderWidth: 3,
      backgroundColor: '#ffbb00', backgroundOpacity: 0.3,
      outlineColor: '#ff6600', outlineWidth: 2, outlineStyle: 'dashed', outlineOffset: 2,
    },
    builtin: true,
  },
  {
    id: 'builtin-purple-double', name: '紫色双线',
    style: {
      ...DEFAULT_STYLE,
      borderColor: '#9933ff', borderStyle: 'double', borderWidth: 6, borderRadius: '4px',
      backgroundColor: '#9933ff', backgroundOpacity: 0.1,
    },
    builtin: true,
  },
  {
    id: 'builtin-white-outline', name: '白框描边',
    style: {
      ...DEFAULT_STYLE,
      borderColor: '#ffffff', borderWidth: 2,
      backgroundColor: '#000000', backgroundOpacity: 0,
      outlineColor: '#000000', outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 0,
    },
    builtin: true,
  },
  {
    id: 'builtin-cyan-dotted', name: '青色点线',
    style: {
      ...DEFAULT_STYLE,
      borderColor: '#00ccff', borderStyle: 'dotted', borderWidth: 3,
      backgroundColor: '#000000', backgroundOpacity: 0,
    },
    builtin: true,
  },
  {
    id: 'builtin-orange-circle', name: '橙色圆形',
    style: {
      ...DEFAULT_STYLE,
      borderColor: '#ff8800', borderWidth: 3, borderRadius: '50%',
      backgroundColor: '#ff8800', backgroundOpacity: 0.15,
    },
    builtin: true,
  },
]