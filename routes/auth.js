const express = require("express");
const router = express.Router();
const db = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const JWT_SECRET = "your_secret_key";

/*
==============================
REGISTER
==============================
*/
router.post("/register", async (req, res) => {

const {
name,
email,
phone,
username,
password,
role,
businessName,
businessRegistrationNumber,
productCategory,
companyName,
importLicenseNumber,
countriesOfInterest,
  status // optional from client

} = req.body;

try {

const hashedPassword = await bcrypt.hash(password, 10);

 
const checkSql = "SELECT id FROM users WHERE username = ? OR email = ?";
db.query(checkSql, [username, email], (err, rows) => {
  if (err) return res.status(500).json({ message: "Database error" });
  if (rows.length > 0) return res.status(409).json({ message: "Username or email already exists" });

  // هنا ضع INSERT (الكود ديالك مع placeholders متطابقة)
  const insertSql = `INSERT INTO users
  (name,email,phone,username,password,role,
   businessName,businessRegistrationNumber,productCategory,
   companyName,importLicenseNumber,countriesOfInterest,status)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`;

  db.query(insertSql, [
    name, email, phone, username, hashedPassword, role,
    businessName, businessRegistrationNumber, productCategory,
    companyName, importLicenseNumber, countriesOfInterest,
    status || "active"
  ], (err2, result) => {
    if (err2) return res.status(500).json({ message: "Database error" });
    return res.json({ message: "User registered successfully" });
  });
});

} catch (err) {

res.status(500).json({ message: "Server error" });

}

});


/*
==============================
LOGIN
==============================
*/

router.post("/login", (req, res) => {

const { username, password } = req.body;

const sql = "SELECT * FROM users WHERE username=?";

db.query(sql, [username], async (err, result) => {

if (err) {
return res.status(500).json({ message: "Database error" });
}

if (result.length === 0) {
return res.status(401).json({ message: "User not found" });
}

const user = result[0];

const validPassword = await bcrypt.compare(password, user.password);

if (!validPassword) {
return res.status(401).json({ message: "Invalid password" });
}

const expiresInSeconds = 7 * 24 * 60 * 60;

const token = jwt.sign(
{
id: user.id,
username: user.username,
role: user.role
},
JWT_SECRET,
{ expiresIn: expiresInSeconds }
);

res.json({

message: "Login successful",
token: token,
expiresAt: new Date(Date.now() + expiresInSeconds * 1000).toISOString(),
user: {
id: user.id,
name: user.name,
email: user.email,
username: user.username,
role: user.role,
status: user.status
}

});

});

});

module.exports = router;
