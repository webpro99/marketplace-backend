const express = require("express");
const app = express();
const db = require("./config/db");

// ==============================
// MIDDLEWARE
// ==============================

app.use(express.json());
app.use(express.static("public"));


// ==============================
// ROUTES
// ==============================

const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");
const auctionsRoutes = require("./routes/auctions");

const bidsRoutes = require("./routes/bids");
const ordersRoutes = require("./routes/orders");
const watchlistRoutes = require("./routes/watchlist");
const quotesRoutes = require("./routes/quotes");
const invoicesRoutes = require("./routes/invoices");
const usersRoutes = require("./routes/users");
const productsRoutes = require("./routes/products");
const cartRoutes = require("./routes/cart");

app.use("/api/cart", cartRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/auctions", auctionsRoutes);
app.use("/api/products", productsRoutes);

app.use("/api/bids", bidsRoutes);
app.use("/api/orders", ordersRoutes);
app.use("/api/watchlist", watchlistRoutes);
app.use("/api/quotes", quotesRoutes);
app.use("/api/invoices", invoicesRoutes);
app.use("/api/users", usersRoutes);
const supplierProducts  = require("./routes/supplier/products");
const supplierAuctions  = require("./routes/supplier/auctions");
const supplierProfile   = require("./routes/supplier/profile");
const supplierAnalytics = require("./routes/supplier/analytics");
const supplierRatings   = require("./routes/supplier/ratings");
app.use("/api/supplier/products",  supplierProducts);
app.use("/api/supplier/auctions",  supplierAuctions);
app.use("/api/supplier/profile",   supplierProfile);
app.use("/api/supplier/analytics", supplierAnalytics);
app.use("/api/supplier/ratings",   supplierRatings);

// Admin analytics
const analyticsRoutes = require("./routes/analytics");
app.use("/api/admin/analytics", analyticsRoutes);

// Chat
const chatRoutes = require("./routes/chat");
app.use("/api/chat", chatRoutes);

// Importer
const importerSuppliers = require("./routes/importer/suppliers");
const importerTracking  = require("./routes/importer/tracking");
const importerProfile   = require("./routes/importer/profile");
app.use("/api/importer/suppliers", importerSuppliers);
app.use("/api/importer/tracking",  importerTracking);
app.use("/api/importer/profile",   importerProfile);

app.use("/uploads", express.static("uploads"));
// ==============================
// HOME PAGE
// ==============================

app.get("/", (req,res)=>{
res.sendFile(__dirname + "/public/index.html");
});


// ==============================
// SERVER
// ==============================

app.listen(5000,"0.0.0.0",()=>{
console.log("Server started on port 5000");
});
