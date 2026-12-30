import express from "express";
import pool from "../config/db.js";

const router = express.Router();

// GET DASHBOARD STATISTICS
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      WITH current_week AS (

        SELECT DATE_TRUNC(
          'week',
          NOW() AT TIME ZONE 'Asia/Kolkata'
        )::DATE AS week_start

      ),

      weekly_payments AS (

        SELECT

          COALESCE(
            SUM(amount) FILTER (
              WHERE status = 'SUCCESS'
            ),
            0
          ) AS paid_amount,

          COALESCE(
            SUM(amount) FILTER (
              WHERE status = 'PENDING'
            ),
            0
          ) AS reserved_amount,

          COUNT(*) FILTER (
            WHERE status = 'SUCCESS'
          ) AS successful_payments

        FROM payments

        WHERE budget_week = (
          SELECT week_start
          FROM current_week
        )

      ),

      recent_invoices AS (

        SELECT

          i.id,

          i.invoice_number AS "invoiceNumber",

          COALESCE(
            s.name,
            i.supplier_name,
            'Unknown Supplier'
          ) AS supplier,

          i.amount,

          i.status,

          i.created_at AS "createdAt",

          CASE

            WHEN i.status = 'PAID'
              THEN 'Sandbox payment completed successfully.'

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

        LEFT JOIN approvals a
          ON a.invoice_id = i.id

        ORDER BY i.created_at DESC

        LIMIT 5

      )

      SELECT

        w.week_start::TEXT AS "weekStart",

        (w.week_start + 6)::TEXT AS "weekEnd",

        (b.week_start IS NOT NULL) AS "budgetConfigured",

        b.budget_limit AS "weeklyBudget",

        p.paid_amount AS "paidThisWeek",

        p.reserved_amount AS "reservedAmount",

        CASE

          WHEN b.budget_limit IS NULL THEN NULL

          ELSE GREATEST(
            b.budget_limit -
            p.paid_amount -
            p.reserved_amount,
            0
          )

        END AS "remainingBudget",

        p.successful_payments
          AS "successfulPaymentsThisWeek",

        (
          SELECT COUNT(*)
          FROM approvals
          WHERE status = 'PENDING'
        ) AS "pendingApprovals",

        (
          SELECT COUNT(*)
          FROM invoices
          WHERE status = 'BLOCKED'
        ) AS "blockedPayments",

        (
          SELECT COUNT(*)

          FROM invoices

          WHERE status = 'BLOCKED'

            AND created_at >= (
              w.week_start::TIMESTAMP
              AT TIME ZONE 'Asia/Kolkata'
            )

            AND created_at < (
              (w.week_start + 7)::TIMESTAMP
              AT TIME ZONE 'Asia/Kolkata'
            )

        ) AS "blockedThisWeek",

        (
          SELECT COUNT(*)
          FROM suppliers
          WHERE status = 'TRUSTED'
        ) AS "trustedSuppliers",

        (
          SELECT COUNT(*)
          FROM suppliers
        ) AS "totalSuppliers",

        (
          SELECT COUNT(*)

          FROM purchase_orders

          WHERE status IN (
            'OPEN',
            'AWAITING_PAYMENT'
          )
        ) AS "openPurchaseOrders",

        COALESCE(
          (
            SELECT JSONB_AGG(
              TO_JSONB(r)
              ORDER BY r."createdAt" DESC
            )

            FROM recent_invoices r
          ),

          '[]'::JSONB

        ) AS "recentInvoices"

      FROM current_week w

      CROSS JOIN weekly_payments p

      LEFT JOIN weekly_budgets b
        ON b.week_start = w.week_start
    `);

    const data = result.rows[0];

    const dashboard = {
      weekStart: data.weekStart,

      weekEnd: data.weekEnd,

      budgetConfigured: data.budgetConfigured,

      weeklyBudget:
        data.weeklyBudget === null
          ? null
          : Number(data.weeklyBudget),

      paidThisWeek: Number(data.paidThisWeek),

      reservedAmount: Number(data.reservedAmount),

      remainingBudget:
        data.remainingBudget === null
          ? null
          : Number(data.remainingBudget),

      successfulPaymentsThisWeek: Number(
        data.successfulPaymentsThisWeek
      ),

      pendingApprovals: Number(
        data.pendingApprovals
      ),

      blockedPayments: Number(
        data.blockedPayments
      ),

      blockedThisWeek: Number(
        data.blockedThisWeek
      ),

      trustedSuppliers: Number(
        data.trustedSuppliers
      ),

      totalSuppliers: Number(
        data.totalSuppliers
      ),

      openPurchaseOrders: Number(
        data.openPurchaseOrders
      ),

      recentInvoices: data.recentInvoices.map(
        (invoice) => ({
          ...invoice,

          amount:
            invoice.amount === null
              ? null
              : Number(invoice.amount),
        })
      ),
    };

    return res.status(200).json({
      success: true,
      dashboard,
    });
  } catch (error) {
    console.error("Dashboard fetch error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard statistics.",
    });
  }
});

export default router;