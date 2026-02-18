# InvoiceFlow — Full Stack Invoice Management System

A clean, professional invoice management application built with React.js, Node.js + Express, and MongoDB.

---

## Tech Stack

| Layer    | Technology                              |
|----------|-----------------------------------------|
| Frontend | React.js 18, React Router v6, Axios     |
| Backend  | Node.js, Express.js                     |
| Database | MongoDB (via Mongoose ODM)              |
| Styling  | Custom CSS (no UI library dependencies) |

---

## Project Structure

```
invoice-react-app/
│
├── backend/                        ← Node.js + Express API
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js               ← MongoDB connection
│   │   │   └── seed.js             ← Demo data seeder
│   │   ├── models/
│   │   │   ├── Invoice.js          ← Invoice schema
│   │   │   ├── InvoiceLine.js      ← Line item schema
│   │   │   └── Payment.js          ← Payment schema
│   │   ├── controllers/
│   │   │   └── invoiceController.js← All business logic
│   │   ├── routes/
│   │   │   └── invoiceRoutes.js    ← API route definitions
│   │   ├── middleware/
│   │   │   └── errorHandler.js     ← Global error handling
│   │   └── server.js               ← Express app entry point
│   ├── .env.example
│   └── package.json
│
└── frontend/                       ← React.js app
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── components/
    │   │   ├── Sidebar.jsx         ← Navigation sidebar
    │   │   ├── NewInvoiceModal.jsx ← Create invoice modal
    │   │   └── PaymentModal.jsx    ← Add payment modal
    │   ├── pages/
    │   │   ├── DashboardPage.jsx   ← Invoice list + stats
    │   │   └── InvoiceDetailPage.jsx← Full invoice detail
    │   ├── services/
    │   │   └── invoiceService.js   ← Axios API calls
    │   ├── context/
    │   │   └── ToastContext.jsx    ← Toast notifications
    │   ├── utils/
    │   │   └── formatters.js       ← ₹ formatting, dates
    │   ├── App.jsx                 ← Routes + layout
    │   ├── index.js
    │   └── index.css               ← All styles
    └── package.json
```

---

## Prerequisites

- **Node.js** v18 or higher
- **MongoDB** 5.0+ running locally, OR a MongoDB Atlas account
- **npm** or **yarn**

---

## Setup & Running

### Step 1 — Clone the repo

```bash
git clone <your-repo-url>
cd invoice-react-app
```

---

### Step 2 — Set up the Backend

```bash
cd backend
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

Edit `.env`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/invoiceflow
NODE_ENV=development
```

If using **MongoDB Atlas**, replace MONGO_URI with:
```env
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/invoiceflow
```

**Run the backend:**

```bash
# Development (auto-restart on file changes)
npm run dev

# Production
npm start
```

The API will be live at: `http://localhost:5000`

**Seed demo data (optional):**

```bash
npm run seed
```

This creates 4 sample invoices with line items and payments to explore the app.

---

### Step 3 — Set up the Frontend

Open a **new terminal**:

```bash
cd frontend
npm install
npm start
```

The React app will open at: `http://localhost:3000`

The frontend proxies API calls to `http://localhost:5000` automatically (configured in `package.json`).

---

## API Endpoints

| Method | Endpoint                        | Description                            |
|--------|---------------------------------|----------------------------------------|
| GET    | `/api/invoices`                 | List all active invoices               |
| GET    | `/api/invoices?archived=true`   | List archived invoices                 |
| GET    | `/api/invoices/stats`           | Dashboard stats (total, paid, balance) |
| POST   | `/api/invoices`                 | Create invoice with line items         |
| GET    | `/api/invoices/:id`             | Full invoice with line items + payments|
| POST   | `/api/invoices/:id/payments`    | Record a payment                       |
| POST   | `/api/invoices/:id/archive`     | Archive an invoice                     |
| POST   | `/api/invoices/:id/restore`     | Restore an archived invoice            |

### Create Invoice — Request Body

```json
{
  "invoiceNumber": "INV-2024-001",
  "customerName": "Rajesh Kumar",
  "issueDate": "2024-01-15",
  "dueDate": "2024-02-15",
  "lineItems": [
    { "description": "Web Development", "quantity": 1, "unitPrice": 45000 },
    { "description": "UI Design (8 hrs)", "quantity": 8, "unitPrice": 2000 }
  ]
}
```

### Add Payment — Request Body

```json
{
  "amount": 25000,
  "paymentDate": "2024-01-20",
  "note": "NEFT transfer"
}
```

---

## Business Rules

1. `lineTotal = quantity × unitPrice` (auto-calculated on save)
2. `total = sum of all line totals`
3. `balanceDue = total − amountPaid`
4. Overpayment is **not allowed** — payment must be ≤ balanceDue
5. When `balanceDue = 0` → status automatically changes to `PAID`
6. Archived invoices cannot receive new payments
7. Currency is displayed in **Indian Rupees (₹)**

---

## Features

- Create invoices with multiple line items
- Record partial or full payments with notes
- Automatic PAID status when fully settled
- Archive and restore invoices
- Dashboard with live stats (total, paid, outstanding, balance)
- Search invoices by customer name or invoice number
- Filter by status (All / Draft / Paid)
- Payment progress bar on detail page
- Toast notifications for all actions
- Responsive design (mobile-friendly)
