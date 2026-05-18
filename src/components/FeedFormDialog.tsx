import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Dialog,
  Form,
  Input,
  Select,
  Divider,
  Button,
  MessagePlugin,
  type SubmitContext,
} from 'tdesign-react'
import { SearchIcon } from 'tdesign-icons-react'
import type { FeedConfig } from '../types/feed'

const { FormItem } = Form

const MAPPING_FIELDS = [
  { name: 'title', label: 'title' },
  { name: 'link', label: 'link' },
  { name: 'pubDate', label: 'pubDate' },
  { name: 'author', label: 'author' },
  { name: 'feedTitle', label: 'feedTitle' },
] as const

interface Props {
  visible: boolean
  editFeed: FeedConfig | null
  onClose: () => void
  onSubmit: (feed: Omit<FeedConfig, 'id'>) => void
}

function extractTitleFromHtml(html: string): string | null {
  const match = html.match(/<title[^>]*>([^<]*)<\/title>/i)
  return match ? match[1].trim() : null
}

function extractTitleFromXml(xml: string): string | null {
  // RSS
  const rssMatch = xml.match(/<title[^>]*>([^<]*)<\/title>/i)
  // Atom
  const atomMatch = xml.match(/<feed[^>]*>[\s\S]*?<title[^>]*>([^<]*)<\/title>/i)
  return atomMatch?.[1]?.trim() || rssMatch?.[1]?.trim() || null
}

function detectFeedFormat(contentType: string, body: string): string | null {
  const ct = contentType.toLowerCase()
  if (ct.includes('json') || ct.includes('feed+json')) return 'json'
  if (ct.includes('atom')) return 'auto'
  if (ct.includes('rss') || ct.includes('xml')) return 'auto'

  const trimmed = body.trim()
  if (trimmed.startsWith('{') && trimmed.includes('"version"') && trimmed.includes('"items"')) return 'json'
  if (trimmed.startsWith('<rss') || trimmed.startsWith('<feed')) return 'auto'

  return null
}

function extractFeedAlternates(html: string): Array<{ url: string; title: string; type: string }> {
  const results: Array<{ url: string; title: string; type: string }> = []
  const linkRegex = /<link[^>]*rel\s*=\s*["']alternate["'][^>]*>/gi
  let match
  while ((match = linkRegex.exec(html)) !== null) {
    const tag = match[0]
    const typeMatch = tag.match(/type\s*=\s*["']([^"']+)["']/i)
    const hrefMatch = tag.match(/href\s*=\s*["']([^"']+)["']/i)
    const titleMatch = tag.match(/title\s*=\s*["']([^"']+)["']/i)
    const feedTypes = ['application/rss+xml', 'application/atom+xml', 'application/feed+json', 'application/json']
    if (typeMatch && feedTypes.some(t => typeMatch[1].toLowerCase().includes(t.split('+')[0]))) {
      results.push({
        url: hrefMatch?.[1] || '',
        title: titleMatch?.[1] || '',
        type: typeMatch[1],
      })
    }
  }
  return results
}

export default function FeedFormDialog({ visible, editFeed, onClose, onSubmit }: Props) {
  const [form] = Form.useForm()
  const [formKey, setFormKey] = useState('new')
  const [fetching, setFetching] = useState(false)
  const [alternates, setAlternates] = useState<Array<{ url: string; title: string; type: string }>>([])
  const fetchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    if (visible) {
      setFormKey(editFeed?.id ?? `new-${Date.now()}`)
      setAlternates([])
    }
  }, [visible, editFeed])

  const buildInitialData = useCallback(() => {
    if (!editFeed) return { format: 'auto' }
    return {
      url: editFeed.url,
      feedTitle: editFeed.feedTitle || '',
      format: editFeed.format || 'auto',
      path: editFeed.path || '',
      mappingTitle: editFeed.mapping?.title || '',
      mappingLink: editFeed.mapping?.link || '',
      mappingPubDate: editFeed.mapping?.pubDate || '',
      mappingAuthor: editFeed.mapping?.author || '',
      mappingFeedTitle: editFeed.mapping?.feedTitle || '',
    }
  }, [editFeed])

  const handleFetchInfo = useCallback(async () => {
    const url = (form.getFieldValue?.('url') as string)?.trim()
    if (!url) {
      MessagePlugin.warning('请先填写 URL')
      return
    }

    setFetching(true)
    setAlternates([])

    try {
      const resp = await fetch(url, { signal: AbortSignal.timeout(10000) })
      const contentType = resp.headers.get('content-type') || ''
      const body = await resp.text()

      // Extract title
      let title: string | null = null
      if (contentType.includes('html') || body.toLowerCase().includes('<html')) {
        title = extractTitleFromHtml(body)
        // Look for feed alternates in HTML
        const alts = extractFeedAlternates(body)
        if (alts.length > 0) {
          setAlternates(alts)
          MessagePlugin.info(`发现 ${alts.length} 个订阅链接，可点击下方链接自动填入`)
        }
      } else if (contentType.includes('xml') || body.startsWith('<?xml') || body.startsWith('<rss') || body.startsWith('<feed')) {
        title = extractTitleFromXml(body)
      } else if (contentType.includes('json')) {
        try {
          const json = JSON.parse(body)
          title = json.title || json.feed?.title || null
        } catch { /* ignore */ }
      }

      // Detect format
      const format = detectFeedFormat(contentType, body)

      if (title) {
        form.setFieldsValue?.({ feedTitle: title })
        MessagePlugin.success(`已获取标题: ${title}`)
      }
      if (format) {
        form.setFieldsValue?.({ format })
      }

      if (!title && !format) {
        MessagePlugin.warning('未能自动识别，请手动填写')
      }
    } catch (err) {
      const msg = err instanceof DOMException && err.name === 'AbortError'
        ? '请求超时'
        : err instanceof TypeError && err.message.includes('fetch')
          ? '网络错误或 CORS 限制，无法直接获取'
          : (err as Error).message
      MessagePlugin.warning(msg)
    } finally {
      setFetching(false)
    }
  }, [form])

  const handleUrlBlur = useCallback(() => {
    // Auto-fetch on blur with debounce
    if (fetchTimer.current) clearTimeout(fetchTimer.current)
    const url = (form.getFieldValue?.('url') as string)?.trim()
    if (!url || !/^https?:\/\/.+/.test(url)) return

    // Only auto-fetch if feedTitle is empty
    const currentTitle = form.getFieldValue?.('feedTitle') as string
    if (currentTitle && currentTitle.trim()) return

    fetchTimer.current = setTimeout(() => handleFetchInfo(), 300)
  }, [form, handleFetchInfo])

  const handleAlternateClick = (alt: { url: string; title: string }) => {
    form.setFieldsValue?.({ url: alt.url })
    if (alt.title && !form.getFieldValue?.('feedTitle')) {
      form.setFieldsValue?.({ feedTitle: alt.title })
    }
    setAlternates([])
  }

  const handleSubmit = ({ validateResult, fields }: SubmitContext) => {
    if (validateResult !== true) return

    const mapping: Record<string, string> = {}
    if (fields.mappingTitle) mapping.title = fields.mappingTitle
    if (fields.mappingLink) mapping.link = fields.mappingLink
    if (fields.mappingPubDate) mapping.pubDate = fields.mappingPubDate
    if (fields.mappingAuthor) mapping.author = fields.mappingAuthor
    if (fields.mappingFeedTitle) mapping.feedTitle = fields.mappingFeedTitle

    const feed: Omit<FeedConfig, 'id'> = { url: fields.url }
    if (fields.feedTitle) feed.feedTitle = fields.feedTitle
    if (fields.format && fields.format !== 'auto') feed.format = fields.format
    if (fields.path) feed.path = fields.path
    if (Object.keys(mapping).length > 0) feed.mapping = mapping

    onSubmit(feed)
    onClose()
  }

  return (
    <Dialog
      visible={visible}
      header={editFeed ? '编辑订阅源' : '添加订阅源'}
      width={640}
      confirmBtn="保存"
      cancelBtn="取消"
      onClose={onClose}
      onConfirm={() => form.submit()}
    >
      <Form
        key={formKey}
        form={form}
        labelWidth={100}
        initialData={buildInitialData()}
        onSubmit={handleSubmit}
        resetType="initial"
      >
        <FormItem label="URL" name="url" rules={[
          { required: true, message: '请输入订阅源 URL' },
          { url: { protocols: ['http', 'https'] }, message: '请输入有效的 URL' },
        ]}>
          <div style={{ display: 'flex', gap: 8 }}>
            <Input placeholder="https://example.com/blog" style={{ flex: 1 }} onBlur={handleUrlBlur} />
            <Button
              variant="outline"
              icon={<SearchIcon />}
              loading={fetching}
              onClick={handleFetchInfo}
              title="自动获取信息"
            />
          </div>
        </FormItem>

        {/* Feed alternates found */}
        {alternates.length > 0 && (
          <div style={{
            margin: '-8px 0 16px 100px',
            padding: '8px 12px',
            background: 'var(--td-brand-color-1)',
            borderRadius: 6,
            fontSize: 12,
          }}>
            <div style={{ marginBottom: 6, color: 'var(--td-text-color-secondary)' }}>
              发现以下订阅链接，点击可自动填入：
            </div>
            {alternates.map((alt, i) => (
              <div
                key={i}
                onClick={() => handleAlternateClick(alt)}
                style={{
                  cursor: 'pointer',
                  padding: '4px 0',
                  color: 'var(--td-brand-color)',
                  borderBottom: i < alternates.length - 1 ? '1px solid var(--td-brand-color-2)' : 'none',
                }}
              >
                {alt.title || alt.url}
                <span style={{ color: 'var(--td-text-color-placeholder)', marginLeft: 8 }}>
                  ({alt.type.split('/').pop()})
                </span>
              </div>
            ))}
          </div>
        )}

        <FormItem label="标题" name="feedTitle">
          <Input placeholder="可选，自定义订阅源名称。填写 URL 后点击搜索按钮可自动获取" />
        </FormItem>

        <FormItem label="格式" name="format" initialData="auto">
          <Select
            options={[
              { label: '自动检测', value: 'auto' },
              { label: 'JSON API', value: 'json' },
            ]}
          />
        </FormItem>

        <FormItem label="数据路径" name="path">
          <Input placeholder="可选，JSON 数据路径，如 data.list" />
        </FormItem>

        <Divider>字段映射（可选，用于自定义 JSON API）</Divider>

        {MAPPING_FIELDS.map(({ name, label }) => (
          <FormItem key={name} label={label} name={`mapping${name[0].toUpperCase() + name.slice(1)}`}>
            <Input placeholder={label} />
          </FormItem>
        ))}
      </Form>
    </Dialog>
  )
}
