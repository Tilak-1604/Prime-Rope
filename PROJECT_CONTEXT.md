# Project Context: Business Hisab Management System

## 1. Overview & Objective

A production-oriented, real-world MERN business data management application built for a manufacturing business owner.
Its goal is to allow the business owner to reliably enter, manage, search, filter, analyze, and export business records with simplicity, speed, and financial accuracy.

### Core Modules & Sections
- **Primary Business Modules:**
  1. Purchase
  2. Expense
  3. Sales
  4. Karigar (Labour Management)
- **Additional Sections:**
  - Dashboard
  - Reports
  - Settings and Backup

---

## 2. Technology Stack

Use compatible, stable package versions.

### Frontend
- React.js with Vite
- JavaScript (ES6+)
- Tailwind CSS
- shadcn/ui
- Lucide React
- React Router
- TanStack Query
- Axios
- React Hook Form
- Zod
- Recharts

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- ExcelJS

---

## 3. Business Requirements & Financial Formulas

### 3.1 Purchase Module
Independent module for recording supplier purchases.
- **Fields:**
  - `date`: Current date by default, editable (Business timezone: `Asia/Kolkata`, display `DD/MM/YYYY`)
  - `partyName`: Supplier name (supports English & Gujarati text)
  - `itemName`: Item name (supports English & Gujarati text)
  - `weight`: Weight in kilograms (decimal support)
  - `rate`: Rate per kilogram (decimal support)
  - `totalAmount`: Calculated total
- **Formula:**
  - `Purchase Total = Weight × Rate`

### 3.2 Expense Module
Independent module for recording business expenses.
- **Fields:**
  - `date`: Current date by default, editable
  - `expenseName`: Expense name/description (supports English & Gujarati text)
  - `amount`: Expense amount (decimal support)

### 3.3 Sales Module
Records customer sales and per-transaction karigar labour earnings.
- **Fields:**
  - `date`: Current date by default, editable
  - `partyName`: Customer name (supports English & Gujarati text)
  - `itemName`: Item name (supports English & Gujarati text)
  - `weight`: Weight in kilograms (decimal support)
  - `sellingRate`: Selling rate per kilogram (decimal support)
  - `totalSalesAmount`: Calculated sales total
  - `labourRate`: Labour rate per kilogram (decided independently per sales entry, stored per transaction so future rate changes never affect historical records)
  - `labourAmount`: Calculated labour earnings
- **Formulas:**
  - `Sales Total = Weight × Selling Rate`
  - `Labour Amount = Weight × Labour Rate`

### 3.4 Karigar Module (Single-Karigar Labour Management)
- **Single-Karigar Rule:** There is only **one** karigar in the entire business. Do **not** implement multiple karigar management, employee management, or karigar selection.
- **Single Source of Truth:** Karigar labour income must come automatically from Sales records (`labourAmount`). Do **not** duplicate labour income in a separate collection. When sales records are created, edited, or deleted, related labour income must automatically reflect the change.
- **Withdrawals (Upad):**
  - `date`: Withdrawal date (current date by default, editable)
  - `amount`: Withdrawal amount
- **Calculations:**
  - `Total Labour Income = Sum of labour amounts from sales`
  - `Total Upad = Sum of withdrawal amounts`
  - `Pending Balance = Total Labour Income − Total Upad`
- **Validation/UX Rule:** Display a warning if a withdrawal exceeds the pending balance.

### 3.5 Dashboard
- **Summary Metrics:**
  - Total purchases
  - Total sales
  - Total expenses
  - Total labour cost
  - Total karigar withdrawals
  - Pending labour payment
  - Estimated business surplus
- **Visualizations & Activity:**
  - Purchase versus sales chart
  - Expense distribution
  - Monthly business trends
  - Recent transactions
  - Quick entry actions
- **Surplus Formula & Disclaimer:**
  - `Estimated Business Surplus = Total Sales − Total Purchase − Total Expense − Total Labour Cost`
  - **Do not** subtract withdrawals (`Upad`) again because labour cost is already included.
  - **Do not** represent estimated surplus as formal accounting profit, as inventory and other accounting adjustments are outside project scope.

---

## 4. Common Features Across Applicable Modules

- Create, read, update, and delete (CRUD)
- Search
- Date range filtering: Today, Yesterday, This Week, This Month, Last Month, This Year, All Time, and Custom Date Range
- Entity filtering: Party-wise, Item-wise, Expense name-wise
- Sorting
- Pagination
- Filtered totals and record count
- Excel export (`.xlsx` via ExcelJS)
- Autocomplete using previously entered names
- Duplicate entry warnings
- Delete confirmation dialogs
- Success and error notifications (toasts)
- Loading states, empty states, and error states
- Responsive design (desktop, tablet, mobile)
- Gujarati and English text input support (UTF-8 / Unicode compatible fonts & Excel export)
- Decimal weight and rate support

---

## 5. Application Constraints & Non-Goals

- **No Auth in V1:** No login, authentication, registration, JWT, user management, or role-based access control.
- **No Multiple Karigars:** Single karigar only.
- **No Inventory/Stock Management:** Outside project scope.
- **No Unnecessary Enterprise Features:** Intended for local or private access until authentication is added in a future version.
- **Localization & Formatting:**
  - Currency: Indian Rupees (`INR` / `₹`)
  - Date display format: `DD/MM/YYYY`
  - Business timezone: `Asia/Kolkata` (`IST`, UTC+05:30)
- **Financial Integrity:**
  - Use accurate decimal arithmetic (`decimal.js` with `precision: 20` and `ROUND_HALF_UP` rounding) paired with MongoDB `Decimal128` storage to avoid IEEE-754 floating-point drift.
  - **Rounding Rule:** All monetary amounts (`Purchase.total`, `Expense.amount`, `Sale.total`, `Sale.labourAmount`, `Withdrawal.amount`, aggregated sums, balances, and surplus) are rounded to **2 decimal places** using commercial half-up rounding (`ROUND_HALF_UP`). Weights and rates preserve input decimal precision in `Decimal128` and serialize cleanly as finite numbers in API JSON responses.
  - **Authoritative Server Calculation:** Backend is the authoritative source for all financial calculations. Zod request schemas strip derived fields (`total`, `labourAmount`), and Mongoose `pre('validate')` + `pre('findOneAndUpdate')` hooks always compute/recompute derived totals server-side.
- **Date Storage & Business Timezone (`Asia/Kolkata`):**
  - Transaction dates are normalized to the start of the corresponding `Asia/Kolkata` (`IST`, fixed `UTC+05:30`) calendar day (`00:00:00.000+05:30` stored as UTC `Date`) via `parseTransactionDate`, supporting `YYYY-MM-DD`, `DD/MM/YYYY`, and ISO timestamps while rejecting invalid calendar dates (e.g., Feb 30).
  - Date range filters (`today`, `yesterday`, `this_week` Mon–Sun, `this_month`, `last_month`, `this_year`, `all_time`, `custom`) compute exact inclusive UTC bounds for the `Asia/Kolkata` calendar day (`00:00:00.000+05:30` to `23:59:59.999+05:30`).

---

## 6. UI/UX Requirements

- Premium, professional, and minimal business management interface.
- **Prioritize:**
  - Simplicity & minimal navigation complexity
  - Fast data entry (keyboard-friendly, smart defaults, autocomplete)
  - Clear financial information & readable tables
  - Consistent spacing & accessible typography (including clean Gujarati script rendering)
  - Responsive layouts for non-technical business owners
- **Avoid:** Excessive animations, heavy gradients, unnecessary cards, and visual clutter.

---

## 7. Engineering & Development Rules

- Follow modular architecture and clean coding practices; create reusable components.
- Avoid unnecessary dependencies and overengineering.
- Keep existing working functionality intact across phases.
- Never hardcode business records into production pages.
- Use environment variables (`.env`) for configuration.
- Implement server-side validation and centralized error handling.
- Add MongoDB indexes where appropriate (e.g., `date`, `partyName`, `itemName`, `expenseName`).
- Preserve historical transaction values (e.g., per-entry `labourRate` and computed amounts).
- Use consistent API response structures.
- Write automated tests for financial calculations and core business rules.
- Document important implementation decisions.

### Phase-by-Phase Workflow
1. Before each phase, inspect existing files and understand the current implementation.
2. Implement only the requested phase scope cleanly.
3. After implementation, run relevant tests, lint checks, and builds, fixing any errors before completion.
4. Report at the end of each phase:
   - Implemented features
   - Files created or modified
   - Commands to run
   - Testing results
   - Remaining issues
   - Recommended next phase
