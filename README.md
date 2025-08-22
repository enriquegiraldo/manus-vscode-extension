Your `README.md` file is actually a very comprehensive and well-structured technical document. However, for a GitHub `README` that is meant to be a quick overview for potential users, it's too long. A good `README` should be a concise summary that explains what the project is, why it's useful, how to get started, and what its key features are.

Here is a corrected and more concise version of your `README.md` tailored for a GitHub repository.

-----

# 🤖 Manus AI Assistant: Agente de Desarrollo para VS Code

Un agente de desarrollo de software avanzado para Visual Studio Code. **Manus AI** analiza, comprende y genera código en contexto, integrándose directamente con tu flujo de trabajo de desarrollo para mejorar la productividad y la calidad del código.

## 🚀 Características Principales

  * **Análisis Completo del Proyecto:** Manus AI puede analizar miles de líneas de código para comprender la estructura completa de la aplicación, dependencias, frameworks y patrones de diseño.
  * **Generación de Código Contextual:** Genera código que no solo es sintácticamente correcto, sino que también se adhiere a las convenciones y arquitectura de tu proyecto.
  * **Asistencia en Tiempo Real:** Ofrece autocompletado inteligente y sugerencias de refactorización.
  * **Chat Interactivo:** Un panel de chat integrado en VS Code te permite interactuar con Manus AI para obtener explicaciones detalladas y asistencia contextual.
  * **Arquitectura Modular:** El sistema se compone de una extensión de VS Code (TypeScript), un backend API (Flask) y una interfaz web (React), lo que garantiza escalabilidad y facilidad de mantenimiento.

## 🛠️ Guía de Instalación y Uso

### Requisitos del Sistema

  * **Visual Studio Code:** Versión 1.70.0 o superior.
  * **Node.js:** Versión 16.0.0 o superior.
  * **Python:** Versión 3.8.0 o superior.

### Instalación Paso a Paso

1.  **Clona el repositorio:**

    ```bash
    git clone https://github.com/enriquegiraldo/manus-vscode-extension.git
    cd manus-vscode-extension
    ```

2.  **Configura e inicia el Backend:**

    ```bash
    cd backend
    python3 -m venv venv
    source venv/bin/activate # o venv\Scripts\activate en Windows
    pip install -r requirements.txt
    python3 src/main.py
    ```

3.  **Configura y compila la Extensión de VS Code:**

    ```bash
    cd ../extension
    npm install
    npm run compile
    ```

4.  **Instala la Extensión en VS Code:**

      * Genera el paquete `.vsix`:
        ```bash
        vsce package
        ```
      * Abre VS Code, ve a la pestaña de Extensiones (`Ctrl+Shift+X`), haz clic en los tres puntos (`...`) y selecciona **"Install from VSIX..."**. Elige el archivo `manus-vscode-extension-1.0.0.vsix` que se generó.

### Comandos de Uso Básico

  * **Analizar Proyecto Completo:** `Ctrl+Shift+M` (o `Cmd+Shift+M` en Mac).
  * **Abrir Chat de Manus:** Abre la paleta de comandos (`Ctrl+Shift+P`) y busca "Manus: Abrir Chat".
  * **Explicar Código Seleccionado:** Selecciona un fragmento de código, haz clic derecho y elige "Manus: Explicar Código Seleccionado".

## 📄 Licencia

Este proyecto está bajo la licencia **Apache-2.0 License**.

## 🤝 Contribuciones

Agradecemos cualquier contribución para mejorar este proyecto. Si deseas colaborar, por favor abre un *issue* o envía un *pull request*.