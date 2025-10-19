// routes/admin.js
import express from "express";
const router = express.Router();

// Hardcoded admin credentials
const ADMINS = [
  { username: "admin1", password: "password123" },
  { username: "admin2", password: "password456" },
];

// Simple login route
router.post("/login", (req, res) => {
  const { username, password } = req.body;

  const admin = ADMINS.find(a => a.username === username && a.password === password);
  if (!admin) return res.status(401).json({ status: "Invalid credentials" });

  // Generate a temporary token (for simplicity, just base64 of username + timestamp)
  const token = Buffer.from(`${username}:${Date.now()}`).toString("base64");
  res.json({ status: "success", token, username });
});

export default router;
