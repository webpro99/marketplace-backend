const express = require("express");
const router = express.Router();
const db = require("../config/db");
const util = require("util");
const query = util.promisify(db.query).bind(db);
const verifyToken = require("../middleware/auth");

router.get("/me", verifyToken, async (req,res)=>{

try{

const [user] = await query(
"SELECT * FROM users WHERE id=?",
[req.user.id]
);

res.json(user);

}catch(err){

console.log(err);
res.status(500).json({message:"server error"});

}

});
router.put("/update", verifyToken, async (req,res)=>{

try{

const {

companyName,
email,
phone,
businessName,
importLicenseNumber,
countriesOfInterest

} = req.body;

await query(
`
UPDATE users
SET
companyName=?,
email=?,
phone=?,
businessName=?,
importLicenseNumber=?,
countriesOfInterest=?
WHERE id=?
`,
[
companyName,
email,
phone,
businessName,
importLicenseNumber,
countriesOfInterest,
req.user.id
]
);

res.json({message:"profile updated"});

}catch(err){

console.log(err);
res.status(500).json({message:"server error"});

}

});
module.exports = router;