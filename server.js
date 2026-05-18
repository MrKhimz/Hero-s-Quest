const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const bodyParser = require("body-parser");
const cors = require("cors");

const app = express();
const PORT = 3000;

app.use(bodyParser.json());
app.use(cors());
app.use(express.static("public")); // Serve frontend

const db = new sqlite3.Database("./rpghero.db");

// Better schema
db.run(`CREATE TABLE IF NOT EXISTS players (
  id INTEGER PRIMARY KEY,
  playerName TEXT UNIQUE,
  hp INTEGER DEFAULT 100,
  maxHp INTEGER DEFAULT 100,
  xp INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  gold INTEGER DEFAULT 0,
  lastSaved DATETIME DEFAULT CURRENT_TIMESTAMP
)`);

// Save / Update progress
app.post("/saveProgress", (req, res) => {
  const { playerName, hp, maxHp, xp, level, gold } = req.body;

  if (!playerName) return res.status(400).json({ error: "Player name required" });

  db.run(
    `INSERT INTO players (playerName, hp, maxHp, xp, level, gold, lastSaved)
     VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(playerName) DO UPDATE SET
       hp = excluded.hp,
       maxHp = excluded.maxHp,
       xp = excluded.xp,
       level = excluded.level,
       gold = excluded.gold,
       lastSaved = CURRENT_TIMESTAMP`,
    [playerName, hp, maxHp || 100, xp, level, gold || 0],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Progress saved successfully!", id: this.lastID });
    }
  );
});

// Load player
app.get("/loadProgress/:playerName", (req, res) => {
  db.get("SELECT * FROM players WHERE playerName = ?", [req.params.playerName], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(row || { playerName: req.params.playerName, hp: 100, maxHp: 100, xp: 0, level: 1, gold: 0 });
  });
});

// Leaderboard
app.get("/leaderboard", (req, res) => {
  db.all(
    `SELECT playerName, level, xp, gold 
     FROM players 
     ORDER BY level DESC, xp DESC, gold DESC 
     LIMIT 15`,
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

app.listen(PORT, () => {
  console.log(`🎮 RPG Hero backend running on http://localhost:${PORT}`);
});