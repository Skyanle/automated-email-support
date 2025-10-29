require('dotenv').config({ path: './.env' });
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const sql = require('mssql');
const nodemailer = require('nodemailer');

const app = express();
app.use(cors({ origin: '*' })); // allow all origins for testing
app.use(bodyParser.json());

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

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS // use Gmail App Password
    }
});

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

        try {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: email,
                subject: `Ticket #${ticketId} Received`,
                text: `Your ticket (#${ticketId}) of type ${type} has been submitted.\n\nDescription:\n${description}`
            });
        } catch (err) {
            console.error('❌ Failed to send confirmation email:', err);
        }

        try {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: assigned_email,
                subject: `New Ticket #${ticketId}`,
                text: `Ticket ID: ${ticketId}\nType: ${type}\nDescription:\n${description}`
            });
        } catch (err) {
            console.error('❌ Failed to send assigned email:', err);
        }

        res.json({ success: true, ticketId });
    } catch (err) {
        console.error('❌ Ticket submission failed:', err);
        res.status(500).json({ error: err.message });
    }
});

initDb().then(() => {
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
