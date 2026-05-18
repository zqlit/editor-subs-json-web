import { useState } from 'react'
import {
  Dialog,
  Tabs,
  Textarea,
  Input,
  Button,
  MessagePlugin,
  Space,
  Radio,
  type RadioValue,
} from 'tdesign-react'

const { TabPanel } = Tabs

interface Props {
  visible: boolean
  onClose: () => void
  onImport: (feeds: Array<{ url: string; feedTitle?: string; format?: 'auto' | 'json'; path?: string; mapping?: Record<string, string> }>) => void
  onReplace: (feeds: Array<{ url: string; feedTitle?: string; format?: 'auto' | 'json'; path?: string; mapping?: Record<string, string> }>) => void
}

export default function ImportDialog({ visible, onClose, onImport, onReplace }: Props) {
  const [textValue, setTextValue] = useState('')
  const [urlValue, setUrlValue] = useState('')
  const [urlLoading, setUrlLoading] = useState(false)
  const [mode, setMode] = useState<RadioValue>('append')

  const parseAndImport = (raw: string) => {
    try {
      const parsed = JSON.parse(raw)
      let items: Record<string, unknown>[]

      if (Array.isArray(parsed)) {
        items = parsed
      } else if (parsed.feeds && Array.isArray(parsed.feeds)) {
        items = parsed.feeds as Record<string, unknown>[]
      } else {
        MessagePlugin.error('无法识别的 JSON 格式，需要数组或包含 feeds 字段的对象')
        return
      }

      const feeds = items.map((item: Record<string, unknown>) => {
        if (typeof item === 'string') {
          return { url: item }
        }
        const feed: { url: string; feedTitle?: string; format?: 'auto' | 'json'; path?: string; mapping?: Record<string, string> } = {
          url: item.url as string,
        }
        if (item.feedTitle) feed.feedTitle = item.feedTitle as string
        if (item.format) feed.format = item.format as 'auto' | 'json'
        if (item.path) feed.path = item.path as string
        if (item.mapping) feed.mapping = item.mapping as Record<string, string>
        return feed
      })

      if (feeds.length === 0) {
        MessagePlugin.warning('未解析到任何订阅源')
        return
      }

      if (mode === 'replace') {
        onReplace(feeds)
      } else {
        onImport(feeds)
      }

      MessagePlugin.success(`成功${mode === 'replace' ? '替换' : '导入'} ${feeds.length} 个订阅源`)
      setTextValue('')
      setUrlValue('')
      onClose()
    } catch {
      MessagePlugin.error('JSON 格式解析失败')
    }
  }

  const handleTextImport = () => {
    if (!textValue.trim()) {
      MessagePlugin.warning('请粘贴 JSON 内容')
      return
    }
    parseAndImport(textValue)
  }

  const handleUrlImport = async () => {
    if (!urlValue.trim()) {
      MessagePlugin.warning('请输入 JSON URL')
      return
    }
    setUrlLoading(true)
    try {
      const resp = await fetch(urlValue)
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      const raw = await resp.text()
      parseAndImport(raw)
    } catch (e) {
      MessagePlugin.error(`获取失败: ${e instanceof Error ? e.message : '未知错误'}`)
    } finally {
      setUrlLoading(false)
    }
  }

  return (
    <Dialog
      visible={visible}
      header="导入订阅源"
      width={640}
      footer={null}
      onClose={onClose}
      destroyOnClose
    >
      <div style={{ marginBottom: 20 }}>
        <div style={{ marginBottom: 8, fontSize: 14, color: 'var(--td-text-color-secondary)' }}>
          导入模式
        </div>
        <Radio.Group value={mode} onChange={setMode}>
          <Radio value="append">追加到现有列表</Radio>
          <Radio value="replace">替换现有列表</Radio>
        </Radio.Group>
      </div>

      <Tabs defaultValue="text">
        <TabPanel value="text" label="粘贴 JSON">
          <div style={{ padding: '16px 0' }}>
            <Textarea
              value={textValue}
              onChange={(v) => setTextValue(v as string)}
              placeholder='粘贴 JSON 内容，支持格式：&#10;{ "feeds": [...] } 或 [...]'
              autosize={{ minRows: 8, maxRows: 16 }}
              style={{
                fontFamily: 'Menlo, Monaco, Consolas, monospace',
                fontSize: 13,
              }}
            />
            <div style={{ marginTop: 12, textAlign: 'right' }}>
              <Button theme="primary" onClick={handleTextImport}>
                导入
              </Button>
            </div>
          </div>
        </TabPanel>
        <TabPanel value="url" label="从 URL 获取">
          <div style={{ padding: '16px 0' }}>
            <Space direction="vertical" style={{ width: '100%' }}>
              <Input
                value={urlValue}
                onChange={(v) => setUrlValue(v as string)}
                placeholder="https://example.com/feeds.json"
              />
              <div style={{ textAlign: 'right' }}>
                <Button theme="primary" loading={urlLoading} onClick={handleUrlImport}>
                  获取并导入
                </Button>
              </div>
            </Space>
          </div>
        </TabPanel>
      </Tabs>
    </Dialog>
  )
}
