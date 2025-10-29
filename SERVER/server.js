require('dotenv').config({ path: './.env' });
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const sql = require('mssql');
const { spawn } = require('child_process'); // safer than exec for arguments with spaces
const path = require('path');

const app = express();
app.use(cors({ origin: '*' }));
app.use(bodyParser.json());

// -------------------- Database Config --------------------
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

// -------------------- Initialize DB --------------------
let poolPromise;
async function initDb() {
    try {
        poolPromise = await sql.connect(config);
        console.log('✅ DB connected!');
    } catch (err) {
        console.error('❌ DB connection failed:', err);
        process.exit(1);
    }
}

// -------------------- Ticket Submission Endpoint --------------------
app.post('/submit-ticket', async (req, res) => {
    const { email, type, description } = req.body;
    if (!email || !type || !description) {
        return res.status(400).json({ error: 'Email, type, and description are required.' });
    }

    let assigned_email;
    switch(type.toLowerCase()) {
        case 'billing': assigned_email = 'billing@company.com'; break;
        case 'bugs': assigned_email = 'bugs@company.com'; break;
        case 'features': assigned_email = 'features@company.com'; break;
        case 'abuse': assigned_email = 'abuse@company.com'; break;
        default: assigned_email = 'support@company.com';
    }

    try {
        const pool = await poolPromise;
        const result = await pool.request()
            .input('email', sql.VarChar, email)
            .input('type', sql.VarChar, type)
            .input('description', sql.Text, description)
            .input('assigned_email', sql.VarChar, assigned_email)
            .query(`
                INSERT INTO tickets (email, type, description, assigned_email, status)
                OUTPUT INSERTED.id AS id
                VALUES (@email, @type, @description, @assigned_email, 'submitted');
            `);

        const ticketId = result.recordset[0].id;

        // Send email via Python script
        sendPythonEmail(type, ticketId, email, description);

        res.json({ success: true, ticketId });
    } catch (err) {
        console.error('❌ Ticket submission failed:', err);
        res.status(500).json({ error: err.message });
    }
});

// -------------------- Start Server --------------------
initDb().then(() => {
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});

// -------------------- Email via Python --------------------
function sendPythonEmail(issueType, ticketId, customerEmail, description) {
    const mailPath = path.join(__dirname, '../BACK-END/mail.py');

    const py = spawn('python', [mailPath, issueType, ticketId, customerEmail, description]);

    py.stdout.on('data', data => console.log(data.toString()));
    py.stderr.on('data', data => console.error('Python email error:', data.toString()));

    py.on('close', code => {
        if (code !== 0) console.error(`Python script exited with code ${code}`);
    });
}
