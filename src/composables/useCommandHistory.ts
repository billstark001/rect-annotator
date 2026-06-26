// src/composables/useCommandHistory.ts
import { ref, readonly } from 'vue'

export interface Command {
  /** 执行命令（重做场景也用此方法） */
  execute(): void
  /** 撤销命令 */
  undo(): void
  /**
   * 合并键——如果连续两次 executeCommand 的 mergeKey 相同，
   * 且上一个命令实现了 mergeNext 方法，则调用 mergeNext
   * 而不是压栈新命令。
   */
  mergeKey?: string
  mergeNext?(next: this): void
}

const MAX_HISTORY = 100

const undoStack = ref<Command[]>([])
const redoStack = ref<Command[]>([])
const canUndo = ref(false)
const canRedo = ref(false)

function updateFlags() {
  canUndo.value = undoStack.value.length > 0
  canRedo.value = redoStack.value.length > 0
}

/**
 * 执行一条命令并压入撤销栈，清空重做栈。
 * 支持 mergeKey 合并。
 */
export function executeCommand(cmd: Command): void {
  // 尝试合并
  if (cmd.mergeKey && undoStack.value.length > 0) {
    const prev = undoStack.value[undoStack.value.length - 1]
    if (prev.mergeKey === cmd.mergeKey && typeof prev.mergeNext === 'function') {
      ; (prev as any).mergeNext(cmd)
      redoStack.value = []
      updateFlags()
      return
    }
  }

  cmd.execute()
  undoStack.value.push(cmd)
  if (undoStack.value.length > MAX_HISTORY) undoStack.value.shift()
  redoStack.value = []
  updateFlags()
}

export function undo(): boolean {
  if (undoStack.value.length === 0) return false
  const cmd = undoStack.value.pop()!
  cmd.undo()
  redoStack.value.push(cmd)
  updateFlags()
  return true
}

export function redo(): boolean {
  if (redoStack.value.length === 0) return false
  const cmd = redoStack.value.pop()!
  cmd.execute()
  undoStack.value.push(cmd)
  updateFlags()
  return true
}

export function clearHistory(): void {
  undoStack.value = []
  redoStack.value = []
  updateFlags()
}

export function useCommandHistory() {
  return {
    canUndo: readonly(canUndo),
    canRedo: readonly(canRedo),
    executeCommand,
    undo,
    redo,
    clearHistory,
  }
}