import * as vscode from 'vscode';
import { ManusService } from './manusService';
import { ProjectAnalyzer } from './projectAnalyzer';
import { ChatProvider } from './chatProvider';

let manusService: ManusService;
let projectAnalyzer: ProjectAnalyzer;
let chatProvider: ChatProvider;

export function activate(context: vscode.ExtensionContext) {
    console.log('Manus AI Assistant se está activando...');

    // Inicializar servicios
    manusService = new ManusService();
    projectAnalyzer = new ProjectAnalyzer();
    chatProvider = new ChatProvider(context, manusService, projectAnalyzer);

    // Registrar comandos
    const openChatCommand = vscode.commands.registerCommand('manus.openChat', () => {
        chatProvider.show();
    });

    const analyzeProjectCommand = vscode.commands.registerCommand('manus.analyzeProject', async () => {
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder) {
            vscode.window.showErrorMessage('No hay un workspace abierto');
            return;
        }

        vscode.window.showInformationMessage('Analizando proyecto...');
        try {
            const analysis = await projectAnalyzer.analyzeWorkspace(workspaceFolder);
            await manusService.sendProjectAnalysis(analysis);
            vscode.window.showInformationMessage('Proyecto analizado exitosamente');
        } catch (error) {
            vscode.window.showErrorMessage(`Error al analizar el proyecto: ${error}`);
        }
    });

    const explainCodeCommand = vscode.commands.registerCommand('manus.explainCode', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showErrorMessage('No hay un editor activo');
            return;
        }

        const selection = editor.selection;
        const selectedText = editor.document.getText(selection);
        
        if (!selectedText) {
            vscode.window.showErrorMessage('No hay código seleccionado');
            return;
        }

        try {
            const explanation = await manusService.explainCode(selectedText, editor.document.languageId);
            chatProvider.addMessage('manus', explanation);
            chatProvider.show();
        } catch (error) {
            vscode.window.showErrorMessage(`Error al explicar el código: ${error}`);
        }
    });

    // Registrar provider del chat
    vscode.window.registerWebviewViewProvider('manusChat', chatProvider);

    // Analizar proyecto automáticamente al abrir
    if (vscode.workspace.workspaceFolders) {
        vscode.commands.executeCommand('manus.analyzeProject');
    }

    context.subscriptions.push(
        openChatCommand,
        analyzeProjectCommand,
        explainCodeCommand
    );

    console.log('Manus AI Assistant activado exitosamente');
}

export function deactivate() {
    if (manusService) {
        manusService.dispose();
    }
}

