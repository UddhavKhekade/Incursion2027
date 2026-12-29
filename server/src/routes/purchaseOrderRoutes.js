import express from "express";
import pool from "../config/db.js";

const purchaseOrderRoutes = express.Router();

const statusMap = {
  OPEN: "Open",
  AWAITING_PAYMENT: "Awaiting Payment",
  PAID: "Paid",
  CANCELLED: "Cancelled",
};

// Convert database records into frontend format
const formatOrder = (order) => ({
  id: order.id,
  supplierId: order.supplier_id,
  supplier: order.supplier_name,
  amount: Number(order.amount),
  dueDate: order.due_date,
  description: order.description,
  items: order.items,
  status: statusMap[order.status] || order.status,
});

// GET: Fetch all purchase orders
purchaseOrderRoutes.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        po.id,
        po.supplier_id,
        s.name AS supplier_name,
        po.amount,
        TO_CHAR(po.due_date, 'YYYY-MM-DD') AS due_date,
        po.description,
        po.items,
        po.status

      FROM public.purchase_orders po

      INNER JOIN public.suppliers s
      ON po.supplier_id = s.id

      ORDER BY po.created_at DESC, po.id ASC
    `);

    res.status(200).json({
      success: true,
      purchaseOrders: result.rows.map(formatOrder),
    });

  } catch (error) {
    console.error("Fetch purchase orders error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch purchase orders",
    });
  }
});

// POST: Create purchase order
purchaseOrderRoutes.post("/", async (req, res) => {
  try {
    const {
      supplierId,
      amount,
      dueDate,
      description,
    } = req.body || {};

    // Validate required fields
    if (
      typeof supplierId !== "string" ||
      !supplierId.trim() ||
      !amount ||
      typeof dueDate !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Supplier, amount and due date are required",
      });
    }

    // Validate payment amount
    const amountText = String(amount).trim();

    if (
      !/^\d{1,10}(\.\d{1,2})?$/.test(amountText) ||
      Number(amountText) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid positive amount",
      });
    }

    // Validate due date
    const parsedDate = new Date(`${dueDate}T00:00:00Z`);

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) ||
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== dueDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid due date",
      });
    }

    // Create order only if supplier is trusted
    const query = `
      WITH new_order AS (
        INSERT INTO public.purchase_orders
        (
          supplier_id,
          amount,
          due_date,
          description,
          status
        )

        SELECT
          id,
          $2::NUMERIC,
          $3::DATE,
          $4,
          'OPEN'

        FROM public.suppliers

        WHERE id = $1
        AND status = 'TRUSTED'

        RETURNING *
      )

      SELECT
        new_order.id,
        new_order.supplier_id,
        s.name AS supplier_name,
        new_order.amount,
        TO_CHAR(new_order.due_date, 'YYYY-MM-DD') AS due_date,
        new_order.description,
        new_order.items,
        new_order.status

      FROM new_order

      INNER JOIN public.suppliers s
      ON new_order.supplier_id = s.id
    `;

    const result = await pool.query(query, [
      supplierId.trim(),
      amountText,
      dueDate,
      typeof description === "string"
        ? description.trim()
        : null,
    ]);

    // No order created if supplier is not trusted
    if (result.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Supplier does not exist or is not verified",
      });
    }

    res.status(201).json({
      success: true,
      message: "Purchase order created successfully",
      purchaseOrder: formatOrder(result.rows[0]),
    });

  } catch (error) {
    console.error("Create purchase order error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to create purchase order",
    });
  }
});

export default purchaseOrderRoutes;