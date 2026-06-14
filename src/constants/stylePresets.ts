// src/constants/stylePresets.ts
import type { BoxStyle } from '../types/annotation'

export interface StylePreset { name: string; style: BoxStyle }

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

export const STYLE_PRESETS: StylePreset[] = [
  { name: '红色实线', style: { ...DEFAULT_STYLE } },
  {
    name: '蓝色虚线',
    style: { ...DEFAULT_STYLE, borderColor: '#4488ff', borderStyle: 'dashed', backgroundColor: '#4488ff', backgroundOpacity: 0.1 },
  },
  {
    name: '绿色圆角',
    style: { ...DEFAULT_STYLE, borderColor: '#44cc66', backgroundColor: '#44cc66', backgroundOpacity: 0.15, borderRadius: '8px' },
  },
  {
    name: '黄色高亮',
    style: {
      ...DEFAULT_STYLE,
      borderColor: '#ffbb00', borderWidth: 3,
      backgroundColor: '#ffbb00', backgroundOpacity: 0.3,
      outlineColor: '#ff6600', outlineWidth: 2, outlineStyle: 'dashed', outlineOffset: 2,
    },
  },
  {
    name: '紫色双线',
    style: {
      ...DEFAULT_STYLE,
      borderColor: '#9933ff', borderStyle: 'double', borderWidth: 6, borderRadius: '4px',
      backgroundColor: '#9933ff', backgroundOpacity: 0.1,
    },
  },
  {
    name: '白框描边',
    style: {
      ...DEFAULT_STYLE,
      borderColor: '#ffffff', borderWidth: 2,
      backgroundColor: '#000000', backgroundOpacity: 0,
      outlineColor: '#000000', outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 0,
    },
  },
  {
    name: '青色点线',
    style: {
      ...DEFAULT_STYLE,
      borderColor: '#00ccff', borderStyle: 'dotted', borderWidth: 3,
      backgroundColor: '#000000', backgroundOpacity: 0,
    },
  },
  {
    name: '橙色圆形',
    style: {
      ...DEFAULT_STYLE,
      borderColor: '#ff8800', borderWidth: 3, borderRadius: '50%',
      backgroundColor: '#ff8800', backgroundOpacity: 0.15,
    },
  },
]