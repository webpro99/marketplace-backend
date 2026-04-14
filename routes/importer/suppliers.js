/* routes/importer/suppliers.js — Supplier Network & Ratings */
const express = require("express");
const router = express.Router();
const db = require("../../config/db");
const util = require("util");
const query = util.promisify(db.query).bind(db);
const verifyToken = require("../../middleware/auth");

/* ======================================================
   GET /api/importer/suppliers
   Verified supplier database with ratings & product info
====================================================== */
router.get("/", verifyToken, async (req, res) => {
  try {
    const { category, search } = req.query;

    let sql = `
      SELECT
        u.id,
        u.name,
        u.businessName,
        u.productCategory,
        u.status,
        u.created_at,
        COUNT(DISTINCT p.id)      AS product_count,
        COUNT(DISTINCT a.id)      AS auction_count,
        IFNULL(AVG(r.score), 0)   AS avg_rating,
        COUNT(DISTINCT r.id)      AS rating_count
      FROM users u
      LEFT JOIN products p  ON p.supplier_id = u.id AND p.status = 'approved'
      LEFT JOIN auctions a  ON a.supplier_id = u.id AND a.status = 'live'
      LEFT JOIN ratings r   ON r.rated_id = u.id
      WHERE u.role = 'supplier' AND u.status = 'active'
    `;
    const params = [];

    if (category) {
      sql += " AND u.productCategory LIKE ?";
      params.push(`%${category}%`);
    }
    if (search) {
      sql += " AND (u.name LIKE ? OR u.businessName LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }

    sql += " GROUP BY u.id, u.name, u.businessName, u.productCategory, u.status, u.created_at ORDER BY avg_rating DESC, product_count DESC";

    const suppliers = await query(sql, params);
    res.json(suppliers);
  } catch (err) {
    console.error("importer/suppliers error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

/* ======================================================
   GET /api/importer/suppliers/:id
   Single supplier profile with products, auctions, reviews
====================================================== */
router.get("/:id", verifyToken, async (req, res) => {
  try {
    const supplierId = req.params.id;

    const suppliers = await query(
      "SELECT id, name, businessName, productCategory, status, created_at FROM users WHERE id=? AND role='supplier'",
      [supplierId]
    );
    if (!suppliers.length) return res.status(404).json({ message: "Supplier not found" });

    const products = await query(
      "SELECT id, title, price, category, stock, images FROM products WHERE supplier_id=? AND status='approved' LIMIT 20",
      [supplierId]
    );

    const auctions = await query(`
      SELECT a.id, p.title, a.current_price, a.end_time, a.status, COUNT(b.id) AS bid_count
      FROM auctions a
      LEFT JOIN products p ON a.product_id = p.id
      LEFT JOIN bids b ON b.auction_id = a.id
      WHERE a.supplier_id=? AND a.status='live'
      GROUP BY a.id, p.title, a.current_price, a.end_time, a.status
      LIMIT 10
    `, [supplierId]);

    const reviews = await query(`
      SELECT r.score, r.review, r.created_at, u.name AS reviewer_name, u.companyName
      FROM ratings r
      JOIN users u ON r.rater_id = u.id
      WHERE r.rated_id=?
      ORDER BY r.created_at DESC
      LIMIT 20
    `, [supplierId]);

    const [ratingsSummary] = await query(
      "SELECT IFNULL(AVG(score),0) AS avg, COUNT(*) AS cnt FROM ratings WHERE rated_id=?",
      [supplierId]
    );

    res.json({
      supplier: suppliers[0],
      products,
      auctions,
      reviews,
      ratingsSummary
    });
  } catch (err) {
    console.error("importer/suppliers/:id error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

/* ======================================================
   POST /api/importer/suppliers/rate
   Importer rates a supplier after an order
   Body: { rated_id, order_id, score, review }
====================================================== */
router.post("/rate", verifyToken, async (req, res) => {
  try {
    const importerId = req.user.id;
    if (req.user.role !== "importer") {
      return res.status(403).json({ message: "Only importers can rate suppliers" });
    }

    const { rated_id, order_id, score, review } = req.body;

    if (!rated_id || !score) {
      return res.status(400).json({ message: "rated_id and score are required" });
    }
    if (score < 1 || score > 5) {
      return res.status(400).json({ message: "Score must be between 1 and 5" });
    }

    // Verify the order belongs to this importer with this supplier
    if (order_id) {
      const orders = await query(
        "SELECT id FROM orders WHERE id=? AND buyer_id=? AND seller_id=?",
        [order_id, importerId, rated_id]
      );
      if (!orders.length) {
        return res.status(403).json({ message: "No matching order found" });
      }
    }

    await query(`
      INSERT INTO ratings (rater_id, rated_id, order_id, score, review, created_at)
      VALUES (?, ?, ?, ?, ?, NOW())
      ON DUPLICATE KEY UPDATE score=VALUES(score), review=VALUES(review)
    `, [importerId, rated_id, order_id || null, score, review || null]);

    res.json({ message: "Rating submitted" });
  } catch (err) {
    console.error("importer/suppliers/rate error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

module.exports = router;
