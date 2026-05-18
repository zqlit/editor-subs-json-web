import { Table, Button, Space, Popconfirm, Tag, type TableProps } from 'tdesign-react'
import { EditIcon, DeleteIcon } from 'tdesign-icons-react'
import type { FeedConfig } from '../types/feed'

interface Props {
  feeds: FeedConfig[]
  onEdit: (feed: FeedConfig) => void
  onDelete: (id: string) => void
}

export default function FeedTable({ feeds, onEdit, onDelete }: Props) {
  const columns: TableProps<FeedConfig>['columns'] = [
    {
      colKey: 'url',
      title: 'URL',
      ellipsis: true,
      minWidth: 180,
    },
    {
      colKey: 'feedTitle',
      title: '标题',
      minWidth: 100,
      cell: ({ row }) => row.feedTitle || <span style={{ color: 'var(--td-text-color-placeholder)' }}>—</span>,
    },
    {
      colKey: 'format',
      title: '格式',
      width: 90,
      cell: ({ row }) => (
        <Tag variant="light" theme={row.format === 'json' ? 'warning' : 'primary'} size="small">
          {row.format === 'json' ? 'JSON API' : '自动'}
        </Tag>
      ),
    },
    {
      colKey: 'path',
      title: '数据路径',
      minWidth: 100,
      cell: ({ row }) => row.path || <span style={{ color: 'var(--td-text-color-placeholder)' }}>—</span>,
    },
    {
      colKey: 'actions',
      title: '操作',
      width: 100,
      fixed: 'right',
      cell: ({ row }) => (
        <Space size="small">
          <Button
            variant="text"
            size="small"
            icon={<EditIcon />}
            onClick={() => onEdit(row)}
          />
          <Popconfirm
            content="确定删除该订阅源？"
            onConfirm={() => onDelete(row.id)}
          >
            <Button
              variant="text"
              size="small"
              theme="danger"
              icon={<DeleteIcon />}
            />
          </Popconfirm>
        </Space>
      ),
    },
  ]

  if (feeds.length === 0) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '80px 0',
        color: 'var(--td-text-color-placeholder)',
      }}>
        <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.4 }}>📡</div>
        <div style={{ fontSize: 16, marginBottom: 8 }}>暂无订阅源</div>
        <div style={{ fontSize: 14 }}>点击上方「添加订阅源」按钮开始</div>
      </div>
    )
  }

  return (
    <div className="feed-table-wrapper">
      <Table
        data={feeds}
        columns={columns}
        rowKey="id"
        bordered
        hover
        stripe
        size="medium"
        tableLayout="auto"
        pagination={{
          defaultPageSize: 20,
          pageSizeOptions: [10, 20, 50],
          showJumper: true,
        }}
      />
    </div>
  )
}
