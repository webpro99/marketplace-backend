const express = require('express');
const router = express.Router();
const db = require('../config/db');
const util = require('util');
const query = util.promisify(db.query).bind(db);
const verifyToken = require('../middleware/auth');
const { finalizeExpiredAuctions } = require('../lib/order-workflow');

router.get('/mine', verifyToken, async (req,res)=>{
  try{
    await finalizeExpiredAuctions(query);
    const userId = req.user.id;
    const sql = `
      SELECT o.*,
             CONCAT('ORD-', LPAD(o.id, 6, '0')) AS order_ref,
             COALESCE(p.title,
               CASE
                 WHEN o.auction_id IS NOT NULL THEN CONCAT('Auction #', o.auction_id)
                 ELSE 'Negotiated Order'
               END
             ) AS product_title,
             a.id as auction_id,
             s.name AS seller_name,
             s.businessName,
             CASE
               WHEN o.auction_id IS NOT NULL THEN 'auction'
               WHEN o.product_id IS NOT NULL THEN 'marketplace'
               ELSE 'negotiation'
             END AS order_source
      FROM orders o
      LEFT JOIN products p ON o.product_id = p.id
      LEFT JOIN auctions a ON o.auction_id = a.id
      LEFT JOIN users s ON o.seller_id = s.id
      WHERE o.buyer_id = ?
      ORDER BY o.created_at DESC
    `;
    const rows = await query(sql,[userId]);
    // basic progress heuristic
    rows.forEach(r => r.progress = r.status === 'delivered' ? 100 : r.status === 'shipped' ? 70 : 40);
    res.json(rows);
  }catch(err){ console.error(err); res.status(500).json({message:'server error'}); }
});

router.get('/supplier', verifyToken, async (req, res) => {
  try {
    await finalizeExpiredAuctions(query);
    const supplierId = req.user.id;
    const sql = `
      SELECT o.*,
             CONCAT('ORD-', LPAD(o.id, 6, '0')) AS order_ref,
             COALESCE(p.title,
               CASE
                 WHEN o.auction_id IS NOT NULL THEN CONCAT('Auction #', o.auction_id)
                 ELSE 'Negotiated Order'
               END
             ) AS product_title,
             a.id AS auction_id,
             b.name AS buyer_name,
             b.companyName,
             CASE
               WHEN o.auction_id IS NOT NULL THEN 'auction'
               WHEN o.product_id IS NOT NULL THEN 'marketplace'
               ELSE 'negotiation'
             END AS order_source
      FROM orders o
      LEFT JOIN products p ON o.product_id = p.id
      LEFT JOIN auctions a ON o.auction_id = a.id
      LEFT JOIN users b ON o.buyer_id = b.id
      WHERE o.seller_id = ?
      ORDER BY o.created_at DESC
    `;
    const rows = await query(sql, [supplierId]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'server error' });
  }
});

// Supplier: mark order as shipped
router.put('/:id/ship', verifyToken, async (req, res) => {
  try {
    const orderId = req.params.id;
    const supplierId = req.user.id;
    const rows = await query('SELECT id FROM orders WHERE id = ? AND seller_id = ?', [orderId, supplierId]);
    if (!rows.length) return res.status(404).json({ message: 'Order not found' });
    await query("UPDATE orders SET status = 'shipped' WHERE id = ?", [orderId]);
    res.json({ message: 'Order marked as shipped' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'server error' });
  }
});

// Importer: confirm delivery
router.put('/:id/deliver', verifyToken, async (req, res) => {
  try {
    const orderId = req.params.id;
    const buyerId = req.user.id;
    const rows = await query('SELECT id FROM orders WHERE id = ? AND buyer_id = ?', [orderId, buyerId]);
    if (!rows.length) return res.status(404).json({ message: 'Order not found' });
    await query("UPDATE orders SET status = 'delivered' WHERE id = ?", [orderId]);
    res.json({ message: 'Delivery confirmed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'server error' });
  }
});

module.exports = router;
