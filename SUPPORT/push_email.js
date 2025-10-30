const sql = require('mssql');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../SERVER/.env') });

// Import io instance from server.js
const { io } = require('../SERVER/server');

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

async function pushTickets() {
    try {
        await sql.connect(config);

        // Select tickets that haven't been pushed yet
        const { recordset: tickets } = await sql.query(
            "SELECT * FROM tickets WHERE status = 'submitted'"
        );

        if (tickets.length === 0) {
            console.log('No new tickets to push.');
            process.exit(0);
        }

        for (const ticket of tickets) {
            try {
                // Mark the ticket as pushed in the DB
                await sql.query(
                    `UPDATE tickets SET status = 'pushed' WHERE id = ${ticket.id}`
                );
                console.log(`✅ Ticket ${ticket.id} marked as pushed`);

                // Emit ticket to all connected clients (real-time)
                io.emit('new-ticket', ticket);
                console.log(`📤 Ticket ${ticket.id} emitted via WebSocket`);

            } catch (err) {
                console.error(`❌ Failed to update or emit ticket ${ticket.id}:`, err.message);
            }
        }

        console.log('🔄 All tickets processed');
        process.exit(0);

    } catch (err) {
        console.error('❌ DB connection or query failed:', err.message);
        process.exit(1);
    }
}

pushTickets();
