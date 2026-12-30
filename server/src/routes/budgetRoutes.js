import express from "express";
import pool from "../config/db.js";

import {
  PAYMENT_LOCK_KEY,
} from "../services/invoiceProcessingService.js";

const router = express.Router();

// CREATE OR UPDATE CURRENT WEEK'S BUDGET
router.put("/current", async (req, res) => {
  const { budgetLimit } = req.body || {};

  // Validate budget input
  if (
    typeof budgetLimit !== "number" &&
    typeof budgetLimit !== "string"
  ) {
    return res.status(400).json({
      success: false,
      message: "Weekly budget is required.",
    });
  }

  const normalizedBudget = String(budgetLimit).trim();

  const budgetPattern =
    /^(0|[1-9]\d{0,9})(\.\d{1,2})?$/;

  if (!budgetPattern.test(normalizedBudget)) {
    return res.status(400).json({
      success: false,
      message:
        "Enter a valid non-negative budget with a maximum of two decimal places.",
    });
  }

  let client;

  try {
    client = await pool.connect();

    await client.query("BEGIN");

    // Use the same lock as invoice processing.
    // Budget cannot change during payment execution.
    await client.query(
      "SELECT pg_advisory_xact_lock($1::BIGINT)",
      [PAYMENT_LOCK_KEY]
    );

    // Get current week's starting date.
    const weekResult = await client.query(`
      SELECT (
        DATE_TRUNC(
          'week',
          NOW() AT TIME ZONE 'Asia/Kolkata'
        )::DATE
      )::TEXT AS "weekStart"
    `);

    const weekStart = weekResult.rows[0].weekStart;

    // Lock existing weekly budget, if available.
    await client.query(
      `
      SELECT week_start

      FROM weekly_budgets

      WHERE week_start = $1

      FOR UPDATE
      `,
      [weekStart]
    );

    // Calculate already committed payments.
    const paymentResult = await client.query(
      `
      SELECT

        COALESCE(SUM(amount), 0)
          AS "committedAmount",

        COALESCE(
          SUM(amount) FILTER (
            WHERE status = 'SUCCESS'
          ),
          0
        ) AS "paidAmount",

        COALESCE(
          SUM(amount) FILTER (
            WHERE status = 'PENDING'
          ),
          0
        ) AS "reservedAmount",

        (
          $1::NUMERIC >= COALESCE(SUM(amount), 0)
        ) AS "canUpdate"

      FROM payments

      WHERE budget_week = $2

        AND status IN ('SUCCESS', 'PENDING')
      `,
      [normalizedBudget, weekStart]
    );

    const paymentData = paymentResult.rows[0];

    // Prevent budget reduction below committed spending.
    if (!paymentData.canUpdate) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,

        message:
          "Budget cannot be lower than already paid and reserved amounts.",

        minimumBudget: Number(
          paymentData.committedAmount
        ),
      });
    }

    // Create the budget if it doesn't exist.
    // Otherwise, update the existing budget.
    const budgetResult = await client.query(
      `
      INSERT INTO weekly_budgets (
        week_start,
        budget_limit
      )

      VALUES ($1, $2)

      ON CONFLICT (week_start)

      DO UPDATE SET
        budget_limit = EXCLUDED.budget_limit

      RETURNING
        week_start::TEXT AS "weekStart",
        budget_limit AS "budgetLimit"
      `,
      [weekStart, normalizedBudget]
    );

    const budget = budgetResult.rows[0];

    // Calculate remaining budget.
    const newBudget = Number(budget.budgetLimit);

    const committedAmount = Number(
      paymentData.committedAmount
    );

    const remainingBudget = (
      Math.round(newBudget * 100) -
      Math.round(committedAmount * 100)
    ) / 100;

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,

      message: "Weekly budget updated successfully.",

      budget: {
        weekStart: budget.weekStart,

        budgetLimit: newBudget,

        paidAmount: Number(
          paymentData.paidAmount
        ),

        reservedAmount: Number(
          paymentData.reservedAmount
        ),

        remainingBudget,
      },
    });
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error(
          "Rollback error:",
          rollbackError
        );
      }
    }

    console.error("Budget update error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update weekly budget.",
    });
  } finally {
    client?.release();
  }
});

export default router;