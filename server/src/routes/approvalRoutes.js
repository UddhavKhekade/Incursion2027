import express from "express";
import pool from "../config/db.js";

import { validateInvoice } from "../services/guardrailService.js";
import { PAYMENT_LOCK_KEY } from "../services/invoiceProcessingService.js";

const router = express.Router();

// GET ALL APPROVALS
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        a.id,
        a.invoice_id AS "invoiceId",
        i.invoice_number AS "invoiceNumber",
        i.supplier_name AS supplier,
        i.extracted_purchase_order_id AS "purchaseOrderId",
        i.amount,
        a.reason,
        a.status,
        i.status AS "invoiceStatus",
        i.validation_result AS "validationResult",
        a.resolution_note AS "resolutionNote",
        a.created_at AS "createdAt",
        a.reviewed_at AS "reviewedAt"

      FROM approvals a

      JOIN invoices i
        ON a.invoice_id = i.id

      ORDER BY
        CASE WHEN a.status = 'PENDING' THEN 0 ELSE 1 END,
        a.created_at DESC
    `);

    const approvals = result.rows.map((approval) => ({
      ...approval,

      amount:
        approval.amount === null
          ? null
          : Number(approval.amount),

      checks: approval.validationResult?.checks || [],
    }));

    return res.status(200).json({
      success: true,
      approvals,
    });
  } catch (error) {
    console.error("Fetch approvals error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch approvals.",
    });
  }
});

// COMMON APPROVAL AND REJECTION HANDLER
const reviewApproval = (action) => async (req, res) => {
  const { id } = req.params;
  const resolutionNote = req.body?.resolutionNote ?? "";

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidPattern.test(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid approval ID.",
    });
  }

  if (
    typeof resolutionNote !== "string" ||
    resolutionNote.length > 1000
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid resolution note.",
    });
  }

  let client;

  try {
    client = await pool.connect();

    await client.query("BEGIN");

    // Prevent concurrent payment processing.
    await client.query(
      "SELECT pg_advisory_xact_lock($1::BIGINT)",
      [PAYMENT_LOCK_KEY]
    );

    // Fetch and lock the approval and invoice.
    const approvalResult = await client.query(
      `
      SELECT
        a.id AS approval_id,
        a.status AS approval_status,
        i.*

      FROM approvals a

      JOIN invoices i
        ON a.invoice_id = i.id

      WHERE a.id = $1

      FOR UPDATE OF a, i
      `,
      [id]
    );

    if (approvalResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Approval not found.",
      });
    }

    const invoice = approvalResult.rows[0];

    if (
      invoice.approval_status !== "PENDING" ||
      invoice.status !== "HELD"
    ) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,
        message: "This approval has already been processed.",
      });
    }

    // REJECT INVOICE
    if (action === "reject") {
      const note =
        resolutionNote.trim() || "Rejected by the owner.";

      await client.query(
        `
        UPDATE approvals

        SET
          status = 'REJECTED',
          resolution_note = $1,
          reviewed_at = NOW()

        WHERE id = $2
        `,
        [note, id]
      );

      await client.query(
        `
        UPDATE invoices
        SET status = 'REJECTED'
        WHERE id = $1
        `,
        [invoice.id]
      );

      // Reopen the purchase order only when no other
      // pending invoice or payment exists.
      await client.query(
        `
        UPDATE purchase_orders po

        SET status = 'OPEN'

        WHERE po.id = $1
          AND po.status = 'AWAITING_PAYMENT'

          AND NOT EXISTS (
            SELECT 1 FROM invoices i
            WHERE i.purchase_order_id = po.id
              AND i.status IN ('HELD', 'PAYMENT_PENDING')
          )

          AND NOT EXISTS (
            SELECT 1 FROM payments p
            WHERE p.purchase_order_id = po.id
              AND p.status IN ('PENDING', 'SUCCESS')
          )
        `,
        [invoice.purchase_order_id]
      );

      // Record the rejection in the audit log.
      await client.query(
        `
        INSERT INTO payment_logs
          (invoice_id, event, decision, reason)

        VALUES ($1, $2, $3, $4)
        `,
        [
          invoice.id,
          "OWNER_REJECTED",
          "BLOCK",
          note,
        ]
      );

      await client.query("COMMIT");

      return res.status(200).json({
        success: true,
        message: "Invoice rejected successfully.",
        approvalId: id,
        invoiceId: invoice.id,
        status: "REJECTED",
        payment: null,
      });
    }

    // APPROVE AND REVALIDATE INVOICE

    // Lock the current weekly budget.
    await client.query(`
      SELECT week_start

      FROM weekly_budgets

      WHERE week_start =
        DATE_TRUNC(
          'week',
          NOW() AT TIME ZONE 'Asia/Kolkata'
        )::DATE

      FOR UPDATE
    `);

    // Run all guardrails again using the stored invoice.
    const validation = await validateInvoice(
      client,
      invoice.extracted_data,
      invoice.file_hash,
      invoice.id
    );

    // Store the latest validation result.
    await client.query(
      `
      UPDATE invoices
      SET validation_result = $1
      WHERE id = $2
      `,
      [JSON.stringify(validation), invoice.id]
    );

    // Do not allow payment if any guardrail fails.
    if (validation.decision !== "PAY") {
      await client.query(
        `
        UPDATE approvals
        SET reason = $1
        WHERE id = $2
        `,
        [validation.reason, id]
      );

      await client.query(
        `
        INSERT INTO payment_logs
          (invoice_id, event, decision, reason, checks)

        VALUES ($1, $2, $3, $4, $5)
        `,
        [
          invoice.id,
          "APPROVAL_REVALIDATION_FAILED",
          validation.decision,
          validation.reason,
          JSON.stringify(validation.checks),
        ]
      );

      await client.query("COMMIT");

      return res.status(409).json({
        success: false,
        message:
          "Approval failed. Security checks must pass before payment.",
        status: "HELD",
        validationResult: validation,
        payment: null,
      });
    }

    // All checks passed. Create sandbox payment.
    const paymentResult = await client.query(
      `
      INSERT INTO payments (
        invoice_id,
        purchase_order_id,
        supplier_id,
        budget_week,
        amount,
        idempotency_key,
        status
      )

      VALUES ($1, $2, $3, $4, $5, $6, 'PENDING')

      RETURNING id
      `,
      [
        invoice.id,
        validation.purchaseOrderId,
        validation.supplierId,
        validation.weekStart,
        invoice.extracted_data.amount,
        `PAY-${validation.purchaseOrderId}`,
      ]
    );

    const paymentId = paymentResult.rows[0].id;

    const sandboxReference = `MOCK-UPI-${paymentId}`;

    // Simulate successful payment.
    await client.query(
      `
      UPDATE payments

      SET
        status = 'SUCCESS',
        sandbox_reference = $1

      WHERE id = $2
      `,
      [sandboxReference, paymentId]
    );

    // Update purchase order.
    const orderResult = await client.query(
      `
      UPDATE purchase_orders

      SET status = 'PAID'

      WHERE id = $1
        AND supplier_id = $2
        AND status IN ('OPEN', 'AWAITING_PAYMENT')
      `,
      [
        validation.purchaseOrderId,
        validation.supplierId,
      ]
    );

    if (orderResult.rowCount !== 1) {
      throw new Error(
        "Purchase order is no longer eligible for payment."
      );
    }

    // Update invoice.
    await client.query(
      `
      UPDATE invoices

      SET
        status = 'PAID',
        supplier_id = $1,
        purchase_order_id = $2

      WHERE id = $3
      `,
      [
        validation.supplierId,
        validation.purchaseOrderId,
        invoice.id,
      ]
    );

    // Mark approval as approved.
    await client.query(
      `
      UPDATE approvals

      SET
        status = 'APPROVED',
        resolution_note = $1,
        reviewed_at = NOW()

      WHERE id = $2
      `,
      [
        resolutionNote.trim() ||
          "Approved after successful revalidation.",
        id,
      ]
    );

    // Record owner approval.
    await client.query(
      `
      INSERT INTO payment_logs
        (invoice_id, event, decision, reason, checks)

      VALUES ($1, $2, $3, $4, $5)
      `,
      [
        invoice.id,
        "OWNER_APPROVED",
        "PAY",
        "Owner approved the invoice after all security checks passed.",
        JSON.stringify(validation.checks),
      ]
    );

    // Record sandbox payment.
    await client.query(
      `
      INSERT INTO payment_logs
        (invoice_id, event, decision, reason, checks)

      VALUES ($1, $2, $3, $4, $5)
      `,
      [
        invoice.id,
        "SANDBOX_PAYMENT_SUCCESS",
        "PAY",
        `Sandbox payment of INR ${invoice.extracted_data.amount} completed. No real money transferred.`,
        JSON.stringify(validation.checks),
      ]
    );

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "Invoice approved and sandbox payment completed.",
      approvalId: id,
      invoiceId: invoice.id,
      status: "PAID",
      validationResult: validation,

      payment: {
        id: paymentId,
        amount: Number(invoice.extracted_data.amount),
        status: "SUCCESS",
        sandboxReference,
        sandbox: true,
      },
    });
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Rollback error:", rollbackError);
      }
    }

    console.error("Approval processing error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to process approval.",
    });
  } finally {
    client?.release();
  }
};

// APPROVE INVOICE
router.post("/:id/approve", reviewApproval("approve"));

// REJECT INVOICE
router.post("/:id/reject", reviewApproval("reject"));

export default router;