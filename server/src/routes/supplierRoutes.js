import express from "express";
import pool from "../config/db.js";

const supplierRoutes = express.Router();

// Convert database records into frontend format
const formatSupplier = (supplier) => ({
  id: supplier.id,
  name: supplier.name,
  category: supplier.category,
  phone: supplier.phone,
  upiId: supplier.upi_id,
  status:
    supplier.status === "TRUSTED"
      ? "Trusted"
      : "Pending Verification",
});

// GET: Fetch all suppliers
supplierRoutes.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, name, category, phone, upi_id, status
      FROM public.suppliers
      ORDER BY created_at DESC, id ASC
    `);

    res.status(200).json({
      success: true,
      suppliers: result.rows.map(formatSupplier),
    });

  } catch (error) {
    console.error("Fetch suppliers error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch suppliers",
    });
  }
});

// POST: Register new supplier
supplierRoutes.post("/", async (req, res) => {
  try {
    const clean = (value) =>
      typeof value === "string" ? value.trim() : "";

    const name = clean(req.body?.name);
    const category = clean(req.body?.category);
    const phone = clean(req.body?.phone);
    const upiId = clean(req.body?.upiId);

    // Required field validation
    if (!name || !category || !phone || !upiId) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    // Contact number validation
    if (!/^[0-9]{10}$/.test(phone)) {
      return res.status(400).json({
        success: false,
        message: "Contact number must contain 10 digits",
      });
    }

    // Basic UPI format validation
    if (!/^[^\s@]+@[^\s@]+$/.test(upiId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid UPI ID format",
      });
    }

    const query = `
      INSERT INTO public.suppliers
      (name, category, phone, upi_id, status)

      VALUES ($1, $2, $3, $4, 'PENDING_VERIFICATION')

      RETURNING id, name, category, phone, upi_id, status
    `;

    const result = await pool.query(query, [
      name,
      category,
      phone,
      upiId,
    ]);

    res.status(201).json({
      success: true,
      message: "Supplier registered successfully",
      supplier: formatSupplier(result.rows[0]),
    });

  } catch (error) {
    console.error("Create supplier error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to register supplier",
    });
  }
});

export default supplierRoutes;