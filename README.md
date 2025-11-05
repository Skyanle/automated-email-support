# AI-GNITION

AI-GNITION is a customer support ticketing system enhanced with AI-powered ticket classification and suggestions. It allows users to submit tickets, provides real-time updates to a dashboard, and automatically classifies and suggests solutions using AI.

---

## Table of Contents
- [Features](#features)
- [Requirements](#requirements)
- [Setup](#setup)
  - [Database Setup](#database-setup)
  - [Backend Setup](#backend-setup)
  - [Python Email Setup](#python-email-setup)
  - [AI Integration](#ai-integration)
  - [Frontend Dashboard](#frontend-dashboard)
- [Usage](#usage)
- [File Structure](#file-structure)
- [Notes](#notes)
- [License](#license)

---

## Features
- Submit support tickets with type, description, and email.
- AI-powered ticket classification (`Billing`, `Bug Report`, `Feature Request`, `Abuse Report`).
- AI-generated suggested solutions for each ticket.
- Real-time dashboard updates using Socket.IO.
- Email notifications for new tickets and AI suggestions.
- Ticket status updates (`submitted`, `open`, `in_progress`, `closed`).
- SLA visual indicators for ticket urgency.

---

## Requirements

### Software
- **SQL Server** (Developer or Express edition)
- **SQL Server Management Studio (SSMS)**
- **Node.js** (v18+)
- **Python 3.x**
- **Ollama AI** (local model `qwen3:8b`)
- **Optional:** VS Code or other IDE

### Node.js Modules
```bash
npm install express body-parser cors mssql socket.io dotenv node-fetch
Python Modules
Built-in modules:

smtplib, email, ssl, json

Optional:

python-dotenv (for environment variables)

Setup
Database Setup
Open SSMS and connect to your SQL Server instance.

Create a database named AI-GNITION.

Create a table tickets with the following columns:

id INT PRIMARY KEY IDENTITY(1,1)

email VARCHAR(255)

description NVARCHAR(MAX)

type VARCHAR(50)

assigned_email VARCHAR(255)

status VARCHAR(50)

ai_suggestion NVARCHAR(MAX) (nullable)

completed_at DATETIME (nullable)

ai_verified_type VARCHAR(50) (nullable)

Optionally, backup or export your database for safety.

Backend Setup
Navigate to the SERVER folder.

Create a .env file with the following:

env
Copy code
DB_USER=your_sql_username
DB_PASS=your_sql_password
DB_SERVER=localhost
DB_NAME=AI-GNITION
PORT=3000
Install Node.js modules:

bash
Copy code
npm install
Start the server:

bash
Copy code
node server.js
Server logs will show dashboard URL: http://localhost:3000/dashboard/team.html.

Python Email Setup
Ensure Python 3.x is installed and accessible as python in PATH.

Place mail.py in the BACK-END folder.

mail.py should accept arguments:

issueType, ticketId, customerEmail, description, [aiSuggestion]

Test email sending independently to verify SMTP credentials.

AI Integration
Install and run Ollama AI locally.

Ensure model qwen3:8b is available.

ollamaclient.js handles querying the AI model:

js
Copy code
const { queryOllama } = require('../AI/ollamaclient.js');
AI generates:

Ticket type classification

Suggested solutions

Frontend Dashboard
Open /SUPPORT/team.html in a browser.

Features:

Live ticket updates via Socket.IO

Filter by type or status

Edit ticket status and description

Display AI suggestions

Ensure frontend JS matches backend Socket.IO version.

Usage
Submit tickets via POST /submit-ticket:

json
Copy code
{
  "email": "user@example.com",
  "description": "Customer issue description",
  "issueType": "billing"
}
Tickets are classified and AI suggestions are generated automatically.

Dashboard shows real-time updates for all tickets.

Status changes trigger updates in the database and dashboard.

File Structure
pgsql
Copy code
AI-GNITION/
├─ SERVER/
│  ├─ server.js
│  ├─ .env
│  └─ package.json
├─ BACK-END/
│  └─ mail.py
├─ AI/
│  └─ ollamaclient.js
├─ SUPPORT/
│  ├─ team.html
│  ├─ styles.css
│  └─ dashboard.js
└─ README.md
Notes
Ensure SQL Server database name and .env match exactly.

AI suggestions may fail if Ollama is not running; fallback is sending email without AI suggestion.

Use SSMS for database backup/restoration.

Keep Node.js, Python, and Ollama versions consistent to avoid compatibility issues.

