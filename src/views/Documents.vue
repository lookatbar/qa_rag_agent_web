<template>
  <div class="page">
    <div class="page-header">
      <h1>文档管理</h1>
      <button class="btn-primary" @click="triggerUpload" :disabled="uploading">
        <svg viewBox="0 0 24 24">
          <path fill="currentColor" d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
        </svg>
        {{ uploading ? '上传中...' : '上传文档' }}
      </button>
      <input
        ref="fileInput"
        type="file"
        accept=".pdf,.docx,.doc,.xlsx,.xls,.pptx,.txt,.md"
        style="display:none"
        @change="handleUpload"
      />
    </div>
    <div class="page-content">
      <div class="stats">
        <div class="stat-card">
          <div class="stat-icon documents">
            <svg viewBox="0 0 24 24">
              <path fill="currentColor" d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
            </svg>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.total }}</div>
            <div class="stat-label">文档总数</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon size">
            <svg viewBox="0 0 24 24">
              <path fill="currentColor" d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/>
            </svg>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ formatSize(stats.size) }}</div>
            <div class="stat-label">已用空间</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon process">
            <svg viewBox="0 0 24 24">
              <path fill="currentColor" d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zm-7-2h2v-4h4v-2h-4V7h-2v4H8v2h4v4z"/>
            </svg>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.processing }}</div>
            <div class="stat-label">处理中</div>
          </div>
        </div>
      </div>
      <div class="doc-list">
        <div class="list-header">
          <input type="text" v-model="searchQuery" placeholder="搜索文档..." class="search-input">
        </div>
        <div class="list-items">
          <div v-if="loading" class="empty-tip">加载中...</div>
          <div v-else-if="filteredDocs.length === 0" class="empty-tip">暂无文档</div>
          <div v-for="doc in filteredDocs" :key="doc.id" class="doc-item">
            <div class="doc-icon" :class="docType(doc.name)">
              <svg viewBox="0 0 24 24">
                <path fill="currentColor" d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
              </svg>
            </div>
            <div class="doc-info">
              <div class="doc-name">{{ doc.name }}</div>
              <div class="doc-meta">{{ formatSize(doc.file_size) }} · {{ formatDate(doc.created_at) }} · {{ doc.chunk_count || 0 }} 分片</div>
            </div>
            <div class="doc-status" :class="statusText(doc.status)">{{ statusText(doc.status) }}</div>
            <div class="doc-actions">
              <button class="action-btn" title="删除" @click="handleDelete(doc.id)">
                <svg viewBox="0 0 24 24">
                  <path fill="currentColor" d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getDocuments, uploadDocument, deleteDocument } from '../api'

const documents = ref([])
const loading = ref(false)
const uploading = ref(false)
const searchQuery = ref('')
const fileInput = ref(null)

const filteredDocs = computed(() => {
  if (!searchQuery.value) return documents.value
  const q = searchQuery.value.toLowerCase()
  return documents.value.filter((d) => (d.name || '').toLowerCase().includes(q))
})

const stats = computed(() => {
  const total = documents.value.length
  const size = documents.value.reduce((s, d) => s + (d.file_size || 0), 0)
  const processing = documents.value.filter((d) =>
    ['pending', 'processing'].includes(d.status)
  ).length
  return { total, size, processing }
})

const statusMap = {
  pending: '处理中',
  processing: '处理中',
  completed: '已处理',
  failed: '失败',
}

function statusText(s) {
  return statusMap[s] || s
}

function docType(name) {
  const ext = (name || '').split('.').pop().toLowerCase()
  if (['pdf'].includes(ext)) return 'pdf'
  if (['doc', 'docx'].includes(ext)) return 'doc'
  if (['md'].includes(ext)) return 'md'
  return 'doc'
}

function formatSize(bytes) {
  if (!bytes) return '0 B'
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1024 / 1024).toFixed(1) + ' MB'
}

function formatDate(d) {
  return d ? d.slice(0, 10) : ''
}

async function fetchDocs() {
  loading.value = true
  try {
    documents.value = await getDocuments()
  } catch (e) {
    documents.value = []
  } finally {
    loading.value = false
  }
}

function triggerUpload() {
  fileInput.value?.click()
}

async function handleUpload(e) {
  const file = e.target.files?.[0]
  if (!file) return
  uploading.value = true
  try {
    await uploadDocument(file)
    await fetchDocs()
  } catch (err) {
    alert('上传失败：' + err.message)
  } finally {
    uploading.value = false
    e.target.value = ''
  }
}

async function handleDelete(id) {
  if (!confirm('确认删除该文档？')) return
  try {
    await deleteDocument(id)
    await fetchDocs()
  } catch (err) {
    alert('删除失败：' + err.message)
  }
}

onMounted(fetchDocs)
</script>

<style scoped>
.page {
  flex: 1;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f6fa;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  background: white;
  border-bottom: 1px solid #e5e7eb;
}

.page-header h1 {
  margin: 0;
  font-size: 20px;
  color: #1f2937;
}

.btn-primary {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.2s;
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(99, 102, 241, 0.4);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary svg {
  width: 18px;
  height: 18px;
}

.page-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}

.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

.stat-icon.documents {
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
}

.stat-icon.size {
  background: linear-gradient(135deg, #10b981, #059669);
}

.stat-icon.process {
  background: linear-gradient(135deg, #f59e0b, #d97706);
}

.stat-icon svg {
  width: 24px;
  height: 24px;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #1f2937;
}

.stat-label {
  font-size: 13px;
  color: #6b7280;
}

.doc-list {
  background: white;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  overflow: hidden;
}

.list-header {
  padding: 16px 20px;
  border-bottom: 1px solid #e5e7eb;
}

.search-input {
  width: 100%;
  max-width: 300px;
  padding: 8px 16px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  outline: none;
  font-size: 14px;
}

.search-input:focus {
  border-color: #6366f1;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
}

.list-items {
  padding: 8px;
}

.empty-tip {
  padding: 32px;
  text-align: center;
  color: #9ca3af;
  font-size: 14px;
}

.doc-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  border-radius: 8px;
  transition: background 0.2s;
}

.doc-item:hover {
  background: #f9fafb;
}

.doc-icon {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
}

.doc-icon.pdf {
  background: #ef4444;
}

.doc-icon.doc {
  background: #3b82f6;
}

.doc-icon.md {
  background: #10b981;
}

.doc-icon svg {
  width: 20px;
  height: 20px;
}

.doc-info {
  flex: 1;
}

.doc-name {
  font-size: 14px;
  font-weight: 500;
  color: #1f2937;
}

.doc-meta {
  font-size: 12px;
  color: #6b7280;
  margin-top: 2px;
}

.doc-status {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.doc-status.已处理 {
  background: #d1fae5;
  color: #065f46;
}

.doc-status.处理中 {
  background: #fef3c7;
  color: #92400e;
}

.doc-status.失败 {
  background: #fee2e2;
  color: #991b1b;
}

.doc-actions {
  opacity: 0;
  transition: opacity 0.2s;
}

.doc-item:hover .doc-actions {
  opacity: 1;
}

.action-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6b7280;
  transition: all 0.2s;
}

.action-btn:hover {
  background: #fee2e2;
  color: #dc2626;
}

.action-btn svg {
  width: 18px;
  height: 18px;
}
</style>
