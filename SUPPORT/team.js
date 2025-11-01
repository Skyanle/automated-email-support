const ticketContainer = document.querySelector('.tickets');
const priorityFilter = document.getElementById('priorityFilter');
const statusFilter = document.getElementById('statusFilter');

let ticketsData = []; // store tickets from server

// -------------------- Fetch Tickets --------------------
async function fetchTickets() {
    try {
        const res = await fetch('http://localhost:3000/tickets');
        ticketsData = await res.json();
        renderTickets();
    } catch (err) {
        console.error('Failed to fetch tickets:', err);
    }
}

// -------------------- Update Ticket --------------------
async function updateTicket(ticketId, updatedFields) {
    try {
        const res = await fetch(`http://localhost:3000/tickets/${ticketId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedFields)
        });
        if (!res.ok) throw new Error('Update failed');
        fetchTickets(); // refresh tickets
    } catch (err) {
        console.error('Error updating ticket:', err);
    }
}

// -------------------- Render Tickets --------------------
function renderTickets() {
    const selectedPriority = priorityFilter.value;
    const selectedStatus = statusFilter.value;
    ticketContainer.innerHTML = '';

    ticketsData.forEach(ticket => {
        const priorityClass = ticket.type.toLowerCase();
        const statusClass = ticket.status.toLowerCase();

        if ((selectedPriority !== 'all' && selectedPriority !== priorityClass) ||
            (selectedStatus !== 'all' && selectedStatus !== statusClass)) return;

        const ticketCard = document.createElement('div');
        ticketCard.className = `ticket-card ${priorityClass}`;

        const aiResponseHTML = ticket.ai_verified_type ? 
            `<p><strong>AI Suggested Type:</strong> ${ticket.ai_verified_type}</p>` : '';

        ticketCard.innerHTML = `
            <div class="ticket-header">
                <input type="text" class="desc-edit" value="${ticket.description}" />
                <span class="priority ${priorityClass}">${ticket.type}</span>
            </div>
            <p>Submitted by ${ticket.email}</p>
            ${aiResponseHTML}
            <div class="ticket-meta">
                <label>Status:</label>
                <select class="status-edit">
                    <option value="submitted" ${ticket.status==='submitted'?'selected':''}>Submitted</option>
                    <option value="open" ${ticket.status==='open'?'selected':''}>Open</option>
                    <option value="in_progress" ${ticket.status==='in_progress'?'selected':''}>In Progress</option>
                    <option value="closed" ${ticket.status==='closed'?'selected':''}>Closed</option>
                </select>
            </div>
            <button class="save-btn">Save</button>
        `;
        ticketContainer.appendChild(ticketCard);

        // -------------------- Save button --------------------
        const saveBtn = ticketCard.querySelector('.save-btn');
        saveBtn.addEventListener('click', () => {
            const newDesc = ticketCard.querySelector('.desc-edit').value;
            const newStatus = ticketCard.querySelector('.status-edit').value;
            updateTicket(ticket.id, { description: newDesc, status: newStatus });
        });
    });
}

// -------------------- Filters --------------------
priorityFilter.addEventListener("change", renderTickets);
statusFilter.addEventListener("change", renderTickets);

// -------------------- Poll server every 5 seconds --------------------
setInterval(fetchTickets, 5000);

// -------------------- Initial fetch --------------------
fetchTickets();

// -------------------- WebSocket Setup --------------------
const socket = io('http://localhost:3000');

socket.on('connect', () => console.log('⚡ Connected to server via WebSocket'));
socket.on('new-ticket', ticket => {
    console.log('📥 New ticket received:', ticket);
    ticketsData.unshift(ticket);
    renderTickets();
});
socket.on('disconnect', () => console.log('⚡ Disconnected from WebSocket server'));
