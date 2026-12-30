import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import supplierRoutes from "./routes/supplierRoutes.js";
import pool from "./config/db.js";
import purchaseOrderRoutes from "./routes/purchaseOrderRoutes.js";
import invoiceRoutes from "./routes/invoiceRoutes.js";
import approvalRoutes from "./routes/approvalRoutes.js";
import transactionRoutes from "./routes/transactionRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import budgetRoutes from "./routes/budgetRoutes.js";

dotenv.config();

const app = express();

const PORT = process.env.PORT || 3000;

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  })
);

app.use(express.json());

// Root route
app.get("/", (req, res) => {
  res.send("PaySahayak Backend");
});



// Health check route
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "PaySahayak server is live!",
  });
});

app.get("/api/test-db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.status(200).json({
      success: true,
      message: "Database connected successfully!",
      time: result.rows[0].now,
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

app.use("/api/suppliers", supplierRoutes);
app.use("/api/purchase-orders", purchaseOrderRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/approvals", approvalRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/budgets", budgetRoutes);


// Start server
app.listen(PORT, "127.0.0.1", () => {
  console.log(`Server is running on http://127.0.0.1:${PORT}`);
});