import * as vscode from 'vscode';
import { ManusService } from './manusService';
import { ProjectAnalyzer } from './projectAnalyzer';
import { ChatMessage } from './types';

export class ChatProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'manusChat';
    private _view?: vscode.WebviewView;
    private messages: ChatMessage[] = [];

    constructor(
        private readonly context: vscode.ExtensionContext,
        private readonly manusService: ManusService,
        private readonly projectAnalyzer: ProjectAnalyzer
    ) {}

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken
    ) {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this.context.extensionUri]
        };

        webviewView.webview.html = this.getHtmlForWebview(webviewView.webview);

        webviewView.webview.onDidReceiveMessage(async (data) => {
            switch (data.type) {
                case 'sendMessage':
                    await this.handleUserMessage(data.message);
                    break;
                case 'clearChat':
                    this.clearMessages();
                    break;
            }
        });
    }

    public show() {
        if (this._view) {
            this._view.show?.(true);
        }
    }

    public addMessage(sender: 'user' | 'manus', content: string, type: 'text' | 'code' | 'error' = 'text') {
        const message: ChatMessage = {
            id: Date.now().toString(),
            sender,
            content,
            timestamp: new Date(),
            type
        };

        this.messages.push(message);
        this.updateWebview();
    }

    private async handleUserMessage(message: string) {
        this.addMessage('user', message);

        try {
            // Obtener contexto del editor actual
            const editor = vscode.window.activeTextEditor;
            let context = undefined;

            if (editor) {
                context = {
                    fileName: editor.document.fileName,
                    language: editor.document.languageId,
                    selectedText: editor.document.getText(editor.selection),
                    fullContent: editor.document.getText(),
                    cursorPosition: {
                        line: editor.selection.active.line,
                        character: editor.selection.active.character
                    }
                };
            }

            // Enviar mensaje a Manus
            const response = await this.manusService.chatWithManus(
                message,
                this.messages.map(m => ({ sender: m.sender, content: m.content }))
            );

            this.addMessage('manus', response);

        } catch (error) {
            this.addMessage('manus', `Error: ${error}`, 'error');
        }
    }

    private clearMessages() {
        this.messages = [];
        this.updateWebview();
    }

    private updateWebview() {
        if (this._view) {
            this._view.webview.postMessage({
                type: 'updateMessages',
                messages: this.messages
            });
        }
    }

    private getHtmlForWebview(webview: vscode.Webview): string {
        return `<!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Manus AI Assistant</title>
            <style>
                body {
                    font-family: var(--vscode-font-family);
                    font-size: var(--vscode-font-size);
                    color: var(--vscode-foreground);
                    background-color: var(--vscode-editor-background);
                    margin: 0;
                    padding: 10px;
                    height: 100vh;
                    display: flex;
                    flex-direction: column;
                }

                .chat-container {
                    flex: 1;
                    overflow-y: auto;
                    margin-bottom: 10px;
                    border: 1px solid var(--vscode-panel-border);
                    border-radius: 4px;
                    padding: 10px;
                }

                .message {
                    margin-bottom: 15px;
                    padding: 8px 12px;
                    border-radius: 8px;
                    max-width: 90%;
                }

                .message.user {
                    background-color: var(--vscode-button-background);
                    color: var(--vscode-button-foreground);
                    margin-left: auto;
                    text-align: right;
                }

                .message.manus {
                    background-color: var(--vscode-editor-selectionBackground);
                    border-left: 3px solid var(--vscode-textLink-foreground);
                }

                .message.error {
                    background-color: var(--vscode-inputValidation-errorBackground);
                    border-left: 3px solid var(--vscode-inputValidation-errorBorder);
                }

                .message-header {
                    font-weight: bold;
                    font-size: 0.9em;
                    margin-bottom: 5px;
                    opacity: 0.8;
                }

                .message-content {
                    white-space: pre-wrap;
                    word-wrap: break-word;
                }

                .message-content code {
                    background-color: var(--vscode-textCodeBlock-background);
                    padding: 2px 4px;
                    border-radius: 3px;
                    font-family: var(--vscode-editor-font-family);
                }

                .message-content pre {
                    background-color: var(--vscode-textCodeBlock-background);
                    padding: 10px;
                    border-radius: 4px;
                    overflow-x: auto;
                    font-family: var(--vscode-editor-font-family);
                }

                .input-container {
                    display: flex;
                    gap: 8px;
                }

                .message-input {
                    flex: 1;
                    padding: 8px 12px;
                    border: 1px solid var(--vscode-input-border);
                    border-radius: 4px;
                    background-color: var(--vscode-input-background);
                    color: var(--vscode-input-foreground);
                    font-family: inherit;
                    font-size: inherit;
                }

                .message-input:focus {
                    outline: none;
                    border-color: var(--vscode-focusBorder);
                }

                .send-button, .clear-button {
                    padding: 8px 16px;
                    border: none;
                    border-radius: 4px;
                    background-color: var(--vscode-button-background);
                    color: var(--vscode-button-foreground);
                    cursor: pointer;
                    font-family: inherit;
                    font-size: inherit;
                }

                .send-button:hover, .clear-button:hover {
                    background-color: var(--vscode-button-hoverBackground);
                }

                .clear-button {
                    background-color: var(--vscode-button-secondaryBackground);
                    color: var(--vscode-button-secondaryForeground);
                }

                .clear-button:hover {
                    background-color: var(--vscode-button-secondaryHoverBackground);
                }

                .timestamp {
                    font-size: 0.8em;
                    opacity: 0.6;
                    margin-top: 5px;
                }

                .empty-state {
                    text-align: center;
                    color: var(--vscode-descriptionForeground);
                    margin-top: 50px;
                }

                .loading {
                    display: inline-block;
                    width: 20px;
                    height: 20px;
                    border: 3px solid var(--vscode-progressBar-background);
                    border-radius: 50%;
                    border-top-color: var(--vscode-textLink-foreground);
                    animation: spin 1s ease-in-out infinite;
                }

                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
            </style>
        </head>
        <body>
            <div class="chat-container" id="chatContainer">
                <div class="empty-state">
                    <h3>🤖 Manus AI Assistant</h3>
                    <p>¡Hola! Soy tu asistente de desarrollo de software.<br>
                    Puedo ayudarte a analizar código, generar funciones, explicar conceptos y mucho más.</p>
                    <p><em>Escribe tu pregunta abajo para comenzar...</em></p>
                </div>
            </div>
            
            <div class="input-container">
                <input type="text" id="messageInput" class="message-input" 
                       placeholder="Pregúntame sobre tu código..." />
                <button id="sendButton" class="send-button">Enviar</button>
                <button id="clearButton" class="clear-button">Limpiar</button>
            </div>

            <script>
                const vscode = acquireVsCodeApi();
                const chatContainer = document.getElementById('chatContainer');
                const messageInput = document.getElementById('messageInput');
                const sendButton = document.getElementById('sendButton');
                const clearButton = document.getElementById('clearButton');

                let messages = [];

                function sendMessage() {
                    const message = messageInput.value.trim();
                    if (message) {
                        vscode.postMessage({
                            type: 'sendMessage',
                            message: message
                        });
                        messageInput.value = '';
                        
                        // Mostrar indicador de carga
                        addLoadingMessage();
                    }
                }

                function clearChat() {
                    vscode.postMessage({
                        type: 'clearChat'
                    });
                }

                function addLoadingMessage() {
                    const loadingDiv = document.createElement('div');
                    loadingDiv.className = 'message manus';
                    loadingDiv.id = 'loading-message';
                    loadingDiv.innerHTML = \`
                        <div class="message-header">Manus</div>
                        <div class="message-content">
                            <span class="loading"></span> Pensando...
                        </div>
                    \`;
                    chatContainer.appendChild(loadingDiv);
                    chatContainer.scrollTop = chatContainer.scrollHeight;
                }

                function removeLoadingMessage() {
                    const loadingMessage = document.getElementById('loading-message');
                    if (loadingMessage) {
                        loadingMessage.remove();
                    }
                }

                function updateMessages(newMessages) {
                    messages = newMessages;
                    renderMessages();
                }

                function renderMessages() {
                    removeLoadingMessage();
                    
                    if (messages.length === 0) {
                        chatContainer.innerHTML = \`
                            <div class="empty-state">
                                <h3>🤖 Manus AI Assistant</h3>
                                <p>¡Hola! Soy tu asistente de desarrollo de software.<br>
                                Puedo ayudarte a analizar código, generar funciones, explicar conceptos y mucho más.</p>
                                <p><em>Escribe tu pregunta abajo para comenzar...</em></p>
                            </div>
                        \`;
                        return;
                    }

                    chatContainer.innerHTML = messages.map(message => {
                        const messageClass = message.sender === 'user' ? 'user' : 
                                           message.type === 'error' ? 'error' : 'manus';
                        const senderName = message.sender === 'user' ? 'Tú' : 'Manus';
                        const timestamp = new Date(message.timestamp).toLocaleTimeString();
                        
                        return \`
                            <div class="message \${messageClass}">
                                <div class="message-header">\${senderName}</div>
                                <div class="message-content">\${formatContent(message.content)}</div>
                                <div class="timestamp">\${timestamp}</div>
                            </div>
                        \`;
                    }).join('');
                    
                    chatContainer.scrollTop = chatContainer.scrollHeight;
                }

                function formatContent(content) {
                    // Formatear código en bloques
                    content = content.replace(/\\\`\\\`\\\`([^]*?)\\\`\\\`\\\`/g, '<pre><code>$1</code></pre>');
                    // Formatear código inline
                    content = content.replace(/\\\`([^\\\`]+)\\\`/g, '<code>$1</code>');
                    // Convertir saltos de línea
                    content = content.replace(/\\n/g, '<br>');
                    
                    return content;
                }

                // Event listeners
                sendButton.addEventListener('click', sendMessage);
                clearButton.addEventListener('click', clearChat);
                
                messageInput.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') {
                        sendMessage();
                    }
                });

                // Listen for messages from the extension
                window.addEventListener('message', event => {
                    const message = event.data;
                    switch (message.type) {
                        case 'updateMessages':
                            updateMessages(message.messages);
                            break;
                    }
                });

                // Focus on input when loaded
                messageInput.focus();
            </script>
        </body>
        </html>`;
    }
}

