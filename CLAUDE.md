# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Projet

Application frontend Angular pour SAII Quiz — une plateforme de quiz technique pour évaluer les candidats. Le candidat accède à une session via un token unique, répond à des questions de code dans un éditeur Monaco Editor intégré, et ses réponses sont envoyées à une API backend (Spring Boot sur `localhost:8080`).

## Commandes

```bash
npm start          # Démarre le serveur de développement (port 4200, proxy vers localhost:8080)
npm run build      # Build de production (sortie dans dist/)
npm run watch      # Build en mode watch (développement)
```

Pas de framework de tests configuré (les schematics Angular ont `skipTests: true` pour tous les types de fichiers).

## Stack technique

- **Angular 21** avec standalone components (pas de NgModules)
- **TypeScript 5.9** en mode strict
- **SCSS** pour les styles (inline par défaut via schematics, sauf `SessionComponent` qui utilise un fichier externe)
- **Monaco Editor** chargé dynamiquement via AMD loader (`assets/monaco/vs`)
- **RxJS** pour la communication HTTP
- **Prettier** configuré dans `package.json` (100 chars, single quotes, parser angular pour HTML)

## Architecture

```
src/
├── main.ts                          # Bootstrap avec standalone App
├── styles.scss                      # Reset CSS global
├── app/
│   ├── app.ts                       # Composant racine (router-outlet uniquement)
│   ├── app.config.ts                # Providers : router, httpClient
│   ├── app.routes.ts                # Route unique : /session/:token (lazy-loaded)
│   ├── services/
│   │   └── session.service.ts       # Client HTTP pour l'API sessions
│   ├── components/
│   │   ├── code-editor/             # Wrapper Monaco Editor (chargement AMD dynamique)
│   │   └── text-answer/             # Textarea Material pour les questions non-code
│   └── pages/
│       └── session/                 # Page principale du quiz (3 vues selon le statut)
```

### Flux principal

1. Le candidat arrive sur `/session/:token`
2. `SessionService.getSession()` charge les détails depuis `GET /api/sessions/:token`
3. Selon `status` de la session :
   - `pending` → écran d'accueil avec instructions + bouton "Commencer"
   - `in_progress` → interface quiz avec timer, navigation entre questions, éditeur Monaco (questions code) ou textarea (questions texte)
   - `completed` → vue review avec réponse candidat vs réponse attendue côte à côte

### API Backend (proxy vers localhost:8080)

- `GET /api/sessions/:token` → détails session + questions
- `POST /api/sessions/:token/start` → démarrer la session
- `POST /api/sessions/:token/answers` → soumettre une réponse `{ questionId, candidateAnswer }`
- `POST /api/sessions/:token/complete` → finaliser la session

### Modèle de données clé

- `SessionDetail` : session avec quiz metadata + tableau de `SessionQuestion[]`
- `SessionQuestion` : question avec technology, difficultyScore, answerType (`code` | `text`), expectedAnswer, candidateAnswer

## Conventions

- Les commentaires et messages UI sont en **français**
- Noms de variables/classes/fonctions en **anglais**
- Composants Angular : préfixe `app-`
- Schematics configurés avec `inlineTemplate: true` et `inlineStyle: true` par défaut
- Gestion du state local avec Angular Signals (`signal()`, `computed()`)
- Pas de store global (NgRx) — état local dans le composant de page
- Proxy de développement configuré dans `proxy.conf.json` (toutes les requêtes `/api` → `localhost:8080`)
