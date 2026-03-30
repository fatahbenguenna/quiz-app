# SAII Quiz App

Application frontend Angular pour la plateforme de quiz technique SAII. Les candidats accèdent à une session via un token unique, répondent à des questions de code ou textuelles, et leurs réponses sont envoyées à l'API backend (`quiz-api`).

## Prérequis

- **Node.js 18+** et **npm 10+**
- **quiz-api** (Spring Boot) en cours d'exécution sur `localhost:8080`

## Installation

```bash
npm install
```

## Commandes

```bash
npm start          # Serveur de développement (port 4200, proxy vers localhost:8080)
npm run build      # Build de production (sortie dans dist/)
npm run watch      # Build en mode watch
```

## Stack technique

- **Angular 21** — standalone components (pas de NgModules)
- **TypeScript 5.9** — mode strict
- **Monaco Editor** — éditeur de code intégré avec coloration syntaxique (20+ langages)
- **RxJS 7.8** — communication HTTP
- **SCSS** — styles avec approche responsive mobile-first
- **Prettier** — formatage (100 chars, single quotes)

## Architecture

```
src/app/
├── app.ts                       # Composant racine (router-outlet)
├── app.config.ts                # Providers (router, HttpClient)
├── app.routes.ts                # Routes : / (admin), /session/:token (candidat), lazy-loaded
├── services/
│   └── session.service.ts       # Client HTTP pour l'API sessions (listing admin + candidat)
├── components/
│   ├── answer-display/          # Facade : branche vers code-editor ou text-answer selon answerType
│   ├── code-editor/             # Wrapper Monaco Editor (chargement AMD dynamique)
│   └── text-answer/             # Textarea Material pour les questions non-code
└── pages/
    ├── admin/                   # Tableau de bord admin (connexion API key + liste sessions)
    └── session/                 # Page principale du quiz (3 vues selon le statut)
```

### Flux candidat

1. Le candidat arrive sur `/session/:token` (lien fourni par le progiciel RH)
2. **Écran d'accueil** (`pending`) — titre, durée, instructions, bouton "Commencer le quiz"
3. **Quiz interactif** (`in_progress`) — navigation entre questions, éditeur Monaco (code) ou textarea (texte), timer décompte, sauvegarde automatique des réponses
4. **Revue** (`completed`) — comparaison côte à côte : réponse du candidat vs réponse attendue avec explications

### API consommée (proxy vers localhost:8080)

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| `GET` | `/api/sessions/:token` | Détails de la session + questions |
| `POST` | `/api/sessions/:token/start` | Démarrer la session |
| `POST` | `/api/sessions/:token/answers` | Soumettre une réponse |
| `POST` | `/api/sessions/:token/complete` | Finaliser la session |

### Gestion du state

State local avec **Angular Signals** (`signal()`, `computed()`) — pas de store global (NgRx). Les signaux principaux :

- `session` — données de la session courante
- `currentQuestionIndex` — index de la question affichée
- `answers` — réponses du candidat (map questionId -> réponse)
- `remainingSeconds` — timer décompte

## Configuration

Le proxy de développement (`proxy.conf.json`) redirige toutes les requêtes `/api` vers `http://localhost:8080` (backend Spring Boot).

L'URL de base pour les sessions est configurable côté backend via la variable `QUIZ_APP_BASE_URL` (défaut : `http://localhost:4200`).

## Conventions

- **Langue UI** : français
- **Code** : noms de variables/classes/fonctions en anglais
- **Préfixe composants** : `app-`
- **Styles** : SCSS inline par défaut, fichier externe pour les composants complexes
- **Formatage** : Prettier (100 chars, single quotes, parser angular pour le HTML)
