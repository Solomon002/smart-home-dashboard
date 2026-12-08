import { create } from 'zustand'

export interface Notification {
  id: number
  level: 'info' | 'error'
  message: string
  timestamp: number
  read: boolean
  toast: boolean // still showing as a toast
}

const HISTORY_LIMIT = 100
let nextId = 1

interface NotificationsState {
  items: Notification[] // newest first
  notify: (level: Notification['level'], message: string) => void
  dismissToast: (id: number) => void
  markAllRead: () => void
  clear: () => void
}

export const useNotifications = create<NotificationsState>()((set) => ({
  items: [],
  notify: (level, message) =>
    set(({ items }) => ({
      items: [
        { id: nextId++, level, message, timestamp: Date.now(), read: false, toast: true },
        ...items,
      ].slice(0, HISTORY_LIMIT),
    })),
  dismissToast: (id) =>
    set(({ items }) => ({ items: items.map((n) => (n.id === id ? { ...n, toast: false } : n)) })),
  markAllRead: () => set(({ items }) => ({ items: items.map((n) => ({ ...n, read: true })) })),
  clear: () => set({ items: [] }),
}))
