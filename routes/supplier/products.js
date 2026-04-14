const express = require('express');
const router = express.Router();
const db = require('../../config/db');
const util = require('util');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const supplierAuth = require('../../middleware/supplierAuth');
const { requireVerifiedSupplier } = require('../../lib/supplier-verification');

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

function parseListInput(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map(v => String(v).trim()).filter(Boolean);
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(v => String(v).trim()).filter(Boolean) : [];
  } catch {
    return String(value).split(',').map(v => v.trim()).filter(Boolean);
  }
}

function parseStoredList(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed;
  } catch {}
  return String(value).split(',').map(v => v.trim()).filter(Boolean);
}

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
      p.certifications = parseStoredList(p.certifications);
      p.images = parseStoredList(p.images);
      if (!p.min_price && p.price != null) p.min_price = p.price;
      if (!p.max_price && p.price != null) p.max_price = p.price;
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
    await requireVerifiedSupplier(query, supplierId);
    const body = req.body || {};

    const certifications = parseListInput(body.certifications);

    let images = [];
    if (req.files && req.files.length) {
      images = req.files.map(f => f.filename);
    } else if (body.images) {
      images = parseListInput(body.images);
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
    const price = max_price || min_price || 0;
    const primaryImage = images[0] || null;

    if (!title) return res.status(400).json({ message: 'title required' });

    const sql = `INSERT INTO products
    (supplier_id,title,description,price,category,certifications,status,images,image,min_order,lead_time,stock,grade,packaging,storage,additional_notes,created_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NOW())`;

    await query(sql, [
      supplierId,
      title,
      description,
      price,
      category || null,
      certifications.join(','),
      'pending',
      JSON.stringify(images),
      primaryImage,
      min_order || 1,
      lead_time || 0,
      stock,
      grade || null,
      packaging || null,
      storage || null,
      additional_notes || null
    ]);

    res.json({ message: 'product created' });

  } catch (err) {
    console.error(err);
    res.status(err.statusCode || 500).json({ message: err.message || 'server error' });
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

    p.certifications = parseStoredList(p.certifications);
    p.images = parseStoredList(p.images);
    if (!p.min_price && p.price != null) p.min_price = p.price;
    if (!p.max_price && p.price != null) p.max_price = p.price;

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
    const body = req.body || {};
    const fields = [];
    const params = [];

    if (body.title !== undefined) {
      fields.push('title = ?');
      params.push(body.title);
    }
    if (body.description !== undefined) {
      fields.push('description = ?');
      params.push(body.description);
    }
    if (body.category !== undefined) {
      fields.push('category = ?');
      params.push(body.category);
    }
    if (body.min_order !== undefined) {
      fields.push('min_order = ?');
      params.push(parseInt(body.min_order, 10) || 1);
    }
    if (body.lead_time !== undefined) {
      fields.push('lead_time = ?');
      params.push(parseInt(body.lead_time, 10) || 0);
    }
    if (body.stock !== undefined) {
      fields.push('stock = ?');
      params.push(parseInt(body.stock, 10) || 0);
    }

    const nextPrice = body.max_price ?? body.min_price ?? body.price;
    if (nextPrice !== undefined) {
      fields.push('price = ?');
      params.push(parseFloat(nextPrice) || 0);
    }

    if (body.certifications !== undefined) {
      fields.push('certifications = ?');
      params.push(parseListInput(body.certifications).join(','));
    }
    if (body.grade !== undefined) {
      fields.push('grade = ?');
      params.push(body.grade || null);
    }
    if (body.packaging !== undefined) {
      fields.push('packaging = ?');
      params.push(body.packaging || null);
    }
    if (body.storage !== undefined) {
      fields.push('storage = ?');
      params.push(body.storage || null);
    }
    if (body.additional_notes !== undefined) {
      fields.push('additional_notes = ?');
      params.push(body.additional_notes || null);
    }
    if (body.images !== undefined) {
      const imageList = parseListInput(body.images);
      fields.push('images = ?');
      params.push(JSON.stringify(imageList));
      fields.push('image = ?');
      params.push(imageList[0] || null);
    }
    if (body.status !== undefined) {
      fields.push('status = ?');
      params.push(body.status || 'pending');
    }

    if (fields.length === 0) {
      return res.status(400).json({ message: 'no fields to update' });
    }

    params.push(id, supplierId);
    const sql = `UPDATE products SET ${fields.join(', ')} WHERE id = ? AND supplier_id = ?`;
    await query(sql, params);

    res.json({ message: 'product updated' });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message || 'server error' });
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
