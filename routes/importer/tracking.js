/* routes/importer/tracking.js — Enhanced order tracking & quality assurance */
const express = require("express");
const router = express.Router();
const db = require("../../config/db");
const util = require("util");
const query = util.promisify(db.query).bind(db);
const verifyToken = require("../../middleware/auth");
const { finalizeExpiredAuctions } = require("../../lib/order-workflow");

/* ======================================================
   GET /api/importer/tracking
   All orders for this importer with shipment timeline
====================================================== */
router.get("/", verifyToken, async (req, res) => {
  try {
    await finalizeExpiredAuctions(query);
    const userId = req.user.id;

    const orders = await query(`
      SELECT
        o.id, o.amount, o.status, o.payment_status,
        o.quantity, o.unit_price, o.created_at, o.updated_at,
        p.title AS product_title, p.category,
        u.name AS seller_name, u.businessName,
        a.id   AS auction_id
      FROM orders o
      LEFT JOIN products p ON o.product_id = p.id
      LEFT JOIN users u    ON o.seller_id  = u.id
      LEFT JOIN auctions a ON o.auction_id = a.id
      WHERE o.buyer_id = ?
      ORDER BY o.created_at DESC
    `, [userId]);

    // Attach tracking events to each order
    for (const order of orders) {
      const events = await query(
        "SELECT * FROM order_tracking_events WHERE order_id=? ORDER BY created_at ASC",
        [order.id]
      );

      // Build a default timeline from order status if no custom events
      if (events.length === 0) {
        const timeline = buildDefaultTimeline(order);
        order.tracking_events = timeline;
      } else {
        order.tracking_events = events;
      }

      // Progress percentage
      order.progress = statusToProgress(order.status);
    }

    res.json(orders);
  } catch (err) {
    console.error("importer/tracking error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

/* ======================================================
   GET /api/importer/tracking/:orderId
   Single order full tracking details
====================================================== */
router.get("/:orderId", verifyToken, async (req, res) => {
  try {
    await finalizeExpiredAuctions(query);
    const userId  = req.user.id;
    const orderId = req.params.orderId;

    const orders = await query(`
      SELECT
        o.*,
        p.title AS product_title, p.category, p.certifications,
        u.name AS seller_name, u.businessName, u.email AS seller_email
      FROM orders o
      LEFT JOIN products p ON o.product_id = p.id
      LEFT JOIN users u    ON o.seller_id  = u.id
      WHERE o.id = ? AND o.buyer_id = ?
      LIMIT 1
    `, [orderId, userId]);

    if (!orders.length) return res.status(404).json({ message: "Order not found" });

    const order = orders[0];
    const events = await query(
      "SELECT * FROM order_tracking_events WHERE order_id=? ORDER BY created_at ASC",
      [orderId]
    );

    order.tracking_events = events.length ? events : buildDefaultTimeline(order);
    order.progress = statusToProgress(order.status);

    res.json(order);
  } catch (err) {
    console.error("importer/tracking/:id error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

/* ======================================================
   POST /api/importer/tracking/:orderId/quality-flag
   Importer flags a quality issue on received order
   Body: { description }
====================================================== */
router.post("/:orderId/quality-flag", verifyToken, async (req, res) => {
  try {
    const userId  = req.user.id;
    const orderId = req.params.orderId;
    const { description } = req.body;

    if (!description) return res.status(400).json({ message: "description is required" });

    const orders = await query(
      "SELECT id FROM orders WHERE id=? AND buyer_id=?",
      [orderId, userId]
    );
    if (!orders.length) return res.status(404).json({ message: "Order not found" });

    await query(
      "INSERT INTO order_tracking_events (order_id, status, description, created_at) VALUES (?, 'quality_flag', ?, NOW())",
      [orderId, description]
    );

    res.json({ message: "Quality flag submitted" });
  } catch (err) {
    console.error("quality-flag error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

/* ---- helpers ---- */
function statusToProgress(status) {
  const map = { pending: 20, processing: 40, shipped: 70, delivered: 100, cancelled: 0 };
  return map[status] || 20;
}

function buildDefaultTimeline(order) {
  const events = [];
  const base = new Date(order.created_at);

  events.push({ status: "order_placed", description: "Order placed successfully", created_at: order.created_at });

  if (["processing", "shipped", "delivered"].includes(order.status)) {
    const t = new Date(base); t.setHours(t.getHours() + 2);
    events.push({ status: "processing", description: "Order confirmed and being prepared by supplier", created_at: t.toISOString() });
  }
  if (["shipped", "delivered"].includes(order.status)) {
    const t = new Date(base); t.setDate(t.getDate() + 1);
    events.push({ status: "shipped", description: "Shipment dispatched from supplier warehouse", created_at: t.toISOString() });
  }
  if (order.status === "delivered") {
    const t = new Date(order.updated_at || base);
    events.push({ status: "delivered", description: "Order delivered successfully", created_at: t.toISOString() });
  }

  return events;
}

module.exports = router;
