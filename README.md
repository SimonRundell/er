# Electoral Roll

A parish Electoral Roll management application: maintain the roll of church
members, track PCC membership, residency, communicant and GDPR status, and
produce reports, all from a simple web interface.

Version 0.2.0

## Tech stack

- **Frontend:** React + Vite (JavaScript)
- **Backend:** PHP REST API
- **Database:** MySQL

The frontend talks to the PHP API over `axios`; the API talks to MySQL over
`mysqli`. No Vite proxy is used — the API is served directly by Apache
(e.g. via Laragon on `localhost:80`) and the frontend calls it by absolute
URL, configured in `public/.config.json`.

## What's new in 0.2.0

- **Delete members** from the Electoral Roll, with a confirmation dialog,
  via a new `Delete` button on the edit screen (`api/deleteER.php`).
- **Age-derived toggles:** the Under 18 / Over 70 switches are now set
  automatically from a member's Date of Birth, both when a record is opened
  and whenever the date is changed, rather than being set by hand.
- **Date of Birth picker** switched from `react-datepicker` to Ant Design's
  `DatePicker`, giving much faster year/decade navigation and more reliable
  typed-date entry.
- **All `alert()` popups replaced** with the app's existing toast message
  system (`setSendErrorMessage` / `setSendSuccessMessage`), and fixed a bug
  where the login screen wasn't actually wired up to receive those messages.
- **Filters and search now compose correctly.** Previously, toggling one
  Electoral Roll filter off silently reset every other active filter and
  search term. Filtering, searching and sorting are now derived together
  from the raw fetched data so they combine as expected, with a "Clear"
  button and a result count.
- **Layout and spacing overhaul** of the Electoral Roll list and the
  edit/add member modal: a cleaner toolbar and filter bar, a proper
  label/switch grid for the member flags (Resident, Electoral Roll,
  Communicant, GDPR Consent, PCC Member), consistent vertical spacing
  between form sections, and a click-outside-to-close modal.
- Miscellaneous fixes found along the way: a z-index clash that hid
  confirmation dialogs behind open modals, and a stray `0` rendering next
  to "PCC Member" when a record's `pcc` flag was `0`.

## Installation

### Prerequisites

- [Laragon](https://laragon.org/) (or any Apache + PHP + MySQL stack) serving
  PHP on `localhost:80`
- Node.js for the Vite dev server
- MySQL access to create a database

### 1. Clone and install dependencies

```bash
git clone <repo-url> er
cd er
npm install
```

### 2. Create the database

Create a MySQL database (e.g. `electoralroll`) and import the schema
template, which also seeds a default admin user:

```bash
mysql -u <user> -p <database> < data/er_schema.sql
```

This creates the `tbler` (Electoral Roll members) and `tbluser` (application
logins) tables, and inserts one admin account:

- Email: `admin@example.com`
- Temporary password: `ChangeMe123!`

Log in with this account and change the password immediately via
*My Account* — the seeded password is a known placeholder, not a secret.

### 3. Configure the backend

Create `api/.config.json` with your database and SMTP details:

```json
{
    "servername": "localhost",
    "port": 3306,
    "username": "developer",
    "password": "your-db-password",
    "dbname": "electoralroll",
    "api": "http://localhost/api",
    "smtpServer": "smtp.server.com",
    "smtpPort": 465,
    "smtpUser": "user@email.com",
    "smtpPass": "password",
    "smtpFrom": "User Friendly Name",
    "smtpFromEmail": "user@email.com"
}
```

Every PHP endpoint starts with `include 'setup.php';`, which opens the
database connection, decodes the incoming JSON payload, and sets the CORS
headers so the Vite dev server is accepted regardless of which port it
starts on.

### 4. Configure the frontend

Create `public/.config.json` with the app's public settings (API base URL,
church name, logo, date format, etc.) — see the existing file in this
repo for the full set of keys.

### 5. Run

```bash
npm run dev
```

Vite serves the React frontend on its own port; the PHP API is served
separately by Apache/Laragon on `localhost:80`.

## License

Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International
(CC BY-NC-SA 4.0) — see [LICENSE](LICENSE).
