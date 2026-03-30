import { Component, OnDestroy, OnInit, inject, signal, computed } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subject, takeUntil, take } from 'rxjs';
import {
  SessionDetail,
  SessionQuestion,
  SessionService,
  EvaluationCriterion,
  EvaluationResponse,
} from '../../services/session.service';
import { AnswerDisplayComponent } from '../../components/answer-display/answer-display.component';
import { DatePipe, NgClass } from '@angular/common';

@Component({
  selector: 'app-session',
  imports: [AnswerDisplayComponent, DatePipe, NgClass],
  templateUrl: './session.component.html',
  styleUrl: './session.component.scss',
})
export class SessionComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly sessionService = inject(SessionService);
  private readonly destroy$ = new Subject<void>();

  readonly session = signal<SessionDetail | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly currentQuestionIndex = signal(0);
  readonly submitting = signal(false);

  /** Réponses locales du candidat (index par questionId) */
  readonly answers = signal<Record<number, string>>({});

  /** Temps restant en secondes */
  readonly remainingSeconds = signal<number | null>(null);

  /** Criteres d'evaluation coches par l'interviewer (cle = "questionId:criterionIndex") */
  readonly checkedCriteria = signal<Record<string, boolean>>({});

  /** Evaluations IA chargees depuis l'API admin (indexees par questionId) */
  readonly evaluations = signal<Record<number, EvaluationResponse>>({});
  readonly evaluationsLoading = signal(false);
  readonly scoringTriggering = signal(false);

  /** Cle API admin (lue depuis sessionStorage) */
  private readonly apiKey = sessionStorage.getItem('saii-admin-api-key') ?? '';

  /** True si l'utilisateur est un admin (apiKey presente) */
  readonly isAdmin = this.apiKey.length > 0;

  readonly currentQuestion = computed(() => {
    const s = this.session();
    if (!s) return null;
    return s.questions[this.currentQuestionIndex()] ?? null;
  });

  readonly progress = computed(() => {
    const s = this.session();
    if (!s) return 0;
    const answered = Object.keys(this.answers()).length;
    return Math.round((answered / s.questions.length) * 100);
  });

  readonly formattedTime = computed(() => {
    const secs = this.remainingSeconds();
    if (secs === null) return null;
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  });

  private timerInterval: ReturnType<typeof setInterval> | null = null;
  private token = '';

  ngOnInit(): void {
    this.token = this.route.snapshot.paramMap.get('token') ?? '';
    if (!this.token) {
      this.error.set('Token de session manquant');
      this.loading.set(false);
      return;
    }
    this.loadSession();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.stopTimer();
  }

  startQuiz(): void {
    this.loading.set(true);
    this.sessionService
      .startSession(this.token)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (detail) => {
          this.session.set(detail);
          this.initAnswers(detail);
          this.startTimer(detail);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(err.error?.detail ?? 'Erreur lors du démarrage');
          this.loading.set(false);
        },
      });
  }

  goToQuestion(index: number): void {
    const s = this.session();
    if (!s || index < 0 || index >= s.questions.length) return;
    this.saveCurrentAnswer();
    this.currentQuestionIndex.set(index);
  }

  nextQuestion(): void {
    this.goToQuestion(this.currentQuestionIndex() + 1);
  }

  previousQuestion(): void {
    this.goToQuestion(this.currentQuestionIndex() - 1);
  }

  onAnswerChange(questionId: number, value: string): void {
    this.answers.update((prev) => ({ ...prev, [questionId]: value }));
  }

  saveCurrentAnswer(): void {
    const q = this.currentQuestion();
    if (!q) return;
    const currentAnswers = this.answers();
    // Ne rien envoyer si le candidat n'a jamais interagi avec cette question
    if (!(q.questionId in currentAnswers)) return;

    this.sessionService
      .submitAnswer(this.token, q.questionId, currentAnswers[q.questionId])
      .pipe(takeUntil(this.destroy$))
      .subscribe();
  }

  completeQuiz(): void {
    this.saveCurrentAnswer();
    this.submitting.set(true);

    // take(1) au lieu de takeUntil(destroy$) pour garantir que la finalisation
    // aboutit meme si le composant est detruit (ex: timeout du timer)
    this.sessionService
      .completeSession(this.token)
      .pipe(take(1))
      .subscribe({
        next: (detail) => {
          this.session.set(detail);
          this.stopTimer();
          this.submitting.set(false);
          if (this.isAdmin) {
            // Charger les evaluations apres un delai pour laisser le scoring async demarrer
            setTimeout(() => this.loadEvaluations(), 5000);
          }
        },
        error: (err) => {
          this.error.set(err.error?.detail ?? 'Erreur lors de la finalisation');
          this.submitting.set(false);
        },
      });
  }

  isQuestionAnswered(questionId: number): boolean {
    const answer = this.answers()[questionId];
    return !!answer && answer.trim().length > 0;
  }

  /** Coche/decoche un critere d'evaluation pour une question */
  toggleCriterion(questionId: number, criterionIndex: number): void {
    const key = `${questionId}:${criterionIndex}`;
    this.checkedCriteria.update((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }

  /** Verifie si un critere est coche */
  isCriterionChecked(questionId: number, criterionIndex: number): boolean {
    return this.checkedCriteria()[`${questionId}:${criterionIndex}`] ?? false;
  }

  /** Calcule le score d'une question (points obtenus / points totaux, en %) */
  questionScore(question: SessionQuestion): number | null {
    if (!question.evaluationCriteria || question.evaluationCriteria.length === 0) {
      return null;
    }
    const totalWeight = question.evaluationCriteria.reduce((sum, c) => sum + c.weight, 0);
    if (totalWeight === 0) return null;

    const earnedWeight = question.evaluationCriteria.reduce(
      (sum, c, i) => sum + (this.isCriterionChecked(question.questionId, i) ? c.weight : 0),
      0,
    );
    return Math.round((earnedWeight / totalWeight) * 100);
  }

  /** Retourne l'evaluation IA pour une question donnee */
  getEvaluation(questionId: number): EvaluationResponse | null {
    return this.evaluations()[questionId] ?? null;
  }

  /** Score effectif d'une question : interviewer si override, sinon IA, sinon score manuel */
  effectiveQuestionScore(questionId: number): number | null {
    const evaluation = this.getEvaluation(questionId);
    if (!evaluation) {
      const question = this.session()?.questions.find((q) => q.questionId === questionId);
      return question ? this.questionScore(question) : null;
    }
    if (evaluation.scoreSource === 'interviewer' && evaluation.interviewerScore !== null) {
      return evaluation.interviewerScore;
    }
    return evaluation.aiScore;
  }

  /** Score global effectif (moyenne des scores effectifs) */
  effectiveGlobalScore(): number | null {
    const evals = Object.values(this.evaluations());
    const scored = evals.filter((e) => e.status === 'scored' || e.interviewerScore !== null);
    if (scored.length === 0) return null;

    const total = scored.reduce((sum, e) => {
      const score =
        e.scoreSource === 'interviewer' && e.interviewerScore !== null
          ? e.interviewerScore
          : (e.aiScore ?? 0);
      return sum + score;
    }, 0);
    return Math.round(total / scored.length);
  }

  /** Nombre d'evaluations par statut */
  evaluationStats(): { scored: number; pending: number; failed: number } {
    const evals = Object.values(this.evaluations());
    return {
      scored: evals.filter((e) => e.status === 'scored').length,
      pending: evals.filter((e) => e.status === 'pending').length,
      failed: evals.filter((e) => e.status === 'failed').length,
    };
  }

  /** Charge les evaluations IA depuis l'API admin */
  loadEvaluations(): void {
    const s = this.session();
    if (!s || !this.isAdmin) return;
    this.evaluationsLoading.set(true);

    this.sessionService
      .getEvaluations(s.sessionId, this.apiKey)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (evals) => {
          const byQuestionId: Record<number, EvaluationResponse> = {};
          for (const e of evals) {
            byQuestionId[e.questionId] = e;
          }
          this.evaluations.set(byQuestionId);
          this.initCheckedCriteriaFromAi(evals);
          this.evaluationsLoading.set(false);
        },
        error: () => this.evaluationsLoading.set(false),
      });
  }

  /** Re-declenche le scoring IA pour les evaluations en echec */
  retriggerScoring(): void {
    const s = this.session();
    if (!s || !this.isAdmin) return;
    this.scoringTriggering.set(true);

    this.sessionService
      .retriggerScoring(s.sessionId, this.apiKey)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.scoringTriggering.set(false);
          // Recharger les evaluations apres un delai pour laisser le scoring demarrer
          setTimeout(() => this.loadEvaluations(), 3000);
        },
        error: () => this.scoringTriggering.set(false),
      });
  }

  /** Initialise les checkboxes depuis les resultats IA */
  private initCheckedCriteriaFromAi(evals: EvaluationResponse[]): void {
    const checked: Record<string, boolean> = {};
    for (const e of evals) {
      if (e.criteriaResults) {
        for (let i = 0; i < e.criteriaResults.length; i++) {
          checked[`${e.questionId}:${i}`] = e.criteriaResults[i].checked;
        }
      }
    }
    this.checkedCriteria.set(checked);
  }

  /** Calcule le score global (moyenne ponderee de toutes les questions avec criteres) */
  globalScore(): number | null {
    const s = this.session();
    if (!s) return null;

    const questionsWithCriteria = s.questions.filter(
      (q) => q.evaluationCriteria && q.evaluationCriteria.length > 0,
    );
    if (questionsWithCriteria.length === 0) return null;

    let totalWeight = 0;
    let earnedWeight = 0;

    for (const q of questionsWithCriteria) {
      for (let i = 0; i < q.evaluationCriteria.length; i++) {
        const c = q.evaluationCriteria[i];
        totalWeight += c.weight;
        if (this.isCriterionChecked(q.questionId, i)) {
          earnedWeight += c.weight;
        }
      }
    }

    return totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : null;
  }

  private loadSession(): void {
    this.sessionService
      .getSession(this.token)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (detail) => {
          this.session.set(detail);
          this.initAnswers(detail);
          if (detail.status === 'in_progress') {
            this.startTimer(detail);
          }
          if (detail.status === 'completed' && this.isAdmin) {
            this.loadEvaluations();
          }
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(err.error?.detail ?? 'Session introuvable');
          this.loading.set(false);
        },
      });
  }

  private initAnswers(detail: SessionDetail): void {
    const existing: Record<number, string> = {};
    for (const q of detail.questions) {
      if (q.candidateAnswer) {
        existing[q.questionId] = q.candidateAnswer;
      }
    }
    this.answers.set(existing);
  }

  private startTimer(detail: SessionDetail): void {
    if (!detail.startedAt || !detail.quiz.durationMinutes) return;
    this.stopTimer();

    const startedAt = new Date(detail.startedAt).getTime();
    const durationMs = detail.quiz.durationMinutes * 60 * 1000;
    const endTime = startedAt + durationMs;

    this.timerInterval = setInterval(() => {
      const remaining = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
      this.remainingSeconds.set(remaining);

      if (remaining <= 0) {
        this.stopTimer();
        this.completeQuiz();
      }
    }, 1000);
  }

  private stopTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }
}
