// server.js
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, './.env') });

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const sql = require('mssql');
const { spawn } = require('child_process');
const http = require('http');

const app = express();
app.use(cors({ origin: '*' }));
app.use(bodyParser.json());

// Serve SUPPORT folder for dashboard
const dashboardPath = path.join(__dirname, '../SUPPORT');
app.use('/dashboard', express.static(dashboardPath));
console.log('📁 Dashboard served from:', dashboardPath);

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

// -------------------- Ensure ai_suggestion Column --------------------
async function ensureAiSuggestionColumn() {
    try {
        const pool = await sql.connect(config);
        const result = await pool.request().query(`
            SELECT * 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_NAME = 'tickets' AND COLUMN_NAME = 'ai_suggestion'
        `);
        if (result.recordset.length === 0) {
            console.log('🛠 Creating ai_suggestion column...');
            await pool.request().query(`
                ALTER TABLE tickets
                ADD ai_suggestion NVARCHAR(MAX) NULL
            `);
            console.log('✅ ai_suggestion column created');
        } else {
            console.log('✅ ai_suggestion column already exists');
        }
    } catch (err) {
        console.error('❌ Failed to ensure ai_suggestion column:', err.message);
    }
}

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

function sendPythonEmail(issueType, ticketId, customerEmail, description, aiSuggestion = null) {
    const pythonPath = 'python';
    const mailPath = path.join(__dirname, '../BACK-END/mail.py');

    const args = [mailPath, issueType, ticketId.toString(), customerEmail, JSON.stringify(description)];
    if (aiSuggestion) args.push(JSON.stringify(aiSuggestion));

    const process = spawn(pythonPath, args);

    process.stdout.on('data', (data) => console.log('🐍 Python STDOUT:', data.toString()));
    process.stderr.on('data', (data) => console.error('❌ Python STDERR:', data.toString()));

    process.on('close', (code) => {
        if (code === 0) console.log('✅ Python email script finished successfully.');
        else console.error(`⚠️ Python script exited with code ${code}`);
    });
}

// -------------------- Setup Socket.IO --------------------
const server = http.createServer(app);
const { Server } = require('socket.io');
const io = new Server(server, { cors: { origin: '*' } });

io.on('connection', (socket) => {
    console.log('⚡ Client connected:', socket.id);
    socket.on('disconnect', () => console.log('⚡ Client disconnected:', socket.id));
});

// -------------------- Ticket Submission Endpoint --------------------
app.post('/submit-ticket', async (req, res) => {
    const { email, description, issueType } = req.body;
    if (!email || !description || !issueType)
        return res.status(400).json({ error: 'Email, issue type, and description are required.' });

    try {
        const pool = await sql.connect(config);
        const assignedEmail = assigned_email(issueType);

        // Insert ticket with form-provided issueType
        const result = await pool.request()
            .input('email', sql.VarChar, email)
            .input('type', sql.VarChar, issueType)
            .input('description', sql.Text, description)
            .input('assigned_email', sql.VarChar, assignedEmail)
            .query(`
                INSERT INTO tickets (email, type, description, assigned_email, status)
                OUTPUT INSERTED.*
                VALUES (@email, @type, @description, @assigned_email, 'submitted');
            `);

        const ticket = result.recordset[0];

        // Emit to dashboard immediately
        io.emit('new-ticket', ticket);

        // Respond to client immediately
        res.json({ success: true, ticketId: ticket.id });

        // -------------------- AI Suggestions (optional) --------------------
        (async () => {
            try {
                // Only for suggestions; does not change type
                const { queryOllama } = require('../AI/ollamaclient.js');
                console.log(`🌀 Generating AI response for ticket #${ticket.id}...`);
                const aiResponse = await queryOllama(
                    'qwen3:8b',
                    `Customer described this problem: "${description}". Provide 3-5 solutions in numbered points.`
                );
                console.log(`✅ AI response generated for ticket #${ticket.id}`);

                await autoClassifyTicket(ticket); // Classifies the email

                const aiText = aiResponse?.trim() || "No AI suggestions generated.";

                // Save AI suggestion
                await pool.request()
                    .input('id', sql.Int, ticket.id)
                    .input('ai_suggestion', sql.NVarChar, aiText)
                    .query(`UPDATE tickets SET ai_suggestion=@ai_suggestion WHERE id=@id`);

                // Emit updated ticket
                io.emit('new-ticket', { ...ticket, ai_suggestion: aiText });

                // Send email including AI suggestions
                sendPythonEmail(issueType, ticket.id, email, description, aiText);

            } catch (err) {
                console.error('❌ AI generation failed:', err);
                sendPythonEmail(issueType, ticket.id, email, description);
            }
        })();

    } catch (err) {
        console.error('❌ Ticket submission failed:', err);
        res.status(500).json({ error: err.message });
    }
});

// -------------------- Get All Tickets --------------------
app.get('/tickets', async (req, res) => {
    try {
        const pool = await sql.connect(config);
        const { recordset } = await pool.query('SELECT * FROM tickets ORDER BY id DESC');
        res.json(recordset);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// -------------------- Update Ticket --------------------
app.put('/tickets/:id', async (req, res) => {
    const ticketId = parseInt(req.params.id);
    const { description, status } = req.body;
    if (!description && !status) return res.status(400).json({ error: 'Nothing to update.' });

    try {
        const pool = await sql.connect(config);
        const request = pool.request().input('id', sql.Int, ticketId);
        if (description) request.input('description', sql.Text, description);
        if (status) request.input('status', sql.VarChar, status);

        let updateQuery = 'UPDATE tickets SET ';
        const updates = [];
        if (description) updates.push('description=@description');
        if (status) updates.push('status=@status');
        updateQuery += updates.join(', ') + ' WHERE id=@id';
        await request.query(updateQuery);

        const { recordset } = await pool.request().input('id', sql.Int, ticketId)
            .query('SELECT * FROM tickets WHERE id=@id');

        io.emit('new-ticket', recordset[0]);
        res.json({ success: true, ticket: recordset[0] });

    } catch (err) {
        console.error('❌ Update ticket failed:', err);
        res.status(500).json({ error: err.message });
    }
});

// -------------------- Start Server --------------------
async function startServer() {
    try {
        await sql.connect(config);
        console.log('✅ Database connected');
        await ensureAiSuggestionColumn();

        const PORT = process.env.PORT || 3000;
        server.listen(PORT, () => {
            console.log(`🚀 Server running on port ${PORT}`);
            console.log(`📊 Dashboard URL: http://localhost:${PORT}/dashboard/team.html`);
        });
    } catch (err) {
        console.error('❌ Failed to start server:', err);
        process.exit(1);
    }
}

startServer();


// -------------------- Auto-classify ticket type for dashboard --------------------
const { queryOllama } = require('../AI/ollamaclient.js');

async function classifyTicketType(description) {
    const prompt = `
You are an AI ticket classifier. Classify this customer issue into one of these categories ONLY:
Billing, Bug Report, Feature Request, Abuse Report.

Customer description:
"${description}"

Respond with only the category name exactly as above.
`;
    try {
        console.log('-----------------------------');
        console.log('📧 Email content received by Ollama:');
        console.log(description);
        console.log('-----------------------------');
        console.log('🧠 Sending to Ollama for classification...');

        const response = await queryOllama('qwen3:8b', prompt);
        console.log('✅ Ollama raw response:', response);

        const type = response?.trim();
        if (!type || !["Billing","Bug Report","Feature Request","Abuse Report"].includes(type)) {
            console.log('⚠️ Invalid type returned, defaulting to Billing');
            return "Billing";
        }

        console.log(`🎯 Final classified type: ${type}`);
        console.log('-----------------------------\n');
        return type;

    } catch (err) {
        console.error('❌ Failed to classify ticket type:', err);
        return "Billing";
    }
}


// -------------------- Endpoint to classify and update ticket type --------------------
app.post('/classify-ticket', async (req, res) => {
    const { email, description } = req.body;
    if (!email || !description)
        return res.status(400).json({ error: 'Email and description are required.' });

    try {
        const pool = await sql.connect(config);

        // 1️⃣ Classify the ticket type using Ollama
        const issueType = await classifyTicketType(description);
        const assignedEmail = assigned_email(issueType);

        // 2️⃣ Update the latest ticket for this email
        const { recordset } = await pool.request()
            .input('email', sql.VarChar, email)
            .input('type', sql.VarChar, issueType)
            .input('assigned_email', sql.VarChar, assignedEmail)
            .query(`
                UPDATE tickets
                SET type=@type, assigned_email=@assigned_email
                WHERE email=@email AND status='submitted'
                AND id = (SELECT MAX(id) FROM tickets WHERE email=@email AND status='submitted');

                SELECT * FROM tickets WHERE email=@email AND id = (SELECT MAX(id) FROM tickets WHERE email=@email AND status='submitted');
            `);

        const updatedTicket = recordset[0];
        io.emit('new-ticket', updatedTicket); // update dashboard in real-time
        res.json({ success: true, ticket: updatedTicket });

    } catch (err) {
        console.error('❌ Ticket classification failed:', err);
        res.status(500).json({ error: err.message });
    }
});


// -------------------- Auto-trigger classification after AI generation --------------------
async function autoClassifyTicket(ticket) {
    try {
        const fetch = (await import('node-fetch')).default;

        console.log(`🔍 Triggering classification for ticket #${ticket.id}...`);
        const res = await fetch('http://localhost:3000/classify-ticket', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: ticket.email,
                description: ticket.description
            })
        });

        const result = await res.json();
        console.log('✅ Classification result:', result);

    } catch (err) {
        console.error('❌ Failed to auto-classify ticket:', err);
    }
}
