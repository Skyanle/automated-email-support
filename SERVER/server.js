// server.js
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, './.env') });

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const sql = require('mssql');
const { spawn } = require('child_process');
const http = require('http');
const { queryOllama } = require('../AI/ollamaclient.js');

const app = express();
app.use(cors({ origin: '*' }));
app.use(bodyParser.json());

// Serve SUPPORT folder as static files for dashboard
const dashboardPath = path.join(__dirname, '../SUPPORT');
app.use('/dashboard', express.static(dashboardPath));
console.log('Dashboard files served from:', dashboardPath);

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

// -------------------- Setup Socket.IO --------------------
const server = http.createServer(app);
const { Server } = require('socket.io');
const io = new Server(server, { cors: { origin: '*' } });

// -------------------- Socket.IO Connection --------------------
io.on('connection', (socket) => {
    console.log('⚡ Client connected:', socket.id);
    socket.on('disconnect', () => {
        console.log('⚡ Client disconnected:', socket.id);
    });
});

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
                OUTPUT INSERTED.*
                VALUES (@email, @type, @description, @assigned_email, 'submitted');
            `);

        const ticket = result.recordset[0];

        // -------------------- Call Ollama AI --------------------
        const aiResponse = await queryOllama('qwen3:8b', description);
        console.log('💬 Ollama response:', aiResponse);

        // Emit ticket + AI response to dashboard
        io.emit('new-ticket', { ...ticket, aiResponse });

        // Call Python script to send emails
        sendPythonEmail(type, ticket.id, email, description);

        res.json({ success: true, ticketId: ticket.id, aiResponse });

    } catch (err) {
        console.error('❌ Ticket submission failed:', err);
        res.status(500).json({ error: err.message });
    }
});

// -------------------- Get all tickets (for dashboard) --------------------
app.get('/tickets', async (req, res) => {
    try {
        await sql.connect(config);
        const { recordset } = await sql.query('SELECT * FROM tickets ORDER BY id DESC');
        res.json(recordset);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// -------------------- Start Server --------------------
async function startServer() {
    try {
        await sql.connect(config);
        console.log('✅ DB connected!');

        const PORT = process.env.PORT || 3000;
        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
            console.log(`Dashboard URL: http://localhost:${PORT}/dashboard/team.html`);
        });
    } catch (err) {
        console.error('❌ DB connection failed:', err);
        process.exit(1);
    }
}

startServer();
