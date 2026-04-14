/* routes/supplier/analytics.js — Supplier analytics dashboard */
const express = require("express");
const router = express.Router();
const db = require("../../config/db");
const util = require("util");
const query = util.promisify(db.query).bind(db);
const verifySupplier = require("../../middleware/supplierAuth");

/* ======================================================
   GET /api/supplier/analytics/overview
   Quick stats for the logged-in supplier
====================================================== */
router.get("/overview", verifySupplier, async (req, res) => {
  try {
    const supplierId = req.user.id;

    const [totalProducts] = await query(
      "SELECT COUNT(*) AS cnt FROM products WHERE supplier_id=?", [supplierId]
    );
    const [activeAuctions] = await query(
      "SELECT COUNT(*) AS cnt FROM auctions WHERE supplier_id=? AND status='live'", [supplierId]
    );
    const [totalOrders] = await query(
      "SELECT COUNT(*) AS cnt FROM orders WHERE seller_id=? AND status!='cancelled'", [supplierId]
    );
    const [revenue] = await query(
      "SELECT IFNULL(SUM(amount),0) AS total FROM orders WHERE seller_id=? AND status!='cancelled'", [supplierId]
    );
    const [totalBids] = await query(`
      SELECT COUNT(*) AS cnt
      FROM bids b
      JOIN auctions a ON b.auction_id = a.id
      WHERE a.supplier_id=?
    `, [supplierId]);
    const avgRatingRows = await query(
      "SELECT IFNULL(AVG(score),0) AS avg_score, COUNT(*) AS cnt FROM ratings WHERE rated_id=?", [supplierId]
    );

    res.json({
      totalProducts:  totalProducts.cnt,
      activeAuctions: activeAuctions.cnt,
      totalOrders:    totalOrders.cnt,
      totalRevenue:   revenue.total,
      totalBids:      totalBids.cnt,
      avgRating:      Number(avgRatingRows[0].avg_score).toFixed(1),
      ratingCount:    avgRatingRows[0].cnt
    });
  } catch (err) {
    console.error("supplier/analytics/overview error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

/* ======================================================
   GET /api/supplier/analytics/sales
   Monthly sales performance for this supplier
====================================================== */
router.get("/sales", verifySupplier, async (req, res) => {
  try {
    const supplierId = req.user.id;

    const monthly = await query(`
      SELECT
        DATE_FORMAT(created_at, '%Y-%m') AS month,
        COUNT(*)                          AS order_count,
        IFNULL(SUM(amount), 0)            AS revenue
      FROM orders
      WHERE seller_id = ?
        AND status != 'cancelled'
        AND created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
      GROUP BY DATE_FORMAT(created_at, '%Y-%m')
      ORDER BY month ASC
    `, [supplierId]);

    const topProducts = await query(`
      SELECT p.title, COUNT(o.id) AS order_count, IFNULL(SUM(o.amount),0) AS revenue
      FROM orders o
      LEFT JOIN products p ON o.product_id = p.id
      WHERE o.seller_id = ? AND o.status != 'cancelled'
      GROUP BY o.product_id, p.title
      ORDER BY revenue DESC
      LIMIT 5
    `, [supplierId]);

    const recentOrders = await query(`
      SELECT o.id, o.amount, o.status, o.created_at,
             p.title AS product_title, u.name AS buyer_name, u.companyName
      FROM orders o
      LEFT JOIN products p ON o.product_id = p.id
      LEFT JOIN users u ON o.buyer_id = u.id
      WHERE o.seller_id = ?
      ORDER BY o.created_at DESC
      LIMIT 10
    `, [supplierId]);

    res.json({ monthly, topProducts, recentOrders });
  } catch (err) {
    console.error("supplier/analytics/sales error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

/* ======================================================
   GET /api/supplier/analytics/market
   Market insights: category trends, top competitors stats
====================================================== */
router.get("/market", verifySupplier, async (req, res) => {
  try {
    const supplierId = req.user.id;

    // Supplier's own category distribution
    const myCategories = await query(`
      SELECT IFNULL(category,'Uncategorized') AS category, COUNT(*) AS cnt
      FROM products
      WHERE supplier_id=?
      GROUP BY category
    `, [supplierId]);

    // Market-wide category demand (based on bids)
    const marketDemand = await query(`
      SELECT IFNULL(p.category,'Uncategorized') AS category,
             COUNT(b.id) AS bid_count,
             IFNULL(AVG(b.amount),0) AS avg_bid
      FROM bids b
      JOIN auctions a ON b.auction_id = a.id
      JOIN products p ON a.product_id = p.id
      GROUP BY p.category
      ORDER BY bid_count DESC
      LIMIT 10
    `);

    // Average prices by category in the market
    const avgPrices = await query(`
      SELECT IFNULL(category,'Uncategorized') AS category,
             IFNULL(AVG(price),0) AS avg_price,
             IFNULL(MIN(price),0) AS min_price,
             IFNULL(MAX(price),0) AS max_price
      FROM products
      WHERE status='approved'
      GROUP BY category
      ORDER BY avg_price DESC
    `);

    // Active importers looking for supplier's categories
    const supplierCategories = myCategories.map(c => c.category).filter(c => c !== 'Uncategorized');
    let interestedImporters = [];
    if (supplierCategories.length > 0) {
      const placeholders = supplierCategories.map(() => '?').join(',');
      interestedImporters = await query(`
        SELECT id, name, companyName, countriesOfInterest, status
        FROM users
        WHERE role='importer' AND status='active'
        LIMIT 10
      `);
    }

    res.json({ myCategories, marketDemand, avgPrices, interestedImporters });
  } catch (err) {
    console.error("supplier/analytics/market error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

module.exports = router;
