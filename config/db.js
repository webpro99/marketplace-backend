const mysql = require("mysql2");

const db = mysql.createConnection({
host: "localhost",
user: "marketplace_user",
password: "StrongPassword123",
database: "marketplace"
});

db.connect(err => {
if (err) {
console.log("DB error:", err);
} else {
console.log("Database connected");
}
});

module.exports = db;