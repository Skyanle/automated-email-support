const path = require('path'); 
require('dotenv').config({ path: path.join(__dirname, './.env') }); // load .env from SERVER folder

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const sql = require('mssql');
const { spawn } = require('child_process');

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

// -------------------- Ticket Submission Endpoint --------------------
app.post('/submit-ticket', async (req, res) => {
    const { email, type, description } = req.body;

    if (!email || !type || !description) {
        return res.status(400).json({ error: 'Email, type, and description are required.' });
    }

    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('email', sql.VarChar, email)
            .input('type', sql.VarChar, type)
            .input('description', sql.Text, description)
            .input('assigned_email', sql.VarChar, assigned_email(type))
            .query(`
                INSERT INTO tickets (email, type, description, assigned_email, status)
                OUTPUT INSERTED.id AS id
                VALUES (@email, @type, @description, @assigned_email, 'submitted');
            `);

        const ticketId = result.recordset[0].id;

        // Call Python script to send emails
        sendPythonEmail(type, ticketId, email, description);

        res.json({ success: true, ticketId });

    } catch (err) {
        console.error('❌ Ticket submission failed:', err);
        res.status(500).json({ error: err.message });
    }
});

// -------------------- Helper Functions --------------------
function assigned_email(type) {
    const mapping = {
        network: "network_team@example.com",
        hardware: "hardware_team@example.com",
        software: "software_team@example.com",
        billing: "billing@company.com",
        bugs: "bugs@company.com",
        features: "features@company.com",
        abuse: "abuse@company.com"
    };
    return mapping[type.toLowerCase()] || "support@company.com";
}

function sendPythonEmail(issueType, ticketId, customerEmail, description) {
    const pythonPath = 'python'; // or full path if needed
    const mailPath = path.join(__dirname, '../BACK-END/mail.py');

    const args = [mailPath, issueType, ticketId.toString(), customerEmail, JSON.stringify(description)];

    const process = spawn(pythonPath, args);

    process.stdout.on('data', (data) => {
        console.log('🐍 Python STDOUT:', data.toString());
    });

    process.stderr.on('data', (data) => {
        console.error('❌ Python STDERR:', data.toString());
    });

    process.on('close', (code) => {
        if (code === 0) console.log('✅ Python email script finished successfully.');
        else console.error(`⚠️ Python script exited with code ${code}`);
    });
}

// -------------------- Start Server --------------------
async function startServer() {
    try {
        await sql.connect(config);
        console.log('✅ DB connected!');

        const PORT = process.env.PORT || 3000;
        app.get('/', (req, res) => res.send('Server is alive!'));
        app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

    } catch (err) {
        console.error('❌ DB connection failed:', err);
        process.exit(1);
    }
}

startServer();
