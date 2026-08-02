<template>
  <div class="page">
    <div class="page-header">
      <h1>知识库</h1>
      <button class="btn-refresh" @click="fetchStats">刷新</button>
    </div>
    <div class="page-content">
      <div class="stats">
        <div class="stat-card">
          <div class="stat-icon chunks">
            <svg viewBox="0 0 24 24"><path fill="currentColor" d="M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z"/></svg>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.total_chunks ?? 0 }}</div>
            <div class="stat-label">总分片数</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon docs">
            <svg viewBox="0 0 24 24"><path fill="currentColor" d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.total_documents ?? 0 }}</div>
            <div class="stat-label">文档总数</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon done">
            <svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.completed ?? 0 }}</div>
            <div class="stat-label">已完成</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon proc">
            <svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 14.97 20 13.54 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 9.03 4 10.46 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"/></svg>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.processing ?? 0 }}</div>
            <div class="stat-label">处理中</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon fail">
            <svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2C6.47 2 2 6.47 2 12s4.47 10 10 10 10-4.47 10-10S17.53 2 12 2zm5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12 17 15.59z"/></svg>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.failed ?? 0 }}</div>
            <div class="stat-label">失败</div>
          </div>
        </div>
      </div>

      <div class="search-panel">
        <h2>检索测试</h2>
        <p class="panel-desc">输入问题，测试知识库召回的分片与相似度（返回 Top {{ settings.topK }}）</p>
        <div class="search-box">
          <input
            v-model="query"
            type="text"
            placeholder="输入检索问题..."
            @keydown.enter="handleSearch"
          />
          <button class="btn-primary" :disabled="searching || !query.trim()" @click="handleSearch">
            {{ searching ? '检索中...' : '检索' }}
          </button>
        </div>

        <div class="results">
          <div v-if="searching" class="result-empty">检索中...</div>
          <div v-else-if="results.length === 0" class="result-empty">暂无结果，请输入问题后检索</div>
          <div v-for="(r, i) in results" :key="i" class="result-item">
            <div class="result-header">
              <span class="result-source">{{ r.metadata?.file_name || r.source_file || '未知来源' }}</span>
              <span class="result-sim">相似度 {{ formatSim(r.similarity) }}</span>
            </div>
            <div class="result-content">{{ r.content }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getKnowledgeStats, knowledgeSearch } from '../api'
import { useSettingsStore } from '../stores/settings'

const stats = ref({})
const loading = ref(false)
const query = ref('')
const results = ref([])
const searching = ref(false)
const settings = useSettingsStore()

async function fetchStats() {
  loading.value = true
  try {
    stats.value = await getKnowledgeStats()
  } catch (e) {
    stats.value = {}
  } finally {
    loading.value = false
  }
}

async function handleSearch() {
  if (!query.value.trim()) return
  searching.value = true
  try {
    results.value = await knowledgeSearch(query.value, settings.topK)
  } catch (e) {
    results.value = []
  } finally {
    searching.value = false
  }
}

function formatSim(s) {
  return Math.round((s || 0) * 100) + '%'
}

onMounted(fetchStats)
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

.btn-refresh {
  padding: 8px 16px;
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  color: #374151;
  transition: all 0.2s;
}

.btn-refresh:hover {
  background: #f9fafb;
  border-color: #d1d5db;
}

.page-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}

.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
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
  flex-shrink: 0;
}

.stat-icon.chunks { background: linear-gradient(135deg, #6366f1, #8b5cf6); }
.stat-icon.docs { background: linear-gradient(135deg, #3b82f6, #1d4ed8); }
.stat-icon.done { background: linear-gradient(135deg, #10b981, #059669); }
.stat-icon.proc { background: linear-gradient(135deg, #f59e0b, #d97706); }
.stat-icon.fail { background: linear-gradient(135deg, #ef4444, #dc2626); }

.stat-icon svg { width: 24px; height: 24px; }

.stat-value { font-size: 24px; font-weight: 700; color: #1f2937; }
.stat-label { font-size: 13px; color: #6b7280; }

.search-panel {
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.search-panel h2 {
  margin: 0 0 6px;
  font-size: 16px;
  color: #1f2937;
}

.panel-desc {
  margin: 0 0 16px;
  font-size: 13px;
  color: #6b7280;
}

.search-box {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.search-box input {
  flex: 1;
  padding: 10px 16px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  outline: none;
  font-size: 14px;
}

.search-box input:focus {
  border-color: #6366f1;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
}

.btn-primary {
  padding: 10px 24px;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  border: none;
  border-radius: 8px;
  color: white;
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
  opacity: 0.5;
  cursor: not-allowed;
}

.results {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.result-empty {
  padding: 32px;
  text-align: center;
  color: #9ca3af;
  font-size: 14px;
}

.result-item {
  padding: 14px 16px;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.result-source {
  font-size: 13px;
  font-weight: 600;
  color: #374151;
}

.result-sim {
  font-size: 12px;
  color: #6366f1;
  font-weight: 500;
}

.result-content {
  font-size: 13px;
  color: #4b5563;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
