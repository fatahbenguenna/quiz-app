import { Component, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import {
  SessionService,
  SessionSummary,
  parsePrerequisites,
  parseSeniority,
} from '../../services/session.service';
import { take } from 'rxjs';

const API_KEY_STORAGE_KEY = 'saii-admin-api-key';

@Component({
  selector: 'app-admin',
  imports: [FormsModule, DatePipe],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.scss',
})
export class AdminComponent {
  private readonly sessionService = inject(SessionService);
  private readonly router = inject(Router);

  readonly apiKey = signal(sessionStorage.getItem(API_KEY_STORAGE_KEY) ?? '');
  readonly authenticated = signal(false);
  readonly sessions = signal<SessionSummary[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly showGenerateForm = signal(false);
  readonly generating = signal(false);
  readonly jobTitle = signal('');
  readonly maxQuestions = signal<number | null>(null);
  readonly rawPrerequisites = signal('');
  readonly seniorityLabel = signal('confirme');

  readonly seniorityOptions = ['debutant', 'junior', 'confirme', 'senior', 'expert', 'architecte'];

  readonly sessionsByStatus = computed(() => {
    const all = this.sessions();
    return {
      pending: all.filter((s) => s.status === 'pending').length,
      inProgress: all.filter((s) => s.status === 'in_progress').length,
      completed: all.filter((s) => s.status === 'completed').length,
      total: all.length,
    };
  });

  login(): void {
    const key = this.apiKey().trim();
    if (!key) return;

    this.loading.set(true);
    this.error.set(null);

    this.sessionService
      .listSessions(key)
      .pipe(take(1))
      .subscribe({
        next: (sessions) => {
          sessionStorage.setItem(API_KEY_STORAGE_KEY, key);
          this.authenticated.set(true);
          this.sessions.set(sessions);
          this.loading.set(false);
        },
        error: (err) => {
          if (err.status === 401 || err.status === 403) {
            this.error.set('Clé API invalide');
          } else {
            this.error.set('Erreur de connexion au serveur');
          }
          this.loading.set(false);
        },
      });
  }

  logout(): void {
    sessionStorage.removeItem(API_KEY_STORAGE_KEY);
    this.apiKey.set('');
    this.authenticated.set(false);
    this.sessions.set([]);
  }

  refresh(): void {
    this.loading.set(true);
    this.sessionService
      .listSessions(this.apiKey())
      .pipe(take(1))
      .subscribe({
        next: (sessions) => {
          this.sessions.set(sessions);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Erreur lors du rafraîchissement');
          this.loading.set(false);
        },
      });
  }

  openSession(token: string): void {
    this.router.navigate(['/session', token]);
  }

  copyLink(sessionUrl: string, event: Event): void {
    event.stopPropagation();
    navigator.clipboard.writeText(sessionUrl);
  }

  downloadPdf(quizId: number, quizTitle: string, event: Event): void {
    event.stopPropagation();
    this.sessionService
      .downloadQuizPdf(quizId, this.apiKey())
      .pipe(take(1))
      .subscribe({
        next: (blob) => {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `${quizTitle}.pdf`;
          link.click();
          URL.revokeObjectURL(url);
        },
        error: () => {
          this.error.set('Erreur lors du téléchargement du PDF');
        },
      });
  }

  toggleGenerateForm(): void {
    this.showGenerateForm.update((v) => !v);
  }

  generatePdf(): void {
    const seniority = parseSeniority(this.seniorityLabel());
    const prereqs = parsePrerequisites(this.rawPrerequisites(), seniority);
    if (!this.jobTitle().trim() || prereqs.length === 0) return;

    this.generating.set(true);
    this.error.set(null);

    this.sessionService
      .generateQuizPdf(
        {
          jobTitle: this.jobTitle(),
          prerequisites: prereqs,
          maxQuestions: this.maxQuestions(),
        },
        this.apiKey(),
      )
      .pipe(take(1))
      .subscribe({
        next: (blob) => {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `${this.jobTitle()}.pdf`;
          link.click();
          URL.revokeObjectURL(url);
          this.generating.set(false);
        },
        error: (err) => {
          if (err.status === 404) {
            this.error.set('Aucune question trouvée pour ces prérequis');
          } else {
            this.error.set('Erreur lors de la génération du PDF');
          }
          this.generating.set(false);
        },
      });
  }

  statusLabel(status: string): string {
    const labels: Record<string, string> = {
      pending: 'En attente',
      in_progress: 'En cours',
      completed: 'Terminée',
    };
    return labels[status] ?? status;
  }
}
