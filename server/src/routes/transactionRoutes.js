import express from "express";
import pool from "../config/db.js";

const router = express.Router();

// GET ALL TRANSACTIONS
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        i.id,

        i.invoice_number AS "invoiceNumber",

        COALESCE(
          s.name,
          i.supplier_name,
          'Unknown Supplier'
        ) AS supplier,

        COALESCE(
          i.purchase_order_id,
          i.extracted_purchase_order_id
        ) AS "purchaseOrderId",

        i.amount,

        i.status,

        i.created_at AS "createdAt",

        p.id AS "paymentId",

        p.status AS "paymentStatus",

        p.sandbox_reference AS "sandboxReference",

        CASE
          WHEN p.status = 'SUCCESS'
          THEN p.amount
          ELSE 0
        END AS "paidAmount",

        a.status AS "approvalStatus",

        a.resolution_note AS "resolutionNote",

        i.validation_result AS "validationResult",

        CASE
          WHEN i.status = 'PAID'
            AND p.status = 'SUCCESS'
            THEN 'Sandbox payment completed successfully. No real money transferred.'

          WHEN i.status = 'REJECTED'
            THEN COALESCE(
              a.resolution_note,
              'Invoice rejected by the owner.'
            )

          ELSE COALESCE(
            i.validation_result->>'reason',
            'Invoice processing record.'
          )
        END AS reason

      FROM invoices i

      LEFT JOIN suppliers s
        ON s.id = i.supplier_id

      LEFT JOIN payments p
        ON p.invoice_id = i.id

      LEFT JOIN approvals a
        ON a.invoice_id = i.id

      ORDER BY i.created_at DESC
    `);

    const transactions = result.rows.map((transaction) => ({
      ...transaction,

      amount:
        transaction.amount === null
          ? null
          : Number(transaction.amount),

      paidAmount: Number(transaction.paidAmount),

      sandbox: true,

      checks:
        transaction.validationResult?.checks || [],
    }));

    return res.status(200).json({
      success: true,
      count: transactions.length,
      transactions,
    });
  } catch (error) {
    console.error("Fetch transactions error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch transactions.",
    });
  }
});

// GET AUDIT LOGS FOR A PARTICULAR INVOICE
router.get("/:id/logs", async (req, res) => {
  try {
    const { id } = req.params;

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidPattern.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid invoice ID.",
      });
    }

    // Check if the invoice exists.
    const invoiceResult = await pool.query(
      `
      SELECT
        id,
        invoice_number AS "invoiceNumber",
        supplier_name AS supplier,
        status

      FROM invoices

      WHERE id = $1
      `,
      [id]
    );

    if (invoiceResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found.",
      });
    }

    // Fetch complete audit trail.
    const logResult = await pool.query(
      `
      SELECT
        id,
        invoice_id AS "invoiceId",
        event,
        decision,
        reason,
        checks,
        created_at AS "createdAt"

      FROM payment_logs

      WHERE invoice_id = $1

      ORDER BY
        created_at ASC,

        CASE event
          WHEN 'VALIDATION_COMPLETED' THEN 1
          WHEN 'APPROVAL_REVALIDATION_FAILED' THEN 2
          WHEN 'OWNER_APPROVED' THEN 3
          WHEN 'OWNER_REJECTED' THEN 3
          WHEN 'SANDBOX_PAYMENT_SUCCESS' THEN 4
          ELSE 5
        END,

        id ASC
      `,
      [id]
    );

    return res.status(200).json({
      success: true,
      invoice: invoiceResult.rows[0],
      logs: logResult.rows,
    });
  } catch (error) {
    console.error("Fetch audit logs error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch audit logs.",
    });
  }
});

export default router;