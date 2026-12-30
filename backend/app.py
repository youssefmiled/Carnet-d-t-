import os
import re
import json
import uuid
import secrets
from datetime import date, datetime, timedelta
from functools import wraps

import redis
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from flask import Flask, request, jsonify, make_response, g
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")
FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://127.0.0.1:5173")
SESSION_TTL = int(os.getenv("SESSION_TTL", "604800"))
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "false").lower() == "true"
LEVEL_BRONZE = int(os.getenv("LEVEL_BRONZE", "0"))
LEVEL_ARGENT = int(os.getenv("LEVEL_ARGENT", "100"))
LEVEL_OR = int(os.getenv("LEVEL_OR", "250"))

r = redis.Redis.from_url(REDIS_URL, decode_responses=True)
password_hasher = PasswordHasher()

COLORS = {"sun", "blush", "lavender", "mint"}
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def error(message, status):
    return jsonify({"message": message}), status


def json_body():
    if not request.is_json:
        return None
    return request.get_json(silent=True)


@app.before_request
def check_origin_and_content_type():
    if request.method == "OPTIONS":
        return ("", 204)

    if request.method in {"POST", "PATCH", "DELETE"}:
        origin = request.headers.get("Origin")
        if origin != FRONTEND_ORIGIN:
            return error("Origine non autorisée.", 403)
        if request.path not in {"/api/auth/logout"} and not request.is_json:
            return error("Le Content-Type doit être application/json.", 415)


@app.after_request
def add_cors_headers(response):
    origin = request.headers.get("Origin")
    if origin == FRONTEND_ORIGIN:
        response.headers["Access-Control-Allow-Origin"] = FRONTEND_ORIGIN
        response.headers["Access-Control-Allow-Credentials"] = "true"
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, PATCH, DELETE, OPTIONS"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type, Accept"
        response.headers["Vary"] = "Origin"
    return response


def set_session_cookie(response, token):
    response.set_cookie(
        "session",
        token,
        max_age=SESSION_TTL,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="Lax",
        path="/",
    )
    return response


def current_user_id():
    token = request.cookies.get("session")
    if not token:
        return None
    user_id = r.get(f"session:{token}")
    if user_id:
        r.expire(f"session:{token}", SESSION_TTL)
    return user_id


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user_id = current_user_id()
        if not user_id:
            return error("Session absente ou expirée. Veuillez vous reconnecter.", 401)
        g.user_id = user_id
        return fn(*args, **kwargs)
    return wrapper


def get_user(user_id):
    data = r.hgetall(f"user:{user_id}")
    if not data:
        return None
    return {"id": user_id, "name": data.get("name", ""), "email": data.get("email", "")}


def validate_activity(payload):
    if not isinstance(payload, dict):
        return "Le corps JSON est invalide."
    title = payload.get("title")
    if not isinstance(title, str) or not title.strip() or len(title.strip()) > 100:
        return "Le titre est obligatoire et doit contenir au maximum 100 caractères."
    raw_date = payload.get("date")
    try:
        date.fromisoformat(raw_date)
        if not isinstance(raw_date, str) or len(raw_date) != 10:
            raise ValueError()
    except (TypeError, ValueError):
        return "La date doit respecter le format YYYY-MM-DD."
    time_value = payload.get("time", "")
    if not isinstance(time_value, str) or (time_value and not re.match(r"^(?:[01]\d|2[0-3]):[0-5]\d$", time_value)):
        return "L'heure doit être vide ou au format HH:mm."
    color = payload.get("color")
    if color not in COLORS:
        return "La couleur doit être sun, blush, lavender ou mint."
    tiers = payload.get("tiers")
    if not isinstance(tiers, list) or len(tiers) != 3:
        return "Une activité doit contenir exactement 3 paliers."
    for tier in tiers:
        if not isinstance(tier, dict) or not isinstance(tier.get("description"), str):
            return "Chaque palier doit avoir une description."
        if not isinstance(tier.get("points"), int) or isinstance(tier.get("points"), bool):
            return "Les points de chaque palier doivent être un entier."
    return None


def activity_key(activity_id):
    return f"activity:{activity_id}"


def read_activity(activity_id):
    raw = r.get(activity_key(activity_id))
    return json.loads(raw) if raw else None


def save_activity(activity):
    r.set(activity_key(activity["id"]), json.dumps(activity, ensure_ascii=False))
    r.sadd(f"user:{activity['userId']}:activities", activity["id"])
    r.zadd(f"activities:by_day:{activity['date']}", {activity["id"]: 0})


def public_activity(activity):
    return {k: v for k, v in activity.items() if k != "userId"}


def all_user_activities(user_id):
    ids = r.smembers(f"user:{user_id}:activities")
    activities = []
    for activity_id in ids:
        item = read_activity(activity_id)
        if item:
            activities.append(item)
    return activities


def get_history(user_id):
    raw_items = r.lrange(f"user:{user_id}:history", 0, -1)
    items = [json.loads(x) for x in raw_items]
    return sorted(items, key=lambda x: x["date"], reverse=True)


def score_for_user(user_id):
    value = r.zscore("leaderboard", user_id)
    return int(value or 0)


def level_info(total):
    if total >= LEVEL_OR:
        return "Or", None, None, None
    if total >= LEVEL_ARGENT:
        next_level, threshold = "Or", LEVEL_OR
        current_threshold = LEVEL_ARGENT
    elif total >= LEVEL_BRONZE:
        next_level, threshold = "Argent", LEVEL_ARGENT
        current_threshold = LEVEL_BRONZE
    else:
        next_level, threshold = "Bronze", LEVEL_BRONZE
        current_threshold = 0
    if threshold <= current_threshold:
        return None, None, None, None
    percent = max(0, min(100, round((total - current_threshold) / (threshold - current_threshold) * 100)))
    return ("Argent" if total >= LEVEL_ARGENT else "Bronze"), next_level, percent, max(0, threshold - total)


@app.get("/api/health")
def health():
    try:
        r.ping()
        return jsonify({"status": "ok", "redis": "connected"}), 200
    except redis.RedisError:
        return error("Redis est inaccessible. Vérifiez que Redis est démarré.", 503)


@app.get("/api/auth/session")
def auth_session():
    user_id = current_user_id()
    user = get_user(user_id) if user_id else None
    if not user:
        return error("Session absente ou expirée.", 401)
    return jsonify({"user": user}), 200


@app.post("/api/auth/register")
def register():
    payload = json_body() or {}
    name = payload.get("name")
    email = payload.get("email", "")
    password = payload.get("password")
    if not isinstance(name, str) or not name.strip() or not isinstance(email, str) or not EMAIL_RE.match(email):
        return error("Nom ou adresse e-mail invalide.", 422)
    if not isinstance(password, str) or len(password) < 8:
        return error("Le mot de passe doit contenir au moins 8 caractères.", 422)
    email = email.lower().strip()
    if r.exists(f"email:{email}"):
        return error("Cette adresse e-mail est déjà utilisée.", 409)

    user_id = str(uuid.uuid4())
    try:
        r.hset(f"user:{user_id}", mapping={
            "name": name.strip(),
            "email": email,
            "password_hash": password_hasher.hash(password),
        })
        r.set(f"email:{email}", user_id)
        r.zadd("leaderboard", {user_id: 0})
    except redis.RedisError:
        return error("Impossible de créer le compte pour le moment.", 503)

    token = secrets.token_urlsafe(32)
    r.setex(f"session:{token}", SESSION_TTL, user_id)
    response = make_response(jsonify({"user": {"id": user_id, "name": name.strip(), "email": email}}), 201)
    return set_session_cookie(response, token)


@app.post("/api/auth/login")
def login():
    payload = json_body() or {}
    email = payload.get("email")
    password = payload.get("password")
    if not isinstance(email, str) or not isinstance(password, str):
        return error("E-mail ou mot de passe invalide.", 422)
    user_id = r.get(f"email:{email.lower().strip()}")
    if not user_id:
        return error("Identifiants incorrects.", 401)
    data = r.hgetall(f"user:{user_id}")
    try:
        password_hasher.verify(data.get("password_hash", ""), password)
    except (VerifyMismatchError, Exception):
        return error("Identifiants incorrects.", 401)

    # Régénération de session : l'ancien cookie est révoqué.
    old_token = request.cookies.get("session")
    if old_token:
        r.delete(f"session:{old_token}")
    token = secrets.token_urlsafe(32)
    r.setex(f"session:{token}", SESSION_TTL, user_id)
    response = make_response(jsonify({"user": get_user(user_id)}), 200)
    return set_session_cookie(response, token)


@app.post("/api/auth/logout")
def logout():
    token = request.cookies.get("session")
    if token:
        r.delete(f"session:{token}")
    response = make_response("", 204)
    response.delete_cookie("session", path="/", httponly=True, secure=COOKIE_SECURE, samesite="Lax")
    return response


@app.get("/api/workspace")
@login_required
def workspace():
    from_date = request.args.get("from")
    to_date = request.args.get("to")
    try:
        start = date.fromisoformat(from_date)
        end = date.fromisoformat(to_date)
        if end < start:
            raise ValueError()
    except (TypeError, ValueError):
        return error("Les paramètres from et to doivent être des dates YYYY-MM-DD valides.", 422)

    activities = all_user_activities(g.user_id)
    history = get_history(g.user_id)
    eligible = [a for a in activities if start.isoformat() <= a["date"] <= end.isoformat()]
    period_history = [h for h in history if start.isoformat() <= h["date"] <= end.isoformat()]
    points = sum(int(h["points"]) for h in period_history)
    completed = len(period_history)
    success_rate = round((completed / len(eligible)) * 100, 1) if eligible else None

    series = []
    current = start
    daily = {}
    for entry in period_history:
        daily[entry["date"]] = daily.get(entry["date"], 0) + int(entry["points"])
    while current <= end:
        key = current.isoformat()
        series.append({"date": key, "points": daily.get(key, 0)})
        current += timedelta(days=1)

    total_score = score_for_user(g.user_id)
    level, next_level, percent, remaining = level_info(total_score)
    leaderboard_ids = r.zrevrange("leaderboard", 0, 4, withscores=True)
    leaderboard = []
    for rank, (uid, score) in enumerate(leaderboard_ids, start=1):
        user = get_user(uid)
        if user:
            item = {
                "rank": rank,
                "name": user["name"],
                "level": level_info(int(score))[0],
                "score": int(score),
            }
            if uid == g.user_id:
                item["isCurrent"] = True
            leaderboard.append(item)

    return jsonify({
        "activities": [public_activity(a) for a in activities],
        "history": history,
        "metrics": {"points": points, "completed": completed, "successRate": success_rate},
        "series": series,
        "progress": {
            "level": level,
            "total": total_score,
            "percent": percent,
            "next": next_level,
            "remaining": remaining,
        },
        "leaderboard": leaderboard,
    }), 200


@app.post("/api/activities")
@login_required
def create_activity():
    payload = json_body()
    problem = validate_activity(payload)
    if problem:
        return error(problem, 422)
    activity_id = str(uuid.uuid4())
    activity = {
        "id": activity_id,
        "userId": g.user_id,
        "title": payload["title"].strip(),
        "date": payload["date"],
        "time": payload.get("time", ""),
        "color": payload["color"],
        "tiers": payload["tiers"],
        "completedTier": None,
    }
    save_activity(activity)
    return "", 204


@app.patch("/api/activities/<activity_id>")
@login_required
def update_activity(activity_id):
    activity = read_activity(activity_id)
    if not activity or activity["userId"] != g.user_id:
        return error("Activité introuvable.", 404)
    payload = json_body()
    problem = validate_activity(payload)
    if problem:
        return error(problem, 422)
    if activity.get("completedTier") is not None:
        return error("Une activité déjà validée ne peut plus être modifiée.", 409)
    activity.update({
        "title": payload["title"].strip(),
        "date": payload["date"],
        "time": payload.get("time", ""),
        "color": payload["color"],
        "tiers": payload["tiers"],
    })
    save_activity(activity)
    return "", 204


@app.delete("/api/activities/<activity_id>")
@login_required
def delete_activity(activity_id):
    activity = read_activity(activity_id)
    if not activity or activity["userId"] != g.user_id:
        return error("Activité introuvable.", 404)
    r.delete(activity_key(activity_id))
    r.srem(f"user:{g.user_id}:activities", activity_id)
    r.zrem(f"activities:by_day:{activity['date']}", activity_id)
    return "", 204


@app.post("/api/activities/<activity_id>/completion")
@login_required
def complete_activity(activity_id):
    payload = json_body() or {}
    tier_index = payload.get("tierIndex")
    if not isinstance(tier_index, int) or isinstance(tier_index, bool) or tier_index not in (0, 1, 2):
        return error("tierIndex doit être 0, 1 ou 2.", 422)

    key = activity_key(activity_id)
    # WATCH + MULTI garantit qu'une activité ne peut être validée deux fois.
    with r.pipeline() as pipe:
        try:
            pipe.watch(key)
            raw = pipe.get(key)
            if not raw:
                pipe.unwatch()
                return error("Activité introuvable.", 404)
            activity = json.loads(raw)
            if activity["userId"] != g.user_id:
                pipe.unwatch()
                return error("Activité introuvable.", 404)
            if activity.get("completedTier") is not None:
                pipe.unwatch()
                return error("Cette activité a déjà été validée.", 409)

            points = int(activity["tiers"][tier_index]["points"])
            entry = {
                "id": str(uuid.uuid4()),
                "title": activity["title"],
                "date": activity["date"],
                "points": points,
                "color": activity["color"],
            }
            activity["completedTier"] = tier_index
            new_total = score_for_user(g.user_id) + points
            pipe.multi()
            pipe.set(key, json.dumps(activity, ensure_ascii=False))
            pipe.lpush(f"user:{g.user_id}:history", json.dumps(entry, ensure_ascii=False))
            pipe.zadd("leaderboard", {g.user_id: new_total})
            pipe.execute()
        except redis.WatchError:
            return error("Cette activité vient d'être validée. Actualisez la page.", 409)

    return "", 204


@app.errorhandler(404)
def not_found(_):
    return error("Route introuvable.", 404)


@app.errorhandler(500)
def server_error(_):
    return error("Une erreur interne est survenue.", 500)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
