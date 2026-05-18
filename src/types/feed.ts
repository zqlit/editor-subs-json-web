export interface FeedMapping {
  title?: string
  link?: string
  pubDate?: string
  author?: string
  feedTitle?: string
}

export interface FeedConfig {
  id: string
  url: string
  feedTitle?: string
  format?: 'auto' | 'json'
  path?: string
  mapping?: FeedMapping
}

export interface FeedsJson {
  feeds: Omit<FeedConfig, 'id'>[]
}
