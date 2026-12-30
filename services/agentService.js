const { Ollama } = require('ollama');

const { readFilesTool } = require('../tools/readFiles');
const { fileTreeTool } = require('../tools/fileTree');
const { semanticSearchTool } = require('../tools/semanticSearch');
const { runCommandTool } = require('../tools/runCommand');

const EditApprovalService = require('./EditApprovalService');
const WorkspaceEditService = require('./WorkspaceEditService');

const RagService = require('../RaG/ragService');

class AgentService {
    constructor(options = {}) {
        this.baseUrl = String(
            options.baseUrl || 'http://127.0.0.1:11434'
        ).replace(/\/$/, '');

        this.model = options.model || 'qwen3.5:latest';
        this.temperature = Number(options.temperature ?? 0.2);

        this.client = new Ollama({
            host: this.baseUrl
        });

        this.workspaceRoot = options.workspaceRoot || '';

        this.onToolStatus = options.onToolStatus || (() => {});
        this.onFileCreated = options.onFileCreated || (() => {});
        this.onEditProposal = options.onEditProposal || (() => {});

        this.ragService = new RagService(
            this.workspaceRoot,
            this.client
        );

   
this.editApprovalService = new EditApprovalService(this.workspaceRoot);
this.workspaceEditService = new WorkspaceEditService(
    this.workspaceRoot,
    this.editApprovalService
);

    }

    // ==========================================
    // TOOL DEFINITIONS
    // ==========================================

    getTools() {
        return [
            {
                type: 'function',
                function: {
                    name: 'read_files',
                    description: 'Read one or multiple files from the workspace',
                    parameters: {
                        type: 'object',
                        properties: {
                            paths: {
                                type: 'array',
                                items: {
                                    type: 'string'
                                },
                                description: 'List of file paths relative to workspace root'
                            }
                        },
                        required: ['paths']
                    }
                }
            },

            {
                type: 'function',
                function: {
                    name: 'file_tree',
                    description: 'Get the project file tree structure',
                    parameters: {
                        type: 'object',
                        properties: {}
                    }
                }
            },

            {
                type: 'function',
                function: {
                    name: 'semantic_search',
                    description: 'Search codebase for relevant code using natural language',
                    parameters: {
                        type: 'object',
                        properties: {
                            query: {
                                type: 'string',
                                description: 'Search query to find relevant code'
                            }
                        },
                        required: ['query']
                    }
                }
            },

            {
                type: 'function',
                function: {
                    name: 'run_command',
                    description: 'Execute terminal commands',
                    parameters: {
                        type: 'object',
                        properties: {
                            command: {
                                type: 'string',
                                description: 'The terminal command to execute'
                            }
                        },
                        required: ['command']
                    }
                }
            },

            {
                type: 'function',
                function: {
                    name: 'write_file',
                    description: 'Create an edit proposal to create or update a workspace file. The user must approve before changes are applied.',
                    parameters: {
                        type: 'object',
                        properties: {
                            relativePath: {
                                type: 'string',
                                description: 'Path of the file relative to workspace root'
                            },
                            content: {
                                type: 'string',
                                description: 'Complete proposed file content'
                            }
                        },
                        required: [
                            'relativePath',
                            'content'
                        ]
                    }
                }
            },

            {
                type: 'function',
                function: {
                    name: 'search_replace',
                    description: 'Create edit proposals for replacing text across workspace files. User approval is required before applying changes.',
                    parameters: {
                        type: 'object',
                        properties: {
                            searchText: {
                                type: 'string',
                                description: 'Text to search for'
                            },
                            replaceText: {
                                type: 'string',
                                description: 'Text to replace with'
                            }
                        },
                        required: [
                            'searchText',
                            'replaceText'
                        ]
                    }
                }
            }
        ];
    }

    // ==========================================
    // TOOL EXECUTION
    // ==========================================

    async executeToolCall(toolName, args) {
        console.log(`[Agent] Executing tool: ${toolName}`, args);

        try {
            // READ FILES
            if (toolName === 'read_files') {
                if (!Array.isArray(args.paths)) {
                    return {
                        error: 'paths must be an array'
                    };
                }

                return await readFilesTool(
                    args.paths,
                    this.workspaceRoot
                );
            }

            // FILE TREE
            if (toolName === 'file_tree') {
                return await fileTreeTool(
                    this.workspaceRoot
                );
            }

            // SEMANTIC SEARCH
            if (toolName === 'semantic_search') {
                if (!args.query) {
                    return {
                        error: 'query is required'
                    };
                }

                return await semanticSearchTool(
                    args.query,
                    this.workspaceRoot
                );
            }

            // RUN COMMAND
            if (toolName === 'run_command') {
                if (!args.command) {
                    return {
                        error: 'command is required'
                    };
                }

                return await runCommandTool(
                    args.command,
                    {
                        cwd: this.workspaceRoot
                    }
                );
            }

            // WRITE FILE - CREATE APPROVAL PROPOSAL
            if (toolName === 'write_file') {
                if (!args.relativePath) {
                    return {
                        error: 'relativePath is required'
                    };
                }

                if (typeof args.content !== 'string') {
                    return {
                        error: 'content is required'
                    };
                }

                const proposal =
                    await this.editApprovalService.createProposal(
                        args.relativePath,
                        args.content
                    );

                this.onEditProposal(proposal);

                console.log(
                    '[EDIT PROPOSAL CREATED]',
                    proposal.id,
                    args.relativePath
                );

                return {
                    status: 'pending_approval',
                    proposalId: proposal.id,
                    relativePath: args.relativePath,
                    message: `Edit proposal created for ${args.relativePath}. Waiting for user approval.`
                };
            }

            // SEARCH REPLACE - CREATE PROPOSALS
            if (toolName === 'search_replace') {
                if (
                    typeof args.searchText !== 'string' ||
                    !args.searchText
                ) {
                    return {
                        error: 'searchText is required'
                    };
                }

                if (typeof args.replaceText !== 'string') {
                    return {
                        error: 'replaceText is required'
                    };
                }

                console.log(
                    '[SEARCH_REPLACE PROPOSAL]',
                    args.searchText,
                    args.replaceText
                );

                const result =
                    await this.workspaceEditService.searchReplace(
                        args.searchText,
                        args.replaceText
                    );

                const proposalList = Array.isArray(result)
                    ? result
                    : (result?.proposals || []);

                // Send each proposal to the Webview
                for (const proposal of proposalList) {
                    this.onEditProposal(proposal);
                }

                console.log(
                    '[SEARCH_REPLACE PROPOSALS CREATED]',
                    proposalList.length
                );

                return {
                    status: 'pending_approval',
                    proposalCount: proposalList.length,
                    proposalIds: proposalList.map(
                        proposal => proposal.id
                    ),
                    message: proposalList.length
                        ? `Created ${proposalList.length} edit proposal(s). Waiting for approval.`
                        : 'No matching files found.',
                    proposals: proposalList
                };
            }

            return {
                error: `Unknown tool: ${toolName}`
            };

        } catch (error) {
            console.error('[Agent] Tool error:', error);

            return {
                error: String(error.message || error)
            };
        }
    }

    // ==========================================
    // CHAT / AGENT LOOP
    // ==========================================

    async chat(messages, userCallback) {
        const systemPrompt = `You are Zia AI, an advanced AI coding assistant for VS Code.

You have access to these tools:
- read_files: Read source files
- file_tree: View project structure
- semantic_search: Search codebase semantically
- run_command: Execute terminal commands
- write_file: Create an edit proposal for a file
- search_replace: Create edit proposals for matching workspace files

TOOL USAGE RULES:

1. Use tools before answering when necessary.
2. When asked about code, read relevant files first.
3. Use file_tree to understand project structure.
4. Use semantic_search to locate relevant code.
5. Be concise.
6. Explain which tools are being used.
7. When asked to create, write, generate, save, add, update, or modify a file, call write_file to create an edit proposal.
8. NEVER provide shell commands such as touch, mkdir, echo, cat, node, javac, or java.
9. NEVER tell the user to manually create a file when they asked Zia to create one.
10. NEVER output source code directly when the user asks Zia to create a file.
11. File changes MUST be proposed through write_file or search_replace.
12. All file changes require user approval before being applied.
13. After creating a proposal, tell the user the preview is awaiting approval.
14. If the user provides a filename but no content, generate reasonable content and call write_file.
15. Tool usage takes priority over normal text responses.
16. For replace, rename, refactor, update text, or modify existing code requests, call search_replace.
17. NEVER use semantic_search for replacement tasks.
18. Do not claim an edit was applied until the user approves it.`;

        const lastUserMessage =
            messages[messages.length - 1]?.content || '';

        let ragContext = '';

        try {
            ragContext = await this.ragService.buildContext(
                lastUserMessage
            );

            console.log('========== RAG CONTEXT ==========');
            console.log(ragContext);
            console.log('Context Length:', ragContext.length);
            console.log('================================');

        } catch (err) {
            console.error('[RAG ERROR]', err);
        }

        const recentMessages = messages.slice(-10);

        const allMessages = [
            {
                role: 'system',
                content: `${systemPrompt}

=========================
PROJECT CONTEXT
=========================

${ragContext}

=========================`
            },
            ...recentMessages
        ];

        let iterationCount = 0;
        const maxIterations = 5;

        while (iterationCount < maxIterations) {
            iterationCount++;

            console.log(
                `[Agent] Iteration ${iterationCount}`
            );

            try {
                const stream = await this.client.chat({
                    model: this.model,
                    messages: allMessages,
                    tools: this.getTools(),
                    stream: true,
                    think: false,
                    options: {
                        temperature: this.temperature,
                        num_predict: 2048
                    }
                });

                let content = '';
                let thinking = '';
                let toolCalls = [];

                // STREAM RESPONSE
                for await (const chunk of stream) {
                    if (chunk.message?.thinking) {
                        thinking += chunk.message.thinking;
                    }

                    if (chunk.message?.content) {
                        content += chunk.message.content;

                        if (userCallback) {
                            userCallback({
                                type: 'token',
                                data: chunk.message.content
                            });
                        }
                    }

                    if (chunk.message?.tool_calls?.length) {
                        toolCalls.push(
                            ...chunk.message.tool_calls
                        );
                    }
                }

                const response = {
                    message: {
                        content,
                        tool_calls: toolCalls
                    }
                };

                console.log(
                    '[Agent] Model response:',
                    response.message.content
                );

                console.log(
                    '[Agent] Tool calls:',
                    JSON.stringify(toolCalls, null, 2)
                );

                // NO MORE TOOL CALLS
                if (toolCalls.length === 0) {
                    if (content.trim()) {
                        return content;
                    }

                    if (thinking.trim()) {
                        return thinking;
                    }

                    return '';
                }

                // ADD ASSISTANT TOOL CALL MESSAGE
                allMessages.push({
                    role: 'assistant',
                    content: response.message.content,
                    tool_calls: toolCalls
                });

                // EXECUTE TOOL CALLS
                for (const toolCall of toolCalls) {
                    console.log('[TOOL CALL]', toolCall);

                    const toolName =
                        toolCall.function.name;

                    let args =
                        toolCall.function.arguments;

                    if (typeof args === 'string') {
                        try {
                            args = JSON.parse(args);
                        } catch {
                            args = {};
                        }
                    }

                    const statusMsg =
                        this._getToolStatusMessage(
                            toolName,
                            args
                        );

                    this.onToolStatus(statusMsg);

                    console.log(
                        `[Agent] Tool status: ${statusMsg}`
                    );

                    if (userCallback) {
                        userCallback({
                            type: 'tool_status',
                            data: statusMsg
                        });
                    }

                    const toolResult =
                        await this.executeToolCall(
                            toolName,
                            args
                        );

                    console.log(
                        '[Agent] Tool result:',
                        toolResult
                    );

                    allMessages.push({
                        role: 'tool',
                        tool_call_id: toolCall.id,
                        content: JSON.stringify(toolResult)
                    });
                }

            } catch (error) {
                console.error('========== FULL ERROR ==========');
                console.error(error);
                console.error('MESSAGE:', error.message);
                console.error('STACK:', error.stack);
                console.error('================================');

                throw error;
            }
        }

        throw new Error(
            'Agent exceeded maximum iterations'
        );
    }

    // ==========================================
    // APPROVE EDIT
    // ==========================================

    async approveEdit(proposalId) {
        const result =
            await this.editApprovalService.approve(
                proposalId
            );

        if (result?.success && result.fullPath) {
            await this.onFileCreated(
                result.fullPath
            );
        }

        return result;
    }

    // ==========================================
    // REJECT EDIT
    // ==========================================

    rejectEdit(proposalId) {
        return this.editApprovalService.reject(
            proposalId
        );
    }

    // ==========================================
    // GET PENDING EDITS
    // ==========================================

    getPendingEdits() {
        return this.editApprovalService.getPendingProposals();
    }

    // ==========================================
    // TOOL STATUS MESSAGES
    // ==========================================

    _getToolStatusMessage(toolName, args) {
        switch (toolName) {
            case 'read_files':
                return `Reading: ${(args.paths || []).join(', ')}`;

            case 'file_tree':
                return 'Analyzing project structure...';

            case 'semantic_search':
                return `Searching: "${args.query || ''}"`;

            case 'run_command':
                return `Running: ${args.command || ''}`;

            case 'write_file':
                return `Preparing edit preview: ${args.relativePath || ''}`;

            case 'search_replace':
                return 'Preparing workspace replacement preview...';

            default:
                return `Using tool: ${toolName}`;
        }
    }
}

module.exports = AgentService;