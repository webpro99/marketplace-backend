/* routes/analytics.js — Admin full analytics dashboard */
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const util = require("util");
const query = util.promisify(db.query).bind(db);
const verifyAdmin = require("../middleware/admin");

/* ======================================================
   GET /api/admin/analytics/overview
   Summary cards: total revenue, orders, users, suppliers
====================================================== */
router.get("/overview", verifyAdmin, async (req, res) => {
  try {
    const [revenue] = await query("SELECT IFNULL(SUM(amount),0) AS total FROM orders WHERE status != 'cancelled'");
    const [orders]  = await query("SELECT COUNT(*) AS total FROM orders");
    const [users]   = await query("SELECT COUNT(*) AS total FROM users WHERE role != 'admin'");
    const [suppliers] = await query("SELECT COUNT(*) AS total FROM users WHERE role='supplier'");
    const [importers] = await query("SELECT COUNT(*) AS total FROM users WHERE role='importer'");
    const [liveAuctions] = await query("SELECT COUNT(*) AS total FROM auctions WHERE status='live'");
    const [pendingOrders] = await query("SELECT COUNT(*) AS total FROM orders WHERE status='pending'");
    const [products] = await query("SELECT COUNT(*) AS total FROM products WHERE status='approved'");

    res.json({
      totalRevenue:   revenue.total,
      totalOrders:    orders.total,
      totalUsers:     users.total,
      totalSuppliers: suppliers.total,
      totalImporters: importers.total,
      liveAuctions:   liveAuctions.total,
      pendingOrders:  pendingOrders.total,
      activeProducts: products.total
    });
  } catch (err) {
    console.error("analytics/overview error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

/* ======================================================
   GET /api/admin/analytics/sales
   Monthly revenue & order counts for the last 12 months
====================================================== */
router.get("/sales", verifyAdmin, async (req, res) => {
  try {
    const monthly = await query(`
      SELECT
        DATE_FORMAT(created_at, '%Y-%m') AS month,
        COUNT(*)                          AS order_count,
        IFNULL(SUM(amount), 0)            AS revenue
      FROM orders
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
        AND status != 'cancelled'
      GROUP BY DATE_FORMAT(created_at, '%Y-%m')
      ORDER BY month ASC
    `);

    const topProducts = await query(`
      SELECT p.title, COUNT(o.id) AS order_count, IFNULL(SUM(o.amount),0) AS revenue
      FROM orders o
      LEFT JOIN products p ON o.product_id = p.id
      WHERE o.status != 'cancelled'
      GROUP BY o.product_id, p.title
      ORDER BY revenue DESC
      LIMIT 10
    `);

    const statusBreakdown = await query(`
      SELECT status, COUNT(*) AS cnt
      FROM orders
      GROUP BY status
    `);

    res.json({ monthly, topProducts, statusBreakdown });
  } catch (err) {
    console.error("analytics/sales error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

/* ======================================================
   GET /api/admin/analytics/users
   User registration growth per month, role breakdown
====================================================== */
router.get("/users", verifyAdmin, async (req, res) => {
  try {
    const growth = await query(`
      SELECT
        DATE_FORMAT(created_at, '%Y-%m') AS month,
        role,
        COUNT(*) AS cnt
      FROM users
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
        AND role != 'admin'
      GROUP BY DATE_FORMAT(created_at, '%Y-%m'), role
      ORDER BY month ASC
    `);

    const roleDistribution = await query(`
      SELECT role, COUNT(*) AS cnt
      FROM users
      WHERE role != 'admin'
      GROUP BY role
    `);

    const statusDistribution = await query(`
      SELECT status, COUNT(*) AS cnt
      FROM users
      WHERE role != 'admin'
      GROUP BY status
    `);

    const recentUsers = await query(`
      SELECT id, name, email, role, status, created_at
      FROM users
      WHERE role != 'admin'
      ORDER BY created_at DESC
      LIMIT 10
    `);

    res.json({ growth, roleDistribution, statusDistribution, recentUsers });
  } catch (err) {
    console.error("analytics/users error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

/* ======================================================
   GET /api/admin/analytics/categories
   Products & revenue performance by category
====================================================== */
router.get("/categories", verifyAdmin, async (req, res) => {
  try {
    const productsByCategory = await query(`
      SELECT
        IFNULL(category, 'Uncategorized') AS category,
        COUNT(*)                           AS product_count,
        IFNULL(SUM(stock), 0)              AS total_stock,
        IFNULL(AVG(price), 0)              AS avg_price
      FROM products
      WHERE status = 'approved'
      GROUP BY category
      ORDER BY product_count DESC
    `);

    const revenueByCategory = await query(`
      SELECT
        IFNULL(p.category, 'Uncategorized') AS category,
        COUNT(o.id)                          AS order_count,
        IFNULL(SUM(o.amount), 0)             AS revenue
      FROM orders o
      LEFT JOIN products p ON o.product_id = p.id
      WHERE o.status != 'cancelled'
      GROUP BY p.category
      ORDER BY revenue DESC
    `);

    const auctionsByCategory = await query(`
      SELECT
        IFNULL(p.category, 'Uncategorized') AS category,
        COUNT(a.id)                          AS auction_count,
        IFNULL(SUM(b.amount), 0)             AS total_bids_value
      FROM auctions a
      LEFT JOIN products p ON a.product_id = p.id
      LEFT JOIN bids b ON b.auction_id = a.id
      GROUP BY p.category
      ORDER BY auction_count DESC
    `);

    res.json({ productsByCategory, revenueByCategory, auctionsByCategory });
  } catch (err) {
    console.error("analytics/categories error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

/* ======================================================
   GET /api/admin/analytics/auctions
   Auction performance stats
====================================================== */
router.get("/auctions", verifyAdmin, async (req, res) => {
  try {
    const statusBreakdown = await query(`
      SELECT status, COUNT(*) AS cnt
      FROM auctions
      GROUP BY status
    `);

    const monthly = await query(`
      SELECT
        DATE_FORMAT(created_at, '%Y-%m') AS month,
        COUNT(*) AS cnt
      FROM auctions
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
      GROUP BY DATE_FORMAT(created_at, '%Y-%m')
      ORDER BY month ASC
    `);

    const topAuctions = await query(`
      SELECT a.id, p.title, a.start_price, a.current_price,
             COUNT(b.id) AS bid_count, a.status
      FROM auctions a
      LEFT JOIN products p ON a.product_id = p.id
      LEFT JOIN bids b ON b.auction_id = a.id
      GROUP BY a.id, p.title, a.start_price, a.current_price, a.status
      ORDER BY bid_count DESC
      LIMIT 10
    `);

    res.json({ statusBreakdown, monthly, topAuctions });
  } catch (err) {
    console.error("analytics/auctions error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

module.exports = router;
