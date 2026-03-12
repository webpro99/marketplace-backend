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

    const products = await query(`
      SELECT 
      p.*,
      u.businessName as supplier_name
      FROM products p
      LEFT JOIN users u ON p.supplier_id = u.id
      WHERE p.status='approved'
      ORDER BY p.id DESC
    `);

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
    `,[req.params.id]);

    res.json(product[0]);

  }catch(err){
    console.log(err);
    res.status(500).json({message:"error"});
  }

});

module.exports = router;