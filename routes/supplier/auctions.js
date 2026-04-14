// routes/supplier/auctions.js
const express = require('express');
const router = express.Router();
const db = require('../../config/db');
const util = require('util');
const query = util.promisify(db.query).bind(db);
const supplierAuth = require('../../middleware/supplierAuth');
const { finalizeExpiredAuctions } = require('../../lib/order-workflow');
const { requireVerifiedSupplier } = require('../../lib/supplier-verification');

// GET /api/supplier/auctions  -> list supplier auctions
router.get('/', supplierAuth, async (req, res) => {
  try {
    await finalizeExpiredAuctions(query);
    const supplierId = req.user.id;
    const rows = await query(`
      SELECT a.*, p.title AS product_title
      FROM auctions a
      LEFT JOIN products p ON a.product_id = p.id
      WHERE a.supplier_id = ?
      ORDER BY a.start_time DESC
    `, [supplierId]);
    res.json(rows);
  } catch (err) { console.error(err); res.status(500).json({message:'server error'}); }
});

// POST /api/supplier/auctions -> create auction
router.post('/', supplierAuth, async (req, res) => {
  try {
    const supplierId = req.user.id;
    await requireVerifiedSupplier(query, supplierId);
    const { product_id, quantity, start_price, reserve_price, duration_hours, min_increment } = req.body;
    if (!product_id || !quantity || !start_price || !duration_hours) return res.status(400).json({ message: 'missing fields' });

    const products = await query(
      'SELECT id, title, status FROM products WHERE id = ? AND supplier_id = ? LIMIT 1',
      [product_id, supplierId]
    );

    if (!products.length) {
      return res.status(404).json({ message: 'product not found' });
    }

    const product = products[0];
    if (String(product.status || '').toLowerCase() !== 'approved') {
      return res.status(400).json({ message: 'Only approved products can be published as auctions' });
    }

    const startTime = new Date();
    const endTime = new Date(Date.now() + parseInt(duration_hours) * 3600 * 1000);

    await query(`INSERT INTO auctions
      (supplier_id, product_id, quantity, start_price, current_price, reserve_price, min_increment, start_time, end_time, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'live', NOW())`,
      [supplierId, product_id, quantity, start_price, start_price, reserve_price || null, min_increment || 0.05, startTime, endTime]);

    res.json({ message: 'auction created' });
  } catch (err) { console.error(err); res.status(err.statusCode || 500).json({ message: err.message || 'server error' }); }
});

// GET /api/supplier/auctions/:id/bids -> list bids for auction
router.get('/:id/bids', supplierAuth, async (req, res) => {
  try {
    const auctionId = req.params.id;
    const bids = await query(`
      SELECT b.*, u.username
      FROM bids b
      LEFT JOIN users u ON b.user_id = u.id
      WHERE b.auction_id = ?
      ORDER BY b.created_at DESC
    `, [auctionId]);
    res.json(bids);
  } catch (err) { console.error(err); res.status(500).json({ message: 'server error' }); }
});

// PUT /api/supplier/auctions/:id -> edit auction (only if not closed)
router.put('/:id', supplierAuth, async (req, res) => {
  try {
    const id = req.params.id;
    const supplierId = req.user.id;
    const { quantity, reserve_price, min_increment, end_time } = req.body;
    const fields = [], params = [];
    if (quantity !== undefined) { fields.push('quantity = ?'); params.push(quantity); }
    if (reserve_price !== undefined) { fields.push('reserve_price = ?'); params.push(reserve_price); }
    if (min_increment !== undefined) { fields.push('min_increment = ?'); params.push(min_increment); }
    if (end_time !== undefined) { fields.push('end_time = ?'); params.push(end_time); }
    if (!fields.length) return res.status(400).json({ message: 'no fields' });
    params.push(id, supplierId);
    await query(`UPDATE auctions SET ${fields.join(', ')} WHERE id = ? AND supplier_id = ?`, params);
    res.json({ message: 'auction updated' });
  } catch (err) { console.error(err); res.status(500).json({ message: 'server error' }); }
});

// DELETE /api/supplier/auctions/:id
router.delete('/:id', supplierAuth, async (req, res) => {
  try {
    const id = req.params.id;
    const supplierId = req.user.id;
    await query('UPDATE auctions SET status = ? WHERE id = ? AND supplier_id = ?', ['cancelled', id, supplierId]);
    res.json({ message: 'auction cancelled' });
  } catch (err) { console.error(err); res.status(500).json({ message: 'server error' }); }
});

module.exports = router;
