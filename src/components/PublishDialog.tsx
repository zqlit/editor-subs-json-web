import { useState, useEffect } from 'react'
import {
  Dialog,
  Input,
  Button,
  MessagePlugin,
  Space,
  Tag,
} from 'tdesign-react'
import { LinkIcon, CopyIcon } from 'tdesign-icons-react'

const STORAGE_TOKEN = 'github_token'
const STORAGE_GIST_ID = 'github_gist_id'

interface Props {
  visible: boolean
  json: string
  onClose: () => void
}

export default function PublishDialog({ visible, json, onClose }: Props) {
  const [token, setToken] = useState('')
  const [gistId, setGistId] = useState('')
  const [description, setDescription] = useState('rss-robot feeds config')
  const [publishing, setPublishing] = useState(false)
  const [publishedUrl, setPublishedUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (visible) {
      setToken(localStorage.getItem(STORAGE_TOKEN) || '')
      setGistId(localStorage.getItem(STORAGE_GIST_ID) || '')
      setPublishedUrl('')
      setError('')
    }
  }, [visible])

  const saveToken = () => {
    if (token) {
      localStorage.setItem(STORAGE_TOKEN, token)
      MessagePlugin.success('Token 已保存')
    }
  }

  const clearToken = () => {
    localStorage.removeItem(STORAGE_TOKEN)
    setToken('')
    MessagePlugin.success('Token 已清除')
  }

  const handlePublish = async () => {
    if (!token.trim()) {
      setError('请先填写 GitHub Token')
      return
    }

    setPublishing(true)
    setError('')

    try {
      const filename = 'feeds.json'
      let url: string

      if (gistId) {
        // Update existing gist
        const resp = await fetch(`https://api.github.com/gists/${gistId}`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            description,
            files: {
              [filename]: { content: json },
            },
          }),
        })

        if (!resp.ok) {
          if (resp.status === 404) {
            // Gist was deleted, create new one
            localStorage.removeItem(STORAGE_GIST_ID)
            setGistId('')
            setPublishing(false)
            return handlePublish()
          }
          const err = await resp.json().catch(() => ({}))
          throw new Error((err as { message?: string }).message || `HTTP ${resp.status}`)
        }

        const data = await resp.json() as { html_url?: string }
        url = data.html_url || `https://gist.github.com/${gistId}`
      } else {
        // Create new gist
        const resp = await fetch('https://api.github.com/gists', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            description,
            public: true,
            files: {
              [filename]: { content: json },
            },
          }),
        })

        if (!resp.ok) {
          const err = await resp.json().catch(() => ({}))
          throw new Error((err as { message?: string }).message || `HTTP ${resp.status}`)
        }

        const data = await resp.json() as { id?: string; html_url?: string }
        const newId = data.id
        if (newId) {
          localStorage.setItem(STORAGE_GIST_ID, newId)
          setGistId(newId)
        }
        url = data.html_url || ''
      }

      // Derive raw URL from gist page URL
      const rawUrl = url
        .replace('gist.github.com', 'gist.githubusercontent.com')
        .replace(/\/$/, '') + '/raw/feeds.json'

      setPublishedUrl(rawUrl)
      MessagePlugin.success('发布成功！')
    } catch (e) {
      setError(e instanceof Error ? e.message : '发布失败')
    } finally {
      setPublishing(false)
    }
  }

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(publishedUrl)
      MessagePlugin.success('已复制到剪贴板')
    } catch {
      MessagePlugin.error('复制失败')
    }
  }

  return (
    <Dialog
      visible={visible}
      header="发布 JSON 到 GitHub Gist"
      width={560}
      footer={null}
      onClose={onClose}
      destroyOnClose
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Token section */}
        <div>
          <div style={{ marginBottom: 8, fontSize: 14, fontWeight: 500, color: 'var(--td-text-color-primary)' }}>
            GitHub Token
          </div>
          <Space direction="vertical" style={{ width: '100%' }}>
            <Input
              value={token}
              onChange={(v) => setToken(v as string)}
              type="password"
              placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
            />
            <Space size="small">
              <Button size="small" variant="outline" onClick={saveToken}>保存 Token</Button>
              {token && (
                <Button size="small" variant="text" theme="danger" onClick={clearToken}>清除</Button>
              )}
            </Space>
          </Space>
          <div style={{ marginTop: 4, fontSize: 12, color: 'var(--td-text-color-placeholder)' }}>
            需要 <code>gist</code> 权限，在 GitHub Settings → Developer settings → Personal access tokens 创建
          </div>
        </div>

        {/* Description */}
        <div>
          <div style={{ marginBottom: 8, fontSize: 14, fontWeight: 500, color: 'var(--td-text-color-primary)' }}>
            Gist 描述
          </div>
          <Input
            value={description}
            onChange={(v) => setDescription(v as string)}
            placeholder="Gist 描述"
          />
        </div>

        {/* Gist status */}
        {gistId && (
          <div style={{
            padding: '8px 12px',
            background: 'var(--td-bg-color-component)',
            borderRadius: 6,
            fontSize: 13,
            color: 'var(--td-text-color-secondary)',
          }}>
            已有 Gist：<code>{gistId}</code>，发布时将更新该 Gist
          </div>
        )}

        {/* Publish button */}
        <Button
          theme="primary"
          block
          loading={publishing}
          onClick={handlePublish}
          icon={<LinkIcon />}
        >
          {gistId ? '更新发布' : '发布到 GitHub Gist'}
        </Button>

        {/* Error */}
        {error && (
          <div style={{
            padding: '8px 12px',
            background: 'var(--td-error-color-1)',
            color: 'var(--td-error-color-6)',
            borderRadius: 6,
            fontSize: 13,
          }}>
            {error}
          </div>
        )}

        {/* Published URL */}
        {publishedUrl && (
          <div style={{
            padding: '16px',
            background: 'var(--td-success-color-1)',
            borderRadius: 8,
            border: '1px solid var(--td-success-color-3)',
          }}>
            <div style={{ marginBottom: 8, fontSize: 14, fontWeight: 500, color: 'var(--td-success-color-7)' }}>
              <Tag theme="success" variant="light" size="small" style={{ marginRight: 8 }}>发布成功</Tag>
              将此 URL 设置为 rss-robot 的 FEEDS_URL：
            </div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 12px',
              background: '#fff',
              borderRadius: 6,
              wordBreak: 'break-all',
              fontSize: 13,
              fontFamily: 'Menlo, Monaco, Consolas, monospace',
            }}>
              <span style={{ flex: 1, color: 'var(--td-text-color-primary)' }}>{publishedUrl}</span>
              <Button size="small" variant="outline" icon={<CopyIcon />} onClick={copyUrl}>
                复制
              </Button>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  )
}
