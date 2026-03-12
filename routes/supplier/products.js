const express = require('express');
const router = express.Router();
const db = require('../../config/db');
const util = require('util');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const supplierAuth = require('../../middleware/supplierAuth');

const query = util.promisify(db.query).bind(db);

fs.mkdirSync(path.join(__dirname, '../../uploads'), { recursive: true });

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../../uploads'));
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname) || '';
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1e9) + ext);
  }
});

const upload = multer({ storage });

router.get('/', supplierAuth, async (req, res) => {
  try {
    const supplierId = req.user.id;
    const { category, status, stock } = req.query;

    let sql = `SELECT * FROM products WHERE supplier_id = ?`;
    const params = [supplierId];

    if (category) {
      sql += ' AND category = ?';
      params.push(category);
    }

    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }

    if (stock) {
      if (stock === 'in_stock') sql += ' AND stock > 0';
      if (stock === 'low_stock') sql += ' AND stock > 0 AND stock <= 100';
      if (stock === 'out_of_stock') sql += ' AND stock = 0';
    }

    sql += ' ORDER BY created_at DESC';

    const rows = await query(sql, params);

    rows.forEach(p => {
      if (p.certifications) {
        try { p.certifications = JSON.parse(p.certifications); }
        catch { p.certifications = []; }
      }
      if (p.images) {
        try { p.images = JSON.parse(p.images); }
        catch { p.images = []; }
      }
    });

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'server error' });
  }
});

router.post('/', supplierAuth, upload.array('images', 10), async (req, res) => {
  try {
    const supplierId = req.user.id;
    const body = req.body || {};

    let certifications = [];
    if (body.certifications) {
      if (Array.isArray(body.certifications)) certifications = body.certifications;
      else certifications = String(body.certifications).split(',').map(s => s.trim()).filter(Boolean);
    }

    let images = [];
    if (req.files && req.files.length) {
      images = req.files.map(f => f.filename);
    } else if (body.images) {
      try {
        images = JSON.parse(body.images);
      } catch {
        images = String(body.images).split(',').map(s => s.trim()).filter(Boolean);
      }
    }

    const title = body.title;
    const description = body.description || '';
    const category = body.category || '';
    const min_order = body.min_order ? parseFloat(body.min_order) : null;
    const lead_time = body.lead_time ? parseInt(body.lead_time) : null;
    const stock = body.stock ? parseInt(body.stock) : 0;
    const min_price = body.min_price ? parseFloat(body.min_price) : null;
    const max_price = body.max_price ? parseFloat(body.max_price) : null;
    const grade = body.grade || '';
    const packaging = body.packaging || '';
    const storage = body.storage || '';
    const additional_notes = body.additional_notes || '';

    if (!title) return res.status(400).json({ message: 'title required' });

    const sql = `INSERT INTO products
    (supplier_id,title,description,category,min_order,lead_time,stock,
    min_price,max_price,certifications,grade,packaging,storage,additional_notes,images,status,created_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'active',NOW())`;

    await query(sql, [
      supplierId,
      title,
      description,
      category,
      min_order,
      lead_time,
      stock,
      min_price,
      max_price,
      JSON.stringify(certifications),
      grade,
      packaging,
      storage,
      additional_notes,
      JSON.stringify(images)
    ]);

    res.json({ message: 'product created' });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'server error' });
  }
});

router.get('/:id', supplierAuth, async (req, res) => {
  try {
    const supplierId = req.user.id;
    const id = req.params.id;

    const rows = await query(
      'SELECT * FROM products WHERE id = ? AND supplier_id = ? LIMIT 1',
      [id, supplierId]
    );

    if (!rows[0]) return res.status(404).json({ message: 'product not found' });

    const p = rows[0];

    if (p.certifications) {
      try { p.certifications = JSON.parse(p.certifications); }
      catch { p.certifications = []; }
    }

    if (p.images) {
      try { p.images = JSON.parse(p.images); }
      catch { p.images = []; }
    }

    res.json(p);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'server error' });
  }
});

router.put('/:id', supplierAuth, async (req, res) => {
  try {
    const supplierId = req.user.id;
    const id = req.params.id;

    const fields = [];
    const params = [];

    const allowed = [
      'title','description','category','min_order','lead_time','stock',
      'min_price','max_price','certifications','grade','packaging',
      'storage','additional_notes','images','status'
    ];

    allowed.forEach(k => {
      if (req.body[k] !== undefined) {
        if (k === 'certifications' || k === 'images') {
          fields.push(`${k} = ?`);
          params.push(JSON.stringify(req.body[k]));
        } else {
          fields.push(`${k} = ?`);
          params.push(req.body[k]);
        }
      }
    });

    if (fields.length === 0) {
      return res.status(400).json({ message: 'no fields to update' });
    }

    params.push(id, supplierId);

    const sql = `UPDATE products SET ${fields.join(', ')} WHERE id = ? AND supplier_id = ?`;

    await query(sql, params);

    res.json({ message: 'product updated' });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'server error' });
  }
});

router.delete('/:id', supplierAuth, async (req, res) => {
  try {
    const supplierId = req.user.id;
    const id = req.params.id;

    await query(
      'DELETE FROM products WHERE id = ? AND supplier_id = ?',
      [id, supplierId]
    );

    res.json({ message: 'product deleted' });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'server error' });
  }
});

module.exports = router;