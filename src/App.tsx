import { useState } from 'react'
import AppHeader from './components/AppHeader'
import FeedTable from './components/FeedTable'
import FeedFormDialog from './components/FeedFormDialog'
import JsonPreview from './components/JsonPreview'
import ImportDialog from './components/ImportDialog'
import PublishDialog from './components/PublishDialog'
import { useFeeds } from './hooks/useFeeds'
import type { FeedConfig } from './types/feed'

export default function App() {
  const {
    feeds,
    addFeed,
    updateFeed,
    deleteFeed,
    importFeeds,
    replaceAllFeeds,
    getExportJson,
  } = useFeeds()

  const [formVisible, setFormVisible] = useState(false)
  const [editingFeed, setEditingFeed] = useState<FeedConfig | null>(null)
  const [jsonVisible, setJsonVisible] = useState(false)
  const [importVisible, setImportVisible] = useState(false)
  const [publishVisible, setPublishVisible] = useState(false)

  const handleAdd = () => {
    setEditingFeed(null)
    setFormVisible(true)
  }

  const handleEdit = (feed: FeedConfig) => {
    setEditingFeed(feed)
    setFormVisible(true)
  }

  const handleFormSubmit = (feed: Omit<FeedConfig, 'id'>) => {
    if (editingFeed) {
      updateFeed(editingFeed.id, feed)
    } else {
      addFeed(feed)
    }
  }

  return (
    <div className="app-container">
      <AppHeader
        onAdd={handleAdd}
        onExport={() => setJsonVisible(true)}
        onImport={() => setImportVisible(true)}
        onPublish={() => setPublishVisible(true)}
      />

      <div className="app-content">
        <FeedTable
          feeds={feeds}
          onEdit={handleEdit}
          onDelete={deleteFeed}
        />
      </div>

      <FeedFormDialog
        visible={formVisible}
        editFeed={editingFeed}
        onClose={() => setFormVisible(false)}
        onSubmit={handleFormSubmit}
      />

      <JsonPreview
        visible={jsonVisible}
        json={getExportJson()}
        onClose={() => setJsonVisible(false)}
      />

      <ImportDialog
        visible={importVisible}
        onClose={() => setImportVisible(false)}
        onImport={importFeeds}
        onReplace={replaceAllFeeds}
      />

      <PublishDialog
        visible={publishVisible}
        json={getExportJson()}
        onClose={() => setPublishVisible(false)}
      />
    </div>
  )
}
