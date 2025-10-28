/**
 * Support Form Manager
 *
 * This module encapsulates all functionality for the support form,
 * including character counting, ticket submission, and UI animations.
 */
const supportFormManager = {
    // -------------------- Elements --------------------
    elements: {
        supportForm: document.getElementById('supportForm'),
        description: document.getElementById('description'),
        charCount: document.getElementById('charCount'),
        successMessage: document.getElementById('successMessage'),
        errorMessage: document.getElementById('errorMessage'), // Added for better error display
    },

    // -------------------- Initialization --------------------
    init() {
        this.addEventListeners();
    },

    // -------------------- Event Listeners --------------------
    addEventListeners() {
        this.elements.description.addEventListener('input', this.updateCharacterCount.bind(this));
        this.elements.supportForm.addEventListener('submit', this.handleTicketSubmission.bind(this));
        this.addInputAnimations();
    },

    // -------------------- Character Count --------------------
    updateCharacterCount() {
        this.elements.charCount.textContent = this.elements.description.value.length;
    },

    // -------------------- Ticket Submission --------------------
    async handleTicketSubmission(e) {
        e.preventDefault();

        const formData = {
            type: document.getElementById('issueType').value,
            email: document.getElementById('email').value,
            description: this.elements.description.value,
        };

        try {
            const response = await fetch('http://localhost:3000/submit-ticket', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            const result = await response.json();

            if (result.success) {
                this.showSuccessMessage(result.ticketId);
                this.resetForm();
            } else {
                this.showErrorMessage(result.error || 'Unknown error');
            }
        } catch (err) {
            console.error(err);
            this.showErrorMessage('Server error: ' + err.message);
        }
    },

    // -------------------- UI Updates --------------------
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

    // -------------------- Input Animations --------------------
    addInputAnimations() {
        const inputs = this.elements.supportForm.querySelectorAll('input, select, textarea');
        inputs.forEach(input => {
            input.addEventListener('focus', () => {
                input.style.transition = 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)';
            });
        });
    },
};

// -------------------- Initialize the support form manager --------------------
supportFormManager.init();