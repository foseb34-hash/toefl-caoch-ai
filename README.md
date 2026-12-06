# TOEFL Coach AI Cloudflare Free v5

Application d'entraînement non officielle au TOEFL 2026.

## Contenu
- Reading : passages académiques et questions ciblées
- Listening : phrases courtes, conversations, annonces et academic talks avec synthèse vocale du navigateur
- Writing : Build a Sentence, Write an Email, Academic Discussion
- Speaking : Listen and Repeat, Take an Interview, enregistrement et transcription Cloudflare Whisper
- 10 simulations thématiques

## Lancer en local
```bash
npm install
npm run dev
```
Ouvrir l'adresse indiquée par Wrangler. Le microphone exige HTTPS ou localhost.

## Déployer
```bash
npx wrangler login
npm run deploy
```
La configuration déclare `ASSETS` et le binding `AI`. Les routes `/api/*` passent par le Worker.

## Limites
Les voix utilisent Web Speech Synthesis et dépendent du navigateur. Les scores sont des estimations d'entraînement, pas des scores ETS officiels. Les productions envoyées à l'IA partent vers Cloudflare lors de l'analyse.
