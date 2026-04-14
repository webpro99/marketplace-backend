// routes/supplier/profile.js
const express = require('express');
const router = express.Router();
const db = require('../../config/db');
const util = require('util');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const query = util.promisify(db.query).bind(db);
const supplierAuth = require('../../middleware/supplierAuth');
const { REQUIRED_SUPPLIER_DOCUMENT_TYPES, getSupplierVerificationSummary } = require('../../lib/supplier-verification');

const documentsDir = path.join(__dirname, '../../uploads/supplier-documents');
fs.mkdirSync(documentsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: function(_req, _file, cb) {
    cb(null, documentsDir);
  },
  filename: function(_req, file, cb) {
    const safeOriginal = (file.originalname || 'document')
      .replace(/\s+/g, '-')
      .replace(/[^a-zA-Z0-9_.-]/g, '');
    cb(null, Date.now() + '-' + safeOriginal);
  }
});

const upload = multer({ storage });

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

router.get('/documents', supplierAuth, async (req, res) => {
  try {
    const docs = await query(
      `SELECT id, type, file, status, created_at
       FROM supplier_documents
       WHERE supplier_id = ?
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    const summary = await getSupplierVerificationSummary(query, req.user.id);

    res.json({
      requiredTypes: REQUIRED_SUPPLIER_DOCUMENT_TYPES,
      documents: docs,
      summary: summary
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'server error' });
  }
});

router.post('/documents', supplierAuth, upload.single('document'), async (req, res) => {
  try {
    const allowedTypes = REQUIRED_SUPPLIER_DOCUMENT_TYPES;
    const type = String(req.body.type || '').trim().toLowerCase();

    if (!allowedTypes.includes(type)) {
      return res.status(400).json({ message: 'invalid document type' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'document file is required' });
    }

    await query(
      `INSERT INTO supplier_documents (supplier_id, type, file, status, created_at)
       VALUES (?, ?, ?, 'pending', NOW())
       ON DUPLICATE KEY UPDATE
         file = VALUES(file),
         status = 'pending',
         created_at = NOW()`,
      [req.user.id, type, req.file.filename]
    );

    const [doc] = await query(
      `SELECT id, type, file, status, created_at
       FROM supplier_documents
       WHERE supplier_id = ? AND type = ?
       LIMIT 1`,
      [req.user.id, type]
    );

    res.status(201).json({
      message: 'document uploaded successfully',
      document: doc
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'server error' });
  }
});

module.exports = router;
