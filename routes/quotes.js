const express = require('express');
const router = express.Router();
const db = require('../config/db');
const util = require('util');
const query = util.promisify(db.query).bind(db);
const verifyToken = require('../middleware/auth');

function ensureImporter(req, res) {
  const role = String(req.user && req.user.role || '').toLowerCase();
  if (role === 'importer' || role === 'buyer-importer' || role === 'importer_role') {
    return true;
  }

  res.status(403).json({ message: 'Quotes are available for importer accounts only' });
  return false;
}

// GET /api/quotes/mine – retrieve all quotes for the logged-in user
router.get('/mine', verifyToken, async (req, res) => {
  try {
    if (!ensureImporter(req, res)) return;
    const userId = req.user.id;
    const sql = `SELECT * FROM quotes WHERE user_id = ? ORDER BY created_at DESC`;
    const rows = await query(sql, [userId]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'server error' });
  }
});

// POST /api/quotes – create a new quote request
router.post('/', verifyToken, async (req, res) => {
  try {
    if (!ensureImporter(req, res)) return;
    const userId = req.user.id;
    const {
      auction_id,
      product_title,
      quantity,
      delivery_timeline,
      destination_port,
      packaging_type,
      special_requirements,
      target_min_price,
      target_max_price
    } = req.body;

    // Basic validation: quantity is required
    if (!quantity) {
      return res.status(400).json({ message: 'Quantity is required' });
    }

    // Insert the quote – adjust column names to match your table schema
    const result = await query(
      `INSERT INTO quotes 
        (user_id, auction_id, product_title, quantity, delivery_timeline, destination_port, 
         packaging_type, special_requirements, target_min_price, target_max_price, status, created_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW())`,
      [
        userId,
        auction_id || null,
        product_title || null,
        quantity,
        delivery_timeline || null,
        destination_port || null,
        packaging_type || null,
        special_requirements || null,
        target_min_price || null,
        target_max_price || null
      ]
    );

    res.status(201).json({ 
      message: 'Quote request created successfully', 
      quoteId: result.insertId 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
