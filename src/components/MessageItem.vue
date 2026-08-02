<template>
  <div class="message-item" :class="message.role">
    <div class="avatar">
      <div v-if="message.role === 'user'" class="avatar-user">
        <svg viewBox="0 0 24 24">
          <path fill="currentColor" d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
        </svg>
      </div>
      <div v-else class="avatar-ai">
        <svg viewBox="0 0 24 24">
          <path fill="currentColor" d="M12 2a10 10 0 100 20 10 10 0 000-20zm-1 17.93A8.004 8.004 0 014.07 13H7v-2H4.07A8.004 8.004 0 0111 4.07V7h2V4.07A8.004 8.004 0 0119.93 11H17v2h2.93A8.004 8.004 0 0113 19.93V17h-2v2.93z"/>
        </svg>
      </div>
    </div>
    <div class="message-content">
      <div class="message-header">
        <span class="role-label">{{ message.role === 'user' ? '您' : 'AI 助手' }}</span>
        <span class="time">{{ formatTime(message.timestamp) }}</span>
      </div>
      <div class="message-body">
        <div v-if="message.role === 'assistant'" class="markdown-content" v-html="renderedContent"></div>
        <div v-else class="text-content">{{ message.content }}</div>
      </div>
      <div v-if="message.sources && message.sources.length > 0" class="sources">
        <div class="sources-label">参考来源:</div>
        <div class="sources-tags">
          <span
            v-for="(source, index) in message.sources"
            :key="index"
            class="source-tag"
            @click="toggleSource(index)"
          >
            <span class="source-no">[{{ sourceNo(source, index) }}]</span>
            {{ sourceName(source) }}
          </span>
        </div>
        <div
          v-for="idx in expanded"
          :key="'detail-' + idx"
          class="source-detail"
        >
          <template v-if="typeof message.sources[idx] === 'object'">
            <div class="source-detail-header">
              <span>{{ message.sources[idx].source_file }}</span>
              <span class="source-similarity">相似度 {{ Math.round((message.sources[idx].similarity || 0) * 100) }}%</span>
            </div>
            <div class="source-detail-content">{{ message.sources[idx].content }}</div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js'

const props = defineProps({
  message: {
    type: Object,
    required: true
  }
})

const md = new MarkdownIt({
  highlight(str, lang) {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return hljs.highlight(str, { language: lang }).value
      } catch (__) {}
    }
    return ''
  }
})

const renderedContent = computed(() => {
  if (props.message.role === 'assistant') {
    return md.render(props.message.content)
  }
  return props.message.content
})

function formatTime(timestamp) {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}

// 参考来源展开
const expanded = ref([])

function toggleSource(index) {
  const i = expanded.value.indexOf(index)
  if (i > -1) expanded.value.splice(i, 1)
  else expanded.value.push(index)
}

function sourceNo(source, index) {
  return typeof source === 'object' ? source.index || index + 1 : index + 1
}

function sourceName(source) {
  return typeof source === 'object' ? source.source_file || '未知来源' : source
}
</script>

<style scoped>
.message-item {
  display: flex;
  gap: 12px;
  padding: 16px;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.message-item.user {
  flex-direction: row-reverse;
}

.avatar {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-user {
  background: linear-gradient(135deg, #3b82f6, #1d4ed8);
  color: white;
}

.avatar-ai {
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: white;
}

.avatar svg {
  width: 20px;
  height: 20px;
}

.message-content {
  flex: 1;
  max-width: 80%;
}

.message-item.user .message-content {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.message-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
  font-size: 12px;
  color: #888;
}

.role-label {
  font-weight: 500;
  color: #666;
}

.message-body {
  padding: 12px 16px;
  border-radius: 12px;
  line-height: 1.6;
}

.message-item.user .message-body {
  background: linear-gradient(135deg, #3b82f6, #1d4ed8);
  color: white;
  border-bottom-right-radius: 4px;
}

.message-item.assistant .message-body {
  background: white;
  color: #333;
  border: 1px solid #e5e7eb;
  border-bottom-left-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.text-content {
  white-space: pre-wrap;
  word-break: break-word;
}

.markdown-content {
  white-space: pre-wrap;
  word-break: break-word;
}

.markdown-content :deep(p) {
  margin: 0 0 8px;
}

.markdown-content :deep(p:last-child) {
  margin-bottom: 0;
}

.markdown-content :deep(code) {
  background: #f3f4f6;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 0.9em;
  color: #d6336c;
}

.markdown-content :deep(pre) {
  background: #1e1e2e;
  color: #cdd6f4;
  padding: 12px 16px;
  border-radius: 8px;
  overflow-x: auto;
  margin: 8px 0;
}

.markdown-content :deep(pre code) {
  background: transparent;
  color: inherit;
  padding: 0;
}

.sources {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #f0f0f0;
}

.sources-label {
  font-size: 12px;
  color: #888;
  margin-bottom: 6px;
}

.sources-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.source-tag {
  padding: 4px 10px;
  background: #f0f0ff;
  color: #6366f1;
  border-radius: 12px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.source-tag:hover {
  background: #e0e0ff;
}

.source-no {
  margin-right: 2px;
  opacity: 0.7;
}

.source-detail {
  margin-top: 8px;
  padding: 10px 12px;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 12px;
}

.source-detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
  font-weight: 600;
  color: #374151;
}

.source-similarity {
  font-weight: 400;
  color: #6366f1;
}

.source-detail-content {
  color: #4b5563;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
