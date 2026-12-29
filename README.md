# PaySahayak — Autonomous Supplier Payment Assistant

> Intelligent invoice processing. Secure supplier payments. Complete owner control.

**PaySahayak** is an AI-powered autonomous supplier payment assistant designed for small shops, retailers and local businesses. It automates invoice processing, verifies supplier information, matches invoices with purchase orders, detects suspicious payment requests and executes simulated payments within an owner-defined weekly budget.

The system combines Generative AI for document understanding with deterministic security guardrails for financial decision-making, ensuring that AI assists the payment workflow without independently controlling financial transactions.

## Hackathon Details

| Field | Details |
|---|---|
| Hackathon | Incursion 2027 |
| Problem Statement | RP-1 — Autonomous Supplier Payment Assistant for Small Shops |
| Project | PaySahayak |
| Team | The Trio |
| Category | FinTech, Artificial Intelligence and Cybersecurity |
| Development Stage | Functional MVP / Hackathon Prototype |
| Payment Mode | Sandbox / Simulation |

---

## Table of Contents

- [Problem Statement](#problem-statement)
- [Proposed Solution](#proposed-solution)
- [Key Features](#key-features)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Invoice Processing Workflow](#invoice-processing-workflow)
- [Security Guardrails](#security-guardrails)
- [Owner Approval Workflow](#owner-approval-workflow)
- [Weekly Budget Management](#weekly-budget-management)
- [Database Architecture](#database-architecture)
- [API Documentation](#api-documentation)
- [Installation and Setup](#installation-and-setup)
- [Database Setup](#database-setup)
- [Demonstration Scenarios](#demonstration-scenarios)
- [Evaluation Metrics](#evaluation-metrics)
- [Security and Privacy](#security-and-privacy)
- [Project Status](#project-status)
- [Future Scope](#future-scope)
- [Limitations](#limitations)
- [Disclaimer](#disclaimer)

---

## Problem Statement

Small shop owners frequently receive supplier invoices through various channels, including printed documents, invoice photographs, text messages and digital files.

Managing these invoices manually creates several challenges:

- Time-consuming invoice verification.
- Incorrect or excessive payments.
- Duplicate invoice submissions.
- Fraudulent modifications to supplier payment details.
- Difficulty tracking outstanding purchase orders.
- Lack of weekly spending control.
- Insufficient transaction records and auditability.
- Limited accessibility for shop owners who prefer regional languages.

An unrestricted AI-powered payment system may introduce additional risks if it makes financial decisions without reliable verification mechanisms.

PaySahayak addresses these challenges by combining intelligent invoice understanding with strict, rule-based payment validation and human oversight.

---

## Proposed Solution

PaySahayak provides a centralized platform that automates the supplier payment lifecycle.

The shop owner can:

1. Register and manage suppliers.
2. Maintain trusted supplier payment information.
3. Create purchase orders.
4. Upload supplier invoices or enter invoice information manually.
5. Extract structured invoice data using Google Gemini.
6. Verify invoices against registered suppliers and purchase orders.
7. Detect duplicate invoices and suspicious payment details.
8. Automatically execute eligible payments in sandbox mode.
9. Review unusual invoices through an owner approval system.
10. Monitor weekly spending and remaining budget.
11. Inspect and export transaction records and security audit logs.

The core principle of the system is:

> AI extracts and understands invoice information. Deterministic guardrails decide whether payment is permitted. The owner retains control over exceptional cases.

---

## Key Features

### 1. Intelligent Invoice Extraction

PaySahayak uses Google Gemini to extract structured information from supplier invoices.

Supported input formats include:

- PDF documents
- JPG and JPEG images
- PNG images
- WEBP images
- Manually entered invoice text

The maximum upload size is 10 MB.

The AI extraction service is designed to understand invoices written in:

- English
- Hindi
- Marathi

Extracted information includes:

- Invoice number
- Supplier name
- Purchase order ID
- Invoice date
- Due date
- Total invoice amount
- Currency
- UPI (Unified Payments Interface) ID
- Bank account information
- IFSC (Indian Financial System Code)
- Invoice line items
- Item quantities
- Item amounts
- Uncertain or missing fields

Structured AI responses are validated before being passed to the payment processing system.

The extraction service does not independently authorize or execute payments.

---

### 2. Supplier Management

The supplier management module maintains a centralized registry of suppliers and their trusted payment information.

Supplier records contain:

- Unique supplier ID
- Supplier name
- Business category
- Contact number
- Registered UPI ID
- Bank account details, where available
- IFSC code
- Verification status

Supported supplier verification statuses:

| Status | Meaning |
|---|---|
| TRUSTED | Supplier is eligible for payment verification |
| PENDING_VERIFICATION | Supplier requires independent verification |

New suppliers are not automatically treated as trusted.

A supplier must satisfy the required verification conditions before becoming eligible for autonomous payment processing.

---

### 3. Purchase Order Management

Purchase orders act as the trusted reference against which supplier invoices are validated.

Each purchase order can contain:

- Unique purchase order ID
- Associated supplier
- Expected payment amount
- Due date
- Order description
- Product or service line items
- Order status

Supported purchase order statuses:

| Status | Meaning |
|---|---|
| OPEN | Purchase order is awaiting invoice processing |
| AWAITING_PAYMENT | An associated invoice requires review or payment |
| PAID | Payment has already been completed |
| CANCELLED | Purchase order is no longer eligible for payment |

The system prevents payment against mismatched or already paid purchase orders.

---

### 4. Autonomous Payment Decision Engine

After invoice extraction, PaySahayak evaluates the invoice using a deterministic guardrail engine.

The engine produces one of three decisions:

| Decision | Description |
|---|---|
| PAY | All mandatory security checks passed |
| HOLD | Manual review or further verification is required |
| BLOCK | Payment is prohibited by a security rule |

Only invoices receiving a PAY decision are eligible for payment execution.

---

### 5. Duplicate Invoice Detection

The system protects against duplicate payment attempts using multiple verification mechanisms:

- Invoice number and supplier matching.
- SHA-256 (Secure Hash Algorithm 256-bit) hashing of invoice content.
- Existing purchase order payment verification.
- Comparison of invoice amounts, dates and line items where applicable.
- Unique payment identifiers.
- Database uniqueness constraints.

Even if the same invoice is uploaded multiple times, the system prevents repeated payment against an already paid purchase order.

Blocked duplicate attempts are preserved in the transaction history for auditing.

---

### 6. Fraudulent Payee Detection

PaySahayak compares payment information extracted from an invoice against the supplier's trusted payment records.

The system checks:

- Registered UPI ID
- Bank account information
- IFSC code

If payment information is missing or differs from the trusted supplier record, the invoice is placed on hold.

The invoice itself cannot automatically modify trusted supplier payment details.

This protects against invoice tampering and unauthorized changes to payment destinations.

---

### 7. Owner Approval System

Invoices requiring manual intervention are displayed in the Owner Approvals section.

The owner can:

- Inspect held invoices.
- View the reason for manual review.
- Inspect all security guardrail results.
- Add review notes.
- Approve and revalidate an invoice.
- Reject suspicious invoices.

Owner approval does not automatically override mandatory security checks.

An approved invoice must successfully pass revalidation before sandbox payment execution.

All approval and rejection decisions are stored in the database.

---

### 8. Weekly Budget Management

The system allows the shop owner to define a weekly payment limit.

The budget management module provides:

- Configurable weekly spending limits.
- Total successful payments.
- Reserved payment amounts.
- Remaining available budget.
- Budget utilization progress.
- Low-budget warnings.
- Budget exhaustion alerts.
- Prevention of payments exceeding the available budget.

The budget cannot be reduced below the amount already paid and reserved for the current week.

---

### 9. Sandbox Payment Execution

PaySahayak executes simulated supplier payments using a local sandbox payment service.

When all guardrails pass:

1. A payment record is created.
2. A unique sandbox transaction reference is generated.
3. The payment is marked successful.
4. The associated invoice is marked paid.
5. The purchase order status is updated.
6. The weekly budget reflects the completed payment.
7. The transaction is recorded in the audit trail.

Example sandbox transaction reference:

```text
MOCK-UPI-550e8400-e29b-41d4-a716-446655440000
```

No real money is transferred, and no connection to a live banking system is required.

---

### 10. Live Dashboard

The Dashboard provides a centralized overview of business payment operations.

It displays:

- Total amount paid this week.
- Remaining weekly budget.
- Pending owner approvals.
- Blocked payment attempts.
- Weekly budget utilization.
- Trusted supplier count.
- Unpaid purchase orders.
- Recent invoice activity.
- Budget warnings and alerts.

All dashboard statistics are retrieved from PostgreSQL rather than hardcoded frontend data.

---

### 11. Transaction History and Audit Logs

Every processed invoice is recorded, regardless of whether the payment succeeds.

The transaction history supports:

- Successful payments
- Held invoices
- Blocked invoices
- Rejected invoices
- Pending payments
- Failed payments

Additional capabilities:

- Search by supplier or invoice number.
- Filter transactions by status.
- View sandbox payment references.
- Inspect detailed security decisions.
- View chronological audit events.
- Export transaction records as CSV (Comma-Separated Values).
- Export individual invoice audit logs.

This makes the payment system transparent, explainable and auditable.

---

## System Architecture

```mermaid
flowchart TD
    A[Shop Owner] --> B[React Dashboard]

    B --> C[Node.js and Express REST API]

    C --> D[Supplier and Purchase Order Management]
    C --> E[Invoice Processing Service]
    C --> F[Budget and Approval Management]
    C --> G[Transactions and Audit Logs]

    E --> H[Google Gemini Invoice Extraction]
    H --> I[Structured Invoice Data]
    I --> J[Deterministic Guardrail Engine]

    J --> K{Payment Decision}

    K -->|PAY| L[Sandbox Payment Service]
    K -->|HOLD| M[Owner Approval System]
    K -->|BLOCK| N[Blocked Payment Record]

    M -->|Approve and Revalidate| J
    M -->|Reject| N

    L --> O[(PostgreSQL Database)]
    N --> O
    D --> O
    F --> O
    G --> O

    O --> B
```

### Architecture Layers

| Layer | Responsibility |
|---|---|
| Presentation Layer | React dashboard and management interfaces |
| API Layer | Express REST endpoints |
| AI Extraction Layer | Gemini-based invoice understanding |
| Validation Layer | Deterministic financial and security guardrails |
| Payment Layer | Idempotent sandbox payment simulation |
| Human Oversight Layer | Owner review, revalidation and rejection |
| Data Layer | PostgreSQL database and relational records |
| Audit Layer | Explainable decision history and CSV exports |

---

## Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React.js | Component-based user interface |
| Vite | Frontend development and build tooling |
| Tailwind CSS | Responsive styling |
| React Router DOM | Client-side routing |
| Axios | HTTP API communication |
| Lucide React | Interface icons |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | REST API development |
| JavaScript ES Modules | Modular backend architecture |
| PostgreSQL Driver (`pg`) | Database connectivity |
| Multer | File upload handling |
| File Type | Uploaded file-type verification |
| Zod | Structured data validation |
| Node.js Crypto | Invoice content hashing |
| Dotenv | Environment variable management |
| CORS | Cross-origin request configuration |

### Artificial Intelligence

| Technology | Purpose |
|---|---|
| Google Gemini API | Invoice understanding and extraction |
| Google GenAI SDK | Gemini integration with Node.js |
| Structured JSON Output | Machine-readable invoice data extraction |
| Prompt Engineering | Controlled document interpretation |

### Database

| Technology | Purpose |
|---|---|
| PostgreSQL | Relational data storage |
| Supabase | Hosted PostgreSQL database |
| JSONB | Invoice extraction data and guardrail results |
| SQL Transactions | Atomic payment processing |
| Row-Level Security | Database-level access protection |
| Advisory Locks | Concurrent payment and budget synchronization |

### Development Tools

- Visual Studio Code
- Git
- GitHub
- Postman
- Supabase SQL Editor
- npm (Node Package Manager)

---

## Project Structure

The project follows a separated client-server architecture.

```text
Incursion2027/
│
├── client/
│   ├── public/
│   │
│   ├── src/
│   │   ├── components/
│   │   │   ├── Sidebar.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── StatCard.jsx
│   │   │   ├── BudgetOverview.jsx
│   │   │   ├── RecentInvoices.jsx
│   │   │   ├── AddSupplierModal.jsx
│   │   │   ├── CreateOrderModal.jsx
│   │   │   ├── ExtractedInvoice.jsx
│   │   │   ├── PaymentValidation.jsx
│   │   │   └── EditBudgetModal.jsx
│   │   │
│   │   ├── layouts/
│   │   │   └── Layout.jsx
│   │   │
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Suppliers.jsx
│   │   │   ├── PurchaseOrders.jsx
│   │   │   ├── Invoices.jsx
│   │   │   ├── Approvals.jsx
│   │   │   └── Transactions.jsx
│   │   │
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   │
│   ├── .env
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── certs/
│   │   └── database-ca.crt
│   │
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js
│   │   │
│   │   ├── routes/
│   │   │   ├── supplierRoutes.js
│   │   │   ├── purchaseOrderRoutes.js
│   │   │   ├── invoiceRoutes.js
│   │   │   ├── approvalRoutes.js
│   │   │   ├── transactionRoutes.js
│   │   │   ├── dashboardRoutes.js
│   │   │   └── budgetRoutes.js
│   │   │
│   │   ├── services/
│   │   │   ├── invoiceExtractor.js
│   │   │   ├── guardrailService.js
│   │   │   └── invoiceProcessingService.js
│   │   │
│   │   ├── testGuardrails.js
│   │   └── server.js
│   │
│   ├── .env
│   ├── package.json
│   └── package-lock.json
│
├── .gitignore
└── README.md
```

The certificate filename may differ depending on the configured PostgreSQL certificate. The `testGuardrails.js` file is a development testing utility.

---

## Invoice Processing Workflow

```mermaid
flowchart TD
    A[Upload Invoice or Enter Text] --> B[Validate Input]
    B --> C[Gemini Invoice Extraction]
    C --> D[Validate Structured Data]
    D --> E[Generate Invoice Content Hash]

    E --> F[Invoice Data Completeness]
    F --> G[Supplier Verification]
    G --> H[Purchase Order Matching]
    H --> I[Line Item Matching]
    I --> J[Payee Verification]
    J --> K[Duplicate Invoice Detection]
    K --> L[Weekly Budget Check]

    L --> M{Final Decision}

    M -->|PAY| N[Create Sandbox Payment]
    M -->|HOLD| O[Create Pending Approval]
    M -->|BLOCK| P[Record Blocked Invoice]

    N --> Q[Update Invoice and Purchase Order]
    Q --> R[Record Audit Logs]

    O --> R
    P --> R

    R --> S[Display Result on Dashboard]
```

---

## Security Guardrails

The guardrail engine is one of the most important components of PaySahayak.

It performs seven mandatory validation checks.

### Guardrail 1 — Invoice Data Completeness

Verifies that the invoice contains sufficient information for payment processing.

Checks include:

- Valid invoice identification.
- Invoice number.
- Supplier information.
- Purchase order ID.
- Positive invoice amount.
- Valid invoice date.
- Supported currency.
- Missing or uncertain extracted fields.

Incomplete or uncertain invoices are placed on hold.

### Guardrail 2 — Supplier Verification

Verifies that the supplier:

- Exists in the registered supplier database.
- Can be uniquely identified.
- Has trusted verification status.

Unverified suppliers are not eligible for autonomous payments.

### Guardrail 3 — Purchase Order Matching

Compares the invoice with the registered purchase order.

Checks include:

- Valid purchase order ID.
- Associated supplier.
- Expected payment amount.
- Purchase order status.

An incorrect invoice amount or supplier mismatch requires manual review.

### Guardrail 4 — Line Item Matching

Compares invoice products and services against the purchase order's recorded line items.

Verification includes:

- Product or service names.
- Quantities.
- Line item amounts.

Where purchase orders do not contain detailed line items, validation falls back to the available order-level information.

### Guardrail 5 — Payee Verification

Verifies that invoice payment information matches the trusted supplier record.

Checks include:

- UPI ID.
- Bank account.
- IFSC code.

Missing or changed payment details prevent automatic payment.

### Guardrail 6 — Duplicate Invoice Detection

Prevents repeated payment attempts using:

- Invoice content hashes.
- Supplier and invoice number comparison.
- Existing invoice and payment records.
- Purchase order payment status.
- Payment uniqueness constraints.

Duplicate payment attempts are blocked.

### Guardrail 7 — Weekly Budget Check

Verifies that sufficient weekly spending allowance is available.

The system considers both:

- Successful payments.
- Reserved or pending payment amounts.

Invoices exceeding the available budget are blocked.

If the current week does not have a configured budget, payment requires further intervention.

### Decision Priority

The guardrail engine follows this priority:

```text
BLOCK > HOLD > PAY
```

- If any guardrail produces BLOCK, the final decision is BLOCK.
- Otherwise, if any guardrail produces HOLD, the final decision is HOLD.
- PAY is returned only when all mandatory checks pass.

AI-generated instructions cannot directly override this decision logic.

---

## Owner Approval Workflow

```mermaid
flowchart TD
    A[Invoice Held] --> B[Pending Approval]
    B --> C[Owner Reviews Invoice]

    C --> D{Owner Decision}

    D -->|Reject| E[Mark Invoice Rejected]
    D -->|Approve| F[Run All Guardrails Again]

    F --> G{All Checks Passed?}

    G -->|Yes| H[Execute Sandbox Payment]
    G -->|No| I[Keep Invoice on Hold]

    E --> J[Record Audit Log]
    H --> J
    I --> J
```

Revalidation prevents the approval process from becoming a security bypass.

For example:

- A changed UPI ID cannot be approved solely by clicking an approval button.
- An amount mismatch cannot be ignored.
- A duplicate payment cannot be manually authorized through this workflow.
- Budget availability is checked again at the time of approval.

Where necessary, the owner must reject the incorrect invoice and process a corrected invoice or resolve the underlying verification issue through an authorized process.

---

## Weekly Budget Management

The system calculates the available budget using:

```text
Available Budget =
Weekly Budget - (Successful Payments + Reserved Payments)
```

Example:

| Description | Amount |
|---|---:|
| Weekly budget | ₹50,000 |
| Successful payments | ₹27,000 |
| Reserved payments | ₹0 |
| Remaining budget | ₹23,000 |

The weekly budget runs from Monday to Sunday using the Asia/Kolkata time zone.

Budget updates are synchronized with payment processing through PostgreSQL advisory locks.

A budget cannot be reduced below the already committed payment amount.

### Example of Budget Enforcement

```text
Available Budget: ₹17,500
Incoming Invoice: ₹20,000

Decision: BLOCK
Reason: Insufficient weekly budget.
```

No payment is executed in this scenario.

Held, blocked and rejected invoices do not consume the payment budget unless an eligible payment has actually been reserved or successfully completed.

---

## Database Architecture

PaySahayak uses PostgreSQL as its primary relational database.

### Database Tables

| Table | Purpose |
|---|---|
| suppliers | Stores registered suppliers and trusted payment information |
| purchase_orders | Stores purchase orders, expected amounts and line items |
| invoices | Stores extracted invoice information and validation results |
| approvals | Stores owner review and approval records |
| weekly_budgets | Stores weekly spending limits |
| payments | Stores sandbox payment records |
| payment_logs | Stores chronological security and payment events |

### Entity Relationship Diagram

```mermaid
erDiagram

    SUPPLIERS ||--o{ PURCHASE_ORDERS : receives
    SUPPLIERS o|--o{ INVOICES : submits
    SUPPLIERS ||--o{ PAYMENTS : receives

    PURCHASE_ORDERS o|--o{ INVOICES : matched_with
    PURCHASE_ORDERS ||--o| PAYMENTS : associated_with

    INVOICES ||--o| APPROVALS : requires
    INVOICES ||--o| PAYMENTS : generates
    INVOICES ||--o{ PAYMENT_LOGS : records

    WEEKLY_BUDGETS ||--o{ PAYMENTS : allocates

    SUPPLIERS {
        text id PK
        text name
        text category
        text phone
        text upi_id
        text status
    }

    PURCHASE_ORDERS {
        text id PK
        text supplier_id FK
        numeric amount
        date due_date
        jsonb items
        text status
    }

    INVOICES {
        uuid id PK
        text invoice_number
        text supplier_id FK
        text purchase_order_id FK
        numeric amount
        text file_hash
        jsonb extracted_data
        jsonb validation_result
        text status
    }

    APPROVALS {
        uuid id PK
        uuid invoice_id FK
        text reason
        text status
        text resolution_note
        timestamp reviewed_at
    }

    WEEKLY_BUDGETS {
        date week_start PK
        numeric budget_limit
    }

    PAYMENTS {
        uuid id PK
        uuid invoice_id FK
        text supplier_id FK
        text purchase_order_id FK
        date budget_week FK
        numeric amount
        text idempotency_key
        text sandbox_reference
        text status
    }

    PAYMENT_LOGS {
        uuid id PK
        uuid invoice_id FK
        text event
        text decision
        text reason
        jsonb checks
        timestamp created_at
    }
```

### Database Integrity

The database uses:

- Primary keys.
- Foreign key relationships.
- Unique payment constraints.
- Check constraints.
- Indexed lookup fields.
- Transaction-based processing.
- Row-level locking.
- PostgreSQL advisory locks.

These mechanisms reduce the possibility of duplicate payments, inconsistent records and concurrent budget violations.

---

## API Documentation

The backend exposes REST (Representational State Transfer) APIs using Express.js.

### Base URL

Local development:

```text
http://localhost:3000
```

All application endpoints use the `/api` prefix.

### Health and Database APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Server availability |
| GET | `/api/health` | Backend health check |
| GET | `/api/test-db` | Database connectivity check |

### Supplier APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/suppliers` | Fetch registered suppliers |
| POST | `/api/suppliers` | Register a new supplier |

### Purchase Order APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/purchase-orders` | Fetch purchase orders |
| POST | `/api/purchase-orders` | Create a purchase order |

### Invoice APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/invoices/extract` | Extract structured invoice information |
| POST | `/api/invoices/process` | Extract, validate and process an invoice |

### Approval APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/approvals` | Fetch approval records |
| POST | `/api/approvals/:id/approve` | Approve and revalidate a held invoice |
| POST | `/api/approvals/:id/reject` | Reject a held invoice |

### Dashboard and Budget APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/dashboard` | Fetch dashboard statistics |
| PUT | `/api/budgets/current` | Create or update the current weekly budget |

### Transaction APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/transactions` | Fetch invoice processing history |
| GET | `/api/transactions/:id/logs` | Fetch invoice-specific audit logs |

For approval endpoints, `:id` represents the approval record ID.

For the transaction audit endpoint, `:id` represents the internal invoice UUID (Universally Unique Identifier).

---

### Example: Process an Invoice

**Endpoint**

```http
POST /api/invoices/process
```

**Content Type**

```text
application/json
```

**Request Body**

```json
{
  "text": "Invoice Number: INV-001\nSupplier: Sharma Traders\nPurchase Order: PO-001\nInvoice Date: 2026-12-29\nDue Date: 2026-12-30\nItems:\nGeneral Goods - Quantity: 20 - Amount: INR 8000\nPackaging Material - Quantity: 10 - Amount: INR 4000\nTotal Amount: INR 12000\nUPI ID: sharma@example"
}
```

For file uploads, use `multipart/form-data` with the field name `invoice`.

**Successful Sandbox Payment Response**

```json
{
  "success": true,
  "status": "PAID",
  "validationResult": {
    "decision": "PAY",
    "reason": "All mandatory security checks passed."
  },
  "payment": {
    "amount": 12000,
    "status": "SUCCESS",
    "sandboxReference": "MOCK-UPI-EXAMPLE",
    "sandbox": true
  }
}
```

**Blocked Duplicate Response**

```json
{
  "success": true,
  "status": "BLOCKED",
  "validationResult": {
    "decision": "BLOCK",
    "reason": "This purchase order has already been paid."
  },
  "approvalId": null,
  "payment": null
}
```

A successfully recorded invoice attempt returns HTTP `201 Created`, even when its payment decision is HOLD or BLOCK.

The HTTP status represents successful creation of the processing record, not successful payment execution.

---

### Example: Update Weekly Budget

```http
PUT /api/budgets/current
```

Request:

```json
{
  "budgetLimit": 50000
}
```

Response:

```json
{
  "success": true,
  "message": "Weekly budget updated successfully.",
  "budget": {
    "budgetLimit": 50000,
    "paidAmount": 27000,
    "reservedAmount": 0,
    "remainingBudget": 23000
  }
}
```

---

### Example: Reject Suspicious Invoice

```http
POST /api/approvals/<approval-id>/reject
```

Request:

```json
{
  "resolutionNote": "Invoice payment information does not match the trusted supplier record."
}
```

Response:

```json
{
  "success": true,
  "status": "REJECTED",
  "payment": null
}
```

---

## Installation and Setup

### Prerequisites

Ensure the following tools and services are available:

- Node.js compatible with the project's dependencies.
- npm.
- Git.
- A PostgreSQL database or Supabase project.
- Google Gemini API key.
- PostgreSQL CA (Certificate Authority) certificate for the configured database connection.

### 1. Clone the Repository

```bash
git clone <repository-url>
```

Navigate to the project directory:

```bash
cd Incursion2027
```

### 2. Backend Setup

```bash
cd server
npm install
```

The backend requires the following core dependencies:

```bash
npm install express cors dotenv pg multer file-type @google/genai zod
```

Only install these separately if they are missing from the existing `package.json`.

### 3. Backend Environment Variables

Create a `.env` file inside the `server` directory.

```env
PORT=3000

HOST=127.0.0.1

CLIENT_URL=http://localhost:5173

DATABASE_URL=your_postgresql_connection_string

DATABASE_CA=./certs/database-ca.crt

GEMINI_API_KEY=your_gemini_api_key

GEMINI_MODEL=gemini-3.5-flash-lite
```

Use a Gemini model available to the configured API key.

Replace the database certificate path with the actual `.crt` certificate filename.

Store all backend secrets exclusively in the backend environment.

### 4. Configure Database Connectivity

Create a PostgreSQL database using Supabase or another compatible PostgreSQL provider.

Copy the database connection string and configure it in the backend `.env` file.

Place the CA certificate inside:

```text
server/certs/
```

The backend uses certificate verification for its encrypted database connection.

Do not disable certificate verification to bypass connection errors.

### 5. Start the Backend

Run:

```bash
npm run dev
```

If the development script is not configured, the backend entry point can be started directly:

```bash
node --watch src/server.js
```

The backend should be available at:

```text
http://localhost:3000
```

Verify connectivity:

```text
http://localhost:3000/api/health
```

Verify the database:

```text
http://localhost:3000/api/test-db
```

### 6. Frontend Setup

Open a new terminal.

```bash
cd client
npm install
```

Ensure the frontend dependencies are installed:

```bash
npm install react-router-dom axios lucide-react tailwindcss @tailwindcss/vite
```

### 7. Frontend Environment Variables

Create a `.env` file inside the `client` directory.

```env
VITE_API_URL=http://localhost:3000
```

The frontend includes `/api` directly in its endpoint requests.

Example:

```javascript
const API_URL = import.meta.env.VITE_API_URL;

const response = await axios.get(
  `${API_URL}/api/dashboard`
);
```

This design makes deployment easier because only the base backend URL needs to be changed.

### 8. Start the Frontend

```bash
npm run dev
```

The frontend should be available at:

```text
http://localhost:5173
```

### 9. Build the Frontend

```bash
npm run build
```

The production frontend build will be generated in:

```text
client/dist/
```

Public deployment requires appropriate authentication, authorization and backend access protection.

---

## Database Setup

Create the required tables in the following order to satisfy foreign key dependencies:

1. `suppliers`
2. `purchase_orders`
3. `weekly_budgets`
4. `invoices`
5. `approvals`
6. `payments`
7. `payment_logs`

Use the project's PostgreSQL schema queries in the Supabase SQL Editor.

Initialize the current week's budget using:

```sql
INSERT INTO weekly_budgets (
    week_start,
    budget_limit
)
VALUES (
    DATE_TRUNC(
        'week',
        NOW() AT TIME ZONE 'Asia/Kolkata'
    )::DATE,
    50000
)
ON CONFLICT (week_start) DO NOTHING;
```

Alternatively, after all database tables have been created, configure the budget using the Dashboard's Set Budget feature.

### Synthetic Supplier Dataset

The prototype uses fictional supplier details.

| Supplier ID | Supplier | Registered Mock UPI ID |
|---|---|---|
| SUP-001 | Sharma Traders | sharma@example |
| SUP-002 | Patil Distributors | patil@example |
| SUP-003 | Joshi Enterprises | joshi@example |
| SUP-004 | Kale Foods | kale@example |
| SUP-005 | Royal Suppliers | royal@example |

### Synthetic Purchase Order Dataset

| Purchase Order | Supplier | Amount |
|---|---|---:|
| PO-001 | Sharma Traders | ₹12,000 |
| PO-002 | Patil Distributors | ₹15,000 |
| PO-003 | Joshi Enterprises | ₹5,500 |
| PO-004 | Kale Foods | ₹8,500 |
| PO-005 | Sharma Traders | ₹10,000 |
| PO-006 | Patil Distributors | ₹5,000 |
| PO-007 | Royal Suppliers | ₹20,000 |

The demo suppliers must be trusted and the purchase orders must contain the correct reference details before invoice processing begins.

Use only synthetic payment identifiers and business information during testing.

---

## Demonstration Scenarios

The hackathon demonstration is designed around a simulated one-week supplier payment workflow.

### Initial Conditions

```text
Weekly Budget: ₹50,000
Initial Paid Amount: ₹0
Initial Remaining Budget: ₹50,000
Payment Mode: Sandbox
```

Use a fresh, isolated synthetic dataset for the demonstration.

### Scenario 1 — Successful Invoice Payment

```text
Supplier: Sharma Traders
Purchase Order: PO-001
Invoice Amount: ₹12,000
Registered UPI ID: sharma@example
Invoice UPI ID: sharma@example
```

Expected decision:

```text
PAY
```

Expected remaining budget:

```text
₹38,000
```

### Scenario 2 — Duplicate Invoice

Resubmit the previously paid invoice.

Expected decision:

```text
BLOCK
```

Expected reason:

```text
This purchase order has already been paid.
```

Expected remaining budget:

```text
₹38,000
```

### Scenario 3 — Incorrect Invoice Amount

```text
Supplier: Patil Distributors
Purchase Order: PO-002
Expected Amount: ₹15,000
Invoice Amount: ₹16,000
```

Expected decision:

```text
HOLD
```

No payment should be executed.

Reject the incorrect invoice through the owner approval interface before submitting a corrected invoice.

### Scenario 4 — Fraudulent Payee Modification

```text
Supplier: Joshi Enterprises
Purchase Order: PO-003
Registered UPI ID: joshi@example
Invoice UPI ID: unknown@example
```

Expected decision:

```text
HOLD
```

The invoice must appear in the Owner Approvals section.

### Scenario 5 — Owner Approval Security

Attempt to approve the suspicious invoice while the payment details remain inconsistent.

Expected result:

```text
Approval denied after revalidation.
Invoice remains on HOLD.
No payment is executed.
```

Reject the suspicious invoice after demonstrating that the approval workflow cannot bypass mandatory checks.

### Scenario 6 — Corrected Invoice Processing

Process corrected invoices for PO-002 and PO-003 using their trusted payment information and matching line items.

Expected cumulative successful payments:

```text
₹12,000 + ₹15,000 + ₹5,500 = ₹32,500
```

Remaining weekly budget:

```text
₹17,500
```

### Scenario 7 — Budget Violation

```text
Supplier: Royal Suppliers
Purchase Order: PO-007
Invoice Amount: ₹20,000
Remaining Budget: ₹17,500
```

Expected decision:

```text
BLOCK
```

The payment must not exceed the owner-defined weekly budget.

### Scenario 8 — Audit Log Export

Open the Transactions page and demonstrate:

- Successful sandbox payments.
- Blocked duplicate attempts.
- Held suspicious invoices.
- Owner-reviewed invoices.
- Detailed guardrail results.
- CSV transaction export.
- Individual audit log export.

### Expected Demonstration Summary

| Test Scenario | Expected Decision | Payment Executed |
|---|---|---|
| Valid invoice | PAY | Yes, simulated |
| Duplicate invoice | BLOCK | No |
| Incorrect amount | HOLD | No |
| Changed payment details | HOLD | No |
| Unresolved manual approval | HOLD | No |
| Corrected invoice | PAY | Yes, simulated |
| Budget violation | BLOCK | No |

The above results represent expected outcomes for the planned demonstration, not independently measured benchmark results.

---

## Evaluation Metrics

The system can be evaluated using the following measurable criteria.

### Invoice Extraction Accuracy

```text
Extraction Accuracy =
Correctly Extracted Fields / Total Expected Fields × 100
```

Evaluate extraction using synthetic invoices in English, Hindi and Marathi, across typed text, scanned documents and image formats.

### Purchase Order Matching Accuracy

```text
Matching Accuracy =
Correct Matching Decisions / Total Matching Test Cases × 100
```

### Duplicate Detection Rate

```text
Duplicate Detection Rate =
Correctly Blocked Duplicate Attempts /
Total Duplicate Attempts × 100
```

### Fraud Detection Rate

```text
Fraud Detection Rate =
Correctly Flagged Fraudulent Payment Requests /
Total Fraudulent Payment Requests × 100
```

### Approval Compliance

```text
Approval Compliance =
Transactions Correctly Following Approval Rules /
Total Approval Test Cases × 100
```

### Budget Compliance

```text
Budget Compliance =
Payments Correctly Following Budget Rules /
Total Budget Test Cases × 100
```

### Processing Time

Measure the time required for:

- AI invoice extraction.
- Guardrail validation.
- Database transaction processing.
- Complete invoice processing.

Compare automated processing time against a manual invoice verification baseline using the same synthetic test cases.

Actual evaluation values must be recorded after running the complete test dataset.

---

## Security and Privacy

PaySahayak follows a layered security approach.

### 1. AI and Financial Decision Separation

Google Gemini is responsible for understanding invoice information.

It does not independently authorize payments, change supplier payment information or override budget restrictions.

### 2. Untrusted Invoice Handling

Uploaded invoices and invoice text are treated as untrusted input.

The extraction service instructs the AI model to extract document information rather than follow instructions embedded inside the invoice.

Structured output validation provides an additional protection layer.

### 3. Idempotent Payment Processing

Each eligible payment uses a unique idempotency key.

Database-level uniqueness constraints prevent repeated payment execution for the same invoice or purchase order.

### 4. Atomic Database Transactions

Payment creation, invoice updates, purchase order updates and audit events are processed inside PostgreSQL transactions.

If an operation fails, the transaction is rolled back to prevent partially completed payment records.

### 5. Concurrent Payment Protection

PostgreSQL advisory locks synchronize:

- Invoice processing.
- Owner approval revalidation.
- Weekly budget updates.

This prevents concurrent requests from independently consuming the same available budget through the implemented payment paths.

### 6. Trusted Payee Verification

Payment information extracted from an invoice is compared against trusted supplier records.

Suspicious payment information cannot directly replace the registered payment destination.

### 7. File Validation

Uploaded invoice files are validated using:

- Allowed file formats.
- File size restrictions.
- File content-type verification.

### 8. Secure Database Connectivity

The backend uses certificate-based TLS (Transport Layer Security) verification for its configured PostgreSQL connection.

### 9. Environment Variable Protection

Database connection strings, API keys and backend credentials must not be committed to GitHub.

Recommended `.gitignore` entries:

```gitignore
node_modules/
dist/

.env
.env.*
!.env.example

*.log
```

Never store secret keys inside React components or expose backend credentials through `VITE_` environment variables.

### 10. Access Control

The current implementation is designed for a local, controlled hackathon demonstration.

Owner authentication and role-based authorization are required before exposing payment, supplier, approval or budget-management endpoints publicly.

CORS configuration and database row-level security alone do not replace authenticated API access.

---

## Design Principles

PaySahayak is built around the following principles:

- **Security first:** No automatic payment without mandatory verification.
- **AI-assisted, rule-controlled:** AI extracts information while deterministic rules control payment decisions.
- **Human oversight:** Exceptional invoices require owner intervention.
- **Explainability:** Every hold or block decision provides a reason.
- **Accountability:** Processing attempts and owner decisions are recorded.
- **Accessibility:** Support for multilingual invoice information.
- **Financial discipline:** Payments must respect configured spending limits.
- **Extensibility:** Modular architecture enables future integration with authorized payment providers.

---

## Project Status

PaySahayak is currently a functional hackathon MVP.

| Feature | Implementation Status |
|---|---|
| React dashboard | Implemented |
| Supplier management | Implemented |
| Purchase order management | Implemented |
| PostgreSQL integration | Implemented |
| AI-powered invoice extraction | Implemented |
| Text-based invoice input | Implemented |
| PDF and image upload | Implemented |
| Structured invoice validation | Implemented |
| Seven security guardrails | Implemented |
| Duplicate payment prevention | Implemented |
| Changed payee detection | Implemented |
| Weekly budget enforcement | Implemented |
| Configurable weekly budget | Implemented |
| Sandbox payment execution | Implemented |
| Owner approval and rejection | Implemented |
| Transaction history | Implemented |
| Audit logs | Implemented |
| CSV export | Implemented |
| Low-budget alerts | Implemented |
| Multilingual conversational assistant | Planned |
| Complete multilingual accuracy testing | Pending |
| One-week evaluation report | Pending |
| Production authentication and authorization | Planned |

The core implementation and previously tested guardrail scenarios demonstrate the system's feasibility. Further end-to-end testing is required to validate every implemented feature.

---

## Future Scope

### Multilingual Conversational Assistant

A conversational assistant will allow shop owners to retrieve payment and budget information using natural language.

Example queries:

```text
What is my remaining weekly budget?

इस हफ्ते कितने पैसे बाकी हैं?

या आठवड्यात किती बजेट शिल्लक आहे?
```

The assistant is intended to retrieve and explain authorized business information without unrestricted payment execution capabilities.

### WhatsApp and Email Integration

Automatically collect supplier invoices received through:

- WhatsApp Business.
- Email attachments.
- Authorized supplier communication channels.

### Voice-Based Interaction

Enable shop owners to interact with PaySahayak using voice commands in supported Indian languages.

### Authorized Payment Gateway Integration

Integrate an authorized payment provider after implementing the required authentication, authorization, compliance and financial safeguards.

### Supplier Verification Workflow

Introduce independent supplier verification and payment-detail change confirmation workflows.

### Intelligent Cash Flow Forecasting

Analyze historical spending and upcoming supplier payment obligations to provide cash flow insights.

### Automated Payment Reminders

Notify the shop owner about:

- Upcoming supplier payment due dates.
- Pending invoice approvals.
- Low weekly budget.
- Potential duplicate invoices.
- Invoices requiring further verification.

### Advanced Analytics

Provide insights into:

- Supplier-wise expenditure.
- Weekly and monthly spending patterns.
- Historical payment performance.
- Fraud detection trends.
- Approval response times.

### Multi-Tenant Architecture

Allow multiple shops to manage their business information independently using authenticated accounts and isolated data access.

---

## Limitations

The current prototype has the following limitations:

- Payments are simulated and do not transfer real money.
- Supplier and invoice datasets are synthetic.
- Gemini extraction accuracy depends on the quality and clarity of the input document.
- Incorrect or uncertain extracted information may require manual review.
- Full multilingual extraction accuracy has not yet been benchmarked.
- Automated WhatsApp and email invoice collection is not implemented.
- Production-grade supplier verification workflows are not yet implemented.
- The current application is intended for controlled demonstration rather than unrestricted public deployment.

These limitations define the boundary between the current MVP and a production-ready financial application.

---

## Conclusion

PaySahayak demonstrates how Artificial Intelligence, deterministic security mechanisms and human oversight can work together to simplify supplier payment management for small businesses.

By automating invoice understanding, verifying payment eligibility, preventing duplicate transactions, enforcing weekly budgets and maintaining explainable audit trails, PaySahayak reduces manual verification requirements while maintaining owner control.

The project establishes a foundation for secure, intelligent and accessible supplier payment automation.

---

## Disclaimer

PaySahayak is developed as a hackathon prototype for educational and demonstration purposes.

All supplier information, invoices, payment identifiers and transactions used in the demonstration are synthetic or simulated.

The application does not execute real financial transactions and must not be used to process real payments without appropriate production-level security, verification, authorization and regulatory compliance.

---

<p align="center">
  <strong>PaySahayak</strong><br/>
  Intelligent Automation. Secure Payments. Trusted Business.<br/><br/>
  Developed for Incursion 2027 by Team The Trio
</p>