# Backend Carnet d'été — Flask + Redis

## 1. Prérequis
- Python 3.10+
- Redis démarré localement (par défaut `localhost:6379`)

## 2. Installation (Windows PowerShell)
```powershell
py -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

Si PowerShell bloque l'activation, exécute plutôt :
```powershell
venv\Scripts\python.exe -m pip install -r requirements.txt
venv\Scripts\python.exe app.py
```

## 3. Démarrer Redis
Redis doit être installé et démarré avant Flask. Si tu utilises Docker :
```bash
docker run -d --name carnet-redis -p 6379:6379 redis:7
```
Si le conteneur existe déjà :
```bash
docker start carnet-redis
```

## 4. Démarrer le backend
```powershell
python app.py
```
API : http://127.0.0.1:5000/api  
Test santé : http://127.0.0.1:5000/api/health

## 5. Ouvrir le frontend dans le navigateur
Ouvre un deuxième terminal dans le dossier du frontend :
```bash
npm install
npm run dev -- --host 127.0.0.1
```
Puis ouvre **http://127.0.0.1:5173** dans Chrome ou Edge.

Laisse les deux terminaux ouverts : un pour Redis (si lancé au premier plan), un pour Flask, et un pour le frontend.

## 6. Configuration frontend
Dans le fichier `.env.local` du frontend, utilise :
```env
VITE_APP_MODE=api
VITE_API_URL=http://127.0.0.1:5000/api
```
Redémarre le serveur frontend après toute modification de `.env.local`.

Important : le contrat fourni indique `credentials: 'include'` côté frontend. Les appels fetch doivent donc inclure `credentials: 'include'`. Le frontend et le backend doivent utiliser `127.0.0.1`, pas un mélange de `localhost` et `127.0.0.1`.

## Routes disponibles
- GET `/api/health`
- GET `/api/auth/session`
- POST `/api/auth/register`
- POST `/api/auth/login`
- POST `/api/auth/logout`
- GET `/api/workspace?from=YYYY-MM-DD&to=YYYY-MM-DD`
- POST `/api/activities`
- PATCH `/api/activities/<id>`
- DELETE `/api/activities/<id>`
- POST `/api/activities/<id>/completion`

## Remarques
- Les mutations respectent le contrat et renvoient HTTP 204.
- Les erreurs sont renvoyées sous la forme `{ "message": "..." }`.
- Les mots de passe sont hachés avec Argon2id.
- Les sessions sont stockées dans Redis avec expiration.
- Les seuils Bronze/Argent/Or sont des valeurs provisoires configurables dans `.env`.
- Le classement est global. Si tu veux un classement par saison ou par groupe, il faudra adapter les clés Redis.
- Ce backend est une première implémentation à tester avec ton frontend. Vérifie les champs attendus par ton code frontend, en particulier les valeurs de `progress` quand aucun seuil n'est configuré.
