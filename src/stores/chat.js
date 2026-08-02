import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  getConversations as getConversationsApi,
  createConversation as createConversationApi,
  updateConversation as updateConversationApi,
  deleteConversation as deleteConversationApi,
  getMessages as getMessagesApi,
  chatStream,
} from '../api'
import { useSettingsStore } from './settings'

// 后端消息 -> 前端消息结构
function normalizeMessage(m) {
  return {
    id: m.id,
    role: m.role,
    content: m.content,
    sources: m.references || [],
    timestamp: m.created_at ? new Date(m.created_at).getTime() : Date.now(),
    tokensUsed: m.tokens_used || 0,
  }
}

// 后端会话 -> 前端会话结构（保留原始字段并补充驼峰别名）
function normalizeConversation(c) {
  return {
    ...c,
    updatedAt: c.updated_at ? c.updated_at.slice(0, 10) : '',
    createdAt: c.created_at ? c.created_at.slice(0, 10) : '',
    messageCount: c.message_count || 0,
  }
}

export const useChatStore = defineStore('chat', () => {
  const conversations = ref([])
  const currentConversationId = ref(null)
  const messagesMap = ref({})
  const loading = ref(false)
  const streaming = ref(false)

  const currentConversation = computed(
    () =>
      conversations.value.find((c) => c.id === currentConversationId.value) || null
  )

  const currentMessages = computed(
    () => messagesMap.value[currentConversationId.value] || []
  )

  function appendMessage(convId, msg) {
    if (!messagesMap.value[convId]) messagesMap.value[convId] = []
    messagesMap.value[convId].push(msg)
    // 返回响应式引用，便于流式更新
    const list = messagesMap.value[convId]
    return list[list.length - 1]
  }

  async function fetchConversations() {
    try {
      const list = await getConversationsApi()
      conversations.value = list.map(normalizeConversation)
      // 若当前会话已被删除，回退到第一个
      if (
        currentConversationId.value &&
        !conversations.value.find((c) => c.id === currentConversationId.value)
      ) {
        currentConversationId.value = conversations.value[0]?.id || null
      }
      // 首次加载且未选中时，自动选中第一个会话
      if (!currentConversationId.value && conversations.value.length) {
        currentConversationId.value = conversations.value[0].id
        await fetchMessages(currentConversationId.value)
      }
    } catch (e) {
      conversations.value = []
    }
  }

  async function createConversation(title = '新对话') {
    const conv = await createConversationApi({ title })
    const normalized = normalizeConversation(conv)
    conversations.value.unshift(normalized)
    currentConversationId.value = conv.id
    messagesMap.value[conv.id] = []
    return conv.id
  }

  async function selectConversation(id) {
    currentConversationId.value = id
    if (id && !messagesMap.value[id]) {
      await fetchMessages(id)
    }
  }

  async function fetchMessages(id) {
    try {
      const msgs = await getMessagesApi(id)
      messagesMap.value[id] = msgs.map(normalizeMessage)
    } catch (e) {
      messagesMap.value[id] = []
    }
  }

  async function deleteConversation(id) {
    try {
      await deleteConversationApi(id)
    } catch (e) {
      /* 即使后端失败也从前端移除 */
    }
    conversations.value = conversations.value.filter((c) => c.id !== id)
    delete messagesMap.value[id]
    if (currentConversationId.value === id) {
      currentConversationId.value = conversations.value[0]?.id || null
      if (currentConversationId.value) {
        await fetchMessages(currentConversationId.value)
      }
    }
  }

  async function updateConversationTitle(id, title) {
    try {
      await updateConversationApi(id, { title })
    } catch (e) {
      /* ignore */
    }
    const conv = conversations.value.find((c) => c.id === id)
    if (conv) conv.title = title
  }

  async function sendMessage(text) {
    const content = (text || '').trim()
    if (!content || loading.value) return

    // 没有当前会话时自动创建一个
    let convId = currentConversationId.value
    if (!convId) {
      convId = await createConversation()
    }

    // 用户消息
    appendMessage(convId, {
      role: 'user',
      content,
      timestamp: Date.now(),
      sources: [],
    })

    // 占位 assistant 消息（流式填充）
    const assistantMsg = appendMessage(convId, {
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
      sources: [],
      streaming: true,
    })

    loading.value = true
    streaming.value = true

    const settings = useSettingsStore()
    await chatStream(
      {
        conversation_id: convId,
        message: content,
        temperature: settings.temperature,
      },
      {
        onChunk(chunk) {
          assistantMsg.content += chunk
        },
        onDone(evt) {
          assistantMsg.streaming = false
          assistantMsg.sources = evt.references || []
          assistantMsg.tokensUsed = evt.tokens_used || 0
        },
        onError(msg) {
          assistantMsg.streaming = false
          if (!assistantMsg.content) {
            assistantMsg.content = `⚠️ 回复失败：${msg}`
          }
          assistantMsg.error = msg
        },
      }
    )

    loading.value = false
    streaming.value = false

    // 首条消息后后端可能更新了标题，刷新会话列表
    await fetchConversations()
  }

  return {
    conversations,
    currentConversationId,
    currentConversation,
    currentMessages,
    messagesMap,
    loading,
    streaming,
    fetchConversations,
    createConversation,
    selectConversation,
    fetchMessages,
    deleteConversation,
    updateConversationTitle,
    sendMessage,
  }
})
