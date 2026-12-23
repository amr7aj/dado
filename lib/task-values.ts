import type { Task, TaskPriorityValue, TaskStatusValue } from "./types"

// The original type declared Arabic values, but the form persisted English
// values. Read both without rewriting or deleting existing local records.
export function taskPriority(value: Task["priority"]): TaskPriorityValue {
  switch (value) {
    case "عالية": return "high"
    case "متوسطة": return "medium"
    case "منخفضة": return "low"
    default: return value
  }
}

export function taskStatus(value: Task["status"]): TaskStatusValue {
  switch (value) {
    case "بانتظار": return "pending"
    case "منجزة": return "completed"
    case "مؤجلة": return "deferred"
    default: return value
  }
}
