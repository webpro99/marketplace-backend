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
      SELECT w.auction_id, a.current_price, a.end_time, p.title as product_title
      FROM watchlist w
      LEFT JOIN auctions a ON w.auction_id = a.id
      LEFT JOIN products p ON a.product_id = p.id
      WHERE w.user_id = ?
      ORDER BY w.created_at DESC
    `;
    const rows = await query(sql,[userId]);
    res.json(rows);
  }catch(err){ console.error(err); res.status(500).json({message:'server error'}); }
});

module.exports = router;