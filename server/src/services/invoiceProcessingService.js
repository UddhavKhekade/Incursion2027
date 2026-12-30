import pool from "../config/db.js";

import {
  validateInvoice,
} from "./guardrailService.js";

// Shared transaction lock for the single-shop prototype
export const PAYMENT_LOCK_KEY = 742026;

// Convert invalid or empty text fields to null
const safeText = (value) =>
  typeof value === "string" && value.trim()
    ? value.trim()
    : null;

// Validate monetary amount before database insertion
const safeAmount = (value) => {
  if (
    typeof value !== "number" &&
    typeof value !== "string"
  ) {
    return null;
  }

  const text = String(value).trim();

  if (
    !/^\d{1,10}(\.\d{1,2})?$/.test(text) ||
    Number(text) <= 0
  ) {
    return null;
  }

  return text;
};

// Validate date before inserting into PostgreSQL
const safeDate = (value) => {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return null;
  }

  const date = new Date(`${value}T00:00:00Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  return value;
};

// Main invoice processing function
export const processInvoice = async (
  invoice,
  fileHash
) => {
  const client = await pool.connect();

  try {
    // Start database transaction
    await client.query("BEGIN");

    // Prevent concurrent payment processing
    await client.query(
      "SELECT pg_advisory_xact_lock($1::BIGINT)",
      [PAYMENT_LOCK_KEY]
    );

    // Lock current weekly budget record
    await client.query(`
      SELECT week_start
      FROM public.weekly_budgets

      WHERE week_start = DATE_TRUNC(
        'week',
        NOW() AT TIME ZONE 'Asia/Kolkata'
      )::DATE

      FOR UPDATE
    `);

    // ==========================================
    // 1. RUN GUARDRAIL VALIDATION
    // ==========================================

    const validation = await validateInvoice(
      client,
      invoice,
      fileHash
    );

    let invoiceStatus;

    if (validation.decision === "PAY") {
      invoiceStatus = "PAYMENT_PENDING";

    } else if (validation.decision === "HOLD") {
      invoiceStatus = "HELD";

    } else {
      invoiceStatus = "BLOCKED";
    }

    // ==========================================
    // 2. SAVE INVOICE TO DATABASE
    // ==========================================

    const invoiceResult = await client.query(
      `
      INSERT INTO public.invoices
      (
        invoice_number,
        supplier_id,
        supplier_name,
        purchase_order_id,
        extracted_purchase_order_id,
        amount,
        upi_id,
        bank_account,
        ifsc_code,
        invoice_date,
        due_date,
        items,
        file_hash,
        extracted_data,
        validation_result,
        status
      )

      VALUES (
        $1, $2, $3, $4,
        $5, $6, $7, $8,
        $9, $10, $11, $12,
        $13, $14, $15, $16
      )

      RETURNING id
      `,
      [
        safeText(invoice.invoiceNumber),

        validation.supplierId,

        safeText(invoice.supplierName),

        validation.purchaseOrderId,

        safeText(invoice.purchaseOrderId),

        safeAmount(invoice.amount),

        safeText(invoice.upiId),

        safeText(invoice.bankAccount),

        safeText(invoice.ifscCode),

        safeDate(invoice.invoiceDate),

        safeDate(invoice.dueDate),

        JSON.stringify(
          Array.isArray(invoice.items)
            ? invoice.items
            : []
        ),

        fileHash,

        JSON.stringify(invoice),

        JSON.stringify(validation),

        invoiceStatus,
      ]
    );

    const invoiceId = invoiceResult.rows[0].id;

    // ==========================================
    // 3. RECORD VALIDATION DECISION
    // ==========================================

    await client.query(
      `
      INSERT INTO public.payment_logs
      (
        invoice_id,
        event,
        decision,
        reason,
        checks
      )

      VALUES ($1, $2, $3, $4, $5)
      `,
      [
        invoiceId,

        "VALIDATION_COMPLETED",

        validation.decision,

        validation.reason,

        JSON.stringify(validation.checks),
      ]
    );

    let payment = null;
    let approvalId = null;

    // ==========================================
    // 4. HANDLE HOLD DECISION
    // ==========================================

    if (validation.decision === "HOLD") {
      const approvalResult = await client.query(
        `
        INSERT INTO public.approvals
        (
          invoice_id,
          reason,
          status
        )

        VALUES ($1, $2, 'PENDING')

        RETURNING id
        `,
        [
          invoiceId,
          validation.reason,
        ]
      );

      approvalId = approvalResult.rows[0].id;

      // Update order only if it belongs to the matched supplier
      await client.query(
        `
        UPDATE public.purchase_orders

        SET status = 'AWAITING_PAYMENT'

        WHERE id = $1

        AND supplier_id = $2

        AND status = 'OPEN'
        `,
        [
          validation.purchaseOrderId,
          validation.supplierId,
        ]
      );

      console.log(
        `Invoice held for approval: ${invoiceId}`
      );
    }

    // ==========================================
    // 5. HANDLE PAY DECISION
    // ==========================================

    if (validation.decision === "PAY") {

      const amount = safeAmount(invoice.amount);

      // Additional safety check
      if (
        !validation.supplierId ||
        !validation.purchaseOrderId ||
        !validation.weekStart ||
        amount === null
      ) {
        throw new Error(
          "Required payment information is missing"
        );
      }

      // One payment key per purchase order
      const idempotencyKey =
        `PAY-${validation.purchaseOrderId}`;

      // Create pending sandbox payment
      const paymentResult = await client.query(
        `
        INSERT INTO public.payments
        (
          invoice_id,
          purchase_order_id,
          supplier_id,
          budget_week,
          amount,
          idempotency_key,
          status
        )

        VALUES (
          $1, $2, $3, $4, $5, $6, 'PENDING'
        )

        RETURNING id
        `,
        [
          invoiceId,
          validation.purchaseOrderId,
          validation.supplierId,
          validation.weekStart,
          amount,
          idempotencyKey,
        ]
      );

      const paymentId = paymentResult.rows[0].id;

      // ==========================================
      // LOCAL MOCK PAYMENT SIMULATOR
      // ==========================================

      // No real payment gateway is called
      const sandboxReference =
        `MOCK-UPI-${paymentId}`;

      await client.query(
        `
        UPDATE public.payments

        SET
          status = 'SUCCESS',
          sandbox_reference = $1

        WHERE id = $2
        AND status = 'PENDING'
        `,
        [
          sandboxReference,
          paymentId,
        ]
      );

      // Mark invoice as paid
      await client.query(
        `
        UPDATE public.invoices

        SET status = 'PAID'

        WHERE id = $1
        `,
        [invoiceId]
      );

      // Mark purchase order as paid
      const updatedOrder = await client.query(
        `
        UPDATE public.purchase_orders

        SET status = 'PAID'

        WHERE id = $1

        AND supplier_id = $2

        AND status IN (
          'OPEN',
          'AWAITING_PAYMENT'
        )
        `,
        [
          validation.purchaseOrderId,
          validation.supplierId,
        ]
      );

      if (updatedOrder.rowCount !== 1) {
        throw new Error(
          "Purchase order could not be marked as paid"
        );
      }

      // Record sandbox payment success
      await client.query(
        `
        INSERT INTO public.payment_logs
        (
          invoice_id,
          event,
          decision,
          reason
        )

        VALUES ($1, $2, $3, $4)
        `,
        [
          invoiceId,

          "SANDBOX_PAYMENT_SUCCESS",

          "PAY",

          `Mock payment of ₹${amount} recorded. No real funds moved.`,
        ]
      );

      invoiceStatus = "PAID";

      payment = {
        id: paymentId,
        amount: Number(amount),
        status: "SUCCESS",
        sandboxReference,
        sandbox: true,
      };

      console.log(
        `Sandbox payment completed: ${paymentId}`
      );
    }

    // BLOCK requires no payment or approval creation

    // Save all database operations
    await client.query("COMMIT");

    return {
      invoiceId,

      status: invoiceStatus,

      validationResult: validation,

      approvalId,

      payment,
    };

  } catch (error) {
    // Undo every database operation on failure
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error(
        "Rollback failed:",
        rollbackError.message
      );
    }

    console.error(
      "Invoice processing failed:",
      error.message
    );

    throw error;

  } finally {
    client.release();
  }
};