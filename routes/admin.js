const express = require("express");
const router = express.Router();
const db = require("../config/db");
const util = require("util");
const query = util.promisify(db.query).bind(db);

const verifyAdmin = require("../middleware/admin");

/* ====== STATS ====== */
router.get("/stats", verifyAdmin, async (req, res) => {

try{

const totalUsers = await query("SELECT COUNT(*) AS count FROM users");

const activeSuppliers = await query("SELECT COUNT(*) AS count FROM users WHERE role='supplier'");

const liveAuctions = await query("SELECT COUNT(*) AS count FROM auctions WHERE status='live'");

const revenue = await query("SELECT IFNULL(SUM(amount),0) AS total FROM bids");

res.json({
totalUsers: totalUsers[0].count,
activeSuppliers: activeSuppliers[0].count,
liveAuctions: liveAuctions[0].count,
revenue: revenue[0].total
});

}catch(err){

console.log(err);

res.status(500).json({message:"Database error"});

}

});

/* ====== USERS ====== */
router.get("/users", verifyAdmin, async (req, res) => {
  try {
    const users = await query("SELECT id, name, email, username, role,status, created_at FROM users ORDER BY created_at DESC");
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Database error" });
  }
});

/* ====== SUPPLIERS (users with role supplier) ====== */
router.get("/suppliers", verifyAdmin, async (req, res) => {
  try {
    const suppliers = await query("SELECT id, name, email, username, businessName, productCategory, status, created_at FROM users WHERE role='supplier' ORDER BY created_at DESC");
    res.json(suppliers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Database error" });
  }
});

 /* ====== IMPORTERS ====== */
router.get("/importers", verifyAdmin, async (req, res) => {
  try {

    const importers = await query(`
      SELECT 
      id,
      name,
      email,
      username,
      companyName,
      countriesOfInterest,
      status,
      created_at
      FROM users
      WHERE role='importer'
      ORDER BY created_at DESC
    `);

    res.json(importers);

  } catch (err) {

    console.error(err);
    res.status(500).json({ message: "Database error" });

  }
});

/* ====== AUCTIONS ====== */
router.get("/auctions", verifyAdmin, async (req, res) => {
  try {
    const auctions = await query(`
      SELECT
        a.id,
        p.title AS product_title,
        a.start_price,
        a.current_price,
        a.status,
        a.end_time,
        a.quantity,
        u.name AS supplier_name
      FROM auctions a
      LEFT JOIN products p ON a.product_id = p.id
      LEFT JOIN users u ON a.supplier_id = u.id
      ORDER BY a.id DESC
    `);
    res.json(auctions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Database error" });
  }
});
// GET single auction
router.get("/auctions/:id", verifyAdmin, async (req, res) => {
  try {
    const rows = await query(`
      SELECT
        a.*,
        p.title AS product_title,
        p.description AS product_description,
        u.name AS supplier_name
      FROM auctions a
      LEFT JOIN products p ON a.product_id = p.id
      LEFT JOIN users u ON a.supplier_id = u.id
      WHERE a.id = ? LIMIT 1
    `, [req.params.id]);

    if (!rows.length) return res.status(404).json({ message: "Auction not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Database error" });
  }
});
// pause auction
router.put("/auctions/:id/pause", verifyAdmin, async (req, res) => {
  try {
    await query("UPDATE auctions SET status = 'paused' WHERE id = ?", [req.params.id]);
    res.json({ message: "Auction paused" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Database error" });
  }
});

// activate / start auction -> set status 'live'
router.put("/auctions/:id/activate", verifyAdmin, async (req, res) => {
  try {
    await query("UPDATE auctions SET status = 'live' WHERE id = ?", [req.params.id]);
    res.json({ message: "Auction activated" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Database error" });
  }
});

// cancel auction
router.put("/auctions/:id/cancel", verifyAdmin, async (req, res) => {
  try {
    await query("UPDATE auctions SET status = 'cancelled' WHERE id = ?", [req.params.id]);
    res.json({ message: "Auction cancelled" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Database error" });
  }
});
/* ====== PRODUCTS ====== */
router.get("/products", verifyAdmin, async (req, res) => {

try{

const products = await query(`

SELECT
p.id,
p.title,
p.description,
p.price,
p.category,
p.certifications,
p.status,
p.image,
u.name AS supplier_name,
p.created_at
FROM products p
LEFT JOIN users u ON p.supplier_id = u.id
 

`);

res.json(products);

}catch(err){

console.log(err);

res.status(500).json({message:"Database error"});

}

});
/* ====== ORDERS ====== */
router.get("/orders", verifyAdmin, async (req, res) => {
  try {
    const data = await query(`
      SELECT o.id, o.buyer_id, b.name AS buyer_name, o.seller_id, s.name AS seller_name,
             o.auction_id, o.product_id, p.title AS product_title,
             o.quantity, o.unit_price, o.amount, o.status, o.created_at
      FROM orders o
      LEFT JOIN users b ON o.buyer_id = b.id
      LEFT JOIN users s ON o.seller_id = s.id
      LEFT JOIN products p ON o.product_id = p.id
      ORDER BY o.created_at DESC
      LIMIT 200
    `);
    res.json(data);
  } catch (err) {
    console.error("ORDERS FETCH ERROR:", err);
    res.status(500).json({ message: "Database error" });
  }
});

router.get("/orders/:id", verifyAdmin, async (req, res) => {
  try {
    const id = req.params.id;
    const rows = await query(
      `SELECT o.*, b.name AS buyer_name, s.name AS seller_name, p.title AS product_title
       FROM orders o
       LEFT JOIN users b ON o.buyer_id = b.id
       LEFT JOIN users s ON o.seller_id = s.id
       LEFT JOIN products p ON o.product_id = p.id
       WHERE o.id = ? LIMIT 1`, [id]
    );
    if (!rows.length) return res.status(404).json({ message: "Order not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Database error" });
  }
});

/* update order status */
router.put("/orders/:id/status", verifyAdmin, async (req, res) => {
  try {
    const id = req.params.id;
    const { status } = req.body;
    if (!status) return res.status(400).json({ message: "Missing status" });
    await query("UPDATE orders SET status = ?, updated_at = NOW() WHERE id = ?", [status, id]);
    res.json({ message: "Status updated" });
  } catch (err) {
    console.error("UPDATE ORDER STATUS ERROR:", err);
    res.status(500).json({ message: "Database error" });
  }
});
router.get("/users/:id", verifyAdmin, (req,res)=>{

const sql = "SELECT * FROM users WHERE id=?";

db.query(sql,[req.params.id],(err,result)=>{

if(err) return res.status(500).json(err);

res.json(result[0]);

});

});
router.put("/users/:id", verifyAdmin, (req,res)=>{

const {name,email,username,phone,role,status} = req.body;

const sql = `
UPDATE users 
SET name=?, email=?, username=?, phone=?, role=?, status=? 
WHERE id=?`;

db.query(sql,[name,email,username,phone,role,status,req.params.id],(err)=>{

if(err) return res.status(500).json(err);

res.json({message:"User updated"});

});

});
router.put("/users/:id/suspend", verifyAdmin,(req,res)=>{

const sql = "UPDATE users SET status='suspended' WHERE id=?";

db.query(sql,[req.params.id],(err)=>{

if(err) return res.status(500).json(err);

res.json({message:"User suspended"});

});

});
router.put("/users/:id/activate", verifyAdmin, (req,res)=>{

const sql = "UPDATE users SET status='active' WHERE id=?";

db.query(sql,[req.params.id],(err)=>{

if(err){
return res.status(500).json({message:"Database error"});
}

res.json({message:"User activated"});

});

});

/* ====== GET SINGLE SUPPLIER ====== */
router.get("/suppliers/:id", verifyAdmin, async (req,res)=>{

try{

const supplier = await query(`
SELECT id,name,email,username,phone,businessName,productCategory,status,created_at
FROM users
WHERE id=? AND role='supplier'
LIMIT 1
`,[req.params.id]);

if(!supplier.length){
return res.status(404).json({message:"Supplier not found"});
}

res.json(supplier[0]);

}catch(err){

console.log(err);
res.status(500).json({message:"Database error"});

}

});
/* ====== SUSPEND SUPPLIER ====== */
router.put("/suppliers/:id/suspend", verifyAdmin, async (req,res)=>{

try{

await query(`
UPDATE users
SET status='suspended'
WHERE id=? AND role='supplier'
`,[req.params.id]);

res.json({message:"Supplier suspended"});

}catch(err){

console.log(err);
res.status(500).json({message:"Database error"});

}

});
/* ====== ACTIVATE SUPPLIER ====== */
router.put("/suppliers/:id/activate", verifyAdmin, async (req,res)=>{

try{

await query(`
UPDATE users
SET status='active'
WHERE id=? AND role='supplier'
`,[req.params.id]);

res.json({message:"Supplier activated"});

}catch(err){

console.log(err);
res.status(500).json({message:"Database error"});

}

});
router.put("/suppliers/:id", verifyAdmin, async (req,res)=>{

const {name,email,businessName,productCategory} = req.body;

try{

await query(`
UPDATE users
SET name=?, email=?, businessName=?, productCategory=?
WHERE id=? AND role='supplier'
`,[name,email,businessName,productCategory,req.params.id]);

res.json({message:"Supplier updated"});

}catch(err){

console.log(err);
res.status(500).json({message:"Database error"});

}

});
router.get("/importers/:id", verifyAdmin, async (req,res)=>{

const importer = await query(`
SELECT id,name,email,username,companyName,countriesOfInterest,status
FROM users
WHERE id=? AND role='importer'
`,[req.params.id]);

res.json(importer[0]);

});
router.put("/importers/:id/suspend", verifyAdmin, async (req,res)=>{

await query(`
UPDATE users
SET status='suspended'
WHERE id=? AND role='importer'
`,[req.params.id]);

res.json({message:"Importer suspended"});

});
router.put("/importers/:id/activate", verifyAdmin, async (req,res)=>{

await query(`
UPDATE users
SET status='active'
WHERE id=? AND role='importer'
`,[req.params.id]);

res.json({message:"Importer activated"});

});
router.put("/importers/:id", verifyAdmin, async (req,res)=>{

const {name,email,companyName,countriesOfInterest} = req.body;

try{

await query(`
UPDATE users
SET name=?, email=?, companyName=?, countriesOfInterest=?
WHERE id=? AND role='importer'
`,[name,email,companyName,countriesOfInterest,req.params.id]);

res.json({message:"Importer updated"});

}catch(err){

console.log(err);
res.status(500).json({message:"Database error"});

}

});
// UPDATE AUCTION (edit fields)
router.put("/auctions/:id", verifyAdmin, async (req, res) => {
  try{
    const id = req.params.id;
const { quantity, start_price, current_price, end_time, status } = req.body;

let formattedEndTime = null;

if(end_time){
formattedEndTime = new Date(end_time)
.toISOString()
.slice(0,19)
.replace("T"," ");
}

await query(`
UPDATE auctions
SET quantity=?, start_price=?, current_price=?, end_time=?, status=?
WHERE id=?
`,[quantity,start_price,current_price,formattedEndTime,status,id]);
    res.json({ message: "Auction updated" });
  } catch(err){
    console.error("UPDATE AUCTION ERROR:", err);
    res.status(500).json({ message: "Database error" });
  }
});
// GET single product
router.get("/products/:id", verifyAdmin, async (req, res) => {
  try{
    const rows = await query(`
      SELECT p.*, u.name AS supplier_name
      FROM products p
      LEFT JOIN users u ON p.supplier_id = u.id
      WHERE p.id = ? LIMIT 1
    `, [req.params.id]);

    if(!rows.length) return res.status(404).json({ message: "Product not found" });
    res.json(rows[0]);
  } catch(err){
    console.error("GET PRODUCT ERROR:", err);
    res.status(500).json({ message: "Database error" });
  }
});

// CREATE product
router.post("/products", verifyAdmin, async (req,res) => {
  try{
    const { title, description, price, category, supplier_name, certifications, status } = req.body;
    // optional: try to map supplier_name -> supplier_id, else NULL
    let supplierId = null;
    if(supplier_name){
      const rows = await query("SELECT id FROM users WHERE name = ? LIMIT 1", [supplier_name]);
      if(rows.length) supplierId = rows[0].id;
    }
    const result = await query(`
      INSERT INTO products (title, description, price, category, supplier_id, certifications, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
    `, [title, description || null, price || 0, category || null, supplierId, certifications || null, status || 'pending']);

    const newId = result.insertId;
    const newRow = await query("SELECT * FROM products WHERE id = ? LIMIT 1", [newId]);
    res.status(201).json(newRow[0]);
  }catch(err){
    console.error("CREATE PRODUCT ERROR:", err);
    res.status(500).json({ message: "Database error" });
  }
});

// UPDATE product
router.put("/products/:id", verifyAdmin, async (req,res) => {
  try{
    const id = req.params.id;
    const { title, description, price, category, supplier_name, certifications, status } = req.body;
    let supplierId = null;
    if(supplier_name){
      const rows = await query("SELECT id FROM users WHERE name = ? LIMIT 1", [supplier_name]);
      if(rows.length) supplierId = rows[0].id;
    }
    await query(`
      UPDATE products
      SET title = ?, description = ?, price = ?, category = ?, supplier_id = ?, certifications = ?, status = ?
      WHERE id = ?
    `, [title, description || null, price || 0, category || null, supplierId, certifications || null, status || 'pending', id]);

    res.json({ message: "Product updated" });
  }catch(err){
    console.error("UPDATE PRODUCT ERROR:", err);
    res.status(500).json({ message: "Database error" });
  }
});

// DISABLE product (soft disable -> status = 'disabled')
router.put("/products/:id/disable", verifyAdmin, async (req,res) => {
  try{
    await query("UPDATE products SET status = 'disabled' WHERE id = ?", [req.params.id]);
    res.json({ message: "Product disabled" });
  }catch(err){
    console.error("DISABLE PRODUCT ERROR:", err);
    res.status(500).json({ message: "Database error" });
  }
});
module.exports = router;