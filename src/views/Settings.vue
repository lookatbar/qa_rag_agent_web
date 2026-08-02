<template>
  <div class="page">
    <div class="page-header">
      <h1>设置</h1>
    </div>
    <div class="page-content">
      <div class="settings-section">
        <h2>通用设置</h2>
        <div class="setting-item">
          <div class="setting-info">
            <div class="setting-title">语言</div>
            <div class="setting-desc">设置界面显示语言</div>
          </div>
          <select class="setting-select">
            <option>简体中文</option>
            <option>English</option>
            <option>日本語</option>
          </select>
        </div>
        <div class="setting-item">
          <div class="setting-info">
            <div class="setting-title">深色模式</div>
            <div class="setting-desc">开启深色模式以保护视力</div>
          </div>
          <label class="switch">
            <input type="checkbox" v-model="darkMode">
            <span class="slider"></span>
          </label>
        </div>
        <div class="setting-item">
          <div class="setting-info">
            <div class="setting-title">消息通知</div>
            <div class="setting-desc">接收新消息提醒</div>
          </div>
          <label class="switch">
            <input type="checkbox" v-model="notifications">
            <span class="slider"></span>
          </label>
        </div>
      </div>

      <div class="settings-section">
        <h2>AI 设置</h2>
        <div class="setting-item">
          <div class="setting-info">
            <div class="setting-title">温度</div>
            <div class="setting-desc">控制输出的随机性 (0-2)</div>
          </div>
          <div class="slider-control">
            <input type="range" min="0" max="2" step="0.1" v-model.number="settings.temperature" class="range-slider">
            <span class="range-value">{{ settings.temperature.toFixed(1) }}</span>
          </div>
        </div>
        <div class="setting-item">
          <div class="setting-info">
            <div class="setting-title">最大Token数</div>
            <div class="setting-desc">单次回复的最大Token数量</div>
          </div>
          <input type="number" v-model.number="settings.maxTokens" class="setting-input" min="100" max="4096" step="100">
        </div>
      </div>

      <div class="settings-section">
        <h2>知识库设置</h2>
        <div class="setting-item">
          <div class="setting-info">
            <div class="setting-title">相似度阈值</div>
            <div class="setting-desc">文档检索的最低相似度要求</div>
          </div>
          <div class="slider-control">
            <input type="range" min="0" max="1" step="0.05" v-model.number="settings.similarity" class="range-slider">
            <span class="range-value">{{ settings.similarity.toFixed(2) }}</span>
          </div>
        </div>
        <div class="setting-item">
          <div class="setting-info">
            <div class="setting-title">返回数量</div>
            <div class="setting-desc">每次检索返回的文档分片数量 (Top K)</div>
          </div>
          <input type="number" v-model.number="settings.topK" class="setting-input" min="1" max="20">
        </div>
      </div>

      <div class="settings-section">
        <h2>系统状态</h2>
        <div class="setting-item">
          <div class="setting-info">
            <div class="setting-title">后端连接</div>
            <div class="setting-desc">测试与 RAG 后端服务的连接</div>
          </div>
          <div class="conn-area">
            <button class="btn-secondary" @click="testConnection">测试连接</button>
            <span v-if="connStatus === 'ok'" class="conn-ok">✓ {{ connMsg }}</span>
            <span v-else-if="connStatus === 'fail'" class="conn-fail">✗ {{ connMsg }}</span>
          </div>
        </div>
      </div>

      <div class="settings-actions">
        <button class="btn-secondary" @click="reset">重置</button>
        <button class="btn-primary" @click="save">保存设置</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useSettingsStore } from '../stores/settings'
import { healthCheck } from '../api'

const settings = useSettingsStore()

const darkMode = ref(false)
const notifications = ref(true)
const connStatus = ref('')
const connMsg = ref('')

async function testConnection() {
  connStatus.value = ''
  try {
    const r = await healthCheck()
    connStatus.value = 'ok'
    connMsg.value = r && r.status === 'ok' ? '连接正常' : JSON.stringify(r)
  } catch (e) {
    connStatus.value = 'fail'
    connMsg.value = e.message
  }
}

function save() {
  settings.save()
  alert('设置已保存')
}

function reset() {
  settings.reset()
}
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
  padding: 20px 24px;
  background: white;
  border-bottom: 1px solid #e5e7eb;
}

.page-header h1 {
  margin: 0;
  font-size: 20px;
  color: #1f2937;
}

.page-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}

.settings-section {
  background: white;
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.settings-section h2 {
  margin: 0 0 20px;
  font-size: 16px;
  color: #1f2937;
  padding-bottom: 12px;
  border-bottom: 1px solid #f3f4f6;
}

.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 0;
  border-bottom: 1px solid #f9fafb;
}

.setting-item:last-child {
  border-bottom: none;
}

.setting-info {
  flex: 1;
}

.setting-title {
  font-size: 14px;
  font-weight: 500;
  color: #1f2937;
}

.setting-desc {
  font-size: 13px;
  color: #6b7280;
  margin-top: 2px;
}

.setting-select,
.setting-input {
  padding: 8px 16px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 14px;
  outline: none;
  background: white;
  color: #1f2937;
}

.setting-select:focus,
.setting-input:focus {
  border-color: #6366f1;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
}

.setting-input {
  width: 100px;
  text-align: center;
}

.switch {
  position: relative;
  display: inline-block;
  width: 50px;
  height: 28px;
}

.switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #e5e7eb;
  transition: 0.3s;
  border-radius: 28px;
}

.slider:before {
  position: absolute;
  content: "";
  height: 22px;
  width: 22px;
  left: 3px;
  bottom: 3px;
  background-color: white;
  transition: 0.3s;
  border-radius: 50%;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
}

input:checked + .slider {
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
}

input:checked + .slider:before {
  transform: translateX(22px);
}

.slider-control {
  display: flex;
  align-items: center;
  gap: 16px;
}

.range-slider {
  width: 150px;
  height: 6px;
  -webkit-appearance: none;
  appearance: none;
  background: #e5e7eb;
  border-radius: 3px;
  outline: none;
}

.range-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 18px;
  height: 18px;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  border-radius: 50%;
  cursor: pointer;
  transition: transform 0.2s;
}

.range-slider::-webkit-slider-thumb:hover {
  transform: scale(1.2);
}

.range-value {
  min-width: 40px;
  text-align: center;
  font-size: 14px;
  font-weight: 600;
  color: #6366f1;
}

.conn-area {
  display: flex;
  align-items: center;
  gap: 12px;
}

.conn-ok {
  font-size: 13px;
  color: #059669;
  font-weight: 500;
}

.conn-fail {
  font-size: 13px;
  color: #dc2626;
  font-weight: 500;
}

.settings-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 16px;
}

.btn-secondary {
  padding: 10px 24px;
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  color: #374151;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.btn-secondary:hover {
  background: #f9fafb;
  border-color: #d1d5db;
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

.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(99, 102, 241, 0.4);
}
</style>
