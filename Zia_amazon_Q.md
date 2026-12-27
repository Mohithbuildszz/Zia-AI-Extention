On April 30, 2027, AWS will discontinue support for Amazon Q Developer IDE plugins. For capabilities similar to Amazon Q Developer IDE plugins, [explore Kiro](https://kiro.dev) to access the latest models and features, including agentic coding, chat and MCP support.

[Learn more](https://aws.amazon.com/blogs/devops/amazon-q-developer-end-of-support-announcement/)

---

Switched model to qwen3-coder-next

---

explain the full project codebase?? do explain all thingss

---

I'll analyze the full codebase for you. Let me start by exploring the project structure and reading the key files.



---

Now let me read all the key source files to understand the complete codebase:



---

Now let me read the tool files to complete the picture:



---

Now let me read the remaining service files:



---


Now I have a complete understanding of the codebase. Let me provide a comprehensive explanation.

---

# 📚 **Zia AI - Complete Codebase Explanation**

## **1. Overview**

**Zia AI** is a VS Code extension that brings intelligent coding assistance using:
- **Local LLMs** via Ollama (no cloud APIs)
- **RAG (Retrieval-Augmented Generation)** for workspace-aware responses
- **Semantic search** using vector embeddings
- **Tool execution** for file operations and terminal commands

---

## **2. Core Architecture**

```
┌─────────────────────────────────────────────────────────────┐
│                     VS Code Extension                        │
│  ┌───────────────────────────────────────────────────────┐  │
│  │              ChatViewProvider.js                      │  │
│  │  - Webview UI (sidebar chat)                          │  │
│  │  - Message handling & state management                │  │
│  └───────────────────────────────────────────────────────┘  │
│                            │                                  │
│                            ▼                                  │
│  ┌───────────────────────────────────────────────────────┐  │
│  │              AgentService.js                          │  │
│  │  - Orchestrates LLM calls & tool execution            │  │
│  │  - Manages tool calling loop                          │  │
│  └───────────────────────────────────────────────────────┘  │
│                            │                                  │
│  ┌───────────────────────────────────────────────────────┐  │
│  │              RagService.js (RAG Pipeline)             │  │
│  │  - Indexes workspace files                            │  │
│  │  - Retrieves relevant context                         │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

---

## **3. Service Layer**

### **3.1 OllamaService** ([ollamaService.js](file:///home/mohith_118/Zia-main/services/ollamaService.js))
**Purpose**: Communicates with local Ollama LLM

**Key Methods**:
- `chat(messages)` - Synchronous chat with LLM
- `streamChat(messages, onChunk)` - Streaming responses
- `checkModel()` - Verify model exists locally

**Configuration**:
- `baseUrl`: Ollama server (default: `http://127.0.0.1:11434`)
- `model`: LLM model name (default: `qwen3.5:latest`)
- `temperature`: Sampling temperature (default: `0.2`)

---

### **3.2 EmbeddingService** ([EmbeddingService.js](file:///home/mohith_118/Zia-main/services/EmbeddingService.js))
**Purpose**: Generates vector embeddings for text

**Key Features**:
- Uses Ollama's `embed()` endpoint
- Model: `nomic-embed-text`
- Validates embedding dimensions
- Ensures consistency across document/query embeddings

---

### **3.3 VectorStore** ([VectorStore.js](file:///home/mohith_118/Zia-main/services/VectorStore.js))
**Purpose**: Manages LanceDB vector database

**Key Features**:
- **Indexing**: Recursively processes workspace files
- **Chunking**: Splits files into 1200-char chunks with 200-char overlap
- **Storage**: Stores embeddings in `.lancedb/` directory
- **Search**: Cosine similarity search for relevant chunks

**Ignored**:
- Directories: `node_modules`, `.git`, `.vscode`, etc.
- Files: `package-lock.json`, `.DS_Store`
- Extensions: Binary files, large files (>1MB)

---

### **3.4 RagService** ([ragService.js](file:///home/mohith_118/Zia-main/RaG/ragService.js))
**Purpose**: RAG pipeline orchestrator

**Workflow**:
1. Initialize VectorStore
2. Index workspace files
3. On query: Generate embedding → Search → Build context → Send to LLM

**Context Limit**: Max 12,000 characters to avoid token overflow

---

### **3.5 ChatHistoryService** ([chatHistoryService.js](file:///home/mohith_118/Zia-main/services/chatHistoryService.js))
**Purpose**: Manages chat conversations

**Features**:
- Save/load chats to disk (`.json.gz` compressed)
- Create new chat, delete chat, fork message
- Search chats by title
- Export chat to JSON

---

### **3.6 TerminalService** ([TerminalService.js](file:///home/mohith_118/Zia-main/services/TerminalService.js))
**Purpose**: Executes terminal commands

**Features**:
- Spawns child processes
- Captures stdout/stderr
- Timeout handling (default: 50s)
- Shows command in VS Code terminal

---

## **4. Tool Layer**

### **4.1 readFiles** ([readFiles.js](file:///home/mohith_118/Zia-main/tools/readFiles.js))
Reads multiple files from workspace
- Returns content (truncated to 6000 chars)
- Handles file not found errors

### **4.2 fileTree** ([fileTree.js](file:///home/mohith_118/Zia-main/tools/fileTree.js))
Generates workspace directory tree
- Ignores: `node_modules`, `.git`, etc.
- Depth limit: 4 levels

### **4.3 semanticSearch** ([semanticSearch.js](file:///home/mohith_118/Zia-main/tools/semanticSearch.js))
Keyword-based search (NOT vector-based)
- Extracts keywords from query
- Scores files by keyword matches
- Returns top 5 results with snippets

### **4.4 writeFile** ([writeFile.js](file:///home/mohith_118/Zia-main/tools/writeFile.js))
Creates/updates workspace files
- Auto-creates parent directories
- Returns success/failure status

### **4.5 runCommand** ([runCommand.js](file:///home/mohith_118/Zia-main/tools/runCommand.js))
Executes terminal commands via TerminalService

### **4.6 searchAndReplace** ([searchAndReplace.js](file:///home/mohith_118/Zia-main/tools/searchAndReplace.js))
AST-aware search & replace
- Uses **Tree-sitter** for JavaScript/TypeScript
- Fuzzy matching with Levenshtein distance
- Sliding window for partial matches
- HTML files use regex fallback

---

## **5. Agent Layer**

### **AgentService** ([agentService.js](file:///home/mohith_118/Zia-main/services/agentService.js))
**Purpose**: Orchestrates LLM + Tools

**Tools Available**:
1. `read_files` - Read source files
2. `file_tree` - View project structure
3. `semantic_search` - Search codebase
4. `run_command` - Execute terminal commands
5. `write_file` - Create/update files
6. `search_replace` - Find & replace text

**Chat Loop**:
```
1. Build RAG context from query
2. Send to LLM with tools
3. If tool calls → Execute tools → Send results back
4. Repeat until no more tool calls (max 5 iterations)
5. Return final response
```

**System Prompt Rules**:
- Use tools before answering
- Use `write_file` for file creation
- Use `search_replace` for refactoring
- Never provide shell commands directly

---

## **6. UI Layer**

### **ChatViewProvider** ([ChatViewProvider.js](file:///home/mohith_118/Zia-main/providers/ChatViewProvider.js))
**Purpose**: VS Code webview sidebar

**Features**:
- Chat history management
- Message streaming
- Copy/Fork messages
- Export chat
- File mention autocomplete (`@filename`)
- Search chats

**UI Components**:
- Chat header (menu, export buttons)
- Message container (user/assistant messages)
- Input panel with textarea
- Chat history sidebar

---

## **7. Extension Entry Point**

### **extension.js** ([extension.js](file:///home/mohith_118/Zia-main/extension.js))
**Activation**:
- Registers webview provider for `zia-ai.chatView`
- Registers `zia-ai.focusChat` command

**Configuration** (in [package.json](file:///home/mohith_118/Zia-main/package.json)):
```json
{
  "zia-ai.ollamaBaseUrl": "http://127.0.0.1:11434",
  "zia-ai.model": "qwen3.5:latest",
  "zia-ai.temperature": 0.2,
  "zia-ai.maxHistoryMessages": 12
}
```

---

## **8. RAG Pipeline Flow**

```
User Question
    ↓
[EmbeddingService] Generate query embedding
    ↓
[VectorStore] Search LanceDB for similar chunks
    ↓
[RagService] Build context from top 5 results
    ↓
[AgentService] Inject context into system prompt
    ↓
[OllamaService] Stream LLM response
    ↓
[ChatViewProvider] Display in VS Code sidebar
```

---

## **9. Key Technologies**

| Component | Technology |
|-----------|-----------|
| LLM | Ollama (qwen3.5) |
| Embeddings | Nomic Embed |
| Vector DB | LanceDB |
| Parser | Tree-sitter |
| Markdown | Marked.js |
| UI | VS Code Webview API |

---

## **10. Data Flow Example**

**User asks**: "Explain VectorStore.js"

1. **ChatViewProvider** receives prompt
2. **AgentService**:
   - Builds RAG context for "VectorStore.js"
   - Sends to Ollama with tools
3. **Ollama** responds with tool call: `read_files(["services/VectorStore.js"])`
4. **AgentService** executes tool → Returns file content
5. **Ollama** generates explanation using file content
6. **Streaming response** displayed in UI

---

## **11. File Structure**

```
Zia/
├── providers/
│   └── ChatViewProvider.js    # Webview UI
├── services/
│   ├── agentService.js        # Tool orchestrator
│   ├── EmbeddingService.js    # Vector embeddings
│   ├── VectorStore.js         # LanceDB management
│   ├── ollamaService.js       # LLM communication
│   ├── chatHistoryService.js  # Chat persistence
│   ├── TerminalService.js     # Command execution
│   └── fileService.js         # File reading utility
├── RaG/
│   └── ragService.js          # RAG pipeline
├── tools/
│   ├── readFiles.js
│   ├── fileTree.js
│   ├── semanticSearch.js
│   ├── writeFile.js
│   ├── runCommand.js
│   └── searchAndReplace.js
└── extension.js               # Entry point
```

---

## **12. Key Design Patterns**

- **Service Layer**: Separates concerns (LLM, embeddings, storage)
- **Tool Pattern**: LLM calls tools → Results fed back to LLM
- **RAG Pattern**: Index workspace → Retrieve context → Augment prompt
- **Streaming**: Real-time token delivery to UI
- **Persistence**: Compressed chat history on disk

---

This is a **complete local AI coding assistant** that understands your codebase, performs semantic search, and executes tools—all without sending data to the cloud. 🚀

---

do explain more on file structure

---


# 📁 **Detailed File Structure Explanation**

## **Root Directory Structure**

```
Zia-main/
├── .devcontainer/              # Docker development environment
├── .lancedb/                   # Vector database storage
├── .vscode-test/               # VS Code test runner binaries
├── @lancedb/                   # LanceDB Node.js bindings
├── chatHistory/                # Saved chat conversations
├── grammars/                   # Tree-sitter language grammars
├── media/                      # Extension assets (icons, images)
├── providers/                  # VS Code webview providers
├── RaG/                        # Retrieval-Augmented Generation logic
├── services/                   # Core business logic services
├── test/                       # Unit and integration tests
├── tools/                      # Tool implementations for LLM
├── extension.js                # Extension entry point
├── package.json                # Extension metadata & dependencies
└── README.md                   # Project documentation
```

---

## **1. `.devcontainer/` - Development Container**

Contains Docker configuration for consistent development environment.

### **Files**:
- **[devcontainer.json](file:///home/mohith_118/Zia-main/.devcontainer/devcontainer.json)** - Dev container settings
  - Specifies base image
  - Installs dependencies
  - Configures VS Code extensions
  
- **[Dockerfile](file:///home/mohith_118/Zia-main/.devcontainer/Dockerfile)** - Docker image definition
  - Sets up Node.js environment
  - Installs Ollama and dependencies

**Purpose**: Ensures all developers have identical environments.

---

## **2. `.lancedb/` - Vector Database**

Stores all workspace embeddings in LanceDB format.

### **Structure**:
```
.lancedb/
├── __manifest/
│   ├── _transactions/          # Transaction logs
│   └── _versions/              # Version history
```

**Purpose**: Persistent storage for vector embeddings. Survives extension restarts.

---

## **3. `.vscode-test/` - Test Runner**

Contains VS Code test runner binaries for automated testing.

**Purpose**: Runs extension tests without manual intervention.

---

## **4. `@lancedb/` - LanceDB Bindings**

Contains pre-built LanceDB Node.js bindings for different platforms.

### **Structure**:
```
@lancedb/
├── lancedb/                    # Linux/macOS bindings
└── lancedb-win32-x64-msvc/    # Windows bindings
```

**Purpose**: Provides native Node.js interface to LanceDB.

---

## **5. `chatHistory/` - Chat Persistence**

Stores all chat conversations as compressed JSON files.

### **Naming**: `[timestamp].json.gz`

**Example**:
```
1783057532579.json.gz
1783071534107.json.gz
```

**Compression**: Uses gzip to save space.

**Purpose**: Preserves chat history across VS Code sessions.

---

## **6. `grammars/` - Tree-sitter Grammars**

Contains compiled Tree-sitter language grammars.

### **Files**:
- **[tree-sitter-javascript.wasm](file:///home/mohith_118/Zia-main/grammars/tree-sitter-javascript.wasm)** - JavaScript grammar

**Purpose**: Enables AST-based code analysis for search & replace.

---

## **7. `media/` - Extension Assets**

Contains visual assets for the extension.

### **Files**:
- **[zia-icon.png](file:///home/mohith_118/Zia-main/media/zia-icon.png)** - Extension icon (sidebar)
- **[download.svg](file:///home/mohith_118/Zia-main/media/download.svg)** - Download icon

**Purpose**: Visual branding in VS Code UI.

---

## **8. `providers/` - Webview Providers**

Contains VS Code webview implementations.

### **Files**:
- **[ChatViewProvider.js](file:///home/mohith_118/Zia-main/providers/ChatViewProvider.js)** - Main chat interface

**Purpose**: Bridges VS Code API with webview UI.

---

## **9. `RaG/` - Retrieval-Augmented Generation**

Contains RAG-specific logic.

### **Files**:
- **[ragService.js](file:///home/mohith_118/Zia-main/RaG/ragService.js)** - RAG pipeline orchestrator

**Purpose**: Manages workspace indexing and context retrieval.

---

## **10. `services/` - Core Services**

Contains all business logic services.

### **Files**:

| File | Purpose | Key Responsibilities |
|------|---------|---------------------|
| **[agentService.js](file:///home/mohith_118/Zia-main/services/agentService.js)** | Tool orchestrator | Manages LLM calls, tool execution loop |
| **[EmbeddingService.js](file:///home/mohith_118/Zia-main/services/EmbeddingService.js)** | Vector embeddings | Generates embeddings via Ollama |
| **[VectorStore.js](file:///home/mohith_118/Zia-main/services/VectorStore.js)** | Vector database | Manages LanceDB, indexing, search |
| **[ollamaService.js](file:///home/mohith_118/Zia-main/services/ollamaService.js)** | LLM communication | Chat, streaming, model management |
| **[chatHistoryService.js](file:///home/mohith_118/Zia-main/services/chatHistoryService.js)** | Chat persistence | Save/load chats, history management |
| **[TerminalService.js](file:///home/mohith_118/Zia-main/services/TerminalService.js)** | Terminal execution | Spawns processes, captures output |
| **[fileService.js](file:///home/mohith_118/Zia-main/services/fileService.js)** | File utilities | Reads workspace files |
| **[test-embedding.js](file:///home/mohith_118/Zia-main/services/test-embedding.js)** | Testing | Validates embedding generation |

**Purpose**: Core functionality separated into modular services.

---

## **11. `test/` - Test Files**

Contains test suites.

### **Files**:
- **[extension.test.js](file:///home/mohith_118/Zia-main/test/extension.test.js)** - Extension tests
- **[test.js](file:///home/mohith_118/Zia-main/test/test.js)** - Utility tests

**Purpose**: Ensures code quality and prevents regressions.

---

## **12. `tools/` - Tool Implementations**

Contains tools that the LLM can execute.

### **Files**:

| File | Tool Name | Purpose |
|------|-----------|---------|
| **[readFiles.js](file:///home/mohith_118/Zia-main/tools/readFiles.js)** | `read_files` | Read workspace files |
| **[fileTree.js](file:///home/mohith_118/Zia-main/tools/fileTree.js)** | `file_tree` | Get project structure |
| **[semanticSearch.js](file:///home/mohith_118/Zia-main/tools/semanticSearch.js)** | `semantic_search` | Search codebase |
| **[writeFile.js](file:///home/mohith_118/Zia-main/tools/writeFile.js)** | `write_file` | Create/update files |
| **[runCommand.js](file:///home/mohith_118/Zia-main/tools/runCommand.js)** | `run_command` | Execute terminal commands |
| **[searchAndReplace.js](file:///home/mohith_118/Zia-main/tools/searchAndReplace.js)** | `search_replace` | AST-aware find & replace |

**Purpose**: Extend LLM capabilities beyond chat.

---

## **13. Root Configuration Files**

### **[extension.js](file:///home/mohith_118/Zia-main/extension.js)** - Entry Point
```javascript
// Registers webview provider
// Registers commands
// Handles activation/deactivation
```

### **[package.json](file:///home/mohith_118/Zia-main/package.json)** - Extension Metadata
```json
{
  "name": "zia-ai",
  "version": "1.0.0",
  "main": "./extension.js",
  "contributes": {
    "views": {...},
    "commands": {...},
    "configuration": {...}
  },
  "dependencies": {...},
  "devDependencies": {...}
}
```

**Purpose**: Defines extension metadata, dependencies, and VS Code integration points.

---

## **14. Configuration Files**

| File | Purpose |
|------|---------|
| **[.gitignore](file:///home/mohith_118/Zia-main/.gitignore)** | Ignores generated files |
| **[.vscodeignore](file:///home/mohith_118/Zia-main/.vscodeignore)** | Excludes files from VSIX package |
| **[eslint.config.mjs](file:///home/mohith_118/Zia-main/eslint.config.mjs)** | Code linting rules |
| **[jsconfig.json](file:///home/mohith_118/Zia-main/jsconfig.json)** | JavaScript project config |
| **[vsc-extension-quickstart.md](file:///home/mohith_118/Zia-main/vsc-extension-quickstart.md)** | Quick start guide |

---

## **15. Build/Package Files**

| File | Purpose |
|------|---------|
| **[zia-ai-1.0.0.vsix](file:///home/mohith_118/Zia-main/zia-ai-1.0.0.vsix)** | Built extension package |
| **[.dockerignore](file:///home/mohith_118/Zia-main/.dockerignore)** | Excludes files from Docker build |

---

## **16. Documentation Files**

| File | Purpose |
|------|---------|
| **[README.md](file:///home/mohith_118/Zia-main/README.md)** | Main documentation |
| **[CHANGELOG.md](file:///home/mohith_118/Zia-main/CHANGELOG.md)** | Version history |
| **[LICENCE](file:///home/mohith_118/Zia-main/LICENCE)** | MIT License |

---

## **Directory Relationship Diagram**

```
Zia-main/
│
├── 📦 package.json (Extension manifest)
│
├── 🚀 extension.js (Entry point)
│   └── Registers → providers/ChatViewProvider.js
│
├── 🧠 services/ (Core logic)
│   ├── agentService.js (Orchestrates everything)
│   ├── ollamaService.js (LLM communication)
│   ├── EmbeddingService.js (Vector embeddings)
│   ├── VectorStore.js (LanceDB management)
│   ├── ragService.js (RAG pipeline)
│   └── chatHistoryService.js (Chat persistence)
│
├── 🛠 tools/ (LLM capabilities)
│   ├── readFiles.js
│   ├── fileTree.js
│   ├── semanticSearch.js
│   ├── writeFile.js
│   ├── runCommand.js
│   └── searchAndReplace.js
│
├── 📊 RaG/ (Retrieval-Augmented Generation)
│   └── ragService.js (Indexes workspace + retrieves context)
│
├── 🖥 providers/ (UI layer)
│   └── ChatViewProvider.js (Webview sidebar)
│
├── 💾 chatHistory/ (Persistent chats)
│
├── 🗃 .lancedb/ (Vector database)
│
└── 🧪 test/ (Tests)
```

---

## **Key Design Principles**

1. **Separation of Concerns**: Each service has a single responsibility
2. **Modularity**: Tools can be added/removed independently
3. **Persistence**: Chat history and vector database survive restarts
4. **Local-First**: No cloud dependencies
5. **Streaming**: Real-time responses for better UX

This structure enables Zia AI to be a **complete, maintainable, and extensible** AI coding assistant.