# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Projet

Application frontend Angular pour SAII Quiz — une plateforme de quiz technique pour évaluer les candidats. Le candidat accède à une session via un token unique, répond à des questions de code dans un éditeur Monaco Editor intégré, et ses réponses sont envoyées à une API backend (Spring Boot sur `localhost:8080`).

## Commandes

```bash
npm start          # Démarre le serveur de développement (port 4200, proxy vers localhost:8080)
npm run build      # Build de production (sortie dans dist/)
npm run watch      # Build en mode watch (développement)
npx prettier --write <fichiers>  # Formatage (config dans package.json)
```

## Stack technique

- **Angular 21** avec standalone components (pas de NgModules)
- **TypeScript 5.9** en mode strict
- **SCSS** pour les styles (inline par défaut via schematics, sauf `SessionComponent` qui utilise un fichier externe)
- **Monaco Editor** chargé dynamiquement via AMD loader — assets copiés depuis `node_modules/monaco-editor/min/vs` vers `assets/monaco/vs` via `angular.json` (pas ESM)
- **RxJS** pour la communication HTTP
- **Prettier** configuré dans `package.json` (100 chars, single quotes, parser angular pour HTML)

## Architecture

```
doc/
├── GUIDE_DEV_LOCAL.md               # Guide de démarrage local + commandes curl pour créer des sessions de test
src/
├── main.ts                          # Bootstrap avec standalone App
├── styles.scss                      # Reset CSS global + design tokens (--editor-*)
├── app/
│   ├── app.ts                       # Composant racine (router-outlet uniquement)
│   ├── app.config.ts                # Providers : router, httpClient
│   ├── app.routes.ts                # Routes : / (admin), /session/:token (candidat), lazy-loaded
│   ├── services/
│   │   └── session.service.ts       # Client HTTP pour l'API sessions (listing admin + candidat)
│   ├── components/
│   │   ├── answer-display/          # Facade : branche vers code-editor ou text-answer selon answerType
│   │   ├── code-editor/             # Wrapper Monaco Editor (chargement AMD dynamique)
│   │   └── text-answer/             # Textarea Material pour les questions non-code
│   └── pages/
│       ├── admin/                   # Tableau de bord admin (connexion API key + liste sessions)
│       └── session/                 # Page principale du quiz (3 vues selon le statut)
```

### Flux principal

**Admin** (page d'accueil `/`) :
1. L'admin saisit la clé API → `GET /api/sessions` (Bearer token) → liste des sessions
2. Clic sur une session → navigation vers `/session/:token`
3. Bouton "Copier le lien" pour partager l'URL candidat

**Candidat** (`/session/:token`) :
1. Le candidat arrive sur `/session/:token`
2. `SessionService.getSession()` charge les détails depuis `GET /api/sessions/:token`
3. Selon `status` de la session :
   - `pending` → écran d'accueil avec instructions + bouton "Commencer"
   - `in_progress` → interface quiz avec timer, navigation entre questions, éditeur Monaco (questions code) ou textarea (questions texte)
   - `completed` → vue review avec réponse candidat vs réponse attendue côte à côte

### API Backend (proxy vers localhost:8080)

- `GET /api/sessions` → liste toutes les sessions (protégé par clé API)
- `GET /api/sessions/:token` → détails session + questions
- `POST /api/sessions/:token/start` → démarrer la session
- `POST /api/sessions/:token/answers` → soumettre une réponse `{ questionId, candidateAnswer }`
- `POST /api/sessions/:token/complete` → finaliser la session

### Modèle de données clé

- `SessionSummary` : résumé session pour le listing admin (id, token, sessionUrl, quizTitle, candidateName, status, createdAt)
- `SessionDetail` : session avec quiz metadata + tableau de `SessionQuestion[]`
- `SessionQuestion` : question avec technology, difficultyScore, answerType (`code` | `text`), expectedAnswer, candidateAnswer

## Conventions

### Angular APIs modernes (Angular 21)

- `input()` / `output()` (signal-based) au lieu des décorateurs `@Input()` / `@Output()`
- `inject()` au lieu de l'injection par constructeur
- `@if` / `@for` / `@else` (built-in control flow) au lieu de `*ngIf` / `*ngFor`
- `takeUntil(destroy$)` pour le cleanup des subscriptions ; `take(1)` pour les requêtes fire-and-forget qui doivent aboutir même si le composant est détruit

### Général

- Les commentaires et messages UI sont en **français**
- Noms de variables/classes/fonctions en **anglais**
- Composants Angular : préfixe `app-`
- Schematics configurés avec `inlineTemplate: true` et `inlineStyle: true` par défaut
- Gestion du state local avec Angular Signals (`signal()`, `computed()`)
- Pas de store global (NgRx) — état local dans le composant de page
- Proxy de développement configuré dans `proxy.conf.json` (toutes les requêtes `/api` → `localhost:8080`)

## Gotchas

- **Pas de tests** : `skipTests: true` dans tous les schematics Angular, pas de framework de tests configuré. Déviation assumée par rapport au CLAUDE.md global (TDD).
- **Pas d'ESLint** : seul Prettier est configuré. Lancer `npx prettier --write` avant de committer.
- **`noPropertyAccessFromIndexSignature`** : activé dans `tsconfig.json` — accéder aux propriétés d'un `Record<string, X>` avec `obj['key']`, pas `obj.key`.
- **Monaco `declare const`** : la global `monaco` est déclarée via `declare const monaco: any` dans chaque composant qui l'utilise (pas de typings).
