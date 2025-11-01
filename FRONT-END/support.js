/**
 * Support Form Manager
 *
 * Handles character counting, ticket submission, and UI updates.
 */
const supportFormManager = {
    elements: {
        supportForm: document.getElementById('supportForm'),
        description: document.getElementById('description'),
        charCount: document.getElementById('charCount'),
        successMessage: document.getElementById('successMessage'),
        errorMessage: document.getElementById('errorMessage'),
    },

    init() {
        this.addEventListeners();
    },

    addEventListeners() {
        this.elements.description.addEventListener('input', this.updateCharacterCount.bind(this));
        this.elements.supportForm.addEventListener('submit', this.handleTicketSubmission.bind(this));
        this.addInputAnimations();
    },

    updateCharacterCount() {
        this.elements.charCount.textContent = this.elements.description.value.length;
    },

    async handleTicketSubmission(e) {
        e.preventDefault();

        const formData = {
            issueType: document.getElementById('issueType').value.trim(), // fixed key
            email: document.getElementById('email').value.trim(),
            description: this.elements.description.value.trim(),
        };

        if (!formData.email || !formData.issueType || !formData.description) {
            return this.showErrorMessage('All fields are required.');
        }

        try {
            const response = await fetch('http://localhost:3000/submit-ticket', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            // Check if fetch response was OK (status 200-299)
            if (!response.ok) {
                const text = await response.text();
                throw new Error(`HTTP ${response.status}: ${text}`);
            }

            const result = await response.json();

            if (result.success) {
                this.showSuccessMessage(result.ticketId);
                this.resetForm();
            } else {
                this.showErrorMessage(result.error || 'Unknown server error.');
            }
        } catch (err) {
            console.error('Ticket submission error:', err);
            this.showErrorMessage('Server error: ' + err.message);
        }
    },

    showSuccessMessage(ticketId) {
        this.elements.successMessage.textContent = `✓ Ticket #${ticketId} submitted successfully!`;
        this.elements.successMessage.classList.add('show');
        setTimeout(() => this.elements.successMessage.classList.remove('show'), 5000);
    },

    showErrorMessage(message) {
        this.elements.errorMessage.textContent = `Error: ${message}`;
        this.elements.errorMessage.classList.add('show');
        setTimeout(() => this.elements.errorMessage.classList.remove('show'), 5000);
    },

    resetForm() {
        this.elements.supportForm.reset();
        this.updateCharacterCount();
    },

    addInputAnimations() {
        const inputs = this.elements.supportForm.querySelectorAll('input, select, textarea');
        inputs.forEach(input => {
            input.addEventListener('focus', () => {
                input.style.transition = 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)';
            });
        });
    },
};

// Initialize
supportFormManager.init();
