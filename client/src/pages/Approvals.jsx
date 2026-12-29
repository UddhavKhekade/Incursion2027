import { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";

import {
  ShieldAlert,
  ShieldCheck,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  LoaderCircle,
  FileText,
  ChevronDown,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL;

const statusStyles = {
  PENDING: "bg-amber-100 text-amber-700",
  APPROVED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-700",
};

const formatCurrency = (amount) => {
  if (amount === null || amount === undefined) {
    return "Unknown";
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

const Approvals = () => {
  const [approvals, setApprovals] = useState([]);
  const [filter, setFilter] = useState("PENDING");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notification, setNotification] = useState(null);

  const [notes, setNotes] = useState({});
  const [processingAction, setProcessingAction] =
    useState(null);

  const actionRef = useRef(false);

  // Fetch approvals from backend
  const fetchApprovals = useCallback(async (signal) => {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(
        `${API_URL}/api/approvals`,
        {
          signal,
          timeout: 15000,
        }
      );

      setApprovals(response.data.approvals || []);
    } catch (error) {
      if (axios.isCancel(error)) return;

      setError(
        error.response?.data?.message ||
          "Failed to fetch approvals."
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetchApprovals(controller.signal);

    return () => controller.abort();
  }, [fetchApprovals]);

  // Calculate counts
  const pendingCount = approvals.filter(
    (approval) => approval.status === "PENDING"
  ).length;

  const approvedCount = approvals.filter(
    (approval) => approval.status === "APPROVED"
  ).length;

  const rejectedCount = approvals.filter(
    (approval) => approval.status === "REJECTED"
  ).length;

  // Filter approval records
  const filteredApprovals = approvals.filter(
    (approval) =>
      filter === "ALL" || approval.status === filter
  );

  // Approve or reject an invoice
  const handleReview = async (approval, action) => {
    if (
      actionRef.current ||
      approval.status !== "PENDING"
    ) {
      return;
    }

    const confirmation =
      action === "approve"
        ? "Revalidate this invoice? A sandbox payment will be executed only if all security checks pass."
        : "Are you sure you want to reject this invoice?";

    if (!window.confirm(confirmation)) {
      return;
    }

    actionRef.current = true;

    setProcessingAction({
      id: approval.id,
      action,
    });

    setNotification(null);

    try {
      const response = await axios.post(
        `${API_URL}/api/approvals/${approval.id}/${action}`,
        {
          resolutionNote:
            notes[approval.id]?.trim() || "",
        },
        {
          timeout: 30000,
        }
      );

      setNotification({
        type: "success",
        message: response.data.message,
      });

      setNotes((previous) => ({
        ...previous,
        [approval.id]: "",
      }));
    } catch (error) {
      const data = error.response?.data;

      setNotification({
        type: "error",

        message:
          data?.validationResult?.reason ||
          data?.message ||
          "Unable to confirm the result. Check the refreshed approval status before retrying.",
      });
    } finally {
      // Refresh records even when revalidation fails.
      await fetchApprovals();

      setProcessingAction(null);
      actionRef.current = false;
    }
  };

  const summaryCards = [
    {
      title: "Pending Approvals",
      value: pendingCount,
      icon: Clock,
      iconClass: "bg-amber-50 text-amber-600",
      valueClass: "text-amber-600",
      filter: "PENDING",
    },
    {
      title: "Approved",
      value: approvedCount,
      icon: CheckCircle,
      iconClass: "bg-emerald-50 text-emerald-600",
      valueClass: "text-emerald-600",
      filter: "APPROVED",
    },
    {
      title: "Rejected",
      value: rejectedCount,
      icon: XCircle,
      iconClass: "bg-red-50 text-red-600",
      valueClass: "text-red-600",
      filter: "REJECTED",
    },
  ];

  return (
    <div className="space-y-6">

      {/* Page Heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Owner Approvals
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Review unusual invoices and manage held payments.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchApprovals()}
          disabled={loading || Boolean(processingAction)}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />

          Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <button
              type="button"
              key={card.title}
              onClick={() => setFilter(card.filter)}
              className={`rounded-2xl border bg-white p-5 text-left transition hover:shadow-sm ${
                filter === card.filter
                  ? "border-emerald-400"
                  : "border-slate-200"
              }`}
            >
              <div className="flex items-center justify-between">

                <div>
                  <p className="text-sm font-medium text-slate-500">
                    {card.title}
                  </p>

                  <h2
                    className={`mt-2 text-3xl font-bold ${card.valueClass}`}
                  >
                    {card.value}
                  </h2>
                </div>

                <div className={`rounded-xl p-3 ${card.iconClass}`}>
                  <Icon size={24} />
                </div>

              </div>
            </button>
          );
        })}

      </div>

      {/* Security Information */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">

        <ShieldCheck
          size={22}
          className="mt-0.5 shrink-0 text-blue-600"
        />

        <div>
          <h3 className="text-sm font-semibold text-blue-800">
            Security Guardrails Are Always Active
          </h3>

          <p className="mt-1 text-sm text-blue-700">
            Approving an invoice runs all mandatory security
            checks again. Payments cannot proceed until every
            required check passes.
          </p>
        </div>

      </div>

      {/* Action Notification */}
      {notification && (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-xl border p-4 ${
            notification.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {notification.type === "success" ? (
            <CheckCircle size={20} className="shrink-0" />
          ) : (
            <AlertCircle size={20} className="shrink-0" />
          )}

          <p className="flex-1 text-sm font-medium">
            {notification.message}
          </p>

          <button
            type="button"
            onClick={() => setNotification(null)}
            aria-label="Dismiss notification"
          >
            <XCircle size={18} />
          </button>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-600"
        >
          <AlertCircle size={20} />

          {error}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-2">

        {[
          { label: "Pending", value: "PENDING" },
          { label: "Approved", value: "APPROVED" },
          { label: "Rejected", value: "REJECTED" },
          { label: "All Approvals", value: "ALL" },
        ].map((tab) => (
          <button
            type="button"
            key={tab.value}
            onClick={() => setFilter(tab.value)}
            className={`rounded-lg px-4 py-2.5 text-sm font-medium transition ${
              filter === tab.value
                ? "bg-emerald-600 text-white"
                : "text-slate-500 hover:bg-slate-100"
            }`}
          >
            {tab.label}
          </button>
        ))}

      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-12 text-slate-500">
          <LoaderCircle
            size={24}
            className="animate-spin text-emerald-600"
          />

          Loading approvals...
        </div>
      )}

      {/* Empty State */}
      {!loading &&
        !error &&
        filteredApprovals.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">

            <ShieldCheck
              size={48}
              className="mx-auto mb-4 text-emerald-500"
            />

            <h3 className="font-semibold text-slate-700">
              No {filter === "ALL" ? "" : filter.toLowerCase()} approvals
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              There are no approval records in this category.
            </p>
          </div>
        )}

      {/* Approval Cards */}
      {!loading &&
        filteredApprovals.map((approval) => {
          const checks =
            approval.validationResult?.checks ||
            approval.checks ||
            [];

          const failedChecks = checks.filter(
            (check) => check.status !== "PASS"
          );

          const isPending = approval.status === "PENDING";

          const isProcessing =
            processingAction?.id === approval.id;

          return (
            <div
              key={approval.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
            >

              {/* Card Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 p-5">

                <div className="flex items-start gap-3">

                  <div
                    className={`rounded-xl p-3 ${
                      approval.status === "APPROVED"
                        ? "bg-emerald-50 text-emerald-600"
                        : approval.status === "REJECTED"
                        ? "bg-red-50 text-red-600"
                        : "bg-amber-50 text-amber-600"
                    }`}
                  >
                    <ShieldAlert size={24} />
                  </div>

                  <div>
                    <h2 className="font-semibold text-slate-800">
                      {approval.supplier || "Unknown Supplier"}
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                      Invoice: {approval.invoiceNumber || "Unknown"}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {formatDate(approval.createdAt)}
                    </p>
                  </div>

                </div>

                <div className="text-right">

                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                      statusStyles[approval.status] ||
                      "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {approval.status}
                  </span>

                  <h3 className="mt-2 text-xl font-bold text-slate-800">
                    {formatCurrency(approval.amount)}
                  </h3>

                </div>
              </div>

              {/* Card Body */}
              <div className="space-y-5 p-5">

                {/* Invoice Information */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                  <div className="rounded-xl bg-slate-50 p-4">

                    <p className="text-xs text-slate-500">
                      Purchase Order
                    </p>

                    <div className="mt-2 flex items-center gap-2">

                      <FileText
                        size={17}
                        className="text-slate-500"
                      />

                      <p className="text-sm font-semibold text-slate-700">
                        {approval.purchaseOrderId || "Not matched"}
                      </p>

                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">

                    <p className="text-xs text-slate-500">
                      Invoice Status
                    </p>

                    <p className="mt-2 text-sm font-semibold text-slate-700">
                      {approval.invoiceStatus}
                    </p>

                  </div>

                </div>

                {/* Hold Reason */}
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">

                  <div className="flex items-center gap-2">

                    <AlertTriangle
                      size={18}
                      className="text-amber-600"
                    />

                    <h3 className="text-sm font-semibold text-amber-800">
                      Reason for Manual Review
                    </h3>

                  </div>

                  <p className="mt-2 text-sm text-amber-700">
                    {approval.reason}
                  </p>

                </div>

                {/* Failed Checks */}
                {failedChecks.length > 0 && (
                  <div className="space-y-2">

                    <h3 className="text-sm font-semibold text-slate-700">
                      Security Issues Detected
                    </h3>

                    {failedChecks.map((check) => (
                      <div
                        key={check.id}
                        className="flex items-start gap-3 rounded-xl border border-slate-200 p-4"
                      >

                        <AlertTriangle
                          size={19}
                          className={`mt-0.5 shrink-0 ${
                            check.status === "BLOCK"
                              ? "text-red-500"
                              : "text-amber-500"
                          }`}
                        />

                        <div className="flex-1">

                          <p className="text-sm font-semibold text-slate-700">
                            {check.name}
                          </p>

                          <p className="mt-1 text-sm text-slate-500">
                            {check.message}
                          </p>

                        </div>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            check.status === "BLOCK"
                              ? "bg-red-100 text-red-600"
                              : "bg-amber-100 text-amber-600"
                          }`}
                        >
                          {check.status}
                        </span>

                      </div>
                    ))}

                  </div>
                )}

                {/* All Guardrail Checks */}
                {checks.length > 0 && (
                  <details className="group rounded-xl border border-slate-200">

                    <summary className="flex cursor-pointer list-none items-center justify-between p-4 text-sm font-medium text-slate-700">

                      View All Security Checks ({checks.length})

                      <ChevronDown
                        size={17}
                        className="transition group-open:rotate-180"
                      />

                    </summary>

                    <div className="space-y-3 border-t border-slate-100 p-4">

                      {checks.map((check) => (
                        <div
                          key={check.id}
                          className="flex items-start gap-3"
                        >

                          {check.status === "PASS" ? (
                            <CheckCircle
                              size={18}
                              className="mt-0.5 shrink-0 text-emerald-500"
                            />
                          ) : (
                            <AlertTriangle
                              size={18}
                              className={`mt-0.5 shrink-0 ${
                                check.status === "BLOCK"
                                  ? "text-red-500"
                                  : "text-amber-500"
                              }`}
                            />
                          )}

                          <div className="flex-1">

                            <p className="text-sm font-medium text-slate-700">
                              {check.name}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              {check.message}
                            </p>

                          </div>

                          <span
                            className={`text-xs font-semibold ${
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

                {/* Owner Resolution Note */}
                {isPending && (
                  <div>

                    <label
                      htmlFor={`note-${approval.id}`}
                      className="mb-2 block text-sm font-medium text-slate-700"
                    >
                      Owner Review Note (Optional)
                    </label>

                    <textarea
                      id={`note-${approval.id}`}
                      rows={3}
                      maxLength={1000}
                      disabled={Boolean(processingAction)}
                      placeholder="Enter your verification findings or reason for rejection..."
                      value={notes[approval.id] || ""}
                      onChange={(e) =>
                        setNotes((previous) => ({
                          ...previous,
                          [approval.id]: e.target.value,
                        }))
                      }
                      className="w-full resize-y rounded-xl border border-slate-200 p-3 text-sm text-slate-700 outline-none focus:border-emerald-500"
                    />

                  </div>
                )}

                {/* Reviewed Approval Information */}
                {!isPending && (
                  <div className="rounded-xl bg-slate-50 p-4">

                    <p className="text-sm font-semibold text-slate-700">
                      Owner Resolution
                    </p>

                    <p className="mt-2 text-sm text-slate-600">
                      {approval.resolutionNote || "No review note provided."}
                    </p>

                    <p className="mt-2 text-xs text-slate-400">
                      Reviewed: {formatDate(approval.reviewedAt)}
                    </p>

                  </div>
                )}

                {/* Action Buttons */}
                {isPending && (
                  <div className="flex flex-wrap gap-3">

                    <button
                      type="button"
                      disabled={Boolean(processingAction)}
                      onClick={() =>
                        handleReview(approval, "approve")
                      }
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >

                      {isProcessing &&
                      processingAction.action === "approve" ? (
                        <LoaderCircle
                          size={18}
                          className="animate-spin"
                        />
                      ) : (
                        <ShieldCheck size={18} />
                      )}

                      Approve & Revalidate

                    </button>

                    <button
                      type="button"
                      disabled={Boolean(processingAction)}
                      onClick={() =>
                        handleReview(approval, "reject")
                      }
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
                    >

                      {isProcessing &&
                      processingAction.action === "reject" ? (
                        <LoaderCircle
                          size={18}
                          className="animate-spin"
                        />
                      ) : (
                        <XCircle size={18} />
                      )}

                      Reject Invoice

                    </button>

                  </div>
                )}

              </div>

            </div>
          );
        })}

    </div>
  );
};

export default Approvals;