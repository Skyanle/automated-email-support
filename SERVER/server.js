require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const sql = require('mssql');
const nodemailer = require('nodemailer');

const app = express();
app.use(cors());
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

// Global connection pool
let poolPromise = sql.connect(config)
    .then(pool => {
        console.log('✅ DB connected!');
        return pool;
    })
    .catch(err => console.error('❌ DB connection failed:', err));

// -------------------- Email Setup --------------------
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// -------------------- Ticket Submission --------------------
app.post('/submit-ticket', async (req, res) => {
    const { email, type, description } = req.body;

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
                VALUES (@email, @type, @description, @assigned_email, 'submitted');
                SELECT SCOPE_IDENTITY() AS id;
            `);

        const ticketId = result.recordset[0].id;

        // Send confirmation email to user
        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: email,
            subject: `Ticket #${ticketId} Received`,
            text: `Your ticket (#${ticketId}) of type ${type} has been submitted.\n\nDescription:\n${description}`
        });

        // Send email to assigned department
        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: assigned_email,
            subject: `New Ticket #${ticketId}`,
            text: `Ticket ID: ${ticketId}\nType: ${type}\nDescription:\n${description}`
        });

        res.json({ success: true, ticketId });
    } catch (err) {
        console.error('❌ Ticket submission failed:', err);
        res.status(500).json({ error: err.message });
    }
});

// -------------------- Start Server --------------------
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
