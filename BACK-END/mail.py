import json
import sys
import os
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail, Content

# Load config from BACK-END/email_config.json
config_path = os.path.join(os.path.dirname(__file__), 'email_config.json')
with open(config_path, 'r') as f:
    config = json.load(f)

SENDGRID_API_KEY = config['sendgrid_api_key']
SENDER_EMAIL = config['sender_email']

def clean_ai_text(ai_text):
    """
    Converts AI output to a clean numbered list.
    Replaces Markdown or extra formatting with simple lines.
    """
    for ch in ['*', '-', '_']:
        ai_text = ai_text.replace(ch, '')

    lines = [line.strip() for line in ai_text.splitlines() if line.strip()]
    clean_lines = []
    counter = 1
    for line in lines:
        if line and not line[0].isdigit():
            clean_lines.append(f"{counter}. {line}")
            counter += 1
        else:
            clean_lines.append(line)
    return '<br>'.join(clean_lines)  # HTML line breaks

def send_email(issueType, ticket_id, customer_email, details, ai_suggestion=None):
    issue_emails = {
        "network": "network_team@example.com",
        "hardware": "hardware_team@example.com",
        "software": "software_team@example.com",
        "billing": "billing@company.com",
        "bugs": "bugs@company.com",
        "features": "features@company.com",
        "abuse": "abuse@company.com"
    }

    assigned_email = issue_emails.get(issueType.lower(), "support@example.com")

    # Prepare AI suggestion box if available
    if ai_suggestion:
        ai_clean = clean_ai_text(ai_suggestion)
        ai_box = f"""
        <div style="
            background-color: #f0f0f0;
            border-radius: 8px;
            padding: 10px;
            margin-top: 10px;
            font-family: Arial, sans-serif;
        ">
        <strong>AI Suggestions:</strong><br>{ai_clean}
        </div>
        """
    else:
        ai_box = ""

    # HTML email to customer
    html_content = f"""
        <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.5;">
            <p>Dear User,</p>
            <p>Thank you for contacting AI-GNITION Support. Your support ticket has been successfully created.</p>

            <p>Ticket Details:</p>
            <ul>
                <li><strong>Ticket ID:</strong> #{ticket_id}</li>
                <li><strong>Issue Type:</strong> {issueType}</li>
                <li><strong>Description:</strong> {details}</li>
            </ul>

            <p>AI Suggested Solutions:</p>
            <div style="background:#f0f0f0; border-radius:8px; padding:10px; white-space:pre-wrap;">{ai_suggestion}</div>

            <p>Our support team will review your case and reach out as soon as possible.</p>
            <p>Best regards,<br>AI-GNITION Support Team</p>
        </body>
        </html>
        """
    # Email to customer
    customer_msg = Mail(
        from_email=SENDER_EMAIL,
        to_emails=customer_email,
        subject=f"[Ticket #{ticket_id}] Your support request has been received",
        html_content=html_content
    )

    # Email to support team
    support_msg = Mail(
        from_email=SENDER_EMAIL,
        to_emails=assigned_email,
        subject=f"New Ticket #{ticket_id}",
        html_content=html_content
    )

    try:
        sg = SendGridAPIClient(SENDGRID_API_KEY)
        sg.send(customer_msg)
        sg.send(support_msg)
        print(f"Emails sent to {customer_email} and {assigned_email}")
    except Exception as e:
        print(f"Error sending email: {e}")

# CLI usage
if __name__ == "__main__":
    issueType = sys.argv[1]
    ticket_id = sys.argv[2]
    customer_email = sys.argv[3]

    try:
        details = json.loads(sys.argv[4])
    except json.JSONDecodeError:
        details = sys.argv[4]

    ai_suggestion = None
    if len(sys.argv) > 5:
        try:
            ai_suggestion = json.loads(sys.argv[5])
        except json.JSONDecodeError:
            ai_suggestion = sys.argv[5]

    send_email(issueType, ticket_id, customer_email, details, ai_suggestion)
