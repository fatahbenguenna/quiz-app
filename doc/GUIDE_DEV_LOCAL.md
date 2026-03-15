# Guide de développement local — quiz-app

## Prérequis

- **Node.js 18+** et **npm 10+**
- **quiz-api** (Spring Boot) démarré sur `http://localhost:8080`
- **PostgreSQL** avec la base `saii` alimentée (technologies et questions présentes)

## Démarrage

```bash
cd quiz-app
npm install
npm start
```

L'application démarre sur `http://localhost:4200`. Le proxy (`proxy.conf.json`) redirige les appels `/api` vers le backend sur `localhost:8080`.

## Tableau de bord admin

La page d'accueil (`http://localhost:4200/`) est un tableau de bord admin protégé par la clé API.

1. Ouvrir `http://localhost:4200/`
2. Saisir la clé API : `dev-api-key-change-me`
3. La liste des sessions s'affiche avec leur statut (en attente, en cours, terminée)
4. Cliquer sur une session pour la consulter, ou copier le lien pour l'envoyer au candidat

> **Note** : la clé API est stockée en `sessionStorage` — elle est automatiquement supprimée à la fermeture de l'onglet.

## Obtenir un token de session

Le frontend a besoin d'un token de session pour afficher un quiz. Ce token est généré par le backend (ou accessible depuis le tableau de bord admin).

### Option 1 — Créer un quiz + session en un seul appel

```bash
curl -X POST http://localhost:8080/api/quiz/match/session \
  -H 'Authorization: Bearer dev-api-key-change-me' \
  -H 'Content-Type: application/json' \
  -d '{
    "jobTitle": "Dev Java Senior",
    "prerequisites": [
      { "technology": "Java", "seniority": "senior" }
    ],
    "maxQuestions": 5,
    "candidateName": "Alice Dupont",
    "candidateEmail": "alice@example.com"
  }'
```

La réponse contient le champ `sessionUrl` à ouvrir directement dans le navigateur :

```json
{
  "token": "a1b2c3d4-e5f6-...",
  "sessionUrl": "http://localhost:4200/session/a1b2c3d4-e5f6-..."
}
```

### Option 2 — Créer une session pour un quiz existant

Si un quiz existe déjà (par exemple `id=1`) :

```bash
curl -X POST http://localhost:8080/api/sessions \
  -H 'Authorization: Bearer dev-api-key-change-me' \
  -H 'Content-Type: application/json' \
  -d '{
    "quizId": 1,
    "candidateName": "Bob Martin",
    "candidateEmail": "bob@example.com"
  }'
```

## Tester le parcours candidat

1. Ouvrir `http://localhost:4200/session/<TOKEN>` dans le navigateur
2. **Écran d'accueil** — titre, durée, nombre de questions → cliquer "Commencer le quiz"
3. **Quiz interactif** — naviguer entre les questions avec la sidebar, écrire du code dans l'éditeur Monaco ou du texte libre selon le type de question, le timer décompte en haut
4. **Fin du quiz** — cliquer "Terminer le quiz" → vue de revue avec réponses attendues et explications

> **Astuce** : pour re-tester le parcours complet, créer une nouvelle session (chaque session ne peut être complétée qu'une seule fois).

## Commandes utiles

```bash
npm start          # Serveur de dev avec proxy (port 4200)
npm run build      # Build de production (dist/)
npm run watch      # Build en mode watch
```

## Dépannage

| Problème | Solution |
|---|---|
| `proxy error` ou `ECONNREFUSED` sur `/api` | Le backend n'est pas démarré → lancer `mvn spring-boot:run` dans quiz-api |
| Page blanche sur `/` | Le backend n'est pas démarré ou la clé API est incorrecte |
| Page blanche sur `/session/xxx` | Vérifier le token dans l'URL (copier `sessionUrl` depuis la réponse curl ou le tableau de bord admin) |
| Éditeur Monaco ne se charge pas | Vérifier que `node_modules/monaco-editor` est présent → relancer `npm install` |
| `401` lors de la création de session | Le header `Authorization: Bearer dev-api-key-change-me` est requis sur les endpoints d'admin |
