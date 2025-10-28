const sql = require('mssql');
require('dotenv').config();

const config = {
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    server: process.env.DB_SERVER, // e.g., localhost or localhost\SQLEXPRESS
    database: process.env.DB_NAME,
    options: {
        encrypt: false,
        trustServerCertificate: true
    }
};

sql.connect(config)
   .then(() => console.log("✅ Connected to SQL Server"))
   .catch(err => console.error("❌ Connection failed:", err.message));
