import { Button, Space } from 'tdesign-react'
import { AddIcon, DownloadIcon, UploadIcon, LinkIcon } from 'tdesign-icons-react'

interface Props {
  onAdd: () => void
  onExport: () => void
  onImport: () => void
  onPublish: () => void
}

export default function AppHeader({ onAdd, onExport, onImport, onPublish }: Props) {
  return (
    <div className="app-header">
      <div className="app-header-title">
        <h1>RSS 订阅源管理</h1>
        <span className="app-header-subtitle">管理 rss-robot 远程订阅配置</span>
      </div>
      <div className="app-header-actions">
        <Space breakLine size="small">
          <Button variant="outline" size="small" icon={<UploadIcon />} onClick={onImport}>
            导入
          </Button>
          <Button variant="outline" size="small" icon={<DownloadIcon />} onClick={onExport}>
            导出
          </Button>
          <Button variant="outline" size="small" icon={<LinkIcon />} onClick={onPublish}>
            发布
          </Button>
          <Button theme="primary" size="small" icon={<AddIcon />} onClick={onAdd}>
            添加订阅源
          </Button>
        </Space>
      </div>
    </div>
  )
}
