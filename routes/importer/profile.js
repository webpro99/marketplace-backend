const express = require("express");
const router = express.Router();
const db = require("../../config/db");
const util = require("util");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const verifyToken = require("../../middleware/auth");

const query = util.promisify(db.query).bind(db);
const documentsDir = path.join(__dirname, "../../uploads/importer-documents");

fs.mkdirSync(documentsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: function (_req, _file, cb) {
    cb(null, documentsDir);
  },
  filename: function (_req, file, cb) {
    const safeOriginal = (file.originalname || "document")
      .replace(/\s+/g, "-")
      .replace(/[^a-zA-Z0-9_.-]/g, "");
    cb(null, Date.now() + "-" + safeOriginal);
  }
});

const upload = multer({ storage });

function ensureImporter(req, res, next) {
  const role = String(req.user && req.user.role || "").toLowerCase();
  if (role === "importer") return next();
  return res.status(403).json({ message: "Importer account required" });
}

async function ensureImporterDocumentsTable() {
  await query(`
    CREATE TABLE IF NOT EXISTS importer_documents (
      id INT NOT NULL AUTO_INCREMENT,
      importer_id INT NOT NULL,
      type VARCHAR(50) DEFAULT 'business_license',
      file VARCHAR(255) DEFAULT NULL,
      status ENUM('pending','approved','rejected') DEFAULT 'pending',
      created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY unique_importer_doc (importer_id, type)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
}

router.get("/documents", verifyToken, ensureImporter, async (req, res) => {
  try {
    await ensureImporterDocumentsTable();
    const docs = await query(
      `SELECT id, type, file, status, created_at
       FROM importer_documents
       WHERE importer_id = ?
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json({
      requiredTypes: ["business_license", "company_registration", "tax_certificate"],
      documents: docs
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "server error" });
  }
});

router.post("/documents", verifyToken, ensureImporter, upload.single("document"), async (req, res) => {
  try {
    await ensureImporterDocumentsTable();

    const allowedTypes = ["business_license", "company_registration", "tax_certificate"];
    const type = String(req.body.type || "").trim().toLowerCase();

    if (!allowedTypes.includes(type)) {
      return res.status(400).json({ message: "invalid document type" });
    }

    if (!req.file) {
      return res.status(400).json({ message: "document file is required" });
    }

    await query(
      `INSERT INTO importer_documents (importer_id, type, file, status, created_at)
       VALUES (?, ?, ?, 'pending', NOW())
       ON DUPLICATE KEY UPDATE
         file = VALUES(file),
         status = 'pending',
         created_at = NOW()`,
      [req.user.id, type, req.file.filename]
    );

    if (type === "business_license") {
      await query(
        "UPDATE users SET business_license = ? WHERE id = ?",
        ["importer-documents/" + req.file.filename, req.user.id]
      );
    }

    const [doc] = await query(
      `SELECT id, type, file, status, created_at
       FROM importer_documents
       WHERE importer_id = ? AND type = ?
       LIMIT 1`,
      [req.user.id, type]
    );

    res.status(201).json({
      message: "document uploaded successfully",
      document: doc
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "server error" });
  }
});

module.exports = router;
