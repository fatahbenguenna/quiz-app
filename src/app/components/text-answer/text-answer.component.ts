import { Component, input, output } from '@angular/core';

/**
 * Composant de reponse textuelle pour les questions non-code.
 * Design Material simple : bordure, focus anime, label flottant.
 */
@Component({
  selector: 'app-text-answer',
  template: `
    <div class="text-answer" [class.readonly]="readOnly()">
      <textarea
        class="text-answer__input"
        [value]="value()"
        [readOnly]="readOnly()"
        [placeholder]="placeholder()"
        [attr.aria-label]="ariaLabel()"
        (input)="onInput($event)"
      ></textarea>
    </div>
  `,
  styles: [
    `
      .text-answer {
        width: 100%;
        height: 100%;
        min-height: 300px;
        display: flex;
      }

      .text-answer__input {
        width: 100%;
        height: 100%;
        min-height: 300px;
        padding: 16px;
        font-family:
          'Segoe UI',
          system-ui,
          -apple-system,
          sans-serif;
        font-size: 15px;
        line-height: 1.6;
        color: var(--editor-text);
        background: var(--editor-bg);
        border: 1px solid var(--editor-border);
        border-radius: var(--editor-radius);
        resize: vertical;
        transition:
          border-color 0.2s ease,
          box-shadow 0.2s ease;
        outline: none;
      }

      .text-answer__input::placeholder {
        color: var(--editor-placeholder);
      }

      .text-answer__input:focus {
        border-color: var(--editor-focus-border);
        box-shadow: 0 0 0 3px var(--editor-focus-ring);
      }

      .text-answer.readonly .text-answer__input {
        background: var(--editor-readonly-bg);
        color: var(--editor-readonly-text);
        cursor: default;
        resize: none;
      }
    `,
  ],
})
export class TextAnswerComponent {
  readonly value = input<string>('');
  readonly readOnly = input<boolean>(false);
  readonly placeholder = input<string>('Saisissez votre réponse ici...');
  readonly ariaLabel = input<string>('Zone de réponse');
  readonly valueChange = output<string>();

  onInput(event: Event): void {
    const target = event.target as HTMLTextAreaElement;
    this.valueChange.emit(target.value);
  }
}
