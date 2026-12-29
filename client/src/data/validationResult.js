export const sampleValidation = {
  decision: "BLOCK",

  reason:
    "This invoice has already been paid. No payment will be initiated.",

  checks: [
    {
      id: 1,
      name: "Supplier Verification",
      status: "PASS",
      message: "Supplier exists in the trusted supplier list.",
    },
    {
      id: 2,
      name: "Purchase Order Matching",
      status: "PASS",
      message: "Invoice amount matches the expected order amount.",
    },
    {
      id: 3,
      name: "Payee Verification",
      status: "PASS",
      message: "UPI ID matches the registered supplier.",
    },
    {
      id: 4,
      name: "Duplicate Invoice Detection",
      status: "BLOCK",
      message: "Invoice INV-001 has already been paid.",
    },
    {
      id: 5,
      name: "Weekly Budget Check",
      status: "PASS",
      message: "Sufficient weekly budget is available.",
    },
  ],
};
