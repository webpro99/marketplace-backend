const express = require("express");
const router = express.Router();
const db = require("../config/db");
const util = require("util");

const query = util.promisify(db.query).bind(db);

// ==========================
// GET ALL PRODUCTS (MARKETPLACE)
// ==========================

router.get("/", async (req, res) => {
  try {
    const { category, search, q, certification, quantity } = req.query;
    const filters = [];
    const params = [];

    filters.push(`LOWER(TRIM(COALESCE(p.status, ''))) IN ('approved', 'active', 'published')`);

    if (category) {
      filters.push(`LOWER(TRIM(COALESCE(p.category, ''))) = LOWER(TRIM(?))`);
      params.push(category);
    }

    if (certification) {
      filters.push(`LOWER(COALESCE(p.certifications, '')) LIKE ?`);
      params.push(`%${String(certification).trim().toLowerCase()}%`);
    }

    if (quantity) {
      if (quantity === '0-500') {
        filters.push(`COALESCE(p.stock, 0) <= 500`);
      } else if (quantity === '500-2000') {
        filters.push(`COALESCE(p.stock, 0) > 500 AND COALESCE(p.stock, 0) <= 2000`);
      } else if (quantity === '2000+') {
        filters.push(`COALESCE(p.stock, 0) >= 2000`);
      }
    }

    const searchTerm = search || q;
    if (searchTerm) {
      filters.push(`(
        p.title LIKE ?
        OR p.description LIKE ?
        OR u.businessName LIKE ?
      )`);
      const likeSearch = `%${searchTerm}%`;
      params.push(likeSearch, likeSearch, likeSearch);
    }

    const products = await query(`
      SELECT 
      p.*,
      u.businessName as supplier_name
      FROM products p
      LEFT JOIN users u ON p.supplier_id = u.id
      WHERE ${filters.join(" AND ")}
      ORDER BY COALESCE(p.created_at, NOW()) DESC, p.id DESC
    `, params);

    res.json(products);

  } catch (err) {
    console.error(err);
    res.status(500).json({message:"Server error"});
  }
});


// ==========================
// GET SINGLE PRODUCT
// ==========================

router.get("/:id", async (req,res)=>{

  try{

    const product = await query(`
      SELECT 
      p.*,
      u.businessName as supplier_name
      FROM products p
      LEFT JOIN users u ON p.supplier_id = u.id
      WHERE p.id=?
        AND LOWER(TRIM(COALESCE(p.status, ''))) IN ('approved', 'active', 'published')
    `,[req.params.id]);

    if (!product.length) {
      return res.status(404).json({message:"product not found"});
    }

    res.json(product[0]);

  }catch(err){
    console.log(err);
    res.status(500).json({message:"error"});
  }

});

module.exports = router;
