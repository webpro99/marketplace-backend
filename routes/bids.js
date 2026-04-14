const express = require('express');
const router = express.Router();
const db = require('../config/db');
const util = require('util');
const query = util.promisify(db.query).bind(db);
const verifyToken = require('../middleware/auth');
const { finalizeExpiredAuctions } = require('../lib/order-workflow');

router.get('/mine', verifyToken, async (req, res) => {
  try{
    await finalizeExpiredAuctions(query);
    const userId = req.user.id;
    const sql = `
      SELECT b.*, a.end_time, a.current_price, p.title as product_title, a.quantity
      FROM bids b
      LEFT JOIN auctions a ON b.auction_id = a.id
      LEFT JOIN products p ON a.product_id = p.id
      WHERE b.user_id = ?
      ORDER BY b.created_at DESC
    `;
    const rows = await query(sql, [userId]);
    res.json(rows);
  }catch(err){ console.error(err); res.status(500).json({message:'server error'}); }
});

module.exports = router;
