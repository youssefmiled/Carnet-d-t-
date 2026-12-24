# Carnet d’été

Application responsive React + TypeScript + React Router.

Elle propose deux modes de fonctionnement **mutuellement exclusifs** :
- **Démo** (`VITE_APP_MODE=demo`) : données fictives, persistées dans `localStorage`, aucun backend requis.
- **API** (`VITE_APP_MODE=api`) : requêtes exclusivement vers une API Flask + Redis.

Aucun repli automatique entre les deux modes. Une configuration absente ou invalide affiche un écran d’erreur explicite.

## Prérequis

- Node.js **22.12+**
- pnpm **10**

## Lancement local

Décompresser l’archive, ouvrir un terminal dans `carnet-ete`, puis :

```sh
pnpm install
cp env.example .env.local
pnpm dev --host 127.0.0.1
```
