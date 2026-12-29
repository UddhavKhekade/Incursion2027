import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

import {
  IndianRupee,
  Wallet,
  Clock,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  ArrowRight,
  RefreshCw,
  AlertTriangle,
  AlertCircle,
  LoaderCircle,
  FileText,
  CloudUpload,
  Pencil,
  CheckCircle,
  X,
} from "lucide-react";

import EditBudgetModal from "../components/EditBudgetModal.jsx";

const API_URL = import.meta.env.VITE_API_URL;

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

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
};

// Reusable dashboard statistics card
const DashboardStatCard = ({
  title,
  value,
  description,
  icon: Icon,
  color,
  to,
}) => {
  const content = (
    <>
      <div className="flex items-start justify-between">

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={23} />
        </div>

        {to && (
          <ArrowRight
            size={17}
            className="text-slate-400"
          />
        )}

      </div>

      <p className="mt-4 text-sm font-medium text-slate-500">
        {title}
      </p>

      <h2 className="mt-2 break-words text-2xl font-bold text-slate-800">
        {value}
      </h2>

      <p className="mt-2 text-xs text-slate-400">
        {description}
      </p>
    </>
  );

  const className =
    "block rounded-2xl border border-slate-200 bg-white p-5 transition";

  if (to) {
    return (
      <Link
        to={to}
        className={`${className} hover:border-emerald-400 hover:shadow-sm`}
      >
        {content}
      </Link>
    );
  }

  return <div className={className}>{content}</div>;
};

const Dashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Budget modal state
  const [showBudgetModal, setShowBudgetModal] =
    useState(false);

  const [notification, setNotification] =
    useState("");

  // Fetch live dashboard statistics
  const fetchDashboard = useCallback(async (signal) => {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(
        `${API_URL}/api/dashboard`,
        {
          signal,
          timeout: 15000,
        }
      );

      setDashboard(response.data.dashboard);
    } catch (error) {
      if (axios.isCancel(error)) return;

      setError(
        error.response?.data?.message ||
          "Failed to fetch dashboard statistics."
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetchDashboard(controller.signal);

    return () => controller.abort();
  }, [fetchDashboard]);

  // Handle successful budget update.
  const handleBudgetSaved = () => {
    setShowBudgetModal(false);

    setNotification(
      "Weekly budget updated successfully."
    );

    fetchDashboard();
  };

  // Loading state
  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">

        <LoaderCircle
          size={36}
          className="animate-spin text-emerald-600"
        />

        <p className="text-sm text-slate-500">
          Loading dashboard...
        </p>

      </div>
    );
  }

  // Error state
  if (error || !dashboard) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">

        <AlertCircle
          size={44}
          className="text-red-500"
        />

        <h2 className="font-semibold text-slate-800">
          Unable to load dashboard
        </h2>

        {notification && (
          <p className="text-sm text-emerald-600">
            {notification}
          </p>
        )}

        <p className="text-sm text-slate-500">
          {error || "Dashboard data is unavailable."}
        </p>

        <button
          type="button"
          onClick={() => fetchDashboard()}
          className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <RefreshCw size={17} />

          Try Again
        </button>

      </div>
    );
  }

  // Budget calculation
  const budgetConfigured = dashboard.budgetConfigured;

  const budget = Number(dashboard.weeklyBudget || 0);

  const paid = Number(dashboard.paidThisWeek || 0);

  const reserved = Number(
    dashboard.reservedAmount || 0
  );

  const remaining = Number(
    dashboard.remainingBudget || 0
  );

  const committed = paid + reserved;

  const utilization =
    budget > 0
      ? (committed / budget) * 100
      : committed > 0
      ? 100
      : 0;

  const progressWidth = Math.min(
    Math.max(utilization, 0),
    100
  );

  const paidProgress =
    budget > 0
      ? Math.min((paid / budget) * 100, 100)
      : paid > 0
      ? 100
      : 0;

  const reservedProgress =
    budget > 0
      ? Math.min(
          (reserved / budget) * 100,
          Math.max(100 - paidProgress, 0)
        )
      : reserved > 0 && paid === 0
      ? 100
      : 0;

  const isBudgetExhausted =
    budgetConfigured && remaining <= 0;

  const isLowBudget =
    budgetConfigured &&
    budget > 0 &&
    remaining > 0 &&
    remaining <= budget * 0.2;

  const statCards = [
    {
      title: "Paid This Week",

      value: formatCurrency(paid),

      description:
        `${dashboard.successfulPaymentsThisWeek} successful sandbox payments`,

      icon: IndianRupee,

      color: "bg-emerald-50 text-emerald-600",

      to: "/transactions?status=paid",
    },

    {
      title: "Remaining Budget",

      value: budgetConfigured
        ? formatCurrency(remaining)
        : "Not configured",

      description: "Available for this week",

      icon: Wallet,

      color: "bg-blue-50 text-blue-600",
    },

    {
      title: "Pending Approvals",

      value: dashboard.pendingApprovals,

      description: "Invoices awaiting owner review",

      icon: Clock,

      color: "bg-amber-50 text-amber-600",

      to: "/approvals",
    },

    {
      title: "Blocked Payments",

      value: dashboard.blockedPayments,

      description: "All recorded blocked attempts",

      icon: ShieldAlert,

      color: "bg-red-50 text-red-600",

      to: "/transactions?status=blocked",
    },
  ];

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <h1 className="text-2xl font-bold text-slate-800">
            Dashboard
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Monitor supplier payments, budget utilization
            and security alerts.
          </p>

        </div>

        <div className="flex flex-wrap gap-3">

          <button
            type="button"
            onClick={() => fetchDashboard()}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >

            <RefreshCw size={17} />

            Refresh

          </button>

          <Link
            to="/invoices"
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >

            <CloudUpload size={18} />

            Process Invoice

          </Link>

        </div>

      </div>

      {/* Success Notification */}
      {notification && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4"
        >

          <CheckCircle
            size={21}
            className="shrink-0 text-emerald-600"
          />

          <p className="flex-1 text-sm font-medium text-emerald-700">
            {notification}
          </p>

          <button
            type="button"
            onClick={() => setNotification("")}
            aria-label="Dismiss notification"
            className="rounded-lg p-1 text-emerald-600 hover:bg-emerald-100"
          >

            <X size={18} />

          </button>

        </div>
      )}

      {/* Main Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {statCards.map((card) => (
          <DashboardStatCard
            key={card.title}
            {...card}
          />
        ))}

      </div>

      {/* Missing Budget Alert */}
      {!budgetConfigured && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4">

          <div className="flex items-start gap-3">

            <AlertTriangle
              size={22}
              className="shrink-0 text-amber-600"
            />

            <div>

              <h3 className="text-sm font-semibold text-amber-800">
                Weekly Budget Not Configured
              </h3>

              <p className="mt-1 text-sm text-amber-700">
                Configure a spending limit before processing
                new supplier payments.
              </p>

            </div>

          </div>

          <button
            type="button"
            onClick={() => setShowBudgetModal(true)}
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
          >
            Set Budget
          </button>

        </div>
      )}

      {/* Low Budget Alert */}
      {isLowBudget && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">

          <AlertTriangle
            size={22}
            className="shrink-0 text-amber-600"
          />

          <div>

            <h3 className="text-sm font-semibold text-amber-800">
              Low Weekly Budget
            </h3>

            <p className="mt-1 text-sm text-amber-700">
              Only {formatCurrency(remaining)} remains
              available for this week's supplier payments.
            </p>

          </div>

        </div>
      )}

      {/* Exhausted Budget Alert */}
      {isBudgetExhausted && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">

          <ShieldAlert
            size={22}
            className="shrink-0 text-red-600"
          />

          <div>

            <h3 className="text-sm font-semibold text-red-800">
              Weekly Budget Exhausted
            </h3>

            <p className="mt-1 text-sm text-red-700">
              No spending allowance remains for new
              supplier payments this week.
            </p>

          </div>

        </div>
      )}

      {/* Budget and Business Overview */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        {/* Weekly Budget Overview */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 xl:col-span-2">

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div className="flex items-center gap-3">

              <div className="rounded-xl bg-emerald-50 p-3">

                <Wallet
                  size={23}
                  className="text-emerald-600"
                />

              </div>

              <div>

                <h2 className="font-semibold text-slate-800">
                  Weekly Budget Overview
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  {formatDate(dashboard.weekStart)} -{" "}
                  {formatDate(dashboard.weekEnd)}
                </p>

              </div>

            </div>

            {/* Edit Budget Button */}
            <button
              type="button"
              onClick={() => setShowBudgetModal(true)}
              className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100"
            >

              <Pencil size={15} />

              {budgetConfigured
                ? "Edit Budget"
                : "Set Budget"}

            </button>

          </div>

          {/* Budget Amounts */}
          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-3">

            <div>

              <p className="text-sm text-slate-500">
                Weekly Budget
              </p>

              <h3 className="mt-2 text-2xl font-bold text-slate-800">
                {budgetConfigured
                  ? formatCurrency(budget)
                  : "Not set"}
              </h3>

            </div>

            <div>

              <p className="text-sm text-slate-500">
                Amount Paid
              </p>

              <h3 className="mt-2 text-2xl font-bold text-emerald-600">
                {formatCurrency(paid)}
              </h3>

            </div>

            <div>

              <p className="text-sm text-slate-500">
                Available Budget
              </p>

              <h3 className="mt-2 text-2xl font-bold text-blue-600">
                {budgetConfigured
                  ? formatCurrency(remaining)
                  : "—"}
              </h3>

            </div>

          </div>

          {/* Budget Progress Bar */}
          {budgetConfigured && (
            <div className="mt-7">

              <div className="mb-3 flex justify-between text-sm">

                <span className="font-medium text-slate-600">
                  Budget Utilization
                </span>

                <span
                  className={`font-bold ${
                    isBudgetExhausted
                      ? "text-red-600"
                      : isLowBudget
                      ? "text-amber-600"
                      : "text-emerald-600"
                  }`}
                >
                  {utilization.toFixed(1)}%
                </span>

              </div>

              <div
                role="progressbar"
                aria-label="Weekly budget utilization"
                aria-valuenow={progressWidth}
                aria-valuemin={0}
                aria-valuemax={100}
                className="flex h-4 overflow-hidden rounded-full bg-slate-100"
              >

                <div
                  style={{
                    width: `${paidProgress}%`,
                  }}
                  className={`h-full transition-all duration-500 ${
                    isBudgetExhausted
                      ? "bg-red-500"
                      : isLowBudget
                      ? "bg-amber-500"
                      : "bg-emerald-500"
                  }`}
                />

                <div
                  style={{
                    width: `${reservedProgress}%`,
                  }}
                  className="h-full bg-blue-400 transition-all duration-500"
                />

              </div>

              <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-500">

                <span>
                  {formatCurrency(committed)} committed
                </span>

                <span>
                  {formatCurrency(remaining)} available
                </span>

              </div>

            </div>
          )}

          {/* Reserved Payments */}
          <div className="mt-6 flex items-center justify-between rounded-xl bg-slate-50 p-4">

            <div>

              <p className="text-sm font-medium text-slate-600">
                Reserved Payments
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Budget reserved for pending payment execution
              </p>

            </div>

            <p className="font-semibold text-slate-700">
              {formatCurrency(reserved)}
            </p>

          </div>

        </div>

        {/* Business Overview */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6">

          <h2 className="font-semibold text-slate-800">
            Business Overview
          </h2>

          <div className="mt-5 space-y-4">

            {/* Trusted Suppliers */}
            <Link
              to="/suppliers"
              className="flex items-center gap-3 rounded-xl border border-slate-100 p-4 transition hover:bg-slate-50"
            >

              <div className="rounded-xl bg-emerald-50 p-3">

                <ShieldCheck
                  size={21}
                  className="text-emerald-600"
                />

              </div>

              <div className="flex-1">

                <p className="text-xs text-slate-500">
                  Trusted Suppliers
                </p>

                <h3 className="mt-1 text-lg font-bold text-slate-800">

                  {dashboard.trustedSuppliers}

                  <span className="ml-1 text-xs font-normal text-slate-400">
                    / {dashboard.totalSuppliers}
                  </span>

                </h3>

              </div>

              <ArrowRight
                size={16}
                className="text-slate-400"
              />

            </Link>

            {/* Open Purchase Orders */}
            <Link
              to="/purchase-orders"
              className="flex items-center gap-3 rounded-xl border border-slate-100 p-4 transition hover:bg-slate-50"
            >

              <div className="rounded-xl bg-blue-50 p-3">

                <ShoppingCart
                  size={21}
                  className="text-blue-600"
                />

              </div>

              <div className="flex-1">

                <p className="text-xs text-slate-500">
                  Unpaid Purchase Orders
                </p>

                <h3 className="mt-1 text-lg font-bold text-slate-800">
                  {dashboard.openPurchaseOrders}
                </h3>

              </div>

              <ArrowRight
                size={16}
                className="text-slate-400"
              />

            </Link>

            {/* Weekly Blocked Invoices */}
            <Link
              to="/transactions?status=blocked"
              className="flex items-center gap-3 rounded-xl border border-slate-100 p-4 transition hover:bg-slate-50"
            >

              <div className="rounded-xl bg-red-50 p-3">

                <ShieldAlert
                  size={21}
                  className="text-red-600"
                />

              </div>

              <div className="flex-1">

                <p className="text-xs text-slate-500">
                  Blocked This Week
                </p>

                <h3 className="mt-1 text-lg font-bold text-slate-800">
                  {dashboard.blockedThisWeek}
                </h3>

              </div>

              <ArrowRight
                size={16}
                className="text-slate-400"
              />

            </Link>

          </div>

        </div>

      </div>

      {/* Recent Invoices */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">

          <div>

            <h2 className="font-semibold text-slate-800">
              Recent Invoice Activity
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Latest supplier invoice processing results.
            </p>

          </div>

          <Link
            to="/transactions"
            className="flex items-center gap-2 text-sm font-semibold text-emerald-600 hover:text-emerald-700"
          >

            View All Transactions

            <ArrowRight size={17} />

          </Link>

        </div>

        {dashboard.recentInvoices.length === 0 ? (
          <div className="p-12 text-center">

            <FileText
              size={45}
              className="mx-auto mb-4 text-slate-300"
            />

            <h3 className="font-semibold text-slate-700">
              No recent invoices
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Process your first supplier invoice to
              get started.
            </p>

          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full min-w-[800px] text-left">

              <thead className="bg-slate-50">

                <tr className="text-xs font-semibold uppercase text-slate-500">

                  <th className="px-5 py-4">Invoice</th>

                  <th className="px-5 py-4">Supplier</th>

                  <th className="px-5 py-4">Amount</th>

                  <th className="px-5 py-4">Status</th>

                  <th className="px-5 py-4">
                    Decision Reason
                  </th>

                </tr>

              </thead>

              <tbody>

                {dashboard.recentInvoices.map((invoice) => (
                  <tr
                    key={invoice.id}
                    className="border-b border-slate-100 text-sm last:border-b-0 hover:bg-slate-50"
                  >

                    <td className="px-5 py-4 font-semibold text-slate-800">
                      {invoice.invoiceNumber || "Unknown"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {invoice.supplier}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-700">
                      {formatCurrency(invoice.amount)}
                    </td>

                    <td className="px-5 py-4">

                      <span
                        className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                          statusStyles[invoice.status] ||
                          "bg-slate-100 text-slate-600"
                        }`}
                      >

                        {statusLabels[invoice.status] ||
                          invoice.status}

                      </span>

                    </td>

                    <td className="max-w-sm px-5 py-4 text-xs leading-5 text-slate-500">
                      {invoice.reason}
                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>
        )}

      </div>

      {/* Edit Budget Modal */}
      {showBudgetModal && (
        <EditBudgetModal
          weeklyBudget={
            budgetConfigured
              ? dashboard.weeklyBudget
              : null
          }
          paidAmount={dashboard.paidThisWeek}
          reservedAmount={dashboard.reservedAmount}
          onClose={() => setShowBudgetModal(false)}
          onSaved={handleBudgetSaved}
        />
      )}

    </div>
  );
};

export default Dashboard;