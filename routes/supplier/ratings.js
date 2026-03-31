/* routes/supplier/ratings.js — Relationship Management: importer ratings & communication */
const express = require("express");
const router = express.Router();
const db = require("../../config/db");
const util = require("util");
const query = util.promisify(db.query).bind(db);
const verifySupplier = require("../../middleware/supplierAuth");

/* ======================================================
   GET /api/supplier/ratings/importers
   List importers who placed orders with this supplier,
   along with their ratings and order history
====================================================== */
router.get("/importers", verifySupplier, async (req, res) => {
  try {
    const supplierId = req.user.id;

    const importers = await query(`
      SELECT
        u.id,
        u.name,
        u.email,
        u.companyName,
        u.countriesOfInterest,
        u.status,
        COUNT(DISTINCT o.id)          AS total_orders,
        IFNULL(SUM(o.amount), 0)      AS total_spent,
        IFNULL(AVG(r.score), 0)       AS avg_rating,
        COUNT(r.id)                   AS rating_count,
        MAX(o.created_at)             AS last_order_at
      FROM users u
      INNER JOIN orders o ON o.buyer_id = u.id AND o.seller_id = ?
      LEFT JOIN ratings r ON r.rated_id = u.id AND r.rater_id = ?
      WHERE u.role = 'importer'
      GROUP BY u.id, u.name, u.email, u.companyName, u.countriesOfInterest, u.status
      ORDER BY total_spent DESC
    `, [supplierId, supplierId]);

    res.json(importers);
  } catch (err) {
    console.error("supplier/ratings/importers error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

/* ======================================================
   GET /api/supplier/ratings/mine
   Ratings that importers have given this supplier
====================================================== */
router.get("/mine", verifySupplier, async (req, res) => {
  try {
    const supplierId = req.user.id;

    const received = await query(`
      SELECT r.id, r.score, r.review, r.created_at,
             u.name AS rater_name, u.companyName,
             o.id AS order_id
      FROM ratings r
      JOIN users u ON r.rater_id = u.id
      LEFT JOIN orders o ON r.order_id = o.id
      WHERE r.rated_id = ?
      ORDER BY r.created_at DESC
    `, [supplierId]);

    const [summary] = await query(
      "SELECT IFNULL(AVG(score),0) AS avg_score, COUNT(*) AS total FROM ratings WHERE rated_id=?",
      [supplierId]
    );

    res.json({ summary, ratings: received });
  } catch (err) {
    console.error("supplier/ratings/mine error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

/* ======================================================
   POST /api/supplier/ratings
   Supplier rates an importer (after an order)
   Body: { rated_id, order_id, score, review }
====================================================== */
router.post("/", verifySupplier, async (req, res) => {
  try {
    const supplierId = req.user.id;
    const { rated_id, order_id, score, review } = req.body;

    if (!rated_id || !score) {
      return res.status(400).json({ message: "rated_id and score are required" });
    }
    if (score < 1 || score > 5) {
      return res.status(400).json({ message: "Score must be between 1 and 5" });
    }

    // Verify the importer placed an order with this supplier
    const orders = await query(
      "SELECT id FROM orders WHERE id=? AND buyer_id=? AND seller_id=?",
      [order_id, rated_id, supplierId]
    );
    if (order_id && !orders.length) {
      return res.status(403).json({ message: "No matching order found" });
    }

    await query(`
      INSERT INTO ratings (rater_id, rated_id, order_id, score, review, created_at)
      VALUES (?, ?, ?, ?, ?, NOW())
      ON DUPLICATE KEY UPDATE score=VALUES(score), review=VALUES(review)
    `, [supplierId, rated_id, order_id || null, score, review || null]);

    res.json({ message: "Rating submitted" });
  } catch (err) {
    console.error("supplier/ratings POST error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

module.exports = router;
