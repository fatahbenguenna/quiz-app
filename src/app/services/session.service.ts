import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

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

export interface SessionQuestion {
  questionId: number;
  position: number;
  technology: string;
  targetVersion: string | null;
  seniorityLevel: string;
  question: string;
  expectedAnswer: string;
  explanation: string;
  difficultyScore: number;
  answerType: 'code' | 'text';
  candidateAnswer: string | null;
}

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/sessions';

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
}
