// src/composables/useIDB.ts
import type { AnnotationData } from '../types/annotation'
import type { StylePreset } from '../constants/stylePresets'
import { encode as msgpackEncode, decode as msgpackDecode } from '@msgpack/msgpack'

const DB_NAME = 'rect-annotator-v1'
const STORE_PROJECTS = 'projects'
const STORE_PRESETS = 'stylePresets'
export type ExportFormat = 'json' | 'msgpack'

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 2)
    req.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'name' })
      }
      if (!db.objectStoreNames.contains(STORE_PRESETS)) {
        db.createObjectStore(STORE_PRESETS, { keyPath: 'id' })
      }
    }
    req.onsuccess = (e) => resolve((e.target as IDBOpenDBRequest).result)
    req.onerror = (e) => reject((e.target as IDBOpenDBRequest).error)
  })
}

// ── 项目 CRUD ──

export async function idbSave(data: AnnotationData): Promise<void> {
  const db = await openDB()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, 'readwrite')
    const req = tx.objectStore(STORE_PROJECTS).put(data)
    req.onsuccess = () => resolve()
    req.onerror = (e) => reject((e.target as IDBRequest).error)
  })
}

export async function idbLoad(name: string): Promise<AnnotationData | undefined> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE_PROJECTS, 'readonly').objectStore(STORE_PROJECTS).get(name)
    req.onsuccess = (e) => resolve((e.target as IDBRequest).result)
    req.onerror = (e) => reject((e.target as IDBRequest).error)
  })
}

export async function idbListKeys(): Promise<string[]> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE_PROJECTS, 'readonly').objectStore(STORE_PROJECTS).getAllKeys()
    req.onsuccess = (e) => resolve((e.target as IDBRequest).result as string[])
    req.onerror = (e) => reject((e.target as IDBRequest).error)
  })
}

export async function idbDelete(name: string): Promise<void> {
  const db = await openDB()
  await new Promise<void>((resolve, reject) => {
    const req = db.transaction(STORE_PROJECTS, 'readwrite').objectStore(STORE_PROJECTS).delete(name)
    req.onsuccess = () => resolve()
    req.onerror = (e) => reject((e.target as IDBRequest).error)
  })
}

// ── 样式预设 CRUD ──

export async function savePreset(preset: StylePreset): Promise<void> {
  const db = await openDB()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PRESETS, 'readwrite')
    const req = tx.objectStore(STORE_PRESETS).put(preset)
    req.onsuccess = () => resolve()
    req.onerror = (e) => reject((e.target as IDBRequest).error)
  })
}

export async function deletePreset(id: string): Promise<void> {
  const db = await openDB()
  await new Promise<void>((resolve, reject) => {
    const req = db.transaction(STORE_PRESETS, 'readwrite').objectStore(STORE_PRESETS).delete(id)
    req.onsuccess = () => resolve()
    req.onerror = (e) => reject((e.target as IDBRequest).error)
  })
}

export async function loadAllPresets(): Promise<StylePreset[]> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE_PRESETS, 'readonly').objectStore(STORE_PRESETS).getAll()
    req.onsuccess = (e) => resolve((e.target as IDBRequest).result as StylePreset[])
    req.onerror = (e) => reject((e.target as IDBRequest).error)
  })
}

// ── 整库导出/导入 ──

export interface DBExport {
  kind: 'rect-annotator-db-export'
  version: 1
  exportedAt: string
  projects: AnnotationData[]
  stylePresets: StylePreset[]
}

export async function exportAllDB(): Promise<DBExport> {
  const db = await openDB()
  const [projects, presets] = await Promise.all([
    new Promise<AnnotationData[]>((resolve, reject) => {
      const req = db.transaction(STORE_PROJECTS, 'readonly').objectStore(STORE_PROJECTS).getAll()
      req.onsuccess = (e) => resolve((e.target as IDBRequest).result)
      req.onerror = (e) => reject((e.target as IDBRequest).error)
    }),
    new Promise<StylePreset[]>((resolve, reject) => {
      const req = db.transaction(STORE_PRESETS, 'readonly').objectStore(STORE_PRESETS).getAll()
      req.onsuccess = (e) => resolve((e.target as IDBRequest).result)
      req.onerror = (e) => reject((e.target as IDBRequest).error)
    }),
  ])

  return {
    kind: 'rect-annotator-db-export',
    version: 1,
    exportedAt: new Date().toISOString(),
    projects,
    stylePresets: presets,
  }
}

export async function importAllDB(data: DBExport): Promise<void> {
  const db = await openDB()

  // 清除现有数据
  await Promise.all([
    new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite')
      const store = tx.objectStore(STORE_PROJECTS)
      const req = store.clear()
      req.onsuccess = () => resolve()
      req.onerror = (e) => reject((e.target as IDBRequest).error)
    }),
    new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PRESETS, 'readwrite')
      const store = tx.objectStore(STORE_PRESETS)
      const req = store.clear()
      req.onsuccess = () => resolve()
      req.onerror = (e) => reject((e.target as IDBRequest).error)
    }),
  ])

  // 导入项目
  if (data.projects && data.projects.length > 0) {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite')
      const store = tx.objectStore(STORE_PROJECTS)
      for (const p of data.projects) store.put(p)
      tx.oncomplete = () => resolve()
      tx.onerror = (e) => reject((e.target as IDBRequest).error)
    })
  }

  // 导入预设
  if (data.stylePresets && data.stylePresets.length > 0) {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PRESETS, 'readwrite')
      const store = tx.objectStore(STORE_PRESETS)
      for (const p of data.stylePresets) store.put(p)
      tx.oncomplete = () => resolve()
      tx.onerror = (e) => reject((e.target as IDBRequest).error)
    })
  }
}

// ── 单项目 导入/导出（JSON + MsgPack） ──

export function determineFormat(fileName: string): ExportFormat {
  const lower = fileName.toLowerCase()
  if (lower.endsWith('.msgpack') || lower.endsWith('.mpk')) return 'msgpack'
  return 'json'
}

export function downloadProject(data: AnnotationData, format: ExportFormat): void {
  if (format === 'msgpack') downloadMsgPack(data)
  else downloadJSON(data)
}

export function downloadJSON(data: AnnotationData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), {
    href: url,
    download: `${data.name || 'annotation'}.json`,
  })
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function downloadMsgPack(data: AnnotationData): void {
  const encoded = msgpackEncode(data)
  const blob = new Blob([encoded], { type: 'application/octet-stream' })
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), {
    href: url,
    download: `${data.name || 'annotation'}.msgpack`,
  })
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function uploadJSON(): Promise<AnnotationData> {
  return uploadFile('json')
}

export function uploadMsgPack(): Promise<AnnotationData> {
  return uploadFile('msgpack')
}

export function uploadProject(): Promise<AnnotationData> {
  return uploadFile()
}

function uploadFile(expectFormat?: 'json' | 'msgpack'): Promise<AnnotationData> {
  return new Promise((resolve, reject) => {
    const accept = expectFormat === 'msgpack' ? '.msgpack,.mpk' : '.json,.msgpack,.mpk'
    const input = Object.assign(document.createElement('input'), {
      type: 'file',
      accept,
    })
    input.onchange = () => {
      const file = input.files?.[0]
      if (!file) return reject(new Error('No file'))
      const format = determineFormat(file.name)
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const result = e.target!.result
          if (format === 'msgpack') {
            const decoded = msgpackDecode(result as ArrayBuffer) as AnnotationData
            resolve(decoded)
          } else {
            resolve(JSON.parse(result as string))
          }
        } catch (err) {
          reject(err)
        }
      }
      if (format === 'msgpack') {
        reader.readAsArrayBuffer(file)
      } else {
        reader.readAsText(file)
      }
    }
    input.click()
  })
}

// ── 整库导出/导入（JSON + MsgPack） ──

export async function downloadAllDBJson(): Promise<void> {
  const data = await exportAllDB()
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), {
    href: url,
    download: `rect-annotator-db-${new Date().toISOString().slice(0, 10)}.json`,
  })
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export async function downloadAllDBMsgPack(): Promise<void> {
  const data = await exportAllDB()
  const encoded = msgpackEncode(data)
  const blob = new Blob([encoded], { type: 'application/octet-stream' })
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), {
    href: url,
    download: `rect-annotator-db-${new Date().toISOString().slice(0, 10)}.msgpack`,
  })
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export async function downloadAllDB(format: ExportFormat): Promise<void> {
  if (format === 'msgpack') await downloadAllDBMsgPack()
  else await downloadAllDBJson()
}

export function uploadAllDB(): Promise<DBExport> {
  return new Promise((resolve, reject) => {
    const input = Object.assign(document.createElement('input'), {
      type: 'file',
      accept: '.json,.msgpack,.mpk',
    })
    input.onchange = () => {
      const file = input.files?.[0]
      if (!file) return reject(new Error('No file'))
      const format = determineFormat(file.name)
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const result = e.target!.result
          let data: DBExport
          if (format === 'msgpack') {
            data = msgpackDecode(result as ArrayBuffer) as DBExport
          } else {
            data = JSON.parse(result as string)
          }
          if (data.kind !== 'rect-annotator-db-export') {
            return reject(new Error('Invalid DB export file'))
          }
          resolve(data)
        } catch (err) {
          reject(err)
        }
      }
      if (format === 'msgpack') {
        reader.readAsArrayBuffer(file)
      } else {
        reader.readAsText(file)
      }
    }
    input.click()
  })
}
