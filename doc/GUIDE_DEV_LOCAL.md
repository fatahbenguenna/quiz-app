# Guide de developpement local — quiz-app

## Prerequis

- **Node.js 18+** et **npm 10+**
- **quiz-api** (Spring Boot) demarre sur `http://localhost:8080`
- **PostgreSQL** avec la base `saii` alimentee (technologies et questions presentes)

## Demarrage

```bash
cd quiz-app
npm install
npm start
```

L'application demarre sur `http://localhost:4200`. Le proxy (`proxy.conf.json`) redirige les appels `/api` vers le backend sur `localhost:8080`.

## Obtenir un token de session

Le frontend a besoin d'un token de session pour afficher un quiz. Ce token est genere par le backend.

### Option 1 — Creer un quiz + session en un seul appel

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

La reponse contient le champ `sessionUrl` a ouvrir directement dans le navigateur :

```json
{
  "token": "a1b2c3d4-e5f6-...",
  "sessionUrl": "http://localhost:4200/session/a1b2c3d4-e5f6-..."
}
```

### Option 2 — Creer une session pour un quiz existant

Si un quiz existe deja (par exemple `id=1`) :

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
2. **Ecran d'accueil** — titre, duree, nombre de questions → cliquer "Commencer le quiz"
3. **Quiz interactif** — naviguer entre les questions avec la sidebar, ecrire du code dans l'editeur Monaco, le timer decompte en haut
4. **Fin du quiz** — cliquer "Terminer le quiz" → vue de revue avec reponses attendues et explications

> **Astuce** : pour re-tester le parcours complet, creer une nouvelle session (chaque session ne peut etre completee qu'une seule fois).

## Commandes utiles

```bash
npm start          # Serveur de dev avec proxy (port 4200)
npm run build      # Build de production (dist/)
npm run watch      # Build en mode watch
```

## Depannage

| Probleme | Solution |
|---|---|
| `proxy error` ou `ECONNREFUSED` sur `/api` | Le backend n'est pas demarre → lancer `mvn spring-boot:run` dans quiz-api |
| Page blanche sur `/session/xxx` | Verifier le token dans l'URL (copier `sessionUrl` depuis la reponse curl) |
| Editeur Monaco ne se charge pas | Verifier que `node_modules/monaco-editor` est present → relancer `npm install` |
| `401` lors de la creation de session | Le header `Authorization: Bearer dev-api-key-change-me` est requis sur les endpoints d'admin |
