const form = document.getElementById('supportForm');
const description = document.getElementById('description');
const charCount = document.getElementById('charCount');
const successMessage = document.getElementById('successMessage');

// Update character count
description.addEventListener('input', function() {
    charCount.textContent = this.value.length;
});

// Handle form submission
form.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const formData = {
        issueType: document.getElementById('issueType').value,
        email: document.getElementById('email').value,
        description: description.value
    };

    console.log('Form submitted:', formData);

    // Show success message
    successMessage.classList.add('show');
    
    // Reset form
    form.reset();
    charCount.textContent = '0';

    // Hide success message after 5 seconds
    setTimeout(() => {
        successMessage.classList.remove('show');
    }, 5000);
});

// Add smooth animations to inputs
const inputs = document.querySelectorAll('input, select, textarea');
inputs.forEach(input => {
    input.addEventListener('focus', function() {
        this.style.transition = 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)';
    });
});