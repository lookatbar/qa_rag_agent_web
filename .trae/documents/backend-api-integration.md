# 后端 API 接入与后端补全方案

## Context（背景）

前端 `rag_web`（Vue 3 + Pinia + Vite 2.9）目前全部使用 mock 数据：`src/stores/chat.js` 内置假会话，`Chat.vue` 用 `simulateAIResponse` 模拟回复，`Documents.vue`/`Knowledge.vue` 写死列表。用户要求依据后端 API 文档（`http://127.0.0.1:8000/docs`）接入真实接口。

经核查后端 `d:\project\ai\agents\rag`，发现：
- **仅 3 个接口已实现**：`POST /api/chat/stream`（SSE）、`POST /api/documents/upload`、`GET /api/system/health`。
- **其余接口体只有 `pass`**（返回 null）：会话 CRUD/消息、文档列表/详情、知识库统计/搜索、聊天非流式、建议接口。
- 已实现代码中存在多个**阻断性 bug**（详见下文），不修复则端到端无法跑通。

用户选择「前端 + 补全后端」，目标是得到端到端可运行系统：补全后端缺失接口、修复阻断 bug、并将前端从 mock 切换到真实 API。

## 关键数据契约

后端模型字段（来自 `app/models/`）：
- **Conversation**：`id`(UUID 字符串)、`title`、`document_ids`(JSON 数组)、`created_at`、`updated_at`、`metadata_`
- **Message**：`id`、`conversation_id`、`content`、`role`('user'/'assistant')、`references`(JSON)、`tokens_used`、`created_at`
- **Document**：`id`、`name`、`file_type`、`file_size`、`status`(pending/processing/completed/failed)、`chunk_count`、`created_at`、`updated_at`
- **Reference**：`{index, source_file, chunk_index, content, similarity}`

⚠️ 类型修正：`ChatRequest.conversation_id` 当前为 `int`，但会话主键是 UUID 字符串 → 改为 `str`（前端发送字符串）。

SSE 流格式（`/api/chat/stream`，已实现）：
- `data:{"type":"chunk","content":"..."}\n\n` 增量内容
- `data:{"type":"done","references":[...],"tokens_used":0,"conversation_id":"..."}\n\n` 完成
- `data:{"type":"error","msg":"..."}\n\n` 错误

统一响应包装：`ApiResponse = {code:int, msg:str, data:dict}`（上传接口已用）。

---

## 一、后端补全与修复（`d:\project\ai\agents\rag`）

### 1.1 修复阻断性 bug

**`app/services/embedding_service.py`**
- `query_chunks`（L47）：`return results` → `return chunks`（当前返回原始 chroma 结果，召回完全失效）。
- 导入修正：`from chromadb.config import Settings as ChromaSettings`，并将 L72 `ChromaSettings(...)` 改为可用（当前 `ChromaSettings` 未定义 → NameError）。
- 补 `import hashlib`（`compute_file_hash` 用到）。
- `delete_chunks_by_document`（L168）：`collection.delete(query=...)` → `collection.delete(where={"document_id": document_id})`，返回值修正。

**`app/services/document_service.py`**
- L45/L51 `timzone` → `timezone`（拼写错误，NameError）。
- 删除 L56-63 死代码块（调用不存在的 `vectorize_model`、不存在的 `document.content`，会在处理成功后崩溃）。

**`app/routers/chat.py`**
- 补 `StreamingResponse` 导入（当前未导入 → `chat_stream` 运行即 NameError）。
- 补 `datetime`/`timezone` 导入。
- `chat()`（L18）：当前引用不存在的 `body.conversation_name` → 重写为完整非流式聊天（见 1.2）。
- `chat_stream()`（L63）：`body.title.startswith("New conversation")` 引用不存在的 `body.title` → 改为基于 `conv.title` 判断（首条用户消息且标题为默认/空时，用消息内容截断设标题）。

**`app/routers/documents.py`**
- `documents_upload`（L28/L33）：`raise ApiResponse(..., message=...)` → `message` 字段不存在（应为 `msg`），且抛出 dict 非 HTTP 异常 → 改用 `HTTPException(status_code=400, detail=...)`。

### 1.2 补全缺失接口

**`app/routers/conversations.py`**（全部由 `pass` 改为实现）
- `GET /api/conversations`：按 `updated_at` desc 返回会话列表，附带 `message_count`。
- `POST /api/conversations`：创建会话（title + document_ids），返回新会话。
- `GET /api/conversations/{id}`：返回单会话详情。
- `PUT /api/conversations/{id}`：更新 title/document_ids（新增 `ConversationUpdateRequest` schema）。
- `DELETE /api/conversations/{id}`：删除会话及其全部 messages。
- `GET /api/conversations/{id}/messages`：返回该会话消息列表（按 created_at asc）。

**`app/routers/documents.py`**
- `GET /api/documents`：返回文档列表。
- `GET /api/documents/{id}`：返回文档详情。
- 新增 `DELETE /api/documents/{id}`：删除文档记录 + 调用 `delete_chunks_by_document` 清理向量（前端删除按钮需要）。

**`app/routers/knowledge.py`**
- `GET /api/knowledge/stats`：返回 `{total_chunks, total_documents, completed, processing, failed, collection_name}`（结合 `get_knowledge_stats()` 与 Document 计数）。
- `POST /api/knowledge/search`：调用 `retrieve_relevant_chunks(body.query, body.top_k)`，返回命中分片列表。

**`app/routers/chat.py`**
- `POST /api/chat`（非流式）：校验会话→存用户消息→召回→`llm_chat()`→存 assistant 消息(含 references)→返回 `ChatResponse`。
- `POST /api/chat/suggestions`：基于最近一轮 Q&A 调 LLM 生成 3 条追问建议，异常时回退静态列表。

### 1.3 Schema 与序列化

- `app/schemas/chat.py`：`ChatRequest.conversation_id: int` → `str`。
- `app/schemas/conversation.py`：新增 `ConversationUpdateRequest(title: Optional[str], document_ids: Optional[List[str]])`。
- 序列化：在 `app/models/{conversations,message,document}.py` 各加 `to_dict()` 方法（datetime→isoformat、`metadata_`→`metadata`），供路由返回 JSON。

---

## 二、前端接入（`d:\project\ai\agents\rag_web`）

### 2.1 API 服务层（新建）
- `src/api/request.js`：fetch 封装，`API_BASE` 默认 `http://127.0.0.1:8000`（可用 `VITE_API_BASE` 覆盖）；统一 JSON 解析、错误处理、null→空数组容错。
- `src/api/index.js`：按模块导出全部接口函数：
  - `getConversations / createConversation / getConversation / updateConversation / deleteConversation / getMessages`
  - `getDocuments / uploadDocument(file) / getDocument / deleteDocument`
  - `getKnowledgeStats / knowledgeSearch`
  - `chatStream(body, callbacks)`（fetch + ReadableStream 解析 SSE，回调 `onChunk/onDone/onError`）、`chat()`、`chatSuggestions()`
  - `healthCheck()`

> 跨域：后端 CORS 已 `allow_origins=["*"]`，前端不带凭证直连 8000 即可，SSE 也用 fetch 流式读取（`EventSource` 不支持 POST）。无需 Vite 代理。

### 2.2 Store 改造
- `src/stores/chat.js`（重写）：state 改为 `conversations`、`currentConversationId`(string|null)、`messagesMap`(按会话缓存)、`loading`、`streamingContent`。actions：
  - `fetchConversations()` → `getConversations()`，null 容错为 `[]`
  - `createConversation()` → 调 `createConversation({title:'新对话'})`，取真实 UUID id
  - `selectConversation(id)` → 切换并 `fetchMessages(id)`
  - `fetchMessages(id)` → `getMessages(id)`
  - `deleteConversation(id)` → 调删除接口
  - `sendMessage(text)` → 先本地追加 user 消息，调 `chatStream` 增量更新 assistant 消息；`done` 时写入 references；首条消息后刷新会话标题/列表
  - `updateConversationTitle(id, title)` → `updateConversation`
- 新增 `src/stores/settings.js`：`temperature`、`topK`、`similarity` 等，持久化到 localStorage，供聊天请求与设置页使用。

### 2.3 视图接入
- `Sidebar.vue`：onMounted 调 `fetchConversations`；新建/删除走 store 真实接口；`conv.updatedAt` 用后端时间。
- `Chat.vue`：移除 `simulateAIResponse`，`handleSend` 调 `chatStore.sendMessage`；流式渲染 `streamingContent`；加载会话时拉取历史消息；`done` 后展示 references（适配 `ReferenceOut` 结构）。
- `MessageItem.vue`：sources 适配 `ReferenceOut`（显示 `source_file`，点击可展开 `content`）；保留 markdown 渲染。
- `Documents.vue`：onMounted 调 `getDocuments`；统计卡用真实数据（文档总数/已用空间/处理中）；上传按钮触发文件选择 → `uploadDocument(file)`；删除按钮调 `deleteDocument`；状态中文映射（pending/processing/completed/failed）。
- `Knowledge.vue`：onMounted 调 `getKnowledgeStats` 渲染统计卡；新增「检索测试」面板（输入 query → `knowledgeSearch` → 展示命中分片与相似度）。移除写死的知识库卡片。
- `Settings.vue`：绑定 `settings` store；保存按钮写 localStorage；temperature/topK 供聊天使用；可加「测试连接」调用 `healthCheck()`。
- `ChatInput.vue`：基本不变（仅 loading 由 store 传入）。

---

## 三、验证

1. **后端启动**：在 `d:\project\ai\agents\rag` 运行（用户当前实例端口为 8000）。前提：`.env` 配置 `llm_model/llm_base_url/llm_api_key`，embedding 模型 `BAAI/bge-small-zh-v1.5` 可下载；否则聊天/检索会优雅报错。
2. **接口自测**（PowerShell `Invoke-RestMethod`）：
   - `POST /api/conversations`（title）→ 返回含 `id` 的会话
   - `GET /api/conversations` → 列表非 null
   - `GET /api/knowledge/stats` → 含 total_chunks
   - `POST /api/documents/upload`（小 txt/md）→ `{code:0,data:{document_id,status}}`
   - `POST /api/chat/stream` → SSE 输出 chunk/done（需 LLM 与已索引文档）
3. **前端启动**：`npm run dev`，浏览器访问 dev server：
   - 侧栏会话列表来自后端；新建/删除生效
   - 上传文档后出现在文档列表，状态从 pending→completed
   - 提问后流式显示回复与来源标签
   - 知识库页统计与检索测试可用

## 四、风险与备注
- 后端 LLM/embedding 未配置时，聊天与文档向量化无法真正完成（代码会正确报错/降级），属环境配置项，非代码问题。
- `ChatRequest.conversation_id` 改为 `str` 会改变 OpenAPI 文档类型，前端按字符串处理。
- 不改动 `vite.config.js`（直连后端，免代理，规避 SSE 缓冲）。
