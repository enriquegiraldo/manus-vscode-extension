import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { ProjectAnalysis, FileInfo, DependencyInfo } from './types';

export class ProjectAnalyzer {
    private readonly excludePatterns = [
        'node_modules',
        '.git',
        'dist',
        'build',
        'out',
        '.vscode',
        'coverage',
        '.nyc_output',
        'logs',
        '*.log',
        '.env'
    ];

    private readonly maxFileSize = 1024 * 1024; // 1MB
    private readonly maxFiles = 1000;

    async analyzeWorkspace(workspaceFolder: vscode.WorkspaceFolder): Promise<ProjectAnalysis> {
        const rootPath = workspaceFolder.uri.fsPath;
        const projectName = path.basename(rootPath);

        console.log(`Analizando proyecto: ${projectName} en ${rootPath}`);

        const analysis: ProjectAnalysis = {
            projectName,
            rootPath,
            files: [],
            dependencies: [],
            structure: {},
            languages: new Set(),
            frameworks: [],
            totalFiles: 0,
            totalLines: 0,
            analyzedAt: new Date().toISOString()
        };

        try {
            // Analizar estructura de archivos
            await this.analyzeDirectory(rootPath, analysis);

            // Analizar dependencias
            await this.analyzeDependencies(rootPath, analysis);

            // Detectar frameworks y tecnologías
            this.detectFrameworks(analysis);

            console.log(`Análisis completado: ${analysis.totalFiles} archivos, ${analysis.totalLines} líneas`);
            
            return analysis;
        } catch (error) {
            console.error('Error durante el análisis:', error);
            throw error;
        }
    }

    private async analyzeDirectory(dirPath: string, analysis: ProjectAnalysis, relativePath: string = ''): Promise<void> {
        if (analysis.totalFiles >= this.maxFiles) {
            return;
        }

        try {
            const items = await fs.promises.readdir(dirPath, { withFileTypes: true });

            for (const item of items) {
                if (analysis.totalFiles >= this.maxFiles) {
                    break;
                }

                const itemPath = path.join(dirPath, item.name);
                const relativeItemPath = path.join(relativePath, item.name);

                // Verificar si debe excluirse
                if (this.shouldExclude(item.name, relativeItemPath)) {
                    continue;
                }

                if (item.isDirectory()) {
                    await this.analyzeDirectory(itemPath, analysis, relativeItemPath);
                } else if (item.isFile()) {
                    await this.analyzeFile(itemPath, relativeItemPath, analysis);
                }
            }
        } catch (error) {
            console.warn(`No se pudo leer el directorio ${dirPath}:`, error);
        }
    }

    private async analyzeFile(filePath: string, relativePath: string, analysis: ProjectAnalysis): Promise<void> {
        try {
            const stats = await fs.promises.stat(filePath);
            
            // Saltar archivos muy grandes
            if (stats.size > this.maxFileSize) {
                console.warn(`Archivo muy grande omitido: ${relativePath}`);
                return;
            }

            const extension = path.extname(relativePath).toLowerCase();
            const language = this.detectLanguage(extension);
            
            if (language) {
                analysis.languages.add(language);
            }

            const fileInfo: FileInfo = {
                path: relativePath,
                fullPath: filePath,
                size: stats.size,
                extension,
                language,
                lines: 0,
                content: ''
            };

            // Leer contenido para archivos de código
            if (this.isCodeFile(extension)) {
                try {
                    const content = await fs.promises.readFile(filePath, 'utf-8');
                    fileInfo.content = content;
                    fileInfo.lines = content.split('\n').length;
                    analysis.totalLines += fileInfo.lines;
                } catch (error) {
                    console.warn(`No se pudo leer el archivo ${relativePath}:`, error);
                }
            }

            analysis.files.push(fileInfo);
            analysis.totalFiles++;

        } catch (error) {
            console.warn(`Error analizando archivo ${relativePath}:`, error);
        }
    }

    private async analyzeDependencies(rootPath: string, analysis: ProjectAnalysis): Promise<void> {
        // Analizar package.json (Node.js)
        await this.analyzePackageJson(rootPath, analysis);
        
        // Analizar requirements.txt (Python)
        await this.analyzeRequirementsTxt(rootPath, analysis);
        
        // Analizar pom.xml (Maven/Java)
        await this.analyzePomXml(rootPath, analysis);
        
        // Analizar Cargo.toml (Rust)
        await this.analyzeCargoToml(rootPath, analysis);
    }

    private async analyzePackageJson(rootPath: string, analysis: ProjectAnalysis): Promise<void> {
        const packageJsonPath = path.join(rootPath, 'package.json');
        
        try {
            if (fs.existsSync(packageJsonPath)) {
                const content = await fs.promises.readFile(packageJsonPath, 'utf-8');
                const packageJson = JSON.parse(content);
                
                const addDependencies = (deps: any, type: 'production' | 'development' | 'peer') => {
                    if (deps) {
                        Object.entries(deps).forEach(([name, version]) => {
                            analysis.dependencies.push({
                                name,
                                version: version as string,
                                type,
                                ecosystem: 'npm'
                            });
                        });
                    }
                };

                addDependencies(packageJson.dependencies, 'production');
                addDependencies(packageJson.devDependencies, 'development');
                addDependencies(packageJson.peerDependencies, 'peer');
            }
        } catch (error) {
            console.warn('Error analizando package.json:', error);
        }
    }

    private async analyzeRequirementsTxt(rootPath: string, analysis: ProjectAnalysis): Promise<void> {
        const requirementsPath = path.join(rootPath, 'requirements.txt');
        
        try {
            if (fs.existsSync(requirementsPath)) {
                const content = await fs.promises.readFile(requirementsPath, 'utf-8');
                const lines = content.split('\n').filter(line => line.trim() && !line.startsWith('#'));
                
                lines.forEach(line => {
                    const match = line.match(/^([a-zA-Z0-9_-]+)([>=<~!]+.*)?$/);
                    if (match) {
                        analysis.dependencies.push({
                            name: match[1],
                            version: match[2] || '*',
                            type: 'production',
                            ecosystem: 'pip'
                        });
                    }
                });
            }
        } catch (error) {
            console.warn('Error analizando requirements.txt:', error);
        }
    }

    private async analyzePomXml(rootPath: string, analysis: ProjectAnalysis): Promise<void> {
        const pomPath = path.join(rootPath, 'pom.xml');
        
        try {
            if (fs.existsSync(pomPath)) {
                const content = await fs.promises.readFile(pomPath, 'utf-8');
                // Análisis básico de XML - en un proyecto real usaríamos un parser XML
                const dependencyMatches = content.match(/<artifactId>(.*?)<\/artifactId>/g);
                
                if (dependencyMatches) {
                    dependencyMatches.forEach(match => {
                        const name = match.replace(/<\/?artifactId>/g, '');
                        analysis.dependencies.push({
                            name,
                            version: '*',
                            type: 'production',
                            ecosystem: 'maven'
                        });
                    });
                }
            }
        } catch (error) {
            console.warn('Error analizando pom.xml:', error);
        }
    }

    private async analyzeCargoToml(rootPath: string, analysis: ProjectAnalysis): Promise<void> {
        const cargoPath = path.join(rootPath, 'Cargo.toml');
        
        try {
            if (fs.existsSync(cargoPath)) {
                const content = await fs.promises.readFile(cargoPath, 'utf-8');
                // Análisis básico de TOML - en un proyecto real usaríamos un parser TOML
                const lines = content.split('\n');
                let inDependencies = false;
                
                lines.forEach(line => {
                    if (line.trim() === '[dependencies]') {
                        inDependencies = true;
                        return;
                    }
                    
                    if (line.startsWith('[') && line !== '[dependencies]') {
                        inDependencies = false;
                        return;
                    }
                    
                    if (inDependencies && line.includes('=')) {
                        const [name] = line.split('=').map(s => s.trim());
                        if (name && !name.startsWith('#')) {
                            analysis.dependencies.push({
                                name: name.replace(/"/g, ''),
                                version: '*',
                                type: 'production',
                                ecosystem: 'cargo'
                            });
                        }
                    }
                });
            }
        } catch (error) {
            console.warn('Error analizando Cargo.toml:', error);
        }
    }

    private detectFrameworks(analysis: ProjectAnalysis): void {
        const frameworks = new Set<string>();
        
        // Detectar frameworks basados en dependencias
        analysis.dependencies.forEach(dep => {
            const name = dep.name.toLowerCase();
            
            // JavaScript/TypeScript frameworks
            if (name.includes('react')) frameworks.add('React');
            if (name.includes('vue')) frameworks.add('Vue.js');
            if (name.includes('angular')) frameworks.add('Angular');
            if (name.includes('express')) frameworks.add('Express.js');
            if (name.includes('next')) frameworks.add('Next.js');
            if (name.includes('nuxt')) frameworks.add('Nuxt.js');
            
            // Python frameworks
            if (name.includes('django')) frameworks.add('Django');
            if (name.includes('flask')) frameworks.add('Flask');
            if (name.includes('fastapi')) frameworks.add('FastAPI');
            
            // Java frameworks
            if (name.includes('spring')) frameworks.add('Spring');
            
            // Rust frameworks
            if (name.includes('actix')) frameworks.add('Actix');
            if (name.includes('rocket')) frameworks.add('Rocket');
        });
        
        // Detectar frameworks basados en archivos
        analysis.files.forEach(file => {
            const fileName = path.basename(file.path).toLowerCase();
            
            if (fileName === 'dockerfile') frameworks.add('Docker');
            if (fileName === 'docker-compose.yml') frameworks.add('Docker Compose');
            if (fileName.endsWith('.tf')) frameworks.add('Terraform');
            if (fileName === 'kubernetes.yml' || fileName === 'k8s.yml') frameworks.add('Kubernetes');
        });
        
        analysis.frameworks = Array.from(frameworks);
    }

    private shouldExclude(fileName: string, relativePath: string): boolean {
        return this.excludePatterns.some(pattern => {
            if (pattern.includes('*')) {
                const regex = new RegExp(pattern.replace(/\*/g, '.*'));
                return regex.test(fileName) || regex.test(relativePath);
            }
            return fileName === pattern || relativePath.includes(pattern);
        });
    }

    private detectLanguage(extension: string): string | undefined {
        const languageMap: { [key: string]: string } = {
            '.js': 'JavaScript',
            '.jsx': 'JavaScript',
            '.ts': 'TypeScript',
            '.tsx': 'TypeScript',
            '.py': 'Python',
            '.java': 'Java',
            '.c': 'C',
            '.cpp': 'C++',
            '.cc': 'C++',
            '.cxx': 'C++',
            '.cs': 'C#',
            '.php': 'PHP',
            '.rb': 'Ruby',
            '.go': 'Go',
            '.rs': 'Rust',
            '.swift': 'Swift',
            '.kt': 'Kotlin',
            '.scala': 'Scala',
            '.html': 'HTML',
            '.css': 'CSS',
            '.scss': 'SCSS',
            '.sass': 'Sass',
            '.less': 'Less',
            '.json': 'JSON',
            '.xml': 'XML',
            '.yaml': 'YAML',
            '.yml': 'YAML',
            '.toml': 'TOML',
            '.md': 'Markdown',
            '.sh': 'Shell',
            '.bash': 'Bash',
            '.sql': 'SQL'
        };
        
        return languageMap[extension];
    }

    private isCodeFile(extension: string): boolean {
        const codeExtensions = [
            '.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.c', '.cpp', '.cc', '.cxx',
            '.cs', '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.scala', '.html',
            '.css', '.scss', '.sass', '.less', '.json', '.xml', '.yaml', '.yml',
            '.toml', '.md', '.sh', '.bash', '.sql', '.vue', '.svelte'
        ];
        
        return codeExtensions.includes(extension);
    }
}

