# FeePilot

A school fee management and payment analytics website. Built with Node.js, SQLite by default, optional PostgreSQL, and browser-native HTML, CSS and JavaScript.

## Run

Install Node.js 22.13 or later. From this folder run:

    npm install
    node server.js

Open http://127.0.0.1:3200 for the login preview. Select Enter Demo Dashboard to open /dashboard, or Create Account to save a fictional school profile. Set PORT to change the port. Node.js 22.13 or newer is required for the built-in SQLite module.

## Local SQLite database

Without DATABASE_URL, the app stores its ledger in data/feepilot.sqlite. On first run, it copies an existing data/ledger.json if present. Otherwise it creates fictional sample records. The original JSON file is left unchanged. Set FEE_DATA_DIR to use another storage directory. Stop and restart the app after updating its code.

## PostgreSQL on Render

Create a PostgreSQL database with your hosting provider. In the Render web service's Environment settings, add DATABASE_URL with the database connection string. Restart or redeploy the service. The application creates its ledger table and seeds fictional records on first use.

When DATABASE_URL is absent, the app uses local SQLite. Switching to PostgreSQL starts a separate ledger. Existing SQLite and JSON records are not migrated automatically to PostgreSQL. Back up any records you need before switching.

## Connect PostgreSQL locally in VS Code

Use Node.js 22.13 or newer. Copy .env.example to a new file named .env in this folder, then set DATABASE_URL to your PostgreSQL connection string. Run npm install and node server.js. Open Settings to see the active storage mode. With an empty DATABASE_URL, the app uses local SQLite storage.

The .env file is for your local environment. Do not upload it or share its contents. The application does not automatically import an existing JSON ledger into PostgreSQL.

## Sign-in preview

Open /welcome or select the Admin profile in the dashboard. This is a visual preview. The fields are disabled and the demo workspace has no account authentication. Use fictional data only. The application is not ready for real student or financial records.

## Workflows

- Overview shows billing-month totals, collection trends, risk tiers and recent invoices, with a shortcut to create an invoice.
- Students adds enrollment records.
- Students can also edit enrollment details while keeping existing invoice links.
- Fee invoices creates individual invoices or generates a fee category for an entire grade. Grade generation skips existing student/category/month combinations. Concessions reduce the payable amount. Filter by status and grade, search, export the current results to CSV, or open an invoice for its balance and payment history.
- Payments records full or partial settlements, exports the payment ledger to CSV and prints receipts using the browser print dialog.
- AI analytics trains a regularized logistic regression model on settled historical invoices when enough examples of both outcomes exist. Features use up to three prior settlements, their lateness and delay, and invoice amount. A baseline is used when training data is insufficient. The page includes risk scores, receivables aging and 30/60/90-day estimated collections. Invoice details show the prior payment history used for scoring.
- Reminders stores follow-up drafts locally.
- Parent preview displays a selected student's schedule and receipts.
- Settings changes the school name.

## Model and forecast limitations

The model is a demonstration estimator trained on a small dataset. Scores are not validated or calibrated. The outlook multiplies open balances by one minus estimated late-payment probability for invoices due by each horizon, including overdue invoices. It is a rough planning indicator, not a guaranteed collection forecast. Review circumstances individually and avoid punitive decisions based on scores.

## Scope

This is a single-user local prototype with SQLite or optional PostgreSQL persistence and whole-rupee amounts. The parent preview is a workspace view. Online payment processing, delivery of email/SMS, real account access, scheduled background jobs and production database deployment are not connected. Use fictional data for demonstrations. Production use requires a separate deployment and privacy review.

## Tests

    node --test

Tests cover invoice creation, concessions, partial payments, persistence, grade generation, model output and reminder drafts.

## Demo improvements

- Search students by name or admission number and filter by grade.
- Filter payments by inclusive start and end dates. CSV export follows the selected dates.
- Settings includes a persistent dark-mode preference for the dashboard.
- Settings can download a JSON fee-ledger backup and restore it after confirmation. Restore replaces students, invoices, payments, reminders and the ledger school setting. The separate school contact profile is excluded.
- The layout adapts to smaller screens, with horizontally scrollable tables.
- Save operations show confirmation messages.

The account screens are visual previews. The separate school contact profile is stored in data/school-profiles.sqlite. Saving it opens the dashboard. The fee ledger is stored in data/feepilot.sqlite by default. Use fictional data only.
