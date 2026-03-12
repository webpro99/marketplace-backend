const express = require("express");
const router = express.Router();
const db = require("../config/db");
const util = require("util");
const query = util.promisify(db.query).bind(db);
const verifyToken = require("../middleware/auth");

router.get("/mine", verifyToken, async (req,res)=>{

try{

const sql = `
SELECT 
i.id,
i.invoice_ref,
i.order_ref,
i.product_title,
i.amount,
i.issue_date,
i.due_date,
i.status
FROM invoices i
WHERE i.buyer_id = ?
`;

const rows = await query(sql,[req.user.id]);

res.json(rows);

}catch(err){

console.log(err);
res.status(500).json({message:"server error"});

}

});
router.get("/:id", verifyToken, async (req,res)=>{

try{

const sql = `
SELECT *
FROM invoices
WHERE id = ? AND buyer_id = ?
`;

const rows = await query(sql,[req.params.id, req.user.id]);

if(!rows.length){
return res.status(404).json({message:"invoice not found"});
}

res.json(rows[0]);

}catch(err){

console.log(err);
res.status(500).json({message:"server error"});

}

});
module.exports = router;