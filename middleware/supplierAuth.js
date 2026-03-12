// middleware/supplierAuth.js
const verifyToken = require('./auth'); // عندك من قبل
module.exports = async (req, res, next) => {
  await verifyToken(req, res, async () => {
    // بعد verifyToken المفروض req.user موجود
    if (!req.user || req.user.role !== 'supplier') {
      return res.status(403).json({ message: 'forbidden: supplier only' });
    }
    next();
  });
};