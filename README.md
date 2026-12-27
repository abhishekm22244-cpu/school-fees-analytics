# FeePilot

A local school fee management and payment analytics website. Built with Node.js and browser-native HTML, CSS and JavaScript. No package installation is required.

## Run

Install Node.js 20 or later. From this folder run:

    node server.js

Open http://127.0.0.1:3200. Set the PORT environment variable to change the port. The first run creates fictional records in data/ledger.json. Set FEE_DATA_DIR to use another storage directory.

## Workflows

- Overview shows billing-month totals, collection trends, risk tiers and recent invoices, with a shortcut to create an invoice.
- Students adds enrollment records.
- Fee invoices creates individual invoices or generates a fee category for an entire grade. Grade generation skips existing student/category/month combinations. Concessions reduce the payable amount. Filter by status and grade, search, export the current results to CSV, or open an invoice for its balance and payment history.
- Payments records full or partial settlements, exports the payment ledger to CSV and prints receipts using the browser print dialog.
- AI analytics trains a regularized logistic regression model on settled historical invoices when enough examples of both outcomes exist. Features use up to three prior settlements, their lateness and delay, and invoice amount. A baseline is used when training data is insufficient. The page includes risk scores, receivables aging and 30/60/90-day estimated collections. Invoice details show the prior payment history used for scoring.
- Reminders stores follow-up drafts locally.
- Parent preview displays a selected student's schedule and receipts.
- Settings changes the school name.

## Model and forecast limitations

The model is a demonstration estimator trained on a small dataset. Scores are not validated or calibrated. The outlook multiplies open balances by one minus estimated late-payment probability for invoices due by each horizon, including overdue invoices. It is a rough planning indicator, not a guaranteed collection forecast. Review circumstances individually and avoid punitive decisions based on scores.

## Scope

This is a single-user local prototype with JSON persistence and whole-rupee amounts. The parent preview is a workspace view. Online payment processing, delivery of email/SMS, real account access, scheduled background jobs and production database deployment are not connected. Use fictional data for demonstrations. Production use requires a separate deployment and privacy review.

## Tests

    node --test

Tests cover invoice creation, concessions, partial payments, persistence, grade generation, model output and reminder drafts.
