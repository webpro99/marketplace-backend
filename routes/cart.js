// routes/cart.js
const express = require('express');
const router = express.Router();
const db = require("../config/db");
const util = require('util');
const query = util.promisify(db.query).bind(db);
const verifyToken = require("../middleware/auth");

// Helper: get or create cart for user
async function getOrCreateCart(userId) {
  const rows = await query("SELECT * FROM carts WHERE user_id = ?", [userId]);
  if (rows.length) return rows[0];
  const res = await query("INSERT INTO carts (user_id) VALUES (?)", [userId]);
  const [cart] = await query("SELECT * FROM carts WHERE id = ?", [res.insertId]);
  return cart;
}

// GET cart
router.get('/', verifyToken, async (req, res) => {
  try {
    const cart = await getOrCreateCart(req.user.id);
    const items = await query(
      `SELECT ci.id, ci.product_id, ci.quantity, ci.unit_price, p.title, p.images, p.stock_unit
       FROM cart_items ci
       LEFT JOIN products p ON p.id = ci.product_id
       WHERE ci.cart_id = ?`, [cart.id]
    );
    res.json({ cart, items });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST add item (body: product_id, quantity)
router.post('/', verifyToken, async (req,res)=>{
  try {
    const userId = req.user.id;
    const { product_id, quantity = 1 } = req.body;
    const cart = await getOrCreateCart(userId);

    // Get current product price (use product.price)
    const prodRows = await query("SELECT price FROM products WHERE id = ?", [product_id]);
    if (!prodRows.length) return res.status(404).json({ error: 'Product not found' });
    const unit_price = prodRows[0].price || 0;

    // If exists, update quantity
    const existing = await query("SELECT * FROM cart_items WHERE cart_id = ? AND product_id = ?", [cart.id, product_id]);
    if (existing.length) {
      await query("UPDATE cart_items SET quantity = quantity + ? WHERE id = ?", [quantity, existing[0].id]);
    } else {
      await query("INSERT INTO cart_items (cart_id, product_id, quantity, unit_price) VALUES (?,?,?,?)", [cart.id, product_id, quantity, unit_price]);
    }

    const items = await query("SELECT ci.id, ci.product_id, ci.quantity, ci.unit_price, p.title FROM cart_items ci LEFT JOIN products p ON p.id = ci.product_id WHERE ci.cart_id = ?", [cart.id]);
    res.json({ success: true, items, message: 'Added to cart' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT update quantity (body: quantity)
router.put('/item/:id', verifyToken, async (req,res)=>{
  try {
    const userId = req.user.id;
    const itemId = req.params.id;
    const { quantity } = req.body;
    if (quantity <= 0) {
      await query("DELETE FROM cart_items WHERE id = ? AND cart_id IN (SELECT id FROM carts WHERE user_id = ?)", [itemId, userId]);
      return res.json({ success: true });
    }
    await query("UPDATE cart_items SET quantity = ? WHERE id = ? AND cart_id IN (SELECT id FROM carts WHERE user_id = ?)", [quantity, itemId, userId]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE item
router.delete('/item/:id', verifyToken, async (req,res)=>{
  try {
    const userId = req.user.id;
    const itemId = req.params.id;
    await query("DELETE FROM cart_items WHERE id = ? AND cart_id IN (SELECT id FROM carts WHERE user_id = ?)", [itemId, userId]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST checkout -> creates orders rows for each cart item and clears cart
router.post('/checkout', verifyToken, async (req,res)=>{
  const conn = db; // using same connection pool
  const userId = req.user.id;
  const { billing = {}, shipping = {}, payment_method = 'bank-transfer' } = req.body;

  // We'll fetch cart items, create order rows (one per item) inside transaction
  try {
    // Start transaction
    await query("START TRANSACTION");

    const cart = await getOrCreateCart(userId);
    const items = await query("SELECT ci.id, ci.product_id, ci.quantity, ci.unit_price, p.supplier_id FROM cart_items ci LEFT JOIN products p ON p.id = ci.product_id WHERE ci.cart_id = ?", [cart.id]);
    if (!items.length) {
      await query("ROLLBACK");
      return res.status(400).json({ error: 'Cart is empty' });
    }

    // Generate order_ref once for this checkout
    const orderRef = 'ORD-' + new Date().toISOString().slice(0,10).replace(/-/g,'') + '-' + Math.floor(1000 + Math.random()*9000);

    // Insert one order per item
    const createdOrders = [];
    for (const it of items) {
      const insert = await query(
        `INSERT INTO orders (buyer_id, seller_id, auction_id, product_id, quantity, unit_price, status, payment_method, payment_status)
         VALUES (?,?,?,?,?,?,?,?,?)`,
        [userId, it.supplier_id || null, null, it.product_id, it.quantity, it.unit_price, 'pending', payment_method, 'pending']
      );
      const orderId = insert.insertId;
      // Optionally update an order_ref column in invoices table or orders table (not present) — we can use invoices later.
      createdOrders.push(orderId);
    }

    // Clear cart_items
    await query("DELETE FROM cart_items WHERE cart_id = ?", [cart.id]);

    await query("COMMIT");
    res.json({ success: true, order_ref: orderRef, orders: createdOrders });
  } catch (err) {
    console.error(err);
    await query("ROLLBACK");
    res.status(500).json({ error: 'Checkout failed' });
  }
});

module.exports = router;