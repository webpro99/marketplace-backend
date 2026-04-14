// routes/auctions.js
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const util = require("util");
const query = util.promisify(db.query).bind(db);
const { finalizeExpiredAuctions } = require("../lib/order-workflow");

const verifyToken = require("../middleware/auth");  
// GET /api/auctions  -> public list of live auctions with product + supplier
router.get("/", async (req, res) => {
  try {
    await finalizeExpiredAuctions(query);
    const sql = `
      SELECT 
        a.id,
        a.product_id,
        COALESCE(p.title, 'Untitled') AS title,
        p.category,
        p.images,
        p.certifications,
        a.quantity,
        a.current_price,
        a.start_price,
        a.min_increment,
        a.end_time,
        u.businessName as supplier,
        (
          SELECT COUNT(*)
          FROM bids b
          WHERE b.auction_id = a.id
        ) AS bid_count,
        (
          SELECT COUNT(DISTINCT b.user_id)
          FROM bids b
          WHERE b.auction_id = a.id
        ) AS bidder_count
      FROM auctions a
      LEFT JOIN products p ON a.product_id = p.id
      LEFT JOIN users u ON a.supplier_id = u.id
      WHERE a.status = 'live'
        AND a.end_time > NOW()
      ORDER BY a.end_time ASC
    `;
    const auctions = await query(sql);
    res.json(auctions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "server error" });
  }
});

// GET /api/auctions/:id -> public auction details + recent bids
router.get("/:id", async (req, res) => {
  try {
    await finalizeExpiredAuctions(query);
    const auctionId = req.params.id;

    const [auction] = await query(`
      SELECT 
        a.id,
        a.product_id,
        COALESCE(p.title,'Untitled') AS title,
        p.category,
        p.images,
        p.certifications,
        p.description,
        a.quantity,
        a.current_price,
        a.start_price,
        a.min_increment,
        a.end_time,
        u.businessName as supplier,
        (
          SELECT COUNT(*)
          FROM bids b
          WHERE b.auction_id = a.id
        ) AS bid_count,
        (
          SELECT COUNT(DISTINCT b.user_id)
          FROM bids b
          WHERE b.auction_id = a.id
        ) AS bidder_count
      FROM auctions a
      LEFT JOIN products p ON a.product_id = p.id
      LEFT JOIN users u ON a.supplier_id = u.id
      WHERE a.id = ?
      LIMIT 1
    `,[auctionId]);

    if (!auction) return res.status(404).json({ message:"auction not found" });

    const bids = await query(`
      SELECT b.id,b.amount,b.created_at,u.username
      FROM bids b
      LEFT JOIN users u ON b.user_id=u.id
      WHERE b.auction_id=?
      ORDER BY b.created_at DESC
      LIMIT 20
    `,[auctionId]);

    auction.bids = bids;

    res.json(auction);

  } catch(err){
    console.error(err);
    res.status(500).json({message:"server error"});
  }
});

// POST /api/auctions/bid -> place bid
router.post("/bid", verifyToken, async (req, res) => {
  try {
    await finalizeExpiredAuctions(query);
    const { auction_id, bid_amount } = req.body;
    const user_id = req.user.id;

    if (!auction_id || !bid_amount) return res.status(400).json({ message: "auction_id and bid_amount required" });

    const [auction] = await query("SELECT * FROM auctions WHERE id = ? LIMIT 1", [auction_id]);
    if (!auction) return res.status(404).json({ message: "auction not found" });
    if (String(auction.status || '').toLowerCase() !== 'live') {
      return res.status(400).json({ message: "auction is not open for bidding" });
    }
    if (auction.end_time && new Date(auction.end_time).getTime() <= Date.now()) {
      return res.status(400).json({ message: "auction has already ended" });
    }

    const currentPrice = parseFloat(auction.current_price || auction.start_price || 0);

    if (parseFloat(bid_amount) <= currentPrice) {
      return res.status(400).json({ message: "bid must be higher than current price" });
    }

    // insert bid (note columns: bids.user_id, bids.amount)
    await query("INSERT INTO bids (auction_id, user_id, amount) VALUES (?, ?, ?)", [auction_id, user_id, bid_amount]);

    // update auction current_price
    await query("UPDATE auctions SET current_price = ? WHERE id = ?", [bid_amount, auction_id]);

    res.json({ message: "bid placed successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "server error" });
  }
});

// POST /api/auctions/watch -> add to watchlist
router.post("/watch", verifyToken, async (req, res) => {
  try {
    const { auction_id } = req.body;
    const user_id = req.user.id;
    if (!auction_id) return res.status(400).json({ message: "auction_id required" });

    // optional: avoid duplicates
    const existing = await query("SELECT id FROM watchlist WHERE auction_id = ? AND user_id = ? LIMIT 1", [auction_id, user_id]);
    if (existing.length) return res.json({ message: "already in watchlist" });

    await query("INSERT INTO watchlist (auction_id, user_id) VALUES (?, ?)", [auction_id, user_id]);
    res.json({ message: "added to watchlist" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "server error" });
  }
});

module.exports = router;
