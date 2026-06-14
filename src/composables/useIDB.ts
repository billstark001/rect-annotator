// src/composables/useIDB.ts
import type { AnnotationData } from '../types/annotation'

const DB_NAME = 'rect-annotator-v1'
const STORE = 'projects'

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'name' })
      }
    }
    req.onsuccess = (e) => resolve((e.target as IDBOpenDBRequest).result)
    req.onerror = (e) => reject((e.target as IDBOpenDBRequest).error)
  })
}

export async function idbSave(data: AnnotationData): Promise<void> {
  const db = await openDB()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    const req = tx.objectStore(STORE).put(data)
    req.onsuccess = () => resolve()
    req.onerror = (e) => reject((e.target as IDBRequest).error)
  })
}

export async function idbLoad(name: string): Promise<AnnotationData | undefined> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(name)
    req.onsuccess = (e) => resolve((e.target as IDBRequest).result)
    req.onerror = (e) => reject((e.target as IDBRequest).error)
  })
}

export async function idbListKeys(): Promise<string[]> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, 'readonly').objectStore(STORE).getAllKeys()
    req.onsuccess = (e) => resolve((e.target as IDBRequest).result as string[])
    req.onerror = (e) => reject((e.target as IDBRequest).error)
  })
}

export async function idbDelete(name: string): Promise<void> {
  const db = await openDB()
  await new Promise<void>((resolve, reject) => {
    const req = db.transaction(STORE, 'readwrite').objectStore(STORE).delete(name)
    req.onsuccess = () => resolve()
    req.onerror = (e) => reject((e.target as IDBRequest).error)
  })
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

export function uploadJSON(): Promise<AnnotationData> {
  return new Promise((resolve, reject) => {
    const input = Object.assign(document.createElement('input'), {
      type: 'file',
      accept: '.json',
    })
    input.onchange = () => {
      const file = input.files?.[0]
      if (!file) return reject(new Error('No file'))
      const reader = new FileReader()
      reader.onload = (e) => {
        try { resolve(JSON.parse(e.target!.result as string)) }
        catch (err) { reject(err) }
      }
      reader.readAsText(file)
    }
    input.click()
  })
}