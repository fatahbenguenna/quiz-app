import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  effect,
  input,
  output,
} from '@angular/core';

declare const monaco: any;

/**
 * Composant wrapper autour de Monaco Editor.
 * Fournit l'auto-complétion et la détection d'erreurs de syntaxe
 * sans exécution de code.
 */
@Component({
  selector: 'app-code-editor',
  template: `<div #editorContainer class="editor-container"></div>`,
  styles: [
    `
      .editor-container {
        width: 100%;
        height: 100%;
        min-height: 300px;
        border: 1px solid var(--editor-border);
        border-radius: var(--editor-radius);
        overflow: hidden;
      }
    `,
  ],
})
export class CodeEditorComponent implements OnInit, OnDestroy {
  /** Langage pour la coloration et l'auto-complétion */
  readonly language = input<string>('java');

  /** Contenu initial de l'éditeur */
  readonly value = input<string>('');

  /** Mode lecture seule (pour la vue interviewer) */
  readonly readOnly = input<boolean>(false);

  /** Thème de l'éditeur */
  readonly theme = input<string>('vs-light');

  /** Émis à chaque modification du contenu */
  readonly valueChange = output<string>();

  @ViewChild('editorContainer', { static: true })
  private editorContainer!: ElementRef<HTMLDivElement>;

  private editor: any;
  private changeDisposable: any;

  constructor() {
    // Réagir aux changements de readOnly
    effect(() => {
      const ro = this.readOnly();
      if (this.editor) {
        this.editor.updateOptions({ readOnly: ro });
      }
    });
  }

  ngOnInit(): void {
    this.loadMonaco();
  }

  ngOnDestroy(): void {
    this.changeDisposable?.dispose();
    this.editor?.dispose();
  }

  private loadMonaco(): void {
    if (typeof monaco !== 'undefined') {
      this.initEditor();
      return;
    }

    const script = document.createElement('script');
    const basePath = 'assets/monaco/vs';

    // Configurer le chemin des workers AMD
    (window as any).require = { paths: { vs: basePath } };

    script.src = `${basePath}/loader.js`;
    script.onload = () => {
      (window as any).require(['vs/editor/editor.main'], () => {
        this.initEditor();
      });
    };
    document.head.appendChild(script);
  }

  private initEditor(): void {
    this.editor = monaco.editor.create(this.editorContainer.nativeElement, {
      value: this.value(),
      language: this.resolveLanguage(this.language()),
      theme: this.theme(),
      readOnly: this.readOnly(),
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      fontSize: 14,
      lineNumbers: 'on',
      automaticLayout: true,
      tabSize: 4,
      wordWrap: 'on',
      suggestOnTriggerCharacters: true,
      quickSuggestions: true,
      parameterHints: { enabled: true },
    });

    this.changeDisposable = this.editor.onDidChangeModelContent(() => {
      this.valueChange.emit(this.editor.getValue());
    });
  }

  /**
   * Mappe les noms de technologie courants vers les IDs de langage Monaco.
   */
  private resolveLanguage(tech: string): string {
    const mapping: Record<string, string> = {
      java: 'java',
      javascript: 'javascript',
      typescript: 'typescript',
      python: 'python',
      csharp: 'csharp',
      'c#': 'csharp',
      sql: 'sql',
      html: 'html',
      css: 'css',
      json: 'json',
      xml: 'xml',
      yaml: 'yaml',
      shell: 'shell',
      bash: 'shell',
      go: 'go',
      rust: 'rust',
      php: 'php',
      ruby: 'ruby',
      kotlin: 'kotlin',
      swift: 'swift',
      scala: 'scala',
    };
    return mapping[tech.toLowerCase()] ?? 'plaintext';
  }
}
