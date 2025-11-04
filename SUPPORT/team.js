document.addEventListener('DOMContentLoaded', () => {
    // ------------------------ State ------------------------
    let ticketsData = [];
    const state = { selectedTicket: null };

    // ------------------------ DOM Elements ------------------------
    const ticketContainer = document.getElementById('ticketsList');
    const detailsPanel = document.getElementById('detailsPanel');
    const statusCardsContainer = document.getElementById('statusCards');

    // ------------------------ Fetch Tickets ------------------------
    async function fetchTickets() {
        try {
            const res = await fetch('http://localhost:3000/tickets');
            ticketsData = await res.json();
            ticketsData.forEach(t => t.visible = true); // reset visibility
            renderTickets();
            renderStatusCards();
        } catch (err) {
            console.error('Failed to fetch tickets:', err);
        }
    }

    // ------------------------ Update Ticket ------------------------
    async function updateTicket(id, fields) {
        try {
            const res = await fetch(`http://localhost:3000/tickets/${id}`, {
                method: 'PUT',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(fields)
            });
            if (!res.ok) throw new Error('Update failed');
            fetchTickets();
        } catch (err) {
            console.error(err);
        }
    }

    // ------------------------ Render Status Cards ------------------------
    function renderStatusCards() {
        statusCardsContainer.innerHTML = '';
        const statusTypes = ['all','submitted','open','in_progress','closed'];
        statusTypes.forEach(status => {
            const count = status==='all' ? ticketsData.length : ticketsData.filter(t => t.status===status).length;
            const card = document.createElement('div');
            card.className = 'status-card';
            card.innerHTML = `<div>${status.replace('_',' ')}</div><div class="count">${count}</div>`;
            card.addEventListener('click', () => {
                ticketsData.forEach(t => t.visible = status==='all' || t.status===status);
                renderTickets();
            });
            statusCardsContainer.appendChild(card);
        });
    }

    // ------------------------ Render Tickets ------------------------
    function renderTickets() {
        ticketContainer.innerHTML = '';
        ticketsData.filter(t => t.visible !== false).forEach(ticket => {
            const card = document.createElement('div');
            card.className = `ticket-card ${ticket.type.toLowerCase().replace(/\s/g,'')}`;
            card.innerHTML = `
                <div class="ticket-header">
                    <input class="desc-edit" value="${ticket.description}" />
                    <span class="priority ${ticket.type.toLowerCase().replace(/\s/g,'')}">${ticket.type}</span>
                </div>
                <p>Submitted by ${ticket.email}</p>
                ${ticket.ai_verified_type ? `<p><strong>AI Suggested Type:</strong> ${ticket.ai_verified_type}</p>` : ''}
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
            card.addEventListener('click', () => { state.selectedTicket = ticket; renderDetails(); });
            card.querySelector('.save-btn').addEventListener('click', e => {
                e.stopPropagation();
                updateTicket(ticket.id, {
                    description: card.querySelector('.desc-edit').value,
                    status: card.querySelector('.status-edit').value
                });
            });
            ticketContainer.appendChild(card);
        });
    }

    // ------------------------ Render Ticket Details ------------------------
    function renderDetails() {
        if (!state.selectedTicket) {
            detailsPanel.innerHTML = `<div class="empty-state"><p>No ticket selected</p></div>`;
            return;
        }
        const t = state.selectedTicket;
        detailsPanel.innerHTML = `
            <h2>${t.description}</h2>
            <p><strong>Email:</strong> ${t.email}</p>
            <p><strong>Status:</strong> ${t.status}</p>
            <p><strong>Type:</strong> ${t.type}</p>
            ${t.ai_verified_type ? `<p><strong>AI Suggested Type:</strong> ${t.ai_verified_type}</p>` : ''}
        `;
    }

    // ------------------------ WebSocket Setup ------------------------
    const socket = io('http://localhost:3000');
    socket.on('connect', () => console.log('⚡ Connected to server via WebSocket'));
    socket.on('new-ticket', ticket => { 
        // Update ticket in ticketsData if it exists, otherwise add
        const index = ticketsData.findIndex(t => t.id === ticket.id);
        if(index > -1) ticketsData[index] = ticket;
        else ticketsData.unshift(ticket);
        renderTickets();
    });
    socket.on('disconnect', () => console.log('⚡ Disconnected from WebSocket server'));

    // ------------------------ Poll server ------------------------
    setInterval(fetchTickets, 5000);

    // ------------------------ Initial Fetch ------------------------
    fetchTickets();
});
