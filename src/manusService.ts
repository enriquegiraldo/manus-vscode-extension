import * as vscode from 'vscode';
import axios, { AxiosInstance } from 'axios';
import { ProjectAnalysis } from './types';

export class ManusService {
    private httpClient: AxiosInstance;
    private config: vscode.WorkspaceConfiguration;

    constructor() {
        this.config = vscode.workspace.getConfiguration('manus');
        this.httpClient = axios.create({
            baseURL: this.config.get('apiUrl', 'http://localhost:3000'),
            timeout: 30000,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.config.get('apiKey', '')}`
            }
        });
    }

    async sendProjectAnalysis(analysis: ProjectAnalysis): Promise<void> {
        try {
            await this.httpClient.post('/api/project/analyze', analysis);
        } catch (error) {
            console.error('Error enviando análisis del proyecto:', error);
            throw new Error('No se pudo enviar el análisis del proyecto a Manus');
        }
    }

    async explainCode(code: string, language: string): Promise<string> {
        try {
            const response = await this.httpClient.post('/api/code/explain', {
                code,
                language
            });
            return response.data.explanation;
        } catch (error) {
            console.error('Error explicando código:', error);
            throw new Error('No se pudo obtener la explicación del código');
        }
    }

    async generateCode(prompt: string, context?: any): Promise<string> {
        try {
            const response = await this.httpClient.post('/api/code/generate', {
                prompt,
                context
            });
            return response.data.code;
        } catch (error) {
            console.error('Error generando código:', error);
            throw new Error('No se pudo generar el código solicitado');
        }
    }

    async chatWithManus(message: string, conversationHistory?: any[]): Promise<string> {
        try {
            const response = await this.httpClient.post('/api/chat', {
                message,
                history: conversationHistory || []
            });
            return response.data.response;
        } catch (error) {
            console.error('Error en chat con Manus:', error);
            throw new Error('No se pudo obtener respuesta de Manus');
        }
    }

    async getProjectSuggestions(): Promise<string[]> {
        try {
            const response = await this.httpClient.get('/api/project/suggestions');
            return response.data.suggestions;
        } catch (error) {
            console.error('Error obteniendo sugerencias:', error);
            return [];
        }
    }

    dispose(): void {
        // Limpiar recursos si es necesario
    }
}

