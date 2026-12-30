import {
  Fragment,
  useState,
  useEffect,
  useCallback,
} from "react";

import { useSearchParams } from "react-router-dom";

import axios from "axios";

import {
  IndianRupee,
  CheckCircle,
  Clock,
  ShieldAlert,
  XCircle,
  Search,
  Download,
  RefreshCw,
  History,
  LoaderCircle,
  AlertCircle,
  ChevronDown,
  FileText,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL;

// Transaction status styles
const statusStyles = {
  PAID: "bg-emerald-100 text-emerald-700",
  HELD: "bg-amber-100 text-amber-700",
  BLOCKED: "bg-red-100 text-red-700",
  REJECTED: "bg-slate-200 text-slate-600",
  PAYMENT_PENDING: "bg-blue-100 text-blue-700",
  PAYMENT_FAILED: "bg-red-100 text-red-700",
  RECEIVED: "bg-slate-100 text-slate-600",
};

const statusLabels = {
  PAID: "Paid",
  HELD: "Held",
  BLOCKED: "Blocked",
  REJECTED: "Rejected",
  PAYMENT_PENDING: "Payment Pending",
  PAYMENT_FAILED: "Payment Failed",
  RECEIVED: "Received",
};

const eventLabels = {
  VALIDATION_COMPLETED: "Security Validation Completed",
  APPROVAL_REVALIDATION_FAILED: "Approval Revalidation Failed",
  OWNER_APPROVED: "Owner Approved Invoice",
  OWNER_REJECTED: "Owner Rejected Invoice",
  SANDBOX_PAYMENT_SUCCESS: "Sandbox Payment Successful",
};

const filters = [
  { label: "All Transactions", value: "ALL" },
  { label: "Paid", value: "PAID" },
  { label: "Held", value: "HELD" },
  { label: "Blocked", value: "BLOCKED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Payment Pending", value: "PAYMENT_PENDING" },
  { label: "Payment Failed", value: "PAYMENT_FAILED" },
  { label: "Received", value: "RECEIVED" },
];

const formatCurrency = (amount) => {
  if (amount === null || amount === undefined) {
    return "—";
  }

  return Number(amount).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
};

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
};

// Escape CSV values and prevent spreadsheet formula injection.
const escapeCSV = (value) => {
  const text = String(value ?? "");

  const safeText =
    typeof value === "string" &&
    (/^[\s\uFEFF]*[=+\-@]/.test(text) ||
      /^[\t\r\n]/.test(text))
      ? `'${text}`
      : text;

  return `"${safeText.replace(/"/g, '""')}"`;
};

// Download CSV file
const downloadCSV = (headers, rows, filename) => {
  const csvContent = [
    headers.map(escapeCSV).join(","),
    ...rows.map((row) =>
      row.map(escapeCSV).join(",")
    ),
  ].join("\r\n");

  const blob = new Blob(
    ["\uFEFF", csvContent],
    {
      type: "text/csv;charset=utf-8;",
    }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const Transactions = () => {
  const [searchParams, setSearchParams] =
    useSearchParams();

  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedInvoiceId, setSelectedInvoiceId] =
    useState(null);

  const [auditState, setAuditState] = useState({
    invoiceId: null,
    loading: false,
    error: "",
    logs: [],
  });

  const [auditRetry, setAuditRetry] = useState(0);

  // Get filter from URL
  const requestedFilter = (
    searchParams.get("status") || "ALL"
  ).toUpperCase();

  const statusFilter = filters.some(
    (item) => item.value === requestedFilter
  )
    ? requestedFilter
    : "ALL";

  const handleFilterChange = (status) => {
    setSelectedInvoiceId(null);

    const params = new URLSearchParams(searchParams);

    if (status === "ALL") {
      params.delete("status");
    } else {
      params.set("status", status.toLowerCase());
    }

    setSearchParams(params);
  };

  // Fetch all transaction records
  const fetchTransactions = useCallback(async (signal) => {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(
        `${API_URL}/api/transactions`,
        {
          signal,
          timeout: 15000,
        }
      );

      setTransactions(response.data.transactions || []);
    } catch (error) {
      if (axios.isCancel(error)) return;

      setError(
        error.response?.data?.message ||
          "Failed to fetch transaction history."
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetchTransactions(controller.signal);

    return () => controller.abort();
  }, [fetchTransactions]);

  // Fetch the audit trail when a transaction is expanded
  useEffect(() => {
    if (!selectedInvoiceId) return;

    const controller = new AbortController();

    const fetchAuditLogs = async () => {
      setAuditState({
        invoiceId: selectedInvoiceId,
        loading: true,
        error: "",
        logs: [],
      });

      try {
        const response = await axios.get(
          `${API_URL}/api/transactions/${selectedInvoiceId}/logs`,
          {
            signal: controller.signal,
            timeout: 15000,
          }
        );

        if (controller.signal.aborted) return;

        setAuditState({
          invoiceId: selectedInvoiceId,
          loading: false,
          error: "",
          logs: response.data.logs || [],
        });
      } catch (error) {
        if (axios.isCancel(error)) return;

        setAuditState({
          invoiceId: selectedInvoiceId,
          loading: false,
          error:
            error.response?.data?.message ||
            "Failed to fetch audit logs.",
          logs: [],
        });
      }
    };

    fetchAuditLogs();

    return () => controller.abort();
  }, [selectedInvoiceId, auditRetry]);

  // Calculate transaction statistics
  const paidTransactions = transactions.filter(
    (transaction) =>
      transaction.status === "PAID" &&
      transaction.paymentStatus === "SUCCESS"
  );

  const totalPaid = paidTransactions.reduce(
    (sum, transaction) =>
      sum + Math.round(Number(transaction.paidAmount) * 100),
    0
  ) / 100;

  const heldCount = transactions.filter(
    (transaction) => transaction.status === "HELD"
  ).length;

  const blockedCount = transactions.filter(
    (transaction) => transaction.status === "BLOCKED"
  ).length;

  const rejectedCount = transactions.filter(
    (transaction) => transaction.status === "REJECTED"
  ).length;

  // Search and filter
  const filteredTransactions = transactions.filter(
    (transaction) => {
      const matchesStatus =
        statusFilter === "ALL" ||
        transaction.status === statusFilter;

      const searchText = search.trim().toLowerCase();

      const matchesSearch = [
        transaction.invoiceNumber,
        transaction.supplier,
        transaction.purchaseOrderId,
        transaction.sandboxReference,
        transaction.reason,
      ].some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(searchText)
      );

      return matchesStatus && matchesSearch;
    }
  );

  // Export filtered transactions
  const exportTransactions = () => {
    const headers = [
      "Invoice Number",
      "Invoice ID",
      "Supplier",
      "Purchase Order",
      "Invoice Amount (INR)",
      "Paid Amount (INR)",
      "Invoice Status",
      "Payment Status",
      "Sandbox Reference",
      "Decision Reason",
      "Owner Review Note",
      "Processed At (IST)",
      "Payment Mode",
    ];

    const rows = filteredTransactions.map(
      (transaction) => [
        transaction.invoiceNumber,
        transaction.id,
        transaction.supplier,
        transaction.purchaseOrderId,
        transaction.amount,
        transaction.paidAmount,
        transaction.status,
        transaction.paymentStatus,
        transaction.sandboxReference,
        transaction.reason,
        transaction.resolutionNote,
        formatDate(transaction.createdAt),
        "SANDBOX",
      ]
    );

    downloadCSV(
      headers,
      rows,
      "PaySahayak-Transactions.csv"
    );
  };

  // Export individual invoice audit trail
  const exportAuditLogs = (transaction) => {
    if (
      auditState.invoiceId !== transaction.id ||
      auditState.logs.length === 0
    ) {
      return;
    }

    const headers = [
      "Invoice Number",
      "Invoice ID",
      "Supplier",
      "Event",
      "Decision",
      "Reason",
      "Security Checks",
      "Timestamp (IST)",
    ];

    const rows = auditState.logs.map((log) => [
      transaction.invoiceNumber,
      transaction.id,
      transaction.supplier,

      eventLabels[log.event] || log.event,

      log.decision,

      log.reason,

      Array.isArray(log.checks)
        ? log.checks
            .map(
              (check) =>
                `${check.name}: ${check.status} - ${check.message}`
            )
            .join(" | ")
        : "",

      formatDate(log.createdAt),
    ]);

    downloadCSV(
      headers,
      rows,
      `PaySahayak-Audit-${transaction.id}.csv`
    );
  };

  const summaryCards = [
    {
      title: "Total Sandbox Paid",
      value: formatCurrency(totalPaid),
      icon: IndianRupee,
      color: "bg-emerald-50 text-emerald-600",
      filter: "PAID",
    },
    {
      title: "Successful Payments",
      value: paidTransactions.length,
      icon: CheckCircle,
      color: "bg-green-50 text-green-600",
      filter: "PAID",
    },
    {
      title: "Held Payments",
      value: heldCount,
      icon: Clock,
      color: "bg-amber-50 text-amber-600",
      filter: "HELD",
    },
    {
      title: "Blocked Payments",
      value: blockedCount,
      icon: ShieldAlert,
      color: "bg-red-50 text-red-600",
      filter: "BLOCKED",
    },
    {
      title: "Rejected Invoices",
      value: rejectedCount,
      icon: XCircle,
      color: "bg-slate-100 text-slate-600",
      filter: "REJECTED",
    },
  ];

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Transactions & Audit Logs
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Track supplier payments, security decisions
            and complete invoice audit trails.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">

          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setSelectedInvoiceId(null);
              fetchTransactions();
            }}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />

            Refresh
          </button>

          <button
            type="button"
            onClick={exportTransactions}
            disabled={
              loading ||
              Boolean(error) ||
              filteredTransactions.length === 0
            }
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Download size={18} />

            Export CSV
          </button>

        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">

        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <button
              type="button"
              key={card.title}
              onClick={() =>
                handleFilterChange(card.filter)
              }
              className="rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:border-emerald-400 hover:shadow-sm"
            >

              <div className="flex items-start justify-between">

                <div
                  className={`rounded-xl p-3 ${card.color}`}
                >
                  <Icon size={22} />
                </div>

              </div>

              <p className="mt-4 text-sm text-slate-500">
                {card.title}
              </p>

              <h2 className="mt-2 break-words text-2xl font-bold text-slate-800">
                {loading || error ? "—" : card.value}
              </h2>

            </button>
          );
        })}

      </div>

      {/* Sandbox Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">

        <ShieldAlert
          size={21}
          className="shrink-0 text-blue-600"
        />

        <p className="text-sm text-blue-700">
          All payment transactions are simulated in sandbox
          mode. No real money is transferred.
          Blocked and held invoices are recorded for
          security auditing.
        </p>

      </div>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-600"
        >
          <AlertCircle size={20} />

          {error}
        </div>
      )}

      {/* Transactions Section */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

        {/* Section Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">

          <div>
            <h2 className="font-semibold text-slate-800">
              Transaction History
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {filteredTransactions.length} of{" "}
              {transactions.length} records
            </p>
          </div>

          {/* Search Input */}
          <div className="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 sm:w-80">

            <Search
              size={18}
              className="text-slate-400"
            />

            <input
              type="text"
              placeholder="Search invoices, suppliers..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setSelectedInvoiceId(null);
              }}
              className="w-full bg-transparent text-sm text-slate-700 outline-none"
            />

          </div>

        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 border-b border-slate-100 p-4">

          {filters.map((filter) => (
            <button
              type="button"
              key={filter.value}
              onClick={() =>
                handleFilterChange(filter.value)
              }
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                statusFilter === filter.value
                  ? "bg-emerald-600 text-white"
                  : "text-slate-500 hover:bg-slate-100"
              }`}
            >
              {filter.label}
            </button>
          ))}

        </div>

        {/* Loading */}
        {loading ? (
          <div className="flex items-center justify-center gap-3 p-12 text-sm text-slate-500">

            <LoaderCircle
              size={24}
              className="animate-spin text-emerald-600"
            />

            Loading transaction history...

          </div>
        ) : error ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Transaction history unavailable.
            Please refresh to try again.
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="p-12 text-center">

            <FileText
              size={46}
              className="mx-auto mb-4 text-slate-300"
            />

            <h3 className="font-semibold text-slate-700">
              No transactions found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Try a different filter or process a new invoice.
            </p>

          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full min-w-[1000px] text-left">

              <thead className="bg-slate-50">

                <tr className="text-xs font-semibold uppercase text-slate-500">

                  <th className="px-5 py-4">Invoice</th>

                  <th className="px-5 py-4">Supplier</th>

                  <th className="px-5 py-4">
                    Purchase Order
                  </th>

                  <th className="px-5 py-4">
                    Invoice Amount
                  </th>

                  <th className="px-5 py-4">
                    Paid Amount
                  </th>

                  <th className="px-5 py-4">Status</th>

                  <th className="px-5 py-4">Date</th>

                  <th className="px-5 py-4">Action</th>

                </tr>

              </thead>

              <tbody>

                {filteredTransactions.map((transaction) => {
                  const isExpanded =
                    selectedInvoiceId === transaction.id;

                  return (
                    <Fragment key={transaction.id}>

                      {/* Transaction Row */}
                      <tr className="border-b border-slate-100 text-sm hover:bg-slate-50">

                        <td className="px-5 py-4 font-semibold text-slate-800">
                          {transaction.invoiceNumber || "Unknown"}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {transaction.supplier}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {transaction.purchaseOrderId || "—"}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-700">
                          {formatCurrency(transaction.amount)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 font-semibold text-emerald-600">
                          {formatCurrency(transaction.paidAmount)}
                        </td>

                        <td className="px-5 py-4">

                          <span
                            className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                              statusStyles[transaction.status] ||
                              "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {statusLabels[transaction.status] ||
                              transaction.status}
                          </span>

                        </td>

                        <td className="px-5 py-4 text-xs text-slate-500">
                          {formatDate(transaction.createdAt)}
                        </td>

                        <td className="px-5 py-4">

                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={() =>
                              setSelectedInvoiceId(
                                isExpanded
                                  ? null
                                  : transaction.id
                              )
                            }
                            className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
                          >

                            <History size={15} />

                            {isExpanded ? "Hide Logs" : "View Logs"}

                            <ChevronDown
                              size={15}
                              className={`transition ${
                                isExpanded ? "rotate-180" : ""
                              }`}
                            />

                          </button>

                        </td>

                      </tr>

                      {/* Expanded Audit Trail */}
                      {isExpanded && (
                        <tr className="border-b border-slate-200 bg-slate-50">

                          <td colSpan={8} className="p-5">

                            <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">

                              {/* Audit Header */}
                              <div className="flex flex-wrap items-center justify-between gap-4">

                                <div className="flex items-center gap-3">

                                  <div className="rounded-xl bg-emerald-50 p-3">

                                    <History
                                      size={22}
                                      className="text-emerald-600"
                                    />

                                  </div>

                                  <div>

                                    <h3 className="font-semibold text-slate-800">
                                      Payment Audit Trail
                                    </h3>

                                    <p className="mt-1 text-xs text-slate-500">
                                      {transaction.invoiceNumber} ·{" "}
                                      {transaction.supplier}
                                    </p>

                                  </div>

                                </div>

                                <button
                                  type="button"
                                  disabled={
                                    auditState.loading ||
                                    auditState.invoiceId !== transaction.id ||
                                    auditState.logs.length === 0
                                  }
                                  onClick={() =>
                                    exportAuditLogs(transaction)
                                  }
                                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                                >

                                  <Download size={15} />

                                  Export Audit Log

                                </button>

                              </div>

                              {/* Decision Details */}
                              <div className="grid gap-4 md:grid-cols-2">

                                <div className="rounded-xl bg-slate-50 p-4">

                                  <p className="text-xs text-slate-500">
                                    Decision Reason
                                  </p>

                                  <p className="mt-2 text-sm font-medium text-slate-700">
                                    {transaction.reason}
                                  </p>

                                </div>

                                <div className="rounded-xl bg-slate-50 p-4">

                                  <p className="text-xs text-slate-500">
                                    Sandbox Payment Reference
                                  </p>

                                  <p className="mt-2 break-all font-mono text-xs text-slate-700">
                                    {transaction.sandboxReference ||
                                      "No payment executed"}
                                  </p>

                                </div>

                              </div>

                              {/* Audit Loading */}
                              {auditState.loading ||
                              auditState.invoiceId !== transaction.id ? (
                                <div className="flex items-center gap-2 p-4 text-sm text-slate-500">

                                  <LoaderCircle
                                    size={18}
                                    className="animate-spin text-emerald-600"
                                  />

                                  Loading security audit trail...

                                </div>
                              ) : auditState.error ? (
                                <div className="flex items-center gap-3 rounded-lg bg-red-50 p-4 text-sm text-red-600">

                                  <AlertCircle size={18} />

                                  <p className="flex-1">
                                    {auditState.error}
                                  </p>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      setAuditRetry((value) => value + 1)
                                    }
                                    className="font-semibold"
                                  >
                                    Retry
                                  </button>

                                </div>
                              ) : auditState.logs.length === 0 ? (
                                <p className="text-sm text-slate-500">
                                  No audit events recorded.
                                </p>
                              ) : (
                                <div className="space-y-4">

                                  {auditState.logs.map((log) => (
                                    <div
                                      key={log.id}
                                      className="flex items-start gap-4 rounded-xl border border-slate-200 p-4"
                                    >

                                      <div
                                        className={`rounded-full p-2.5 ${
                                          log.decision === "PAY"
                                            ? "bg-emerald-50 text-emerald-600"
                                            : log.decision === "HOLD"
                                            ? "bg-amber-50 text-amber-600"
                                            : log.decision === "BLOCK"
                                            ? "bg-red-50 text-red-600"
                                            : "bg-slate-100 text-slate-600"
                                        }`}
                                      >

                                        {log.decision === "PAY" ? (
                                          <CheckCircle size={20} />
                                        ) : log.decision === "HOLD" ? (
                                          <Clock size={20} />
                                        ) : log.decision === "BLOCK" ? (
                                          <ShieldAlert size={20} />
                                        ) : (
                                          <History size={20} />
                                        )}

                                      </div>

                                      <div className="min-w-0 flex-1">

                                        <h4 className="text-sm font-semibold text-slate-800">
                                          {eventLabels[log.event] ||
                                            log.event.replaceAll("_", " ")}
                                        </h4>

                                        <p className="mt-1 text-sm text-slate-600">
                                          {log.reason}
                                        </p>

                                        <p className="mt-2 text-xs text-slate-400">
                                          {formatDate(log.createdAt)}
                                        </p>

                                        {/* Security Checks */}
                                        {Array.isArray(log.checks) &&
                                          log.checks.length > 0 && (
                                            <details className="mt-3 rounded-lg bg-slate-50 p-3">

                                              <summary className="cursor-pointer text-xs font-medium text-slate-600">
                                                View security checks (
                                                {log.checks.length})
                                              </summary>

                                              <div className="mt-3 space-y-2">

                                                {log.checks.map((check) => (
                                                  <div
                                                    key={check.id}
                                                    className="flex items-start justify-between gap-3 text-xs"
                                                  >

                                                    <div>
                                                      <p className="font-medium text-slate-700">
                                                        {check.name}
                                                      </p>

                                                      <p className="mt-1 text-slate-500">
                                                        {check.message}
                                                      </p>
                                                    </div>

                                                    <span
                                                      className={`font-semibold ${
                                                        check.status === "PASS"
                                                          ? "text-emerald-600"
                                                          : check.status === "BLOCK"
                                                          ? "text-red-600"
                                                          : "text-amber-600"
                                                      }`}
                                                    >
                                                      {check.status}
                                                    </span>

                                                  </div>
                                                ))}

                                              </div>

                                            </details>
                                          )}

                                      </div>

                                      {log.decision && (
                                        <span
                                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                            log.decision === "PAY"
                                              ? "bg-emerald-100 text-emerald-700"
                                              : log.decision === "HOLD"
                                              ? "bg-amber-100 text-amber-700"
                                              : "bg-red-100 text-red-700"
                                          }`}
                                        >
                                          {log.decision}
                                        </span>
                                      )}

                                    </div>
                                  ))}

                                </div>
                              )}

                            </div>

                          </td>

                        </tr>
                      )}

                    </Fragment>
                  );
                })}

              </tbody>

            </table>

          </div>
        )}

        {/* Table Footer */}
        <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">

          Showing {filteredTransactions.length} transaction records.
          All payments are simulated.

        </div>

      </div>

    </div>
  );
};

export default Transactions;