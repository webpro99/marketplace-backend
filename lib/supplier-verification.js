const REQUIRED_SUPPLIER_DOCUMENT_TYPES = [
  "business_license",
  "company_registration",
  "tax_certificate"
];

async function getSupplierVerificationSummary(query, supplierId) {
  const docs = await query(
    `SELECT type, status, file, created_at
     FROM supplier_documents
     WHERE supplier_id = ?`,
    [supplierId]
  );

  const byType = new Map();
  docs.forEach(function (doc) {
    byType.set(String(doc.type || "").toLowerCase(), doc);
  });

  const approvedTypes = REQUIRED_SUPPLIER_DOCUMENT_TYPES.filter(function (type) {
    const doc = byType.get(type);
    return doc && doc.status === "approved";
  });

  const pendingTypes = REQUIRED_SUPPLIER_DOCUMENT_TYPES.filter(function (type) {
    const doc = byType.get(type);
    return doc && doc.status === "pending";
  });

  const rejectedTypes = REQUIRED_SUPPLIER_DOCUMENT_TYPES.filter(function (type) {
    const doc = byType.get(type);
    return doc && doc.status === "rejected";
  });

  const missingTypes = REQUIRED_SUPPLIER_DOCUMENT_TYPES.filter(function (type) {
    return !byType.has(type);
  });

  const isVerified = approvedTypes.length === REQUIRED_SUPPLIER_DOCUMENT_TYPES.length &&
    pendingTypes.length === 0 &&
    rejectedTypes.length === 0;

  let message = "Verification approved. You can publish products and auctions.";
  if (!isVerified) {
    if (missingTypes.length || rejectedTypes.length) {
      message = "You must upload and get approval for all required company documents before adding products or auctions.";
    } else if (pendingTypes.length) {
      message = "Your company documents are still under review. Product and auction publishing will be available after approval.";
    }
  }

  return {
    requiredTypes: REQUIRED_SUPPLIER_DOCUMENT_TYPES.slice(),
    uploadedDocs: docs.length,
    approvedDocs: approvedTypes.length,
    pendingDocs: pendingTypes.length,
    rejectedDocs: rejectedTypes.length,
    approvedTypes: approvedTypes,
    pendingTypes: pendingTypes,
    rejectedTypes: rejectedTypes,
    missingTypes: missingTypes,
    isVerified: isVerified,
    message: message
  };
}

async function requireVerifiedSupplier(query, supplierId) {
  const summary = await getSupplierVerificationSummary(query, supplierId);
  if (!summary.isVerified) {
    const err = new Error(summary.message);
    err.statusCode = 403;
    err.summary = summary;
    throw err;
  }
  return summary;
}

module.exports = {
  REQUIRED_SUPPLIER_DOCUMENT_TYPES,
  getSupplierVerificationSummary,
  requireVerifiedSupplier
};
