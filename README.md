# Hospital Revenue Assurance Platform

A frontend for digitizing revenue collection in hospitals that don't use an EMR. Every department adds charges to a patient's single account, and the patient pays once. A receipt with a QR code is issued that anyone can scan to verify.

> **Status:** frontend only. All data is mocked in the browser (localStorage) until the backend is connected. See [Backend integration](#backend-integration).

## Roles

| Role | Can do |
|---|---|
| **Admin** | See all users, create user accounts, approve and remove users, assign roles and departments, register service departments, register drugs and hospital services with prices |
| **Service staff** (Pharmacy, Lab, Radiology, etc.) | Register patients, add charges to a patient's account for their own department, view accounts, print receipts |
| **Cashier** | Register patients, clear a patient's bills. The only role that can clear bills |

## Patient and billing flow

1. A patient arrives. Name, phone number and email are taken and a unique patient ID is created.
2. At each service point (Pharmacy, Lab, Radiology...) staff add charges to the patient's account. Each department's charges are stored as a separate **bill** under the same patient. The patient is alerted by SMS and email.
3. The patient pays **once** for everything outstanding across all departments. Only a **cashier** can clear the account, entering the bank transfer reference.
4. One **receipt** is issued for the payment, listing the charges grouped by department. It is emailed to the patient and can be printed. It carries a QR code that opens a public verification page.
5. Payment records can be searched by patient ID, phone number or name.

### Data model

- **Bill**: charges raised by one department for one patient. Status is `pending` or `paid`.
- **Payment**: one transfer that clears all of a patient's pending bills. It has one receipt number.
- A patient can have many pending bills (one or more per department) but pays them in a single payment.

## Tech stack

- React + TypeScript (Vite)
- Tailwind CSS v4
- shadcn/ui (Radix)
- React Router
- qrcode.react, sonner, lucide-react

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:5173.

### Demo accounts

Sign-in is a demo picker with seeded users (no passwords yet): an Admin, a Pharmacy service staff member, a Cashier, and a Lab staff member who starts in the **pending** state so you can try the approval flow. Accounts created by the admin also appear on the picker.

The demo data includes patients who owe money in two departments, so you can try clearing a consolidated account.

To reset the demo data, open the browser console and run `localStorage.clear()`, then refresh.

## Project structure

```
src/
  App.tsx                  Layout, sidebar, login, routes
  components/
    kit.tsx                Shared UI pieces (stat cards, panels, status pills)
    ui/                    shadcn/ui components
  lib/
    store.tsx              MOCK DATA LAYER: replace with API calls
    utils.ts
  pages/
    DashboardPage.tsx      Collections chart, revenue by department, recent bills
    AdminPages.tsx         Users and roles, departments, drugs and services
    PatientsPage.tsx       Register and search patients
    BillsPage.tsx          Add charges, patient accounts, clear all, payment history
    ReceiptPage.tsx        Printable receipt with QR code
    VerifyPage.tsx         Public receipt verification (/verify/:receiptNo)
```

## Backend integration

`src/lib/store.tsx` holds all state and every data operation. Each function there maps to one backend call, so integration means replacing the body of each function with a request. The endpoints below are a suggestion to agree on with the backend developer.

| Store function | Suggested endpoint | Notes |
|---|---|---|
| `login` | `POST /auth/login` | |
| `createUser` | `POST /users` | Body: `name`, `email`, `role`, `departmentId`. Creates the account and emails a set-password link |
| `approveUser` | `PATCH /users/:id/approve` | For self-registered users |
| `removeUser` | `DELETE /users/:id` | |
| `setRole` | `PATCH /users/:id/role` | Body: `role`, `departmentId` |
| `addDepartment` | `POST /departments` | |
| `addCatalogItem` | `POST /catalog` | |
| `removeCatalogItem` | `DELETE /catalog/:id` | |
| `registerPatient` | `POST /patients` | Server generates the unique patient ID |
| `raiseBill` | `POST /bills` | Adds a department's charges to the patient's account and sends the SMS and email alert |
| `clearPatientBills` | `POST /patients/:id/clear` | Clears **all** of the patient's pending bills in one payment and returns the payment with one receipt number |
| receipt page | `GET /payments/:id` | Returns the payment and the bills it covers |
| receipt verification (`VerifyPage`) | `GET /receipts/:receiptNo/verify` | Public, no auth |
| lists (users, departments, catalog, patients, bills, payments) | `GET` on each collection | |

### Things the backend must handle

- **Authentication and role enforcement.** The frontend hides screens by role, but the API must enforce permissions itself. Service staff can only add charges for their own department, and only cashiers can call the clear endpoint.
- **Account creation.** When an admin creates a user, the backend sends the user a link to set their own password. The frontend never handles passwords.
- **Patient ID generation.** The frontend currently generates a random ID. It must be unique and server-generated.
- **Receipt number generation.** Same as above. It must be unique and unguessable.
- **Atomic clearing.** `clearPatientBills` must clear every pending bill and create the payment in a single transaction, and must reject a second clearing of the same bills.
- **SMS and email alerts** when charges are added, and the **receipt email** when an account is cleared.
- **Receipt verification.** The QR code points to `/verify/:receiptNo`. This page currently reads local data, so it only works in the same browser. It must call the verify endpoint instead.
- **Payment confirmation.** Today, clearing trusts the bank transfer reference typed by staff. That reference comes from the patient's bank and is the proof that money arrived. It should not be auto-generated, but the backend can strengthen the check. Options:
  - Give each patient account a payment reference (for example `HRAP-48213`) that the patient puts in the transfer narration, so incoming transfers can be matched to the account.
  - Use a payment provider (Paystack, Flutterwave, Monnify or similar) with virtual account numbers so payments confirm themselves and a bill can't be cleared without real money. The manual reference field would then become a fallback or be removed.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build |