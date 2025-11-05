document.addEventListener('DOMContentLoaded', () => {
    let ticketsData = [];
    const state = { selectedTicket: null };
    let selectedStatus = 'all';
    let sortOrder = 'oldest';

    const SLA_WARNING_TIME = 1000 * 60 * 60 * 24 * 1; 
    const SLA_BREACH_TIME = 1000 * 60 * 60 * 24 * 2;

    const ticketContainer = document.getElementById('ticketsList');
    const detailsPanel = document.getElementById('detailsPanel');
    const statusCardsContainer = document.getElementById('statusCards');
    const typeFilter = document.getElementById('typeFilter');
    const sortSelect = document.getElementById('sortOrder');

    async function fetchTickets() {
        try {
            const res = await fetch('http://localhost:3000/tickets');
            ticketsData = await res.json();
            renderTickets();
            renderStatusCards();
        } catch (err) {
            console.error(err);
        }
    }

    async function updateTicket(id, fields) {
        try {
            const res = await fetch(`http://localhost:3000/tickets/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(fields)
            });
            if (!res.ok) throw new Error('Update failed');
            fetchTickets();
        } catch (err) {
            console.error(err);
        }
    }

    function renderStatusCards() {
        statusCardsContainer.innerHTML = '';
        const statusTypes = ['all', 'submitted', 'open', 'in_progress', 'closed'];
        statusTypes.forEach(status => {
            const count = status === 'all'
                ? ticketsData.filter(t => t.status !== 'closed').length
                : ticketsData.filter(t => t.status === status).length;

            const card = document.createElement('div');
            card.className = 'status-card';
            card.innerHTML = `<div>${status.replace('_', ' ').toUpperCase()}</div><div class="count">${count}</div>`;

            card.addEventListener('click', () => {
                selectedStatus = status;
                renderTickets();
            });
            statusCardsContainer.appendChild(card);
        });
    }

    function getSLAColor(createdAt, status) {
        if (status === 'closed') return '#ccc';
        const diff = Date.now() - new Date(createdAt).getTime();
        if (diff < SLA_WARNING_TIME) return '#4CAF50';
        if (diff < SLA_BREACH_TIME) return '#FFC107';
        return '#F44336';
    }

    function renderTickets() {
        ticketContainer.innerHTML = '';
        const selectedType = typeFilter.value;

        let filtered = ticketsData.filter(ticket => {
            const typeMatch = selectedType === 'all' || (ticket.ai_verified_type || ticket.type) === selectedType;
            const statusMatch = selectedStatus === 'all' 
                ? ticket.status !== 'closed'
                : ticket.status === selectedStatus;
            return typeMatch && statusMatch;
        });

        filtered.sort((a, b) => {
            return sortOrder === 'oldest'
                ? new Date(a.created_at) - new Date(b.created_at)
                : new Date(b.created_at) - new Date(a.created_at);
        });

        const now = new Date();
        filtered.forEach(ticket => {
            const typeClass = (ticket.ai_verified_type || ticket.type).toLowerCase().replace(/\s/g,'-');

            let slaColor = '';
            if(ticket.status !== 'closed'){
                const ageMs = now - new Date(ticket.created_at);
                const ratio = Math.min(ageMs / SLA_BREACH_TIME, 1);
                let r,g;
                if(ratio<0.5){ r = Math.floor(255*ratio*2); g=255; }
                else{ r=255; g=Math.floor(255*(1-(ratio-0.5)*2)); }
                slaColor = `rgb(${r},${g},0)`;
            }

            const card = document.createElement('div');
            card.className = `ticket-card ${typeClass}`;
            card.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px;">
                <span class="ticket-id" style="font-weight:bold; font-size:18px;">
                    Ticket: #${ticket.id}
                </span>
                <span class="priority ${typeClass}" style="padding:3px 8px; border-radius:5px; font-size:11px; font-weight:bold; text-transform:uppercase; color:#fff;">
                    ${ticket.ai_verified_type}
                </span>
            </div>
            <span class="ticket-sla-bar" style="background-color:${slaColor}; display:block; height:6px; width:100%; border-radius:3px; margin-bottom:5px;"></span>
            <p><strong>Submitted by:</strong> ${ticket.email}</p>
            <p><strong>Created:</strong> ${new Date(ticket.created_at).toLocaleString()}</p>
            <input class="desc-edit" value="${ticket.description}" />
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


            card.querySelector('.save-btn').addEventListener('click', e=>{
                e.stopPropagation();
                updateTicket(ticket.id,{
                    description: card.querySelector('.desc-edit').value,
                    status: card.querySelector('.status-edit').value
                });
            });

            card.addEventListener('click', ()=>{
                console.log('Clicked Ticket ID:', ticket.id); // <--- Ticket ID logging
                state.selectedTicket = ticket;
                renderDetails();
            });

            ticketContainer.appendChild(card);
        });
    }

    function renderDetails(){
        if(!state.selectedTicket){
            detailsPanel.innerHTML = `<div class="empty-state">
                <p>No ticket selected</p>
            </div>`;
            return;
        }
        const t = state.selectedTicket;
        detailsPanel.innerHTML = `
            <div style="padding:20px; border-radius:12px; background:#f7f9fc; margin-bottom:12px;">
                <h3 style="margin:0 0 8px 0; color:#1a1a1a;">Customer Description</h3>
                <p style="margin:0; color:#333;">${t.description}</p>
            </div>
            ${t.ai_suggestion ? `<div style="padding:20px; border-radius:12px; background:#e0f7fa; color:#00796b;">
                <h3 style="margin:0 0 8px 0;">AI Suggested Solution</h3>
                <p style="margin:0; white-space:pre-wrap;">${t.ai_suggestion}</p>
            </div>` : ''}
            <div style="padding:10px 0; color:#666;">
                <p><strong>Ticket ID:</strong> ${t.id}</p>
                <p><strong>Email:</strong> ${t.email}</p>
                <p><strong>Status:</strong> ${t.status}</p>
                <p><strong>Type:</strong> ${t.ai_verified_type || t.type}</p>
            </div>
        `;
    }

    typeFilter.addEventListener('change', renderTickets);
    sortSelect.addEventListener('change', ()=>{
        sortOrder = sortSelect.value;
        renderTickets();
    });

    const socket = io('http://localhost:3000');
    socket.on('connect', ()=>console.log('⚡ Connected to server'));
    socket.on('new-ticket', ticket=>{
        const index = ticketsData.findIndex(t=>t.id===ticket.id);
        if(index>-1) ticketsData[index] = ticket;
        else ticketsData.unshift(ticket);
        renderTickets();
    });
    socket.on('disconnect', ()=>console.log('⚡ Disconnected from server'));

    setInterval(fetchTickets, 5000);
    fetchTickets();
});
