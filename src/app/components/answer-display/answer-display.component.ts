import { Component, input, output } from '@angular/core';
import { CodeEditorComponent } from '../code-editor/code-editor.component';
import { TextAnswerComponent } from '../text-answer/text-answer.component';

/**
 * Composant facade qui affiche le bon editeur selon le type de reponse.
 * Delegue a CodeEditorComponent (code) ou TextAnswerComponent (texte).
 */
@Component({
  selector: 'app-answer-display',
  imports: [CodeEditorComponent, TextAnswerComponent],
  template: `
    @if (answerType() === 'code') {
      <app-code-editor
        [language]="language()"
        [value]="value()"
        [readOnly]="readOnly()"
        (valueChange)="valueChange.emit($event)"
      />
    } @else {
      <app-text-answer
        [value]="value()"
        [readOnly]="readOnly()"
        (valueChange)="valueChange.emit($event)"
      />
    }
  `,
})
export class AnswerDisplayComponent {
  readonly answerType = input.required<'code' | 'text'>();
  readonly value = input<string>('');
  readonly language = input<string>('java');
  readonly readOnly = input<boolean>(false);
  readonly valueChange = output<string>();
}
