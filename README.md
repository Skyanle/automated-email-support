# Automated Email Sorting System for Customer Support

An intelligent customer support system that automatically sorts, classifies, and responds to incoming emails using AI. This system streamlines customer support workflows by categorizing tickets and providing AI-powered suggested responses.

---

## Table of Contents

- [Features](#features)
- - [Requirements](#requirements)
  - - [Setup](#setup)
    -   - [Database Setup](#database-setup)
        -   - [Backend Setup](#backend-setup)
            -   - [Email Configuration](#email-configuration)
                -   - [AI Integration](#ai-integration)
                    -   - [Dashboard Access](#dashboard-access)
                        - - [Usage](#usage)
                          - - [File Structure](#file-structure)
                            - - [Notes](#notes)
                              - - [License](#license)
                               
                                - ---

                                ## Features

                                ✨ **Key Features:**

                                - 📧 **Automated Email Ingestion** - Automatically collect and parse incoming customer emails
                                - - 🤖 **AI-Powered Classification** - Categorize tickets into Billing, Bug Report, Feature Request, and Abuse Report
                                  - - 💬 **AI-Generated Responses** - Generate intelligent suggested responses using Ollama AI
                                    - - ⚡ **Real-Time Dashboard** - Monitor tickets with live updates via Socket.IO
                                      - - 📬 **Email Notifications** - Notify support staff of new tickets and suggested solutions
                                        - - 📊 **Status Tracking** - Track ticket progress through multiple statuses
                                          - - 🎯 **SLA Indicators** - Visual urgency indicators for ticket priority
                                           
                                            - ---

                                            ## Requirements

                                            ### Software

                                            - **SQL Server** (Developer or Express edition)
                                            - - **SQL Server Management Studio (SSMS)**
                                              - - **Node.js** (v18+)
                                                - - **Python** (3.x)
                                                  - - **Ollama AI** (local model: qwen3:8b)
                                                    - - **VS Code** or other IDE (optional)
                                                     
                                                      - ### Node.js Dependencies
                                                     
                                                      - ```bash
                                                        npm install express body-parser cors mssql socket.io dotenv node-fetch
                                                        ```

                                                        ### Python Modules

                                                        - **Built-in**: smtplib, email, ssl, json
                                                        - - **Optional**: python-dotenv (for environment variables)
                                                         
                                                          - ---

                                                          ## Setup

                                                          ### Database Setup

                                                          1. Open **SSMS** and connect to your SQL Server instance
                                                          2. 2. Create a database named `EmailSortingSystem`
                                                             3. 3. Create a table `tickets` with the following columns:
                                                               
                                                                4. ```sql
                                                                   CREATE TABLE tickets (
                                                                       id INT PRIMARY KEY IDENTITY(1,1),
                                                                       email VARCHAR(255),
                                                                       description NVARCHAR(MAX),
                                                                       type VARCHAR(50),
                                                                       assigned_email VARCHAR(255),
                                                                       status VARCHAR(50),
                                                                       ai_suggestion NVARCHAR(MAX),
                                                                       completed_at DATETIME,
                                                                       ai_verified_type VARCHAR(50)
                                                                   );
                                                                   ```

                                                                   ### Backend Setup

                                                                   1. Navigate to the `SERVER` folder
                                                                   2. 2. Create a `.env` file with the following:
                                                                     
                                                                      3. ```env
                                                                         DB_USER=your_sql_username
                                                                         DB_PASS=your_sql_password
                                                                         DB_SERVER=localhost
                                                                         DB_NAME=EmailSortingSystem
                                                                         PORT=3000
                                                                         ```

                                                                         3. Install dependencies:
                                                                        
                                                                         4. ```bash
                                                                            npm install
                                                                            ```

                                                                            4. Start the server:
                                                                           
                                                                            5. ```bash
                                                                               node server.js
                                                                               ```

                                                                               The server will display the dashboard URL: `http://localhost:3000/dashboard/team.html`

                                                                               ### Email Configuration

                                                                               1. Ensure **Python 3.x** is installed and accessible in PATH
                                                                               2. 2. Place `mail.py` in the `BACK-END` folder
                                                                                  3. 3. Configure SMTP credentials in `mail.py` or environment variables
                                                                                     4. 4. Test email sending independently to verify SMTP settings
                                                                                       
                                                                                        5. ### AI Integration
                                                                                       
                                                                                        6. 1. Install and run **Ollama AI** locally
                                                                                           2. 2. Ensure the `qwen3:8b` model is available
                                                                                              3. 3. The system uses `ollamaclient.js` to query the AI model for:
                                                                                                 4.    - Ticket type classification
                                                                                                       -    - Suggested response generation
                                                                                                        
                                                                                                            - ### Dashboard Access
                                                                                                        
                                                                                                            - 1. Open `/SUPPORT/team.html` in a web browser
                                                                                                              2. 2. Available features:
                                                                                                                 3.    - Live ticket updates via Socket.IO
                                                                                                                       -    - Filter by ticket type or status
                                                                                                                          - Edit ticket status and description
                                                                                                                          -    - View AI-generated suggestions
                                                                                                                               -    - Manage support team assignments
                                                                                                                                
                                                                                                                                    - ---
                                                                                                                                    
                                                                                                                                    ## Usage
                                                                                                                                    
                                                                                                                                    ### Submitting Tickets
                                                                                                                                    
                                                                                                                                    Send a POST request to `/submit-ticket`:
                                                                                                                                    
                                                                                                                                    ```json
                                                                                                                                    {
                                                                                                                                      "email": "customer@example.com",
                                                                                                                                      "description": "I need help with my billing account",
                                                                                                                                      "issueType": "billing"
                                                                                                                                    }
                                                                                                                                    ```
                                                                                                                                    
                                                                                                                                    ### Workflow
                                                                                                                                    
                                                                                                                                    1. 📨 Customer emails are received and parsed
                                                                                                                                    2. 2. 🔍 AI automatically classifies the ticket type
                                                                                                                                       3. 3. 💡 AI generates a suggested response
                                                                                                                                          4. 4. 👀 Support team reviews the ticket on the dashboard
                                                                                                                                             5. 5. ✅ Status is updated as the ticket is processed
                                                                                                                                                6. 6. 📧 Email notifications keep team informed
                                                                                                                                                  
                                                                                                                                                   7. ### Status Types
                                                                                                                                                  
                                                                                                                                                   8. - `submitted` - Initial ticket received
                                                                                                                                                      - - `open` - Ticket assigned to support staff
                                                                                                                                                        - - `in_progress` - Being actively worked on
                                                                                                                                                          - - `closed` - Resolved and completed
                                                                                                                                                           
                                                                                                                                                            - ---
                                                                                                                                                            
                                                                                                                                                            ## File Structure
                                                                                                                                                            
                                                                                                                                                            ```
                                                                                                                                                            EmailSortingSystem/
                                                                                                                                                            │
                                                                                                                                                            ├── SERVER/
                                                                                                                                                            │   ├── server.js              # Main backend server
                                                                                                                                                            │   ├── .env                   # Environment variables
                                                                                                                                                            │   └── package.json           # Node.js dependencies
                                                                                                                                                            │
                                                                                                                                                            ├── BACK-END/
                                                                                                                                                            │   └── mail.py                # Email sending script
                                                                                                                                                            │
                                                                                                                                                            ├── AI/
                                                                                                                                                            │   └── ollamaclient.js        # AI model client
                                                                                                                                                            │
                                                                                                                                                            ├── SUPPORT/
                                                                                                                                                            │   ├── team.html              # Dashboard UI
                                                                                                                                                            │   ├── styles.css             # Dashboard styles
                                                                                                                                                            │   └── dashboard.js           # Dashboard logic
                                                                                                                                                            │
                                                                                                                                                            └── README.md                  # This file
                                                                                                                                                            ```
                                                                                                                                                            
                                                                                                                                                            ---
                                                                                                                                                            
                                                                                                                                                            ## Notes
                                                                                                                                                            
                                                                                                                                                            ⚠️ **Important:**
                                                                                                                                                            
                                                                                                                                                            - Ensure the SQL Server database name matches the `.env` file configuration
                                                                                                                                                            - - AI suggestions require Ollama to be running; the system will send emails without suggestions if AI is unavailable
                                                                                                                                                              - - Use SSMS for database backups and recovery
                                                                                                                                                                - - Keep Node.js, Python, and Ollama versions consistent for optimal compatibility
                                                                                                                                                                  - - Test your SMTP configuration before deploying to production
                                                                                                                                                                   
                                                                                                                                                                    - ---
                                                                                                                                                                    
                                                                                                                                                                    ## License
                                                                                                                                                                    
                                                                                                                                                                    MIT License
