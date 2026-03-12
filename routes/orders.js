const express = require('express');
const router = express.Router();
const db = require('../config/db');
const util = require('util');
const query = util.promisify(db.query).bind(db);
const verifyToken = require('../middleware/auth');

router.get('/mine', verifyToken, async (req,res)=>{
  try{
    const userId = req.user.id;
    const sql = `
      SELECT o.*, p.title as product_title, a.id as auction_id
      FROM orders o
      LEFT JOIN products p ON o.product_id = p.id
      LEFT JOIN auctions a ON o.auction_id = a.id
      WHERE o.buyer_id = ?
      ORDER BY o.created_at DESC
    `;
    const rows = await query(sql,[userId]);
    // basic progress heuristic
    rows.forEach(r => r.progress = r.status === 'delivered' ? 100 : r.status === 'shipped' ? 70 : 40);
    res.json(rows);
  }catch(err){ console.error(err); res.status(500).json({message:'server error'}); }
});

module.exports = router;