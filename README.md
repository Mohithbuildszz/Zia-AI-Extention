
<div align="center">

# Zia AI

### Local AI Coding Agent for Visual Studio Code

**Your local AI coding assistant that understands your codebase, searches project files, and helps you make code changes with human approval.**

[![VS Code Extension](https://img.shields.io/badge/VS_Code-Extension-007ACC?style=for-the-badge&logo=visualstudiocode&logoColor=white)](https://code.visualstudio.com/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Ollama](https://img.shields.io/badge/LLM-Ollama-black?style=for-the-badge&logo=ollama)](https://ollama.com/)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

<br>

A developer-focused AI agent built as a VS Code extension, powered by locally running LLMs through Ollama.

**Privacy-focused · Context-aware · Agentic · Developer-friendly**

</div>

---

## Overview

Zia AI is an AI-powered coding assistant designed to work directly inside Visual Studio Code.

Unlike traditional chat assistants that only respond to prompts, Zia can interact with your project context using specialized tools, retrieve relevant code, execute supported commands, and propose code modifications.

Zia uses a locally running Large Language Model through Ollama, allowing developers to use their own machine for AI inference instead of relying on a hosted inference server.

The extension combines conversational AI, codebase context retrieval, tool execution, and a controlled code-editing workflow into a single development environment.

## Features

### AI-Powered Coding Assistant
- Chat with locally running LLMs through Ollama.
- Stream responses token by token.
- Ask questions about programming, debugging, and software architecture.
- Maintain conversation history across sessions.

### Codebase Awareness
- Read workspace files and gather relevant code context.
- Explore project directory structures.
- Search for code semantically using Retrieval-Augmented Generation (RAG).
- Retrieve relevant information from project files before generating responses.

### Agentic Tool Calling
Zia can use tools to interact with the development workspace.

| Tool | Description |
|---|---|
| `read_files` | Read workspace file contents |
| `file_tree` | Explore project directory structure |
| `semantic_search` | Retrieve relevant code using semantic similarity |
| `run_command` | Execute supported terminal commands |
| `write_file` | Create or write workspace files |
| `search_replace` | Perform targeted code modifications |

### Code Edit Preview & Approval
- Generate proposed code changes.
- Review edit proposals before applying them.
- Approve modifications when ready.
- Reject unwanted changes.
- Apply accepted changes through the workspace editing workflow.

**Zia aims to keep the developer in control of code modifications instead of silently changing project files.**

### RAG-Based Code Retrieval
- Generate embeddings from project code.
- Store and retrieve vector representations.
- Perform semantic retrieval to identify relevant code.
- Supply retrieved context to the LLM for more informed responses.

### Chat Management
- Maintain chat history.
- Create new conversations.
- Rename and delete chats.
- Export conversations.
- Fork messages to explore alternative responses.

---

## Architecture

<div align="center">

```mermaid
flowchart TD
    A[Developer] --> B[VS Code Extension]
    B --> C[Webview Chat UI]
    C --> D[ChatViewProvider]
    D --> E[AgentService]

    E --> F[Ollama Local LLM]
    E --> G[Agent Tools]
    E --> H[RAG Service]

    G --> I[Workspace Files]
    G --> J[File Tree]
    G --> K[Terminal Commands]
    G --> L[Code Editing Workflow]

    H --> M[Embeddings]
    M --> N[Vector Database]
    N --> H

    H --> E
    F --> E
    E --> D
    D --> C
```

</div>

### Request Flow

1. The developer sends a prompt through the Zia chat interface.
2. The VS Code webview sends the request to the extension backend.
3. `ChatViewProvider` handles the incoming message and conversation state.
4. `AgentService` processes the request and coordinates LLM responses and available tools.
5. Relevant workspace context can be retrieved through the RAG service.
6. Ollama generates a response using the supplied prompt and context.
7. The agent can invoke supported tools when needed.
8. Proposed code modifications can be presented for review and approval.
9. The final response is streamed back to the chat interface.

---

## Tech Stack

| Technology | Purpose |
|---|---|
| JavaScript | Core extension and agent implementation |
| Node.js | Extension runtime and backend logic |
| VS Code Extension API | Editor integration |
| Webview | Interactive chat interface |
| Ollama | Local LLM inference |
| Qwen | Supported local model family |
| Tree-sitter | Syntax-aware JavaScript parsing |
| RAG | Context retrieval from workspace code |
| Embeddings | Semantic representation of source code |
| Vector Database | Storage and retrieval of embeddings |
| HTML / CSS | Chat interface styling |

---

## Installation

### Prerequisites

- Visual Studio Code
- Node.js and npm
- [Ollama](https://ollama.com/)
- A supported local LLM
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Mohithbuildszz/Zia-AI-Extention.git

cd Zia-AI-Extention
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Ollama

Install Ollama from:

https://ollama.com/

Download a supported model. For example:

```bash
ollama pull qwen3
```

Start Ollama and verify that your model is available:

```bash
ollama list
```

### 4. Launch the Extension

Open the project in VS Code:

```bash
code .
```

Press:

```text
F5
```

This launches a new Extension Development Host window.

Open Zia AI from the VS Code interface and start chatting with your local model.

> Model availability, resource requirements, and configuration may vary depending on your system and the extension's current settings.

---

## Code Editing Workflow

Zia supports a controlled workflow for proposed code changes.

```mermaid
flowchart TD
    A[Developer Request] --> B[Agent Analyzes Request]
    B --> C[Relevant Code Retrieval]
    C --> D[Generate Edit Proposal]
    D --> E[Preview Changes]
    E --> F{Developer Decision}
    F -->|Approve| G[Apply Workspace Changes]
    F -->|Reject| H[Discard Proposal]
    G --> I[Continue Conversation]
    H --> I
```

This approach separates code generation from code application, allowing the developer to inspect proposed changes before accepting them.

---

## Project Structure

```text
Zia-AI-Extention/
│
├── src/
│   ├── providers/
│   │   └── ChatViewProvider.js
│   │
│   ├── services/
│   │   ├── AgentService.js
│   │   ├── OllamaService.js
│   │   ├── RagService.js
│   │   ├── VectorStore.js
│   │   └── ...
│   │
│   ├── tools/
│   │   ├── readFiles.js
│   │   ├── fileTree.js
│   │   ├── semanticSearch.js
│   │   ├── runCommand.js
│   │   ├── writeFile.js
│   │   └── searchAndReplace.js
│   │
│   ├── services/
│   │   ├── EditApprovalService.js
│   │   └── WorkspaceEditService.js
│   │
│   └── extension.js
│
├── grammars/
├── media/
├── package.json
├── package-lock.json
└── README.md
```

*The structure above is a conceptual overview. Actual directories and filenames may differ in the current repository.*

---

## Why Zia AI?

- **Local inference:** Use your own machine to run AI models.
- **Codebase context:** Retrieve project-specific information instead of relying only on the prompt.
- **Agentic capabilities:** Allow the model to interact with supported workspace tools.
- **Developer control:** Review and approve proposed code modifications.
- **Integrated workflow:** Chat, code retrieval, and editing support directly inside VS Code.

---

## Future Improvements

- Improve codebase indexing and retrieval accuracy.
- Add support for more local models.
- Improve agent planning and multi-step tool execution.
- Enhance code diff visualization and approval controls.
- Expand debugging and code analysis capabilities.
- Improve performance on large repositories.

---

## Contributing

Contributions, feature suggestions, and bug reports are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Test your changes locally.
5. Submit a pull request.

```bash
git checkout -b feature/your-feature
```

---

## Author

<div align="center">

**Mohith Kumar S.**

Software Developer | Backend Engineering | AI Developer Tools

[GitHub](https://github.com/Mohithbuildszz)

</div>

---

<div align="center">

**Built to bring local AI and agentic coding workflows directly into VS Code.**

</div>
