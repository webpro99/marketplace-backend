// routes/supplier/profile.js
const express = require('express');
const router = express.Router();
const db = require('../../config/db');
const util = require('util');
const query = util.promisify(db.query).bind(db);
const supplierAuth = require('../../middleware/supplierAuth');

// GET profile
router.get('/', supplierAuth, async (req,res) => {
  try {
    const id = req.user.id;
    const [u] = await query('SELECT id, username, email, businessName, phone, address, businessRegistrationNumber, taxNumber FROM users WHERE id = ? LIMIT 1', [id]);
    res.json(u);
  } catch(err){ console.error(err); res.status(500).json({message:'server error'}); }
});

// PUT update profile
router.put('/', supplierAuth, async (req,res) => {
  try {
    const id = req.user.id;
    const allowed = ['businessName','phone','address','businessRegistrationNumber','taxNumber','email'];
    const sets = []; const params = [];
    allowed.forEach(k => { if (req.body[k] !== undefined) { sets.push(`${k} = ?`); params.push(req.body[k]); }});
    if (!sets.length) return res.status(400).json({ message: 'no fields' });
    params.push(id);
    await query(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, params);
    res.json({ message: 'profile updated' });
  } catch(err){ console.error(err); res.status(500).json({message:'server error'}); }
});

module.exports = router;