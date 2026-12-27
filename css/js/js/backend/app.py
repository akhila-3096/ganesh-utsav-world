"""
GANESH UTSAV WORLD — Flask backend with MySQL.

The frontend (../index.html) works standalone with localStorage so it can be
hosted on GitHub Pages. Run this backend to store users, scores and
achievements in MySQL instead, then set API_BASE in js/app.js to this
server's URL (e.g. "http://localhost:5000").

Setup:
    pip install -r requirements.txt
    mysql -u root -p < schema.sql
    set environment variables DB_HOST, DB_USER, DB_PASSWORD, DB_NAME
    python app.py
"""
import os
from functools import wraps

import mysql.connector
from flask import Flask, jsonify, request, session
from flask_cors import CORS
from werkzeug.security import check_password_hash, generate_password_hash

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "change-me-in-production")
CORS(app, supports_credentials=True)

DB_CONFIG = {
    "host": os.environ.get("DB_HOST", "localhost"),
    "user": os.environ.get("DB_USER", "root"),
    "password": os.environ.get("DB_PASSWORD", ""),
    "database": os.environ.get("DB_NAME", "ganesh_utsav_world"),
}

GAMES = ["idol", "modak", "mandap", "thali", "mushak", "visarjan"]


def db():
    return mysql.connector.connect(**DB_CONFIG)


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if "user_id" not in session:
            return jsonify(error="Login required"), 401
        return fn(*args, **kwargs)
    return wrapper


def admin_required(fn):
    @wraps(fn)
    @login_required
    def wrapper(*args, **kwargs):
        if not session.get("is_admin"):
            return jsonify(error="Admin access only"), 403
        return fn(*args, **kwargs)
    return wrapper


@app.post("/api/register")
def register():
    data = request.get_json(force=True)
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    if len(name) < 2 or "@" not in email or len(password) < 6:
        return jsonify(error="Invalid name, email or password (min 6 chars)"), 400
    conn = db(); cur = conn.cursor(dictionary=True)
    cur.execute("SELECT id FROM users WHERE email=%s", (email,))
    if cur.fetchone():
        return jsonify(error="Account already exists"), 409
    cur.execute(
        "INSERT INTO users (name, email, password_hash, coins) VALUES (%s,%s,%s,50)",
        (name, email, generate_password_hash(password)),
    )
    conn.commit()
    session["user_id"] = cur.lastrowid
    session["is_admin"] = False
    cur.close(); conn.close()
    return jsonify(message="Account created", name=name, email=email), 201


@app.post("/api/login")
def login():
    data = request.get_json(force=True)
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    conn = db(); cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM users WHERE email=%s", (email,))
    user = cur.fetchone()
    cur.close(); conn.close()
    if not user or not check_password_hash(user["password_hash"], password):
        return jsonify(error="Invalid email or password"), 401
    session["user_id"] = user["id"]
    session["is_admin"] = bool(user["is_admin"])
    return jsonify(message="Welcome", name=user["name"], email=user["email"],
                   is_admin=bool(user["is_admin"]))


@app.post("/api/logout")
def logout():
    session.clear()
    return jsonify(message="Logged out")


@app.get("/api/profile")
@login_required
def profile():
    conn = db(); cur = conn.cursor(dictionary=True)
    cur.execute(
        "SELECT id,name,email,points,coins,stars,is_admin FROM users WHERE id=%s",
        (session["user_id"],))
    user = cur.fetchone()
    cur.execute("SELECT game_id, MAX(stars) AS stars FROM scores WHERE user_id=%s GROUP BY game_id",
                (session["user_id"],))
    completed = {r["game_id"]: r["stars"] for r in cur.fetchall()}
    cur.execute("SELECT badge_id FROM badges WHERE user_id=%s", (session["user_id"],))
    badges = [r["badge_id"] for r in cur.fetchall()]
    cur.execute(
        "SELECT game_id,points,stars,created_at FROM scores WHERE user_id=%s "
        "ORDER BY created_at DESC LIMIT 30", (session["user_id"],))
    history = cur.fetchall()
    cur.close(); conn.close()
    return jsonify(user=user, completed=completed, badges=badges, history=history)


@app.post("/api/scores")
def submit_score():
    """Accepts a finished-game score. Works with a session, or with the
    player's email (used by the standalone frontend sync)."""
    data = request.get_json(force=True)
    game = data.get("game")
    points = int(data.get("points") or 0)
    stars = max(0, min(3, int(data.get("stars") or 0)))
    if game not in GAMES or points < 0:
        return jsonify(error="Invalid game or points"), 400
    conn = db(); cur = conn.cursor(dictionary=True)
    user_id = session.get("user_id")
    if not user_id and data.get("email"):
        cur.execute("SELECT id FROM users WHERE email=%s", (data["email"].lower(),))
        row = cur.fetchone()
        user_id = row["id"] if row else None
    if not user_id:
        return jsonify(error="Unknown player"), 404
    coins = points // 10 + stars * 10
    cur.execute("INSERT INTO scores (user_id,game_id,points,stars) VALUES (%s,%s,%s,%s)",
                (user_id, game, points, stars))
    cur.execute(
        "UPDATE users SET points=points+%s, coins=coins+%s, "
        "stars=stars+%s WHERE id=%s", (points, coins, stars, user_id))
    # badges
    def award(badge):
        cur.execute("INSERT IGNORE INTO badges (user_id,badge_id) VALUES (%s,%s)",
                    (user_id, badge))
    award("first")
    if stars >= 3:
        award({"mushak": "maze"}.get(game, game))
    cur.execute("SELECT COUNT(DISTINCT game_id) AS n FROM scores WHERE user_id=%s", (user_id,))
    if cur.fetchone()["n"] >= 6:
        award("all")
    conn.commit(); cur.close(); conn.close()
    return jsonify(message="Score saved", coins_earned=coins)


@app.get("/api/leaderboard")
def leaderboard():
    daily = request.args.get("daily") == "1"
    conn = db(); cur = conn.cursor(dictionary=True)
    if daily:
        cur.execute(
            "SELECT u.name, COALESCE(SUM(s.points),0) AS points FROM users u "
            "LEFT JOIN scores s ON s.user_id=u.id AND DATE(s.created_at)=CURDATE() "
            "WHERE u.is_admin=0 GROUP BY u.id ORDER BY points DESC LIMIT 50")
    else:
        cur.execute(
            "SELECT name, points FROM users WHERE is_admin=0 "
            "ORDER BY points DESC LIMIT 50")
    rows = cur.fetchall()
    cur.close(); conn.close()
    return jsonify(leaderboard=rows)


@app.get("/api/admin/stats")
@admin_required
def admin_stats():
    conn = db(); cur = conn.cursor(dictionary=True)
    cur.execute("SELECT COUNT(*) AS players FROM users WHERE is_admin=0")
    players = cur.fetchone()["players"]
    cur.execute("SELECT COUNT(*) AS games_played, COALESCE(SUM(points),0) AS total_points FROM scores")
    totals = cur.fetchone()
    cur.execute(
        "SELECT game_id, COUNT(*) AS plays FROM scores GROUP BY game_id")
    per_game = {r["game_id"]: r["plays"] for r in cur.fetchall()}
    cur.execute(
        "SELECT id,name,email,points,coins,stars FROM users WHERE is_admin=0 ORDER BY points DESC")
    users = cur.fetchall()
    cur.close(); conn.close()
    return jsonify(players=players, **totals, per_game=per_game, users=users)


@app.delete("/api/admin/users/<int:user_id>")
@admin_required
def admin_delete_user(user_id):
    conn = db(); cur = conn.cursor()
    cur.execute("DELETE FROM users WHERE id=%s AND is_admin=0", (user_id,))
    conn.commit(); cur.close(); conn.close()
    return jsonify(message="User deleted")


@app.post("/api/admin/reset-scores")
@admin_required
def admin_reset_scores():
    conn = db(); cur = conn.cursor()
    cur.execute("DELETE FROM scores")
    cur.execute("DELETE FROM badges")
    cur.execute("UPDATE users SET points=0, coins=0, stars=0 WHERE is_admin=0")
    conn.commit(); cur.close(); conn.close()
    return jsonify(message="All scores reset")


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=True)
