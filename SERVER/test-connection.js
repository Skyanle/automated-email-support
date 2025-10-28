require('dotenv').config();
const sql = require('mssql');

const config = {
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,
    options: {
        encrypt: false, // local server
        trustServerCertificate: true
    }
};

async function testConnection() {
    try {
        let pool = await sql.connect(config);
        console.log('✅ SQL Server connected!');
        pool.close();
    } catch (err) {
        console.error('❌ Connection failed:', err.message);
    }
}

testConnection();
