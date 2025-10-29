import json
import sys
import os
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail

# Load config from BACK-END/email_config.json
config_path = os.path.join(os.path.dirname(__file__), 'email_config.json')
with open(config_path, 'r') as f:
    config = json.load(f)

SENDGRID_API_KEY = config['sendgrid_api_key']
SENDER_EMAIL = config['sender_email']

def send_email(issue_type, ticket_id, customer_email, details):
    issue_emails = {
        "network": "network_team@example.com",
        "hardware": "hardware_team@example.com",
        "software": "software_team@example.com",
        "billing": "billing@company.com",
        "bugs": "bugs@company.com",
        "features": "features@company.com",
        "abuse": "abuse@company.com"
    }

    assigned_email = issue_emails.get(issue_type.lower(), "support@example.com")

    # Email to customer
    customer_msg = Mail(
        from_email=SENDER_EMAIL,
        to_emails=customer_email,
        subject=f"[Ticket #{ticket_id}] Your support request has been received",
        plain_text_content=f"""
Hello,

Thank you for your report. Your ticket ID is {ticket_id}.
Issue Type: {issue_type}
Details: {details}

Our support team will contact you soon.

Regards,
AI-GNITION Support
"""
    )

    # Email to support team
    support_msg = Mail(
        from_email=SENDER_EMAIL,
        to_emails=assigned_email,
        subject=f"New Ticket #{ticket_id}",
        plain_text_content=f"""
Ticket ID: {ticket_id}
Type: {issue_type}
Description:
{details}
"""
    )

    try:
        sg = SendGridAPIClient(SENDGRID_API_KEY)
        sg.send(customer_msg)
        sg.send(support_msg)
        print(f"✅ Emails sent to {customer_email} and {assigned_email}")
    except Exception as e:
        print(f"❌ Error sending email: {e}")

# CLI usage
if __name__ == "__main__":
    issue_type = sys.argv[1]
    ticket_id = sys.argv[2]
    customer_email = sys.argv[3]
    details = sys.argv[4]
    send_email(issue_type, ticket_id, customer_email, details)
