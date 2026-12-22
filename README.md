# PyPasswordManager

![Version](https://img.shields.io/badge/version-2.0.0-blue)
![Python](https://img.shields.io/badge/Python-3.x-blue)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688)
![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-4169E1)

PyPasswordManager is a Python-based password management application featuring a Tkinter desktop interface, a FastAPI backend and PostgreSQL database storage.

Originally developed as a standalone password generator and local password manager, the project has evolved into a client-server application supporting multiple user accounts, JWT-based authentication and encrypted credential storage.

## Features

- User registration and login
- JWT-based authentication
- bcrypt password hashing
- Fernet encryption with PBKDF2 key derivation
- Unique encryption salt for each user
- Create, search, view, update and delete credentials
- Random password generation
- Automatic copying of generated passwords to the clipboard
- Password visibility toggle
- Improved desktop interface and window management
- User-specific credential access

## Screenshots

### Login

![Login](screenshots/login.png)

### Signup

![Signup](screenshots/signup.png)

### Password Manager

![Password Manager](screenshots/dashboard.png)

### Saved Passwords

![Saved Passwords](screenshots/password-list.png)

## Technology Stack

| Component | Technology |
|---|---|
| Language | Python |
| Frontend | Tkinter |
| Backend | FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Validation | Pydantic |
| Authentication | JWT, bcrypt |
| Encryption | Fernet, PBKDF2 |
| HTTP Client | Requests |

## Architecture

```text
Tkinter Desktop Application
            |
            | HTTP / REST API
            | JWT Authentication
            v
      FastAPI Backend
            |
            | SQLAlchemy ORM
            v
     PostgreSQL Database
```

The frontend communicates with the backend through REST API endpoints. The backend handles authentication, authorization, encryption, decryption and database operations.

## Project Structure

```text
PyPasswordManager/
├── app/
│   ├── main.py
│   ├── config.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   ├── users.py
│   ├── passwords.py
│   ├── oauth2.py
│   ├── utils.py
│   └── .env.example
├── main/
│   ├── assets/
│   ├── main2.py
│   ├── auth.py
│   ├── api_client.py
│   ├── ui.py
│   └── generator.py
├── screenshots/
├── .gitignore
├── requirements.txt
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/vardhon/PyPasswordManager.git
cd PyPasswordManager
```

### 2. Create a virtual environment

```bash
python -m venv .venv
```

Activate it on Windows:

```cmd
.venv\Scripts\activate
```

On Linux or macOS:

```bash
source .venv/bin/activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure PostgreSQL

Install PostgreSQL, start the database server and create a database for the application.

### 5. Configure environment variables

Copy `app/.env.example` to `app/.env` and configure the following values:

```dotenv
SECRET_KEY=your_secret_key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRY_MINS=60

DB_HOSTNAME=localhost
DB_PORT=5432
DB_NAME=password_manager
DB_USERNAME=postgres
DB_PASSWORD=your_database_password
```

Generate a secure JWT secret key:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

Never commit the `.env` file to version control.

## Running the Application

### Start the backend

From the project root:

```bash
cd app
python -m uvicorn main:app --reload
```

The backend runs at `http://127.0.0.1:8000`.

Interactive API documentation is available at:

http://127.0.0.1:8000/docs

### Start the frontend

Open another terminal, activate the virtual environment and run from the project root:

```bash
python main/main2.py
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Backend health check |
| POST | `/users/signup` | Register a user |
| POST | `/users/login` | Authenticate a user |
| GET | `/passwords/` | List or search credentials |
| GET | `/passwords/{id}` | Retrieve a decrypted credential |
| POST | `/passwords/` | Create a credential |
| PUT | `/passwords/{id}` | Update a credential |
| DELETE | `/passwords/{id}` | Delete a credential |

## Security

- Account passwords are hashed using bcrypt.
- Stored credential passwords are encrypted using Fernet.
- Encryption keys are derived from the master password using PBKDF2.
- Each user has a unique encryption salt.
- Protected API endpoints require a valid JWT.
- Database queries restrict credential access to the authenticated user.
- Master passwords are verified before credential encryption.

## Version History

### v2.0.0

- Migrated from standalone local storage to a client-server architecture.
- Introduced FastAPI and PostgreSQL.
- Implemented multi-user authentication and JWT authorization.
- Introduced per-user encryption salts.
- Implemented REST-based CRUD operations.
- Improved window management and credential editing.
- Added password visibility controls.

### v1.1.0

- Standalone desktop password manager.
- Local encrypted credential storage.
- Master password authentication.
- Password generation and credential management.

## Future Improvements

- Client-side encryption and zero-knowledge architecture
- Cryptographically secure password generation
- Master password change and credential re-encryption
- Improved session management
- Automated testing
- Production deployment with HTTPS

## Disclaimer

This project was developed for educational purposes to explore Python, desktop application development, REST APIs, database management, authentication and encryption.

It has not undergone an independent security audit and is not recommended for storing sensitive real-world credentials.

## Author

Developed by [vardhon](https://github.com/vardhon).
