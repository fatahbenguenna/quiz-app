import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface TechPrerequisite {
  technology: string;
  seniority: string;
}

export interface MatchRequest {
  jobTitle: string;
  prerequisites: TechPrerequisite[];
  maxQuestions: number | null;
}

export interface SessionDetail {
  sessionId: number;
  token: string;
  status: 'pending' | 'in_progress' | 'completed';
  candidateName: string;
  startedAt: string | null;
  completedAt: string | null;
  quiz: {
    id: number;
    title: string;
    description: string;
    targetSeniority: string;
    durationMinutes: number;
  };
  questions: SessionQuestion[];
}

export interface SessionSummary {
  id: number;
  token: string;
  sessionUrl: string;
  quizId: number;
  quizTitle: string;
  candidateName: string;
  status: 'pending' | 'in_progress' | 'completed';
  createdAt: string;
}

export interface EvaluationCriterion {
  label: string;
  weight: number;
}

export interface CriterionResult {
  label: string;
  weight: number;
  checked: boolean;
}

export interface EvaluationResponse {
  id: number;
  questionId: number;
  questionText: string;
  candidateAnswer: string | null;
  aiScore: number | null;
  aiFeedback: string | null;
  criteriaResults: CriterionResult[];
  interviewerScore: number | null;
  interviewerComment: string | null;
  scoreSource: 'ai' | 'interviewer';
  status: 'pending' | 'scored' | 'failed';
  failureReason: string | null;
  scoredAt: string | null;
}

export interface SessionQuestion {
  questionId: number;
  position: number;
  technology: string;
  targetVersion: string | null;
  seniorityLevel: string;
  question: string;
  expectedAnswer: string;
  explanation: string;
  evaluationCriteria: EvaluationCriterion[];
  difficultyScore: number;
  answerType: 'code' | 'text';
  candidateAnswer: string | null;
}

/**
 * Mapping des niveaux RH vers les codes séniorité API.
 * Format attendu : "Niveau 1 (Junior)", "Niveau 2 (Confirmé)", "Niveau 3 (Senior)"
 */
const SENIORITY_MAP: Record<string, string> = {
  '1': 'junior',
  '2': 'confirme',
  '3': 'senior',
};

const DEFAULT_SENIORITY = 'confirme';

/**
 * "Niveau 2 (Confirmé)" → "confirme"
 * Accepte aussi directement un code séniorité ("senior", "junior", etc.)
 */
export function parseSeniority(label: string): string {
  const match = label.match(/Niveau\s+(\d)/i);
  if (match) {
    return SENIORITY_MAP[match[1]] ?? DEFAULT_SENIORITY;
  }
  return label.trim() || DEFAULT_SENIORITY;
}

/**
 * "Java 11;Spring Boot 2.1;GiT;Jira/Confluence10" →
 * [{ technology: "Java", seniority: "confirme" }, ...]
 *
 * Supprime les versions numériques en fin de nom.
 */
export function parsePrerequisites(raw: string, seniority: string): TechPrerequisite[] {
  return raw
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((s) => ({
      technology: s.replace(/\s*[\d.]+$/, '').trim(),
      seniority,
    }));
}

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/sessions';

  listSessions(apiKey: string): Observable<SessionSummary[]> {
    const headers = new HttpHeaders({ Authorization: `Bearer ${apiKey}` });
    return this.http.get<SessionSummary[]>(this.baseUrl, { headers });
  }

  downloadQuizPdf(quizId: number, apiKey: string): Observable<Blob> {
    const headers = new HttpHeaders({ Authorization: `Bearer ${apiKey}` });
    return this.http.get(`/api/quiz/${quizId}/pdf`, { headers, responseType: 'blob' });
  }

  generateQuizPdf(request: MatchRequest, apiKey: string): Observable<Blob> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    });
    return this.http.post('/api/quiz/match/pdf', request, { headers, responseType: 'blob' });
  }

  getSession(token: string): Observable<SessionDetail> {
    return this.http.get<SessionDetail>(`${this.baseUrl}/${token}`);
  }

  startSession(token: string): Observable<SessionDetail> {
    return this.http.post<SessionDetail>(`${this.baseUrl}/${token}/start`, {});
  }

  submitAnswer(token: string, questionId: number, candidateAnswer: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${token}/answers`, {
      questionId,
      candidateAnswer,
    });
  }

  completeSession(token: string): Observable<SessionDetail> {
    return this.http.post<SessionDetail>(`${this.baseUrl}/${token}/complete`, {});
  }

  /** Recupere les evaluations IA d'une session (admin uniquement) */
  getEvaluations(sessionId: number, apiKey: string): Observable<EvaluationResponse[]> {
    const headers = new HttpHeaders({ Authorization: `Bearer ${apiKey}` });
    return this.http.get<EvaluationResponse[]>(
      `/api/admin/sessions/${sessionId}/evaluations`, { headers });
  }

  /** Re-declenche le scoring IA pour les evaluations en echec */
  retriggerScoring(sessionId: number, apiKey: string): Observable<void> {
    const headers = new HttpHeaders({ Authorization: `Bearer ${apiKey}` });
    return this.http.post<void>(
      `/api/admin/sessions/${sessionId}/evaluations/score`, {}, { headers });
  }

  /** Override le score d'une evaluation par l'interviewer */
  overrideScore(sessionId: number, evaluationId: number, score: number,
                comment: string | null, apiKey: string): Observable<EvaluationResponse> {
    const headers = new HttpHeaders({ Authorization: `Bearer ${apiKey}` });
    return this.http.put<EvaluationResponse>(
      `/api/admin/sessions/${sessionId}/evaluations/${evaluationId}/override`,
      { score, comment }, { headers });
  }
}
