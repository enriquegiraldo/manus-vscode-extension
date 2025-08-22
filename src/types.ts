export interface FileInfo {
    path: string;
    fullPath: string;
    size: number;
    extension: string;
    language?: string;
    lines: number;
    content: string;
}

export interface DependencyInfo {
    name: string;
    version: string;
    type: 'production' | 'development' | 'peer';
    ecosystem: 'npm' | 'pip' | 'maven' | 'cargo' | 'other';
}

export interface ProjectAnalysis {
    projectName: string;
    rootPath: string;
    files: FileInfo[];
    dependencies: DependencyInfo[];
    structure: { [key: string]: any };
    languages: Set<string>;
    frameworks: string[];
    totalFiles: number;
    totalLines: number;
    analyzedAt: string;
}

export interface ChatMessage {
    id: string;
    sender: 'user' | 'manus';
    content: string;
    timestamp: Date;
    type?: 'text' | 'code' | 'error';
}

export interface CodeContext {
    fileName: string;
    language: string;
    selectedText?: string;
    fullContent?: string;
    cursorPosition?: {
        line: number;
        character: number;
    };
}

export interface ManusRequest {
    type: 'chat' | 'explain' | 'generate' | 'analyze';
    message: string;
    context?: CodeContext;
    projectAnalysis?: ProjectAnalysis;
}

export interface ManusResponse {
    type: 'text' | 'code' | 'error' | 'suggestions';
    content: string;
    suggestions?: string[];
    metadata?: any;
}

