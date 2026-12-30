// Normalize text for reliable comparison
const normalize = (value) =>
  typeof value === "string"
    ? value.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase()
    : "";

// Convert rupees into integer paise
const toPaise = (value) => {
  if (
    typeof value !== "number" &&
    typeof value !== "string"
  ) {
    return null;
  }

  const text = String(value).trim();

  if (!/^\d{1,10}(\.\d{1,2})?$/.test(text)) {
    return null;
  }

  const [whole, decimal = ""] = text.split(".");

  return (
    Number(whole) * 100 +
    Number(decimal.padEnd(2, "0"))
  );
};

// Validate ISO date
const isValidDate = (value) => {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};

// Normalize invoice items for matching and duplicate detection
const itemsFingerprint = (items) => {
  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }

  const normalizedItems = [];

  for (const item of items) {
    const name = normalize(item?.name);

    const quantity = item?.quantity;

    const amount = toPaise(item?.amount);

    if (
      !name ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      amount === null
    ) {
      return null;
    }

    normalizedItems.push(
      JSON.stringify({
        name,
        quantity,
        amount,
      })
    );
  }

  return JSON.stringify(normalizedItems.sort());
};

// Main Guardrail Engine
export const validateInvoice = async (
  db,
  invoice,
  fileHash = null,
  excludeInvoiceId = null
) => {

  const checks = [];

  const addCheck = (id, name, status, message) => {
    checks.push({
      id,
      name,
      status,
      message,
    });
  };

  const amountPaise = toPaise(invoice.amount);

  const invoiceNumber = normalize(invoice.invoiceNumber);
  const supplierName = normalize(invoice.supplierName);

  const orderId =
    typeof invoice.purchaseOrderId === "string"
      ? invoice.purchaseOrderId.trim()
      : "";

  const validAmount =
    amountPaise !== null && amountPaise > 0;

  const validInvoiceDate = isValidDate(invoice.invoiceDate);

  // ==========================================
  // 1. INVOICE COMPLETENESS
  // ==========================================

  const complete =
    invoice.isInvoice === true &&
    invoiceNumber &&
    supplierName &&
    orderId &&
    validAmount &&
    validInvoiceDate &&
    normalize(invoice.currency) === "inr" &&
    Array.isArray(invoice.uncertainFields) &&
    invoice.uncertainFields.length === 0;

  addCheck(
    "completeness",
    "Invoice Data Completeness",
    complete ? "PASS" : "HOLD",
    complete
      ? "Required invoice information is available."
      : "Invoice contains missing, invalid or uncertain information."
  );

  // ==========================================
  // 2. TRUSTED SUPPLIER VERIFICATION
  // ==========================================

  const supplierResult = await db.query(
    `
    SELECT *
    FROM public.suppliers
    WHERE LOWER(
      REGEXP_REPLACE(
        BTRIM(name),
        '[[:space:]]+',
        ' ',
        'g'
      )
    ) = $1
    LIMIT 2
    `,
    [supplierName]
  );

  const supplier =
    supplierResult.rows.length === 1
      ? supplierResult.rows[0]
      : null;

  const isTrusted = supplier?.status === "TRUSTED";

  addCheck(
    "supplier",
    "Supplier Verification",
    isTrusted ? "PASS" : "HOLD",
    isTrusted
      ? "Supplier is registered and trusted."
      : "Supplier is unknown, ambiguous or not verified."
  );

  // ==========================================
  // 3. PURCHASE ORDER MATCHING
  // ==========================================

  const orderResult = await db.query(
    `
    SELECT *
    FROM public.purchase_orders
    WHERE id = $1
    `,
    [orderId]
  );

  const order = orderResult.rows[0] || null;

  let orderStatus = "HOLD";
  let orderMessage = "";

  if (!order) {
    orderMessage = "Purchase order was not found.";

  } else if (!supplier || order.supplier_id !== supplier.id) {
    orderMessage = "Invoice supplier does not match the purchase order.";

  } else if (order.status === "CANCELLED") {
    orderStatus = "BLOCK";
    orderMessage = "Purchase order has been cancelled.";

  } else if (
    !validAmount ||
    toPaise(order.amount) !== amountPaise
  ) {
    orderMessage =
      `Expected amount ₹${order.amount}, ` +
      `received ₹${invoice.amount}.`;

  } else {
    orderStatus = "PASS";
    orderMessage = "Invoice supplier and amount match the purchase order.";
  }

  addCheck(
    "purchase_order",
    "Purchase Order Matching",
    orderStatus,
    orderMessage
  );

  // ==========================================
  // 4. LINE ITEM MATCHING
  // ==========================================

  const invoiceItems = itemsFingerprint(invoice.items);

  if (!order || !Array.isArray(order.items)) {
    addCheck(
      "items",
      "Line Item Matching",
      "HOLD",
      "No valid purchase order items are available."
    );

  } else if (order.items.length === 0) {
    addCheck(
      "items",
      "Line Item Matching",
      "PASS",
      "No reference items recorded; matching by total amount."
    );

  } else {
    const orderItems = itemsFingerprint(order.items);

    const itemsMatch =
      invoiceItems !== null &&
      orderItems !== null &&
      invoiceItems === orderItems;

    addCheck(
      "items",
      "Line Item Matching",
      itemsMatch ? "PASS" : "HOLD",
      itemsMatch
        ? "Invoice items match the purchase order."
        : "Invoice items or quantities do not match the order."
    );
  }

  // ==========================================
  // 5. PAYEE VERIFICATION
  // ==========================================

  const invoiceUpi = normalize(invoice.upiId);
  const registeredUpi = normalize(supplier?.upi_id);

  const invoiceBank = normalize(
    invoice.bankAccount
  ).replace(/\s/g, "");

  const registeredBank = normalize(
    supplier?.bank_account
  ).replace(/\s/g, "");

  const invoiceIfsc = normalize(invoice.ifscCode);

  const registeredIfsc = normalize(supplier?.ifsc_code);

  const hasUpi = Boolean(invoiceUpi);

  const hasBank = Boolean(
    invoiceBank || invoiceIfsc
  );

  const upiMatches =
    !hasUpi ||
    (
      Boolean(registeredUpi) &&
      invoiceUpi === registeredUpi
    );

  const bankMatches =
    !hasBank ||
    (
      Boolean(
        invoiceBank &&
        invoiceIfsc &&
        registeredBank &&
        registeredIfsc
      ) &&
      invoiceBank === registeredBank &&
      invoiceIfsc === registeredIfsc
    );

  const payeeVerified =
    Boolean(supplier) &&
    (hasUpi || hasBank) &&
    upiMatches &&
    bankMatches;

  addCheck(
    "payee",
    "Payee Verification",
    payeeVerified ? "PASS" : "HOLD",
    payeeVerified
      ? "Payment details match the registered supplier."
      : "Payment details are missing or differ from the trusted record."
  );

  // ==========================================
  // 6. DUPLICATE INVOICE DETECTION
  // ==========================================

  const duplicateResult = await db.query(
    `
    SELECT id, invoice_number, status
    FROM public.invoices

    WHERE status NOT IN ('BLOCKED', 'REJECTED')

    AND (
      $4::UUID IS NULL OR id <> $4::UUID
    )

    AND (
      file_hash = $1

      OR (
        supplier_id = $2
        AND LOWER(
          REGEXP_REPLACE(
            BTRIM(invoice_number),
            '[[:space:]]+',
            ' ',
            'g'
          )
        ) = $3
      )
    )

    LIMIT 1
    `,
    [
      fileHash,
      supplier?.id || null,
      invoiceNumber || null,
      excludeInvoiceId,
    ]
  );

  let isDuplicate = duplicateResult.rows.length > 0;

  let duplicateReason = isDuplicate
    ? "This invoice number or document has already been submitted."
    : "";

  // Detect duplicates with modified invoice numbers
  if (
    !isDuplicate &&
    supplier &&
    validInvoiceDate &&
    validAmount &&
    invoiceItems
  ) {
    const similarInvoices = await db.query(
      `
      SELECT id, items
      FROM public.invoices

      WHERE supplier_id = $1
      AND amount = $2::NUMERIC
      AND invoice_date = $3::DATE

      AND status NOT IN ('BLOCKED', 'REJECTED')

      AND (
        $4::UUID IS NULL OR id <> $4::UUID
      )
      `,
      [
        supplier.id,
        amountPaise / 100,
        invoice.invoiceDate,
        excludeInvoiceId,
      ]
    );

    isDuplicate = similarInvoices.rows.some(
      (previousInvoice) =>
        itemsFingerprint(previousInvoice.items) === invoiceItems
    );

    if (isDuplicate) {
      duplicateReason =
        "A previous invoice has the same supplier, amount, date and items.";
    }
  }

  // Check if order has already been paid
  if (order?.status === "PAID") {
    isDuplicate = true;
    duplicateReason = "This purchase order has already been paid.";
  }

  // Check existing payment records for this order
  if (order && !isDuplicate) {
    const previousPayment = await db.query(
      `
      SELECT id, status
      FROM public.payments
      WHERE purchase_order_id = $1
      LIMIT 1
      `,
      [order.id]
    );

    if (previousPayment.rows.length > 0) {
      isDuplicate = true;

      duplicateReason =
        "A payment record already exists for this purchase order.";
    }
  }

  addCheck(
    "duplicate",
    "Duplicate Invoice Detection",
    isDuplicate ? "BLOCK" : "PASS",
    isDuplicate
      ? duplicateReason
      : "No duplicate invoice or existing payment detected."
  );

  // ==========================================
  // 7. WEEKLY BUDGET CHECK
  // ==========================================

  const budgetResult = await db.query(`
    SELECT
      TO_CHAR(
        wb.week_start,
        'YYYY-MM-DD'
      ) AS week_start,

      wb.budget_limit,

      COALESCE(
        (
          SELECT SUM(p.amount)

          FROM public.payments p

          WHERE p.budget_week = wb.week_start

          AND p.status IN (
            'SUCCESS',
            'PENDING'
          )
        ),
        0
      ) AS reserved_amount

    FROM public.weekly_budgets wb

    WHERE wb.week_start = DATE_TRUNC(
      'week',
      NOW() AT TIME ZONE 'Asia/Kolkata'
    )::DATE
  `);

  const budget = budgetResult.rows[0] || null;

  const budgetPaise = toPaise(budget?.budget_limit);

  const reservedPaise = toPaise(
    budget?.reserved_amount
  );

  if (
    !budget ||
    budgetPaise === null ||
    reservedPaise === null ||
    !validAmount
  ) {
    addCheck(
      "budget",
      "Weekly Budget Check",
      "HOLD",
      "No valid weekly budget or invoice amount is available."
    );

  } else {
    const remainingPaise =
      budgetPaise - reservedPaise;

    const withinBudget =
      amountPaise <= remainingPaise;

    addCheck(
      "budget",
      "Weekly Budget Check",
      withinBudget ? "PASS" : "BLOCK",
      withinBudget
        ? `Sufficient budget available: ₹${remainingPaise / 100}.`
        : `Payment exceeds the remaining budget of ₹${remainingPaise / 100}.`
    );
  }

  // ==========================================
  // 8. FINAL DECISION
  // ==========================================

  const blockedChecks = checks.filter(
    (check) => check.status === "BLOCK"
  );

  const heldChecks = checks.filter(
    (check) => check.status === "HOLD"
  );

  let decision = "PAY";

  let reason = "All mandatory security checks passed.";

  // BLOCK takes highest priority
  if (blockedChecks.length > 0) {
    decision = "BLOCK";

    reason = blockedChecks
      .map((check) => check.message)
      .join(" ");

  } else if (heldChecks.length > 0) {
    decision = "HOLD";

    reason = heldChecks
      .map((check) => check.message)
      .join(" ");
  }

  return {
    decision,
    reason,
    checks,

    supplierId: supplier?.id || null,

    purchaseOrderId: order?.id || null,

    weekStart: budget?.week_start || null,
  };
};