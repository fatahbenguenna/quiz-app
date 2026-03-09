# SAII Quiz App

Application frontend Angular pour la plateforme de quiz technique SAII. Les candidats accedent a une session via un token unique, repondent a des questions de code dans un editeur Monaco Editor integre, et leurs reponses sont envoyees a l'API backend (`quiz-api`).

## Prerequis

- **Node.js 18+** et **npm 10+**
- **quiz-api** (Spring Boot) en cours d'execution sur `localhost:8080`

## Installation

```bash
npm install
```

## Commandes

```bash
npm start          # Serveur de developpement (port 4200, proxy vers localhost:8080)
npm run build      # Build de production (sortie dans dist/)
npm run watch      # Build en mode watch
```

## Stack technique

- **Angular 21** — standalone components (pas de NgModules)
- **TypeScript 5.9** — mode strict
- **Monaco Editor** — editeur de code integre avec coloration syntaxique (20+ langages)
- **RxJS 7.8** — communication HTTP
- **SCSS** — styles avec approche responsive mobile-first
- **Prettier** — formatage (100 chars, single quotes)

## Architecture

```
src/app/
├── app.ts                       # Composant racine (router-outlet)
├── app.config.ts                # Providers (router, HttpClient)
├── app.routes.ts                # Route unique : /session/:token (lazy-loaded)
├── services/
│   └── session.service.ts       # Client HTTP pour l'API sessions
├── components/
│   └── code-editor/             # Wrapper Monaco Editor (chargement AMD dynamique)
└── pages/
    └── session/                 # Page principale du quiz (3 vues selon le statut)
```

### Flux candidat

1. Le candidat arrive sur `/session/:token` (lien fourni par le progiciel RH)
2. **Ecran d'accueil** (`pending`) — titre, duree, instructions, bouton "Commencer le quiz"
3. **Quiz interactif** (`in_progress`) — navigation entre questions, editeur de code Monaco, timer decompte, sauvegarde automatique des reponses
4. **Revue** (`completed`) — comparaison cote a cote : reponse du candidat vs reponse attendue avec explications

### API consommee (proxy vers localhost:8080)

| Methode | Endpoint | Description |
|---------|----------|-------------|
| `GET` | `/api/sessions/:token` | Details de la session + questions |
| `POST` | `/api/sessions/:token/start` | Demarrer la session |
| `POST` | `/api/sessions/:token/answers` | Soumettre une reponse |
| `POST` | `/api/sessions/:token/complete` | Finaliser la session |

### Gestion du state

State local avec **Angular Signals** (`signal()`, `computed()`) — pas de store global (NgRx). Les signaux principaux :

- `session` — donnees de la session courante
- `currentQuestionIndex` — index de la question affichee
- `answers` — reponses du candidat (map questionId -> reponse)
- `remainingSeconds` — timer decompte

## Configuration

Le proxy de developpement (`proxy.conf.json`) redirige toutes les requetes `/api` vers `http://localhost:8080` (backend Spring Boot).

L'URL de base pour les sessions est configurable cote backend via la variable `QUIZ_APP_BASE_URL` (defaut : `http://localhost:4200`).

## Conventions

- **Langue UI** : francais
- **Code** : noms de variables/classes/fonctions en anglais
- **Prefixe composants** : `app-`
- **Styles** : SCSS inline par defaut, fichier externe pour les composants complexes
- **Formatage** : Prettier (100 chars, single quotes, parser angular pour le HTML)
