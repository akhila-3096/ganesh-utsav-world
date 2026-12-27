# GANESH UTSAV WORLD 🪔

**Celebrate the Festival Through Fun and Games!**

An interactive Ganesh Chaturthi gaming platform: a virtual festival village
with six playable games, player accounts, coins, stars, badges, a
leaderboard, profiles and an admin dashboard.

Built for the **Festival-Based Game Development Challenge** (Round 2).

## 🎮 Play online

> **Play now:** https://akhila-3096.github.io/ganesh-utsav-world/


The frontend is fully standalone (progress saved in the browser), so it can
be hosted on any static host. An optional Flask + MySQL backend is included
for server-side accounts and scores.

## 🎪 The Virtual Festival Village — 6 Gaming Zones

| Zone | Game | How it plays |
|---|---|---|
| 🏺 Ganesh Idol Making | Create Your Own Ganesh Idol | Customize idol colour, crown, dhoti, garland, held items and backdrop; name your eco clay idol |
| 🍡 Modak Making | Modak Making Challenge | Drag ingredients in recipe order (dough → filling), shape 5 modaks, stop the steam meter in the green zone |
| 🌼 Mandap Decoration | Mandap Decoration | Drag garlands, diyas, lights and flowers onto 13 mandap spots; save your design |
| 🪔 Pooja Thali | Pooja Thali Arrangement | Drag 12 pooja items to their matching spots on the golden thali against a 90s timer |
| 🐭 Mushak Treasure Hunt | Maze game | Guide Mushak with arrow keys / WASD / touch buttons, collect all modaks, unlock the treasure — 2 levels |
| 🌊 Eco Visarjan | Eco-Friendly Visarjan | Eco-choice questions, plastic-waste cleanup, and virtual immersion in an artificial tank |

Every game has instructions, real scoring, star ratings (1–3), win
conditions, restart / pause / exit, sound effects with mute, and works with
mouse, keyboard and touch (drag-and-drop has a click-to-place fallback).

## 🏠 Platform Features

- **Home page** — festive landing page with falling flowers, glowing diyas,
  hand-drawn Ganesh artwork, devotional instrumental music (mute button),
  *Start Your Celebration* and *Explore Games* buttons
- **Login & registration** — validated forms, hashed passwords, guest mode,
  persistent sessions
- **Rewards** — points, coins 🪙, stars ⭐ and 9 unlockable badges
  (First Celebration, Modak Master, Eco Warrior, Utsav Champion…)
- **Leaderboard** — overall and daily rankings with badges
- **Player profile** — totals, badges, completed/pending games, history
- **Admin dashboard** — participation statistics, per-game completions,
  user management, score reset, coin bonus
  (demo admin: `admin@ganeshutsav.world` / `admin123`)
- **Design** — saffron, orange, maroon and gold on cream; marigold
  garlands, rangoli tones, rounded cards; fully responsive

## 🛠️ Technology Stack

- **Frontend:** HTML5, CSS3, vanilla JavaScript, Canvas 2D
- **Backend (optional):** Python Flask + flask-cors (`backend/app.py`)
- **Database:** MySQL (`backend/schema.sql` — users, scores, badges)
- **Auth:** werkzeug password hashing + Flask sessions on the backend;
  validated forms and hashed local accounts in the standalone build

## 📁 Project Structure

```
ganesh-utsav-world/
├── index.html          # Home, auth, village, game shell, leaderboard, profile, admin
├── css/
│   └── style.css       # Festival theme (saffron/maroon/gold/cream)
├── js/
│   ├── games.js        # The six playable games + Ganesh artwork
│   └── app.js          # Auth, routing, rewards, leaderboard, profile, admin
├── backend/
│   ├── app.py          # Flask API (auth, scores, leaderboard, admin)
│   ├── schema.sql      # MySQL schema
│   └── requirements.txt
├── README.md
└── LICENSE
```

## ▶️ Run Locally (frontend only)

```bash
python -m http.server 8000
# open http://localhost:8000
```

Or simply open `index.html` in a browser.

## 🗄️ Run With Flask + MySQL Backend

```bash
cd backend
pip install -r requirements.txt
mysql -u root -p < schema.sql
export DB_HOST=localhost DB_USER=root DB_PASSWORD=yourpassword DB_NAME=ganesh_utsav_world
python app.py
```

Then set `API_BASE = "http://localhost:5000"` at the top of `js/app.js` so
finished-game scores sync to MySQL. API endpoints: `/api/register`,
`/api/login`, `/api/logout`, `/api/profile`, `/api/scores`,
`/api/leaderboard` (`?daily=1`), `/api/admin/stats`,
`/api/admin/users/<id>`, `/api/admin/reset-scores`.

## 🚀 Deploy (GitHub Pages)

1. Push this folder's contents to a public GitHub repository.
2. **Settings → Pages → Deploy from a branch**, branch `main`, folder `/ (root)`.
3. Live at `https://<username>.github.io/<repo>/`.

## 📸 Screenshots

**Home**![Home](screenshots/home.png)**Virtual Festival Village**![Virtual Festival Village](screenshots/village.png)**Mushak Treasure Hunt**![Mushak Treasure Hunt](screenshots/game.png)

## 🙏 Credits

- Design and code: **Akhila Suda**
- Theme: Ganesh Chaturthi — idol making, modak prasadam, mandap decoration,
  pooja thali, Mushak vahana, eco-friendly visarjan
- Built with AI assistance, as permitted by the challenge rules
- All artwork is drawn in code (Canvas/CSS/emoji); music and sound effects
  are synthesised with the Web Audio API — no external assets

## 📄 License

MIT — see [LICENSE](LICENSE).
