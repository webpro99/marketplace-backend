/* routes/chat.js — Messaging between suppliers and importers */
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const util = require("util");
const query = util.promisify(db.query).bind(db);
const verifyToken = require("../middleware/auth");

/* ======================================================
   GET /api/chat/conversations
   Returns all unique conversations for the current user
====================================================== */
router.get("/conversations", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const conversations = await query(`
      SELECT
        u.id,
        u.name,
        u.role,
        u.companyName,
        u.businessName,
        (
          SELECT content
          FROM messages m2
          WHERE (m2.sender_id = ? AND m2.receiver_id = u.id)
             OR (m2.sender_id = u.id AND m2.receiver_id = ?)
          ORDER BY m2.created_at DESC
          LIMIT 1
        ) AS last_message,
        (
          SELECT created_at
          FROM messages m3
          WHERE (m3.sender_id = ? AND m3.receiver_id = u.id)
             OR (m3.sender_id = u.id AND m3.receiver_id = ?)
          ORDER BY m3.created_at DESC
          LIMIT 1
        ) AS last_message_at,
        (
          SELECT COUNT(*)
          FROM messages m4
          WHERE m4.sender_id = u.id
            AND m4.receiver_id = ?
            AND m4.is_read = 0
        ) AS unread_count
      FROM users u
      WHERE u.id != ?
        AND u.role IN ('supplier','importer')
        AND EXISTS (
          SELECT 1 FROM messages m
          WHERE (m.sender_id = ? AND m.receiver_id = u.id)
             OR (m.sender_id = u.id AND m.receiver_id = ?)
        )
      ORDER BY last_message_at DESC
    `, [userId, userId, userId, userId, userId, userId, userId, userId]);

    res.json(conversations);
  } catch (err) {
    console.error("chat/conversations error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

/* ======================================================
   GET /api/chat/messages/:partnerId
   Returns messages between current user and partner
====================================================== */
router.get("/messages/:partnerId", verifyToken, async (req, res) => {
  try {
    const userId    = req.user.id;
    const partnerId = parseInt(req.params.partnerId);
    const limit     = parseInt(req.query.limit) || 50;

    // Verify partner exists and is supplier or importer
    const partners = await query(
      "SELECT id, name, role, companyName, businessName FROM users WHERE id=? AND role IN ('supplier','importer')",
      [partnerId]
    );
    if (!partners.length) return res.status(404).json({ message: "User not found" });

    const messages = await query(`
      SELECT m.id, m.sender_id, m.receiver_id, m.content, m.is_read, m.created_at,
             u.name AS sender_name
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE (m.sender_id = ? AND m.receiver_id = ?)
         OR (m.sender_id = ? AND m.receiver_id = ?)
      ORDER BY m.created_at ASC
      LIMIT ?
    `, [userId, partnerId, partnerId, userId, limit]);

    // Mark messages from partner as read
    await query(
      "UPDATE messages SET is_read=1 WHERE sender_id=? AND receiver_id=? AND is_read=0",
      [partnerId, userId]
    );

    res.json({ partner: partners[0], messages });
  } catch (err) {
    console.error("chat/messages error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

/* ======================================================
   POST /api/chat/messages
   Send a message to another user
   Body: { receiver_id, content }
====================================================== */
router.post("/messages", verifyToken, async (req, res) => {
  try {
    const senderId = req.user.id;
    const { receiver_id, content } = req.body;

    if (!receiver_id || !content || !content.trim()) {
      return res.status(400).json({ message: "receiver_id and content are required" });
    }

    // Verify receiver exists
    const receivers = await query(
      "SELECT id, role FROM users WHERE id=? AND role IN ('supplier','importer')",
      [receiver_id]
    );
    if (!receivers.length) return res.status(404).json({ message: "Receiver not found" });

    const result = await query(
      "INSERT INTO messages (sender_id, receiver_id, content, created_at) VALUES (?, ?, ?, NOW())",
      [senderId, receiver_id, content.trim()]
    );

    const [newMsg] = await query(
      "SELECT m.*, u.name AS sender_name FROM messages m JOIN users u ON m.sender_id=u.id WHERE m.id=?",
      [result.insertId]
    );

    res.status(201).json(newMsg);
  } catch (err) {
    console.error("chat/send error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

/* ======================================================
   GET /api/chat/unread-count
   Number of unread messages for current user
====================================================== */
router.get("/unread-count", verifyToken, async (req, res) => {
  try {
    const [row] = await query(
      "SELECT COUNT(*) AS cnt FROM messages WHERE receiver_id=? AND is_read=0",
      [req.user.id]
    );
    res.json({ unread: row.cnt });
  } catch (err) {
    console.error("chat/unread error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

module.exports = router;
