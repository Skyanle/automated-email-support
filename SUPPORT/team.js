const ticketContainer = document.querySelector('.tickets');
const priorityFilter = document.getElementById('priorityFilter');

let ticketsData = []; // store tickets from server

// -------------------- Fetch Tickets --------------------
async function fetchTickets() {
    try {
        const res = await fetch('http://localhost:3000/tickets');
        ticketsData = await res.json(); // store fetched tickets
        renderTickets(); // render tickets after fetch
    } catch (err) {
        console.error('Failed to fetch tickets:', err);
    }
}

// -------------------- Render Tickets --------------------
function renderTickets() {
    const selectedPriority = priorityFilter.value;
    ticketContainer.innerHTML = ''; // clear current tickets

    ticketsData.forEach(ticket => {
        const priorityClass = ticket.type.toLowerCase();
        if (selectedPriority !== 'all' && selectedPriority !== priorityClass) return;

        const ticketCard = document.createElement('div');
        ticketCard.className = `ticket-card ${priorityClass}`;
        ticketCard.innerHTML = `
            <div class="ticket-header">
                <h3>${ticket.description}</h3>
                <span class="priority ${priorityClass}">${ticket.type}</span>
            </div>
            <p>Submitted by ${ticket.email}</p>
            <div class="ticket-meta">
                <span>Assigned to: ${ticket.assigned_email || 'Unassigned'}</span>
                <span>Status: ${ticket.status}</span>
            </div>
        `;
        ticketContainer.appendChild(ticketCard);
    });
}

// -------------------- Priority Filter --------------------
priorityFilter.addEventListener("change", renderTickets);

// -------------------- Poll server every 5 seconds --------------------
setInterval(fetchTickets, 5000);

// -------------------- Initial fetch --------------------
fetchTickets();

// -------------------- WebSocket Setup --------------------
const socket = io('http://localhost:3000'); // connect to server

socket.on('connect', () => {
    console.log('⚡ Connected to server via WebSocket');
});

// Listen for new tickets pushed from server
socket.on('new-ticket', (ticket) => {
    console.log('📥 New ticket received:', ticket);
    ticketsData.unshift(ticket); // add new ticket to the top
    renderTickets(); // re-render tickets
});

socket.on('disconnect', () => {
    console.log('⚡ Disconnected from WebSocket server');
});

const aiResponseHTML = ticket.ai_response ? `<p><strong>AI Suggestion:</strong> ${ticket.ai_response}</p>` : '';
ticketCard.innerHTML = `
    <div class="ticket-header">
        <h3>${ticket.description}</h3>
        <span class="priority ${priorityClass}">${ticket.type}</span>
    </div>
    <p>Submitted by ${ticket.email}</p>
    ${aiResponseHTML}
    <div class="ticket-meta">
        <span>Assigned to: ${ticket.assigned_email || 'Unassigned'}</span>
        <span>Status: ${ticket.status}</span>
    </div>
`;

