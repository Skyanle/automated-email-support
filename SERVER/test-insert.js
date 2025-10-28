require('dotenv').config();
const sql = require('mssql');

const config = {
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,
    options: {
        encrypt: false,
        trustServerCertificate: true
    }
};

async function insertTestTicket() {
    try {
        let pool = await sql.connect(config);
        let result = await pool.request()
            .input('email', sql.VarChar, 'testuser@example.com')
            .input('type', sql.VarChar, 'Bug')
            .input('description', sql.Text, 'This is a test bug ticket.')
            .input('assigned_email', sql.VarChar, 'bugs@company.com')
            .query(`INSERT INTO tickets (email, type, description, assigned_email, status)
                    VALUES (@email, @type, @description, @assigned_email, 'submitted');
                    SELECT SCOPE_IDENTITY() AS id;`);

        console.log('✅ Test ticket inserted with ID:', result.recordset[0].id);
        pool.close();
    } catch (err) {
        console.error('❌ Insert failed:', err.message);
    }
}

insertTestTicket();
