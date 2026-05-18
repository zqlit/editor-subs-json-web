import { useState, useCallback, useEffect } from 'react'
import type { FeedConfig, FeedMapping } from '../types/feed'

const STORAGE_KEY = 'rss-feeds-config'

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

function loadFeeds(): FeedConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    }
  } catch { /* ignore */ }
  return []
}

function saveFeeds(feeds: FeedConfig[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(feeds))
}

export function useFeeds() {
  const [feeds, setFeeds] = useState<FeedConfig[]>(loadFeeds)

  useEffect(() => {
    saveFeeds(feeds)
  }, [feeds])

  const addFeed = useCallback((feed: Omit<FeedConfig, 'id'>) => {
    const newFeed: FeedConfig = { ...feed, id: generateId() }
    setFeeds(prev => [...prev, newFeed])
  }, [])

  const updateFeed = useCallback((id: string, feed: Omit<FeedConfig, 'id'>) => {
    setFeeds(prev => prev.map(f => f.id === id ? { ...feed, id } : f))
  }, [])

  const deleteFeed = useCallback((id: string) => {
    setFeeds(prev => prev.filter(f => f.id !== id))
  }, [])

  const importFeeds = useCallback((incoming: Omit<FeedConfig, 'id'>[]) => {
    const withIds = incoming.map(f => ({ ...f, id: generateId() }))
    setFeeds(prev => [...prev, ...withIds])
  }, [])

  const replaceAllFeeds = useCallback((incoming: Omit<FeedConfig, 'id'>[]) => {
    const withIds = incoming.map(f => ({ ...f, id: generateId() }))
    setFeeds(withIds)
  }, [])

  const getExportJson = useCallback((): string => {
    const exportData = {
      feeds: feeds.map(({ id, ...rest }) => rest),
    }
    return JSON.stringify(exportData, null, 2)
  }, [feeds])

  const reorderFeeds = useCallback((fromIndex: number, toIndex: number) => {
    setFeeds(prev => {
      const next = [...prev]
      const [item] = next.splice(fromIndex, 1)
      next.splice(toIndex, 0, item)
      return next
    })
  }, [])

  return {
    feeds,
    addFeed,
    updateFeed,
    deleteFeed,
    importFeeds,
    replaceAllFeeds,
    getExportJson,
    reorderFeeds,
  }
}

export type { FeedConfig, FeedMapping }
