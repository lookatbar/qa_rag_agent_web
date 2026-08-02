import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

const STORAGE_KEY = 'rag_settings'

const defaults = {
  temperature: 0.7,
  topK: 5,
  similarity: 0.3,
  maxTokens: 2048,
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? { ...defaults, ...JSON.parse(raw) } : { ...defaults }
  } catch {
    return { ...defaults }
  }
}

export const useSettingsStore = defineStore('settings', () => {
  const init = load()
  const temperature = ref(init.temperature)
  const topK = ref(init.topK)
  const similarity = ref(init.similarity)
  const maxTokens = ref(init.maxTokens)

  function persist() {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        temperature: temperature.value,
        topK: topK.value,
        similarity: similarity.value,
        maxTokens: maxTokens.value,
      })
    )
  }

  // 自动持久化
  watch([temperature, topK, similarity, maxTokens], persist)

  function save() {
    persist()
  }

  function reset() {
    temperature.value = defaults.temperature
    topK.value = defaults.topK
    similarity.value = defaults.similarity
    maxTokens.value = defaults.maxTokens
  }

  return { temperature, topK, similarity, maxTokens, save, reset }
})
