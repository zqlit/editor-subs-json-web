import { Dialog, Button, Textarea, MessagePlugin, Space } from 'tdesign-react'
import { FileCopyIcon, DownloadIcon } from 'tdesign-icons-react'

interface Props {
  visible: boolean
  json: string
  onClose: () => void
}

export default function JsonPreview({ visible, json, onClose }: Props) {

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(json)
      MessagePlugin.success('已复制到剪贴板')
    } catch {
      MessagePlugin.error('复制失败')
    }
  }

  const handleDownload = () => {
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'feeds.json'
    a.click()
    URL.revokeObjectURL(url)
    MessagePlugin.success('下载成功')
  }

  return (
    <Dialog
      visible={visible}
      header="预览 / 导出 JSON"
      width={700}
      footer={null}
      onClose={onClose}
      destroyOnClose
    >
      <div style={{ marginBottom: 16 }}>
        <Space>
          <Button icon={<FileCopyIcon />} onClick={handleCopy}>
            复制到剪贴板
          </Button>
          <Button icon={<DownloadIcon />} theme="primary" onClick={handleDownload}>
            下载 JSON 文件
          </Button>
        </Space>
      </div>
      <Textarea
        value={json}
        readonly
        autosize={{ minRows: 12, maxRows: 24 }}
        style={{
          fontFamily: 'Menlo, Monaco, Consolas, monospace',
          fontSize: 13,
          lineHeight: 1.6,
        }}
      />
    </Dialog>
  )
}
