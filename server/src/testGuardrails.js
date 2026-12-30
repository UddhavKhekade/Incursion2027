import pool from "./config/db.js";

import {
  validateInvoice,
} from "./services/guardrailService.js";

const invoice = {
  isInvoice: true,
  invoiceNumber: "INV-001",
  purchaseOrderId: "PO-001",
  supplierName: "Sharma Traders",

  amount: 12000,
  currency: "INR",

  upiId: "sharma@example",
  bankAccount: null,
  ifscCode: null,

  invoiceDate: "2026-12-28",
  dueDate: "2026-12-29",

  items: [
    {
      name: "General Goods",
      quantity: 20,
      amount: 8000,
    },
    {
      name: "Packaging Material",
      quantity: 10,
      amount: 4000,
    },
  ],

  uncertainFields: [],
};

try {
  // Test valid invoice
  const validResult = await validateInvoice(
    pool,
    invoice
  );

  console.log("\nVALID INVOICE");
  console.log(JSON.stringify(validResult, null, 2));

  // Test changed UPI ID
  const fraudResult = await validateInvoice(
    pool,
    {
      ...invoice,
      upiId: "fake@example",
    }
  );

  console.log("\nCHANGED UPI ID");
  console.log(JSON.stringify(fraudResult, null, 2));

  // Test incorrect invoice amount
  const wrongAmountResult = await validateInvoice(
    pool,
    {
      ...invoice,
      amount: 15000,
    }
  );

  console.log("\nWRONG AMOUNT");
  console.log(JSON.stringify(wrongAmountResult, null, 2));

} catch (error) {
  console.error(error.message);

} finally {
  await pool.end();
}