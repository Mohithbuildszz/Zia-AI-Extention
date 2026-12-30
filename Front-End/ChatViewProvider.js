'use strict';
const vscode = require('vscode');
const fs = require('fs');
const AgentService = require('../services/agentService');
const ChatHistoryService = require('../services/chatHistoryService');

class ChatViewProvider {
    
  constructor(context, extensionUri, outputChannel) {
        console.log('[ZIA] ChatViewProvider Constructor Called');
        this.extensionUri = extensionUri; //Used for loading resources.
        this.output = outputChannel; //Used for logging.
        this.view = null; //Stores current webview
        this.agent = new AgentService({
    workspaceRoot:
        vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || '',

    onToolStatus: (msg) => {
        this._log(msg);
    },

    onFileCreated: async (fullPath) => {
        try {
            const doc = await vscode.workspace.openTextDocument(fullPath);
            await vscode.window.showTextDocument(doc);
        } catch (err) {
            this._log(`Failed to open file: ${err.message}`, 'ERROR');
        }
    },

    onEditProposal: (proposal) => {
        this._sendEditProposal(proposal);
    }
});
//Creates Ollama client.
        

const workspaceRoot =
    vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || "";

this.chatHistory = new ChatHistoryService(
    context.workspaceState,
    workspaceRoot
);  //Stores chat history.

        this.isSending = false; // Prevents multiple simultaneous requests.

        // Loads welcome message
    }

    //Initializes the chat history
  


    resolveWebviewView(webviewView) {       //VS Code calls this when the sidebar opens.
        console.log('[ZIA] resolveWebviewView called');
        this.view = webviewView;                //Stores View

        webviewView.webview.options = {
            enableScripts: true,                    // Enables Scripts
            localResourceRoots: [this.extensionUri]
        };

     try {
    webviewView.webview.html =
        this._getHtmlForWebview(webviewView.webview);

    this._log('Webview HTML loaded successfully');
} catch (error) {
    this._log(`Webview HTML failed: ${error.stack}`, 'ERROR');

    webviewView.webview.html = `
        <!DOCTYPE html>
        <html>
        <body style="background:#1e1e1e;color:white;padding:20px;font-family:sans-serif">
            <h2>Zia AI failed to load</h2>
            <pre>${error.message}</pre>
        </body>
        </html>
    `;
}

        this._log('Webview resolved');

                        // Handle messages from the webview
            
webviewView.webview.onDidReceiveMessage(
    async (data) => {

        console.log(
            '[WEBVIEW RECEIVED]',
            data
        );

        switch (data.type) {
case 'approveEdit': {
    try {
        const result = await this.agent.approveEdit(
            data.proposalId
        );

        this.view.webview.postMessage({
            type: 'editApproved',
            proposalId: data.proposalId,
            result
        });

        vscode.window.showInformationMessage(
            'Code edit approved and applied.'
        );

    } catch (error) {
        this._log(
            `Failed to apply edit: ${error.message}`,
            'ERROR'
        );

        vscode.window.showErrorMessage(
            `Failed to apply edit: ${error.message}`
        );
    }

    break;
}

case 'rejectEdit': {
    const result = this.agent.rejectEdit(
        data.proposalId
    );

    this.view.webview.postMessage({
        type: 'editRejected',
        proposalId: data.proposalId,
        result
    });

    vscode.window.showInformationMessage(
        'Code edit rejected.'
    );

    break;
}
case 'webviewReady': {
    vscode.window.showInformationMessage("Webview Ready Received");

    const files = await this.getWorkspaceFiles();

    vscode.window.showInformationMessage(
        `Files: ${files.length}`
    );

    this.view.webview.postMessage({
        type: "workspaceFiles",
        files
    });
this._updateWebviewState();
    break;
}

            case 'sendPrompt':
                await this._handleUserPrompt(
                    data.value
                );
                break;

           case 'clearChat':
    await this.chatHistory.newChat();
    this._updateWebviewState();
    break;

    case 'exportChat':
    await this.exportChat();
    break;

        case 'newChat':
    await this.chatHistory.newChat();
    this._updateWebviewState();
    break;

           case 'loadChat':
    await this.chatHistory.loadChat(data.id);
    this._updateWebviewState();
    break;

    case 'deleteChat':
    await this.chatHistory.deleteChat(data.id);
    this._updateWebviewState();
    break;

    case 'forkMessage':
    console.log("Fork message:", data.index);
    await this.chatHistory.forkMessage(data.index);
    this._updateWebviewState();
    break;

   case 'renameChat': {
console.log("Rename message received:", data);
    const chat = this.chatHistory
        .getAllChats()
        .find(c => c.id === data.id);
console.log("Chat found:", chat);
    if (!chat) {
        break;
    }

    const newTitle = await vscode.window.showInputBox({
        prompt: "Rename Chat",
        value: chat.title
    });

    if (!newTitle || !newTitle.trim()) {
        break;
    }

    await this.chatHistory.renameChat(
        data.id,
        newTitle.trim()
    );

    this._updateWebviewState();
    break;
}

case "searchChats": {

    const chats =
        await this.chatHistory.searchChats(data.query);

    this.view.webview.postMessage({

        type: "searchResults",

        chats

    });

    break;
}

    case 'log':
     this._log(
         `[Webview] ${data.value}`,
        data.level || 'INFO'
             );
            break;
        }
    }
);

webviewView.onDidDispose(() => {
    this.view = null;
});

}
    //Logging Function 
    _log(message, level = 'INFO') { // Logs messages to the extension output channel.
        const timestamp = new Date().toLocaleTimeString();
        const fullMessage = `[${timestamp}] [Provider] [${level}] ${message}`;
        this.output.appendLine(fullMessage);
        console.log(`[Zia AI] ${fullMessage}`);
    }

    // Sends an edit proposal to the webview
    _sendEditProposal(proposal) {
    if (!this.view) {
        this._log('Webview is not available to display proposal', 'ERROR');
        return;
    }

    this.view.webview.postMessage({
        type: 'editProposal',
        proposal: proposal
    });

    this._log(`Edit proposal sent for ${proposal.relativePath}`);
}


  async _handleUserPrompt(prompt) {
    console.log("[USER PROMPT]", prompt);

    if (!prompt || this.isSending) {
        return;
    }

    this.isSending = true;

    try {
        // Store user message
        await this.chatHistory.addMessage(
            "user",
            prompt
        );

        // Update chat title
        await this.chatHistory.updateCurrentChatTitle(prompt);

        // Get conversation history for Ollama
        const ollamaMessages =
            this.chatHistory.getCurrentMessages();

        // Update UI to show thinking state
        this._updateWebviewState();

        let reply = "";

        // Send conversation to AgentService
        await this.agent.chat(
            ollamaMessages,
            (event) => {
                if (event.type === "token") {
                    this.view?.webview.postMessage({
                        type: "token",
                        value: event.data
                    });

                    reply += event.data;
                }
            }
        );

        // Store completed AI response
        await this.chatHistory.addMessage(
            "assistant",
            reply
        );

    } catch (error) {
        this._log(
            `Prompt handling failed: ${error.stack || error.message}`,
            "ERROR"
        );

        try {
            await this.chatHistory.addMessage(
                "assistant",
                `Error: ${error.message}`
            );
        } catch (historyError) {
            this._log(
                `Failed to store error message: ${historyError.message}`,
                "ERROR"
            );
        }

    } finally {
        // Always reset sending state
        this.isSending = false;

        // Refresh UI
        this._updateWebviewState();
    }
}

    _updateWebviewState() {  //Sends data to frontend...Sends the current state to the webview.
        if (!this.view) return; 

        this.view.webview.postMessage({
            type: 'state',
            state: {
    messages: this.chatHistory.getCurrentMessages(),
    chats: this.chatHistory.getAllChats(),
    currentChatId: this.chatHistory.getCurrentChatId(),
    isSending: this.isSending
}
        });
    }

async exportChat() {
    const chat = this.chatHistory.getCurrentChat();

    if (!chat) {
        vscode.window.showErrorMessage(
            "No chat available to export."
        );
        return;
    }

    const uri = await vscode.window.showSaveDialog({
        defaultUri: vscode.Uri.file(`${chat.title}.json`),
        filters: {
            JSON: ["json"]
        },
        saveLabel: "Export Chat"
    });

    if (!uri) {
        return;
    }

    try {
        fs.writeFileSync(
            uri.fsPath,
            JSON.stringify(chat, null, 2),
            "utf8"
        );

        vscode.window.showInformationMessage(
            "Chat exported successfully."
        );
    } catch (err) {
        vscode.window.showErrorMessage(
            `Export failed: ${err.message}`
        );
    }
}

async getWorkspaceFiles() {
    const files = await vscode.workspace.findFiles(
        "**/*",
        "**/{node_modules,.git,out,dist,build}/**"
    );

    return files.map(file => ({
        name: vscode.workspace.asRelativePath(file),
        path: file.fsPath
    }));
}

    
    _getHtmlForWebview(webview) {  //Generates the complete chat UI...Generates the HTML for the webview.
        const nonce = getNonce();
            const markedUri = webview.asWebviewUri(
        vscode.Uri.joinPath(
            this.extensionUri,
            'node_modules',
            'marked',
            'lib',
            'marked.umd.js'
        )
    );
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Content-Security-Policy"
      content="default-src 'none';
               style-src ${webview.cspSource} 'unsafe-inline';
               script-src ${webview.cspSource} 'nonce-${nonce}';">
    <style>
        :root {
            --input-bg: var(--vscode-input-background);
            --input-fg: var(--vscode-input-foreground);
            --input-border: var(--vscode-input-border);
            --btn-bg: var(--vscode-button-background);
            --btn-hover: var(--vscode-button-hoverBackground);
            --panel-bg: var(--vscode-sideBar-background);
            --border-color: var(--vscode-panel-border);
            --user-msg-bg: var(--vscode-button-secondaryBackground);
            --user-msg-fg: var(--vscode-button-secondaryForeground);
            --ai-msg-bg: var(--vscode-editor-background);
            --ai-msg-fg: var(--vscode-editor-foreground);
        }
            html,
body {
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
}
body {
    background-color: var(--panel-bg);
    color: var(--vscode-foreground);
    font-family: var(--vscode-font-family);
    font-size: var(--vscode-font-size);
    margin:0;
    padding:0;
    overflow:hidden;
}
#layout{
    display:flex;
    height:100vh;
    overflow:hidden;
}
#layout{
    height:100vh;
    position:relative;
}

#main{
    display:flex;
    flex-direction:column;
    height:100%;
}

#chat-header{
    display:flex;
    justify-content:space-between;
    align-items:center;
    padding:10px 14px;
    border-bottom:1px solid var(--border-color);
}

.header-buttons {
    display: flex;
    align-items: center;
    gap: 10px;
}

#menu-btn,
#export-btn {

    width: 40px;
    height: 40px;

    display: flex;
    align-items: center;
    justify-content: center;

    border: none;
    border-radius: 8px;

    background: transparent;
    color: var(--vscode-foreground);

    cursor: pointer;

    font-size: 20px;
    font-weight: 600;

    transition: background 0.2s ease;

}

#menu-btn:hover,
#export-btn:hover {
    background: var(--btn-hover);
}
    

#chat-menu {
    position: absolute;
    top: 44px;
    right: 10px;
    width: 280px;

    background: var(--panel-bg);
    border: 1px solid var(--border-color);
    border-radius: 8px;
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.4);

    display: none;
    overflow: hidden;

    z-index: 9999;
    pointer-events: auto;
}

#chat-menu.show {
    display: block;
    pointer-events: auto;
}

#chat-search {
    position: relative;
    z-index: 10000;
    pointer-events: auto;
    cursor: text;
}


#new-chat-btn{

    width:100%;
    padding:10px;
    border:none;
    text-align:left;

}

.menu-title{

    padding:10px;
    font-size:11px;
    opacity:.6;

}
.search-container {
    padding: 10px;
    border-bottom: 1px solid var(--border-color);
    background: var(--panel-bg);
}

#chat-search {
    width: 100%;
    box-sizing: border-box;
    padding: 8px 12px;
    border: 1px solid var(--input-border);
    border-radius: 6px;
    background: var(--input-bg);
    color: var(--input-fg);
    font-size: 13px;
    outline: none;
}

#chat-search::placeholder {
    color: var(--vscode-input-placeholderForeground);
}

#chat-search:focus {
    border-color: var(--vscode-focusBorder);
}

#chat-history{

    max-height:300px;
    overflow-y:auto;

}

.history-item{

display:flex;

justify-content:space-between;

align-items:center;

padding:8px 12px;

cursor:pointer;

}

.history-row{
    display:flex;
    justify-content:space-between;
    align-items:center;
    width:100%;
}

.chat-title{
    flex:1;
    overflow:hidden;
    white-space:nowrap;
    text-overflow:ellipsis;
}

.rename-chat,
.delete-chat{
    margin-left:8px;
    background:transparent;
    border:none;
    cursor:pointer;
    color:var(--vscode-foreground);
    opacity:0;
    transition:opacity .2s;
}

.history-item:hover .rename-chat,
.history-item:hover .delete-chat{

    opacity:1;

}
.history-item:hover .delete-chat{
    opacity:1;
}
  .history-actions{
    display:flex;
    gap:6px;
    z-index:999;
}

.rename-chat,
.delete-chat{
    pointer-events:auto;
}
#main{
    flex:1;
    display:flex;
    flex-direction:column;
     min-width:0;
}

   #chat-container {
    flex: 1;
    min-height: 0;
    width: 100%;
    box-sizing: border-box;
    overflow-y: auto;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    scroll-behavior: smooth;
    position: relative;
    z-index: 0;
}
    
.empty-state {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    gap: 10px;
    opacity: 0.85;
}

.welcome-icon {
    font-size: 38px;
    color: var(--vscode-textLink-foreground);
}

.empty-state h2 {
    font-size: 18px;
    margin: 0;
}

.empty-state p {
    margin: 0;
    font-size: 13px;
}

.empty-state span {
    font-size: 11px;
    opacity: 0.65;
}

        

.message{
    display:flex;
    flex-direction:column;
    max-width:90%;
    padding:12px 16px;
    border-radius:12px;
    line-height:1.6;
    word-wrap:break-word;
    animation:fadeIn .3s ease-out;
}

.message-actions{
    display:flex;
    justify-content:flex-end;
    gap:6px;
    margin-top:8px;
}

.message-actions{
    opacity:0;
    transition:opacity .15s ease;
}

.message.assistant:hover .message-actions{
    opacity:1;
}
    
.copy-message-btn,
.fork-message-btn{

    display:inline-flex;
    align-items:center;
    justify-content:center;

    height:22px;
    min-width:46px;

    padding:0 10px;

    border:none;
    border-radius:5px;

    background:var(--vscode-button-secondaryBackground);
    color:var(--vscode-button-secondaryForeground);

    font-size:10px;
    font-weight:500;

    cursor:pointer;

    transition:background .15s ease;
}

.copy-message-btn:hover,
.fork-message-btn:hover{

    background:var(--vscode-button-secondaryHoverBackground);

}
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }


#copy-toast{

    position:fixed;

    bottom:20px;
    right:20px;

    background:var(--vscode-notifications-background);
    color:var(--vscode-notifications-foreground);

    padding:6px 12px;

    border-radius:6px;

    font-size:11px;

    opacity:0;

    transform:translateY(10px);

    transition:all .2s ease;

    pointer-events:none;

    z-index:999999;

}

#copy-toast.show{

    opacity:1;
    transform:translateY(0);

}

        .message.user {
            align-self: flex-end;
            background-color: var(--user-msg-bg);
            color: var(--user-msg-fg);
            border-bottom-right-radius: 2px;
        }

        .message.assistant {
            align-self: flex-start;
            background-color: var(--ai-msg-bg);
            color: var(--ai-msg-fg);
            border: 1px solid var(--border-color);
            border-bottom-left-radius: 2px;
            box-shadow: 0 2px 8px rgb(238, 22, 22);
        }   

        .role-label {
            font-size: 0.7rem;
            font-weight: 700;
            text-transform: uppercase;
            margin-bottom: 6px;
            opacity: 0.6;
            letter-spacing: 0.5px;
        }

       .content code {
    font-family: var(--vscode-editor-font-family);
    background: var(--vscode-textCodeBlock-background);
    color: var(--vscode-editor-foreground);
    padding: 2px 4px;
    border-radius: 3px;
}

       .content code {
    font-family: var(--vscode-editor-font-family);
    background: rgb(187, 187, 187);
    color: #000000;          /* Change this to any color you want */
    padding: 2px 4px;
    border-radius: 3px;
}
            .content h1,
.content h2,
.content h3,
.content h4,
.content h5,
.content h6 {
    margin-top: 12px;
    margin-bottom: 8px;
}

.content p {
    margin: 8px 0;
}

.content ul,
.content ol {
    padding-left: 24px;
}

.content blockquote {
    border-left: 4px solid var(--vscode-textLink-foreground);
    padding-left: 12px;
    margin: 8px 0;
}

.content table {
    border-collapse: collapse;
    width: 100%;
}

.content th,
.content td {
    border: 1px solid var(--border-color);
    padding: 6px;
}
        /* Input area styling */
        #input-panel {
            padding: 16px;
            border-top: 1px solid var(--border-color);
            background: var(--panel-bg);
            display: flex;
            flex-direction: column;
            gap: 12px;
        }

        .textarea-wrapper {
            position: relative;
            background: var(--input-bg);
            border: 1px solid var(--input-border);
            border-radius: 8px;
            transition: border-color 0.2s;
        }
#mention-popup{

    position:absolute;
    left:8px;
    bottom:55px;
    width:300px;
    max-height:220px;
    overflow-y:auto;
    display:none;
    background:var(--panel-bg);
    border:1px solid var(--border-color);
    border-radius:8px;
    box-shadow:0 6px 18px rgba(0,0,0,.4);
    z-index:9999;

}

.mention-item{
    padding:8px 12px;
    cursor:pointer;
}

.mention-item:hover{
    background:var(--btn-hover);

}

.mention-item.active{
    background:var(--btn-bg);
}
        .textarea-wrapper:focus-within {
            border-color: var(--vscode-focusBorder);
        }
     
textarea {
    width: 100%;
    min-height: 68px;
    max-height: 200px;
    background: transparent;
    color: var(--input-fg);
    border: none;
    padding: 12px;
    resize: none;
    font-family: inherit;
    font-size: inherit;
    outline: none;
    display: block;
}


        .controls {
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        #status-indicator {
            font-size: 0.75rem;
            opacity: 0.7;
            display: flex;
            align-items: center;
            gap: 6px;
        }

        .button-group {
            display: flex;
            gap: 8px;
        }

        button {
            background: var(--btn-bg);
            color: var(--vscode-button-foreground);
            border: none;
            padding: 8px 16px;
            border-radius: 4px;
            cursor: pointer;
            font-weight: 500;
            transition: opacity 0.2s;
        }

        button:hover { background: var(--btn-hover); }
        button:disabled { opacity: 0.4; cursor: not-allowed; }

        #clear-btn {
            background: transparent;
            border: 1px solid var(--border-color);
            color: var(--vscode-foreground);
        }

        #clear-btn:hover { background: rgba(255,255,255,0.05); }
        /* Spinner for thinking state */
        .spinner {
            width: 12px;
            height: 12px;
            border: 2px solid rgb(255, 0, 0);
            border-radius: 50%;
            border-top-color: var(--vscode-foreground);
            animation: spin 0.8s linear infinite;
        }

        @keyframes spin {
            to { transform: rotate(360deg); }
        }

        ::-webkit-scrollbar { width: 8px; }
        ::-webkit-scrollbar-thumb { background: var(--vscode-scrollbarSlider-background); border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: var(--vscode-scrollbarSlider-hoverBackground); }

        /* Code Edit Proposal */ 
        /*Patch 1 — Add proposal card CSS */ 
.edit-proposal {
    border: 1px solid var(--vscode-panel-border);
    border-left: 3px solid var(--vscode-charts-yellow);
    border-radius: 8px;
    padding: 12px;
    margin: 12px 0;
    background: var(--vscode-editor-background);
}

.edit-proposal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
    font-weight: 600;
}

.edit-proposal-path {
    font-size: 12px;
    color: var(--vscode-descriptionForeground);
    margin-bottom: 10px;
    word-break: break-all;
}

.edit-proposal-code {
    max-height: 300px;
    overflow: auto;
    padding: 10px;
    border-radius: 5px;
    background: var(--vscode-textCodeBlock-background);
    font-family: var(--vscode-editor-font-family);
    font-size: 12px;
    white-space: pre-wrap;
    word-break: break-word;
}

.edit-proposal-actions {
    display: flex;
    gap: 8px;
    margin-top: 12px;
}

.edit-accept {
    background: var(--vscode-button-background);
    color: var(--vscode-button-foreground);
}

.edit-reject {
    background: var(--vscode-button-secondaryBackground);
    color: var(--vscode-button-secondaryForeground);
}

.edit-proposal-status {
    font-size: 12px;
    margin-top: 8px;
    color: var(--vscode-descriptionForeground);
}
    </style>
</head>
<body>

<div id="layout">
    <div id="main">
        <div id="chat-header">
        <span>CHAT</span>
      <div class="header-buttons">
    <button id="export-btn" title="Export Chat">
        ⤓
    </button>
    <button id="menu-btn" title="Menu">
        +
    </button>
</div>
        </div>
   <div id="chat-menu" class="hidden">
    <div class="menu-item" id="new-chat-btn">
        + New Chat
    </div>
    <hr>
<div class="search-container">
    <input
        type="text"
        id="chat-search"
        placeholder="Search chats..."
    />
</div>
    <div id="chat-history"></div>
</div>
        <div id="chat-container"></div>
        <div id="input-panel">
<div class="textarea-wrapper">
<textarea
    id="prompt-input"
    placeholder="Ask Zia AI anything..."
    rows="1"></textarea>

    <div id="mention-popup"></div>

</div>
            <div class="controls">
                <div id="status-indicator"></div>
 <div class="button-group">
    <button id="clear-btn">
        Clear
    </button>
    <button id="send-btn">
        Send
    </button>
</div>

            </div>
        </div>
    </div>
</div>
<div id="copy-toast">
    Copied
</div>
<script src="${markedUri}"></script>

<script nonce="${nonce}">
    if (typeof marked === 'undefined') {
        console.error('[ZIA] Marked library did not load');
    }
</script>

<script nonce="${nonce}">
    const vscode = acquireVsCodeApi();

    // Error logging
    window.addEventListener('error', function(event) {
        vscode.postMessage({
            type: 'log',
            level: 'ERROR',
            value: 'Webview JS Error: ' + event.message +
                   ' at line ' + event.lineno
        });
    });

    window.addEventListener('unhandledrejection', function(event) {
        vscode.postMessage({
            type: 'log',
            level: 'ERROR',
            value: 'Webview Promise Error: ' + event.reason
        });
    });

   const container = document.getElementById('chat-container');
const input = document.getElementById('prompt-input');
const sendBtn = document.getElementById('send-btn');
const clearBtn = document.getElementById('clear-btn');
const exportBtn = document.getElementById('export-btn');
const statusEl = document.getElementById('status-indicator');
const historyContainer = document.getElementById('chat-history');
const newChatBtn = document.getElementById('new-chat-btn');
const menuBtn = document.getElementById('menu-btn');
const chatMenu = document.getElementById('chat-menu');
const chatSearch = document.getElementById('chat-search');
    let workspaceFiles = [];
    let filteredFiles = [];
    let selectedMention = 0;
    let editProposals = [];
const mentionPopup =
    document.getElementById("mention-popup");
menuBtn.onclick = () => { 
    chatMenu.classList.toggle('show'); 
};

        // Initial state from VS Code
   let currentState = vscode.getState() || {
    messages: [],
    chats: [],
    currentChatId: null,
    isSending: false
};
        // Handshake: tell extension we are ready
    
function render(state) {
    currentState = state;
    vscode.setState(state);

    if (state.chats) {
        renderHistory(state);
    }
   
            // Update status
            if (state.isSending) {
                statusEl.innerHTML = '<div class="spinner"></div> <span> Zia AI is thinking...</span>';
            } else {
                statusEl.innerHTML = '<span>Ready</span>';
            }

            // Render messages
// Render messages

const messages = Array.isArray(state.messages)
    ? state.messages
    : [];

let html = "";

const hasUserMessages = messages.some(
    message => message.role === 'user'
);

if (!hasUserMessages) {
    html =
        '<div class="empty-state">' +
            '<div class="welcome-icon">✦</div>' +
            '<h2>Welcome to Zia AI</h2>' +
            '<p>Your intelligent coding assistant.</p>' +
            '<span>Ask questions, explore your code, and build better.</span>' +
        '</div>';
}



(hasUserMessages ? messages : []).forEach((m, index) => {


    html += '<div class="message ' + m.role + '">';
    html += '<div class="role-label">' + m.role + '</div>';
    html += '<div class="content">';
    html += formatText(m.content);
    html += '</div>';

    // Show Fork only for assistant messages
  // Show Copy & Fork only for assistant messages
if (m.role === "assistant") {

    html +=
        '<div class="message-actions">' +

        '<button class="copy-message-btn" data-index="' +
        index +
        '">Copy</button>' +

        '<button class="fork-message-btn" data-index="' +
        index +
        '">Fork</button>' +

        '</div>';
}
    html += '</div>';
});

container.innerHTML = html;

// Restore proposal cards after chat state refresh.
editProposals.forEach(proposal => {
    renderEditProposal(proposal);
});
// Attach click listeners
document.querySelectorAll(".fork-message-btn").forEach(btn => {

    btn.onclick = () => {
        vscode.postMessage({
            type: "forkMessage",
            index: Number(btn.dataset.index)
        });
    };

});

document.querySelectorAll(".copy-message-btn").forEach(btn => {

    btn.onclick = async () => {

        const text =
            currentState.messages[
                Number(btn.dataset.index)
            ].content;

        await navigator.clipboard.writeText(text);

        showCopyToast();

    };

});
container.scrollTop = container.scrollHeight;
input.disabled = state.isSending;
sendBtn.disabled = state.isSending || !input.value.trim();
        }


/* Patch 2 — Add proposal renderer */ 

        function renderEditProposal(proposal) {
    if (!proposal || !proposal.id) {
        console.error("Invalid edit proposal:", proposal);
        return;
    }

    const card = document.createElement("div");
    card.className = "edit-proposal";
    card.dataset.proposalId = proposal.id;

    const header = document.createElement("div");
    header.className = "edit-proposal-header";

    const title = document.createElement("span");
    title.textContent = "Code Edit Proposal";

    const badge = document.createElement("span");
    badge.textContent = "Pending Approval";

    header.appendChild(title);
    header.appendChild(badge);

    const filePath = document.createElement("div");
    filePath.className = "edit-proposal-path";
    filePath.textContent = proposal.relativePath || "Unknown file";

    const description = document.createElement("p");
    description.textContent =
        proposal.description || "Review the proposed changes before applying.";

 const originalTitle = document.createElement("h4");
originalTitle.textContent = "Original Code";

const originalPreview = document.createElement("pre");
originalPreview.className = "edit-proposal-code";

const originalCode = document.createElement("code");
originalCode.textContent = proposal.originalContent || "(New file)";

originalPreview.appendChild(originalCode);

const proposedTitle = document.createElement("h4");
proposedTitle.textContent = "Proposed Code";

const proposedPreview = document.createElement("pre");
proposedPreview.className = "edit-proposal-code";

const proposedCode = document.createElement("code");
proposedCode.textContent = proposal.proposedContent || "";

proposedPreview.appendChild(proposedCode);

    const actions = document.createElement("div");
    actions.className = "edit-proposal-actions";

    const acceptBtn = document.createElement("button");
    acceptBtn.className = "edit-accept";
    acceptBtn.textContent = "Accept & Apply";

    const rejectBtn = document.createElement("button");
    rejectBtn.className = "edit-reject";
    rejectBtn.textContent = "Reject";

    const status = document.createElement("div");
    status.className = "edit-proposal-status";

    acceptBtn.onclick = () => {
        acceptBtn.disabled = true;
        rejectBtn.disabled = true;
        status.textContent = "Applying changes...";

        vscode.postMessage({
            type: "approveEdit",
            proposalId: proposal.id
        });
    };

    rejectBtn.onclick = () => {
        acceptBtn.disabled = true;
        rejectBtn.disabled = true;
        status.textContent = "Rejecting proposal...";

        vscode.postMessage({
            type: "rejectEdit",
            proposalId: proposal.id
        });
    };

    actions.appendChild(acceptBtn);
    actions.appendChild(rejectBtn);

   card.appendChild(header);
card.appendChild(filePath);
card.appendChild(description);

card.appendChild(originalTitle);
card.appendChild(originalPreview);

card.appendChild(proposedTitle);
card.appendChild(proposedPreview);

card.appendChild(actions);
card.appendChild(status);

    container.appendChild(card);
    container.scrollTop = container.scrollHeight;
}





  function formatText(text) {
    if (!text) return '';

    if (typeof marked === 'undefined' || !marked.parse) {
        console.error('[ZIA] Marked library failed to load');
        return text;
    }

    try {
        return marked.parse(text, {
            gfm: true,
            breaks: true
        });
    } catch (error) {
        console.error('[ZIA] Markdown rendering error:', error);
        return text;
    }
}
    
function renderMentionPopup() {
    mentionPopup.innerHTML = "";
    if (filteredFiles.length === 0) {
        mentionPopup.style.display = "none";
        return;
    }
    mentionPopup.style.display = "block";
    filteredFiles.forEach((file, index) => {
        const item = document.createElement("div");
        item.className = "mention-item";
        if (index === selectedMention) {
            item.classList.add("active");
        }
        item.textContent = file.name;
        item.onclick = () => {
            input.value =
                input.value.replace(
                    /@([^\s]*)$/,
                    "@" + file.name + " "
                );

            mentionPopup.style.display = "none";

            input.focus();

        };
        mentionPopup.appendChild(item);
    });
}

       function handleSend() {
    console.log('SEND CLICKED');
    const value = input.value.trim();
    if (value && !currentState.isSending) {
         streamingContent = '';
        console.log('MESSAGE:', value);

        vscode.postMessage({
            type: 'sendPrompt',
            value
        });

        input.value = '';
        input.style.height = 'auto';
    }
}
// Chat History Renderer
function renderHistory(state) {

    historyContainer.innerHTML = '';

    if (!state.chats) return;

    state.chats.forEach(chat => {

        const item = document.createElement('div');
        item.className = 'history-item';

        if (chat.id === state.currentChatId) {
            item.classList.add('active');
        }

        const title = document.createElement('span');
        title.className = 'chat-title';
        title.textContent = chat.title;

        // Rename button
        const rename = document.createElement('button');
        rename.className = 'rename-chat';
        rename.textContent = "✎";

       rename.onclick = (e) => {
        e.stopPropagation();
        console.log("Rename button clicked");
        vscode.postMessage({
            type: "renameChat",
            id: chat.id
        });

    chatMenu.classList.remove("show");
};

        // Delete button
        const del = document.createElement('button');
        del.className = 'delete-chat';
        del.textContent = "🗑";

        del.onclick = (e) => {
            e.stopPropagation();
            vscode.postMessage({
                type: "deleteChat",
                id: chat.id
            });
            chatMenu.classList.remove("show");
        };
        // Load chat
        item.onclick = () => {
            vscode.postMessage({
                type: "loadChat",
                id: chat.id
            });

            chatMenu.classList.remove("show");
        };

        const wrapper = document.createElement('div');
        wrapper.className = 'history-row';

        const actions = document.createElement('div');
        actions.className = 'history-actions';

        actions.onclick = (e) => {
            e.stopPropagation();
        };

        actions.appendChild(rename);
        actions.appendChild(del);

        wrapper.appendChild(title);
        wrapper.appendChild(actions);

        item.appendChild(wrapper);
        historyContainer.appendChild(item);

    });

}
        // Event Listeners
    input.addEventListener("input", () => {
    input.style.height = "auto";
    input.style.height =
    Math.min(input.scrollHeight, 200) + "px";

    sendBtn.disabled =
        currentState.isSending ||
        !input.value.trim();

    const text = input.value;
    const match = text.match(/@([^\s]*)$/);

    if (!match) {
        mentionPopup.style.display = "none";
        return;
    }

    const query = match[1].toLowerCase();
    filteredFiles = workspaceFiles.filter(file =>
        file.name.toLowerCase().includes(query)
    );

    selectedMention = 0;
    renderMentionPopup();

});

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
            }
        });

sendBtn.addEventListener('click', handleSend);
exportBtn.addEventListener('click', () => {
    vscode.postMessage({
        type: 'exportChat'
    });
});

clearBtn.addEventListener('click', () =>
    vscode.postMessage({ type: 'clearChat' }));

newChatBtn.addEventListener('click', () => {
    vscode.postMessage({
        type: 'newChat'
    });

    chatMenu.classList.remove('show');
});

chatSearch.addEventListener("input", () => {
console.log(chatSearch.value);
    vscode.postMessage({
        type: "searchChats",
        query: chatSearch.value
    });
});

     let streamingContent = '';
     const copyToast =
    document.getElementById("copy-toast");

function showCopyToast(){

    copyToast.classList.add("show");

    clearTimeout(copyToast.timer);

    copyToast.timer = setTimeout(()=>{

        copyToast.classList.remove("show");

    },1500);

}
    window.addEventListener('message', (event) => {
    const message = event.data;

    // Receive and render a new edit proposal
    if (message.type === "editProposal") {
        editProposals.push(message.proposal);
        renderEditProposal(message.proposal);
        return;
    }

    // Handle successful edit approval
    if (message.type === "editApproved") {
        const card = document.querySelector(
            '[data-proposal-id="' + message.proposalId + '"]'
        );

        if (card) {
            const status = card.querySelector(".edit-proposal-status");

            if (status) {
                status.textContent = "Changes successfully applied.";
            }

            card.querySelector(".edit-accept")?.remove();
            card.querySelector(".edit-reject")?.remove();
        }

        return;
    }

    // Handle edit rejection
    if (message.type === "editRejected") {
        const card = document.querySelector(
            '[data-proposal-id="' + message.proposalId + '"]'
        );

        if (card) {
            const status = card.querySelector(".edit-proposal-status");

            if (status) {
                status.textContent = "Proposal rejected. No changes applied.";
            }

            card.querySelector(".edit-accept")?.remove();
            card.querySelector(".edit-reject")?.remove();
        }

        return;
    }

    // Receive workspace files for @mention popup
    if (message.type === "workspaceFiles") {
        workspaceFiles = message.files || [];

        console.log(
            "[Webview] Workspace Files Received:",
            workspaceFiles.length
        );

        return;
    }

    // Receive chat state from extension
    if (message.type === "state") {
        const old = document.getElementById("streaming-response");

        if (old) {
            old.remove();
        }

        streamingContent = "";
        render(message.state);
        return;
    }

    // Receive chat search results
    if (message.type === "searchResults") {
        renderHistory({
            chats: message.chats,
            currentChatId: currentState.currentChatId
        });

        return;
    }

    // Handle streaming AI tokens
    if (message.type === "token") {
        streamingContent += message.value;

        let streamingDiv = document.getElementById(
            "streaming-response"
        );

        if (!streamingDiv) {
            streamingDiv = document.createElement("div");
            streamingDiv.id = "streaming-response";
            streamingDiv.className = "message assistant";
            container.appendChild(streamingDiv);
        }

        streamingDiv.innerHTML =
            '<div class="role-label">assistant</div>' +
            '<div class="content">' +
            formatText(streamingContent) +
            '</div>';

        container.scrollTop = container.scrollHeight;
    }
});

// Tell the extension we're ready 
vscode.postMessage({
    type: "webviewReady"
});

input.focus();
    </script>
</body>
</html>`;
    }
}

function getNonce() {
    let text = '';
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';  // Generates a random nonce for CSP.
    for (let i = 0; i < 32; i++) {
        text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
}

module.exports = ChatViewProvider;