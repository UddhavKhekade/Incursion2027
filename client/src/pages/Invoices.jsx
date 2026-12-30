import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

import {
  CloudUpload,
  FileText,
  Trash2,
  ScanLine,
  AlertCircle,
  LoaderCircle,
  Type,
  CheckCircle,
  AlertTriangle,
  ShieldCheck,
  ShieldX,
  ArrowRight,
  IndianRupee,
} from "lucide-react";

import ExtractedInvoice from "../components/ExtractedInvoice.jsx";
import PaymentValidation from "../components/PaymentValidation.jsx";

const API_URL = import.meta.env.VITE_API_URL;

const sampleText = `Invoice Number: INV-002
Supplier: Patil Distributors
Purchase Order: PO-002
Invoice Date: 2026-12-28
Due Date: 2026-12-29

Items:
Grocery Items - Quantity: 50 - Amount: INR 15000

Total Amount: INR 15000
UPI ID: patil@example`;

const Invoices = () => {
  const [mode, setMode] = useState("file");
  const [file, setFile] = useState(null);
  const [invoiceText, setInvoiceText] = useState("");
  const [preview, setPreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const fileInputRef = useRef(null);
  const requestRef = useRef(null);

  // Create a local preview of the uploaded file.
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  // Cancel the request when leaving the page.
  useEffect(() => {
    return () => requestRef.current?.abort();
  }, []);

  const clearResults = () => {
    setResult(null);
    setError("");
  };

  const handleModeChange = (newMode) => {
    if (isProcessing) return;

    setMode(newMode);
    clearResults();
  };

  const handleFile = (selectedFile) => {
    if (!selectedFile || isProcessing) return;

    clearResults();

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    const allowedExtension = /\.(pdf|jpg|jpeg|png|webp)$/i.test(
      selectedFile.name
    );

    if (
      !allowedTypes.includes(selectedFile.type) &&
      !(selectedFile.type === "" && allowedExtension)
    ) {
      setError("Please upload a PDF, JPG, PNG or WEBP file.");
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError("File size must be less than 10 MB.");
      return;
    }

    setFile(selectedFile);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);

    if (isProcessing) return;

    handleFile(e.dataTransfer.files[0]);
  };

  const handleRemove = () => {
    if (isProcessing) return;

    setFile(null);
    clearResults();

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Extract, validate and process the invoice.
  const handleProcessInvoice = async () => {
    if (requestRef.current) return;

    if (mode === "file" && !file) {
      setError("Please upload an invoice.");
      return;
    }

    if (mode === "text" && !invoiceText.trim()) {
      setError("Please enter the invoice details.");
      return;
    }

    clearResults();
    setIsProcessing(true);

    const controller = new AbortController();
    requestRef.current = controller;

    try {
      let requestData;

      if (mode === "file") {
        const formData = new FormData();
        formData.append("invoice", file);
        requestData = formData;
      } else {
        requestData = {
          text: invoiceText.trim(),
        };
      }

      const response = await axios.post(
        `${API_URL}/api/invoices/process`,
        requestData,
        {
          signal: controller.signal,
          timeout: 60000,
        }
      );

      if (!response.data.success) {
        throw new Error(
          response.data.message || "Invoice processing failed."
        );
      }

      setResult(response.data);
    } catch (err) {
      if (axios.isCancel(err)) return;

      if (
        err.code === "ECONNABORTED" ||
        !err.response
      ) {
        setError(
          "Unable to confirm the processing result. Check the transaction history before submitting again."
        );
      } else {
        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to process the invoice."
        );
      }
    } finally {
      requestRef.current = null;

      if (!controller.signal.aborted) {
        setIsProcessing(false);
      }
    }
  };

  const isPdf =
    file?.type === "application/pdf" ||
    /\.pdf$/i.test(file?.name || "");

  const formatAmount = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);

  return (
    <div className="space-y-6">

      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">
          Invoice Processing
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Upload, extract, validate and securely process supplier invoices.
        </p>
      </div>

      {/* Upload and Preview Section */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

        {/* Upload Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6">

          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-3">
              <CloudUpload
                size={23}
                className="text-emerald-600"
              />
            </div>

            <div>
              <h2 className="font-semibold text-slate-800">
                Upload Invoice
              </h2>

              <p className="text-sm text-slate-500">
                Upload a document or enter invoice details.
              </p>
            </div>
          </div>

          {/* Input Mode */}
          <div className="mb-5 flex gap-2 rounded-xl bg-slate-100 p-1">

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => handleModeChange("file")}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                mode === "file"
                  ? "bg-white text-emerald-600 shadow-sm"
                  : "text-slate-500"
              }`}
            >
              <CloudUpload size={17} />
              Upload File
            </button>

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => handleModeChange("text")}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                mode === "text"
                  ? "bg-white text-emerald-600 shadow-sm"
                  : "text-slate-500"
              }`}
            >
              <Type size={17} />
              Enter Text
            </button>
          </div>

          {/* File Upload */}
          {mode === "file" && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                className="hidden"
                disabled={isProcessing}
                onChange={(e) => {
                  handleFile(e.target.files[0]);
                  e.target.value = "";
                }}
              />

              <div
                onDragOver={(e) => {
                  e.preventDefault();

                  if (!isProcessing) {
                    setIsDragging(true);
                  }
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`rounded-xl border-2 border-dashed p-8 text-center transition ${
                  isDragging
                    ? "border-emerald-500 bg-emerald-50"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <CloudUpload
                  size={40}
                  className="mx-auto mb-4 text-emerald-500"
                />

                <p className="font-medium text-slate-700">
                  Drag and drop your invoice here
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  PDF, JPG, PNG, WEBP — Maximum 10 MB
                </p>

                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  Browse Files
                </button>
              </div>

              {file && (
                <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <FileText
                      size={22}
                      className="shrink-0 text-emerald-500"
                    />

                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-700">
                        {file.name}
                      </p>

                      <p className="text-xs text-slate-500">
                        {(file.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={handleRemove}
                    className="rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:opacity-50"
                    aria-label="Remove file"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              )}
            </>
          )}

          {/* Text Input */}
          {mode === "text" && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-medium text-slate-700">
                  Invoice Details
                </label>

                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => {
                    setInvoiceText(sampleText);
                    clearResults();
                  }}
                  className="text-sm font-medium text-emerald-600 hover:text-emerald-700"
                >
                  Use Sample
                </button>
              </div>

              <textarea
                value={invoiceText}
                disabled={isProcessing}
                onChange={(e) => {
                  setInvoiceText(e.target.value);
                  clearResults();
                }}
                placeholder="Enter invoice details in English, Hindi or Marathi..."
                rows={12}
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 outline-none focus:border-emerald-500"
              />
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-600"
            >
              <AlertCircle size={18} className="shrink-0" />
              {error}
            </div>
          )}

          {/* Process Button */}
          <button
            type="button"
            onClick={handleProcessInvoice}
            disabled={
              isProcessing ||
              Boolean(result) ||
              (mode === "file" && !file) ||
              (mode === "text" && !invoiceText.trim())
            }
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isProcessing ? (
              <>
                <LoaderCircle
                  size={19}
                  className="animate-spin"
                />
                Processing Invoice...
              </>
            ) : result ? (
              <>
                <CheckCircle size={19} />
                Processing Completed
              </>
            ) : (
              <>
                <ShieldCheck size={19} />
                Process Invoice
              </>
            )}
          </button>

          <div className="mt-3 flex items-start gap-2 text-xs text-slate-500">
            <ShieldCheck
              size={16}
              className="shrink-0 text-emerald-600"
            />

            <p>
              Payments are simulated in sandbox mode and
              processed automatically only when all security
              checks pass. No real money is transferred.
            </p>
          </div>

          {result && (
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setInvoiceText("");
                clearResults();
              }}
              className="mt-3 w-full rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Process Another Invoice
            </button>
          )}
        </div>

        {/* Preview Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6">

          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-slate-100 p-3">
              <FileText size={23} className="text-slate-600" />
            </div>

            <div>
              <h2 className="font-semibold text-slate-800">
                Invoice Preview
              </h2>

              <p className="text-sm text-slate-500">
                Review the submitted invoice.
              </p>
            </div>
          </div>

          <div className="flex min-h-80 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">

            {mode === "file" && preview ? (
              isPdf ? (
                <iframe
                  src={preview}
                  title="Invoice PDF Preview"
                  className="h-[420px] w-full"
                />
              ) : (
                <img
                  src={preview}
                  alt="Uploaded invoice"
                  className="max-h-[420px] w-full object-contain"
                />
              )
            ) : mode === "text" && invoiceText.trim() ? (
              <pre className="min-h-80 w-full whitespace-pre-wrap break-words p-5 text-sm leading-7 text-slate-700">
                {invoiceText}
              </pre>
            ) : (
              <div className="p-8 text-center">
                <FileText
                  size={48}
                  className="mx-auto mb-3 text-slate-300"
                />

                <p className="font-medium text-slate-500">
                  No invoice selected
                </p>

                <p className="mt-1 text-sm text-slate-400">
                  Your invoice preview will appear here.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Processing Indicator */}
      {isProcessing && (
        <div className="flex items-center gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <LoaderCircle
            size={26}
            className="shrink-0 animate-spin text-emerald-600"
          />

          <div>
            <h3 className="font-semibold text-emerald-800">
              AI Agent is processing your invoice
            </h3>

            <p className="mt-1 text-sm text-emerald-700">
              Extracting information, verifying the supplier,
              matching the purchase order and checking the weekly budget.
            </p>
          </div>
        </div>
      )}

      {/* Processing Results */}
      {result && (
        <div className="space-y-6">

          {/* Extraction Status */}
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <ScanLine
              size={22}
              className="text-emerald-600"
            />

            <div>
              <h3 className="font-semibold text-slate-800">
                Invoice Extraction Completed
              </h3>

              <p className="text-sm text-slate-500">
                Invoice data extracted using Google Gemini.
              </p>
            </div>
          </div>

          {/* Extracted Invoice */}
          <ExtractedInvoice
            invoice={result.invoice}
            isDemo={false}
          />

          {/* Guardrail Validation */}
          <PaymentValidation
            result={result.validationResult}
            isDemo={false}
          />

          {/* Successful Sandbox Payment */}
          {result.status === "PAID" &&
            result.payment?.status === "SUCCESS" && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">

                <div className="flex items-start gap-4">
                  <div className="rounded-full bg-emerald-100 p-3">
                    <CheckCircle
                      size={28}
                      className="text-emerald-600"
                    />
                  </div>

                  <div>
                    <h2 className="text-lg font-bold text-emerald-800">
                      Sandbox Payment Successful
                    </h2>

                    <p className="mt-1 text-sm text-emerald-700">
                      All mandatory security checks passed.
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                  <div className="rounded-xl bg-white p-4">
                    <p className="text-xs text-slate-500">
                      Amount Paid (Simulated)
                    </p>

                    <div className="mt-2 flex items-center gap-1 text-xl font-bold text-emerald-700">
                      <IndianRupee size={18} />
                      {Number(result.payment.amount).toLocaleString(
                        "en-IN",
                        {
                          maximumFractionDigits: 2,
                        }
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl bg-white p-4">
                    <p className="text-xs text-slate-500">
                      Supplier
                    </p>

                    <p className="mt-2 font-semibold text-slate-800">
                      {result.invoice.supplierName}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white p-4">
                    <p className="text-xs text-slate-500">
                      Transaction Status
                    </p>

                    <p className="mt-2 font-semibold text-emerald-600">
                      SUCCESS
                    </p>
                  </div>

                </div>

                <div className="mt-4 rounded-xl bg-white p-4">
                  <p className="text-xs text-slate-500">
                    Sandbox Transaction Reference
                  </p>

                  <p className="mt-2 break-all font-mono text-sm text-slate-700">
                    {result.payment.sandboxReference}
                  </p>
                </div>

                <Link
                  to="/transactions"
                  className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700"
                >
                  View Transactions
                  <ArrowRight size={17} />
                </Link>
              </div>
            )}

          {/* Held Payment */}
          {result.status === "HELD" && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">

              <div className="flex items-start gap-4">
                <div className="rounded-full bg-amber-100 p-3">
                  <AlertTriangle
                    size={26}
                    className="text-amber-600"
                  />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-amber-800">
                    Payment On Hold
                  </h2>

                  <p className="mt-2 text-sm text-amber-700">
                    {result.validationResult.reason}
                  </p>

                  <p className="mt-2 text-sm text-amber-700">
                    No payment has been executed.
                    Owner review and successful revalidation
                    are required.
                  </p>

                  <p className="mt-2 text-sm font-semibold text-amber-800">
                    Invoice Amount:{" "}
                    {result.invoice.amount != null
                      ? formatAmount(result.invoice.amount)
                      : "Unknown"}
                  </p>
                </div>
              </div>

              <Link
                to="/approvals"
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-amber-700"
              >
                Go to Approvals
                <ArrowRight size={16} />
              </Link>
            </div>
          )}

          {/* Blocked Payment */}
          {result.status === "BLOCKED" && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6">

              <div className="flex items-start gap-4">
                <div className="rounded-full bg-red-100 p-3">
                  <ShieldX
                    size={28}
                    className="text-red-600"
                  />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-red-800">
                    Payment Blocked
                  </h2>

                  <p className="mt-2 text-sm text-red-700">
                    {result.validationResult.reason}
                  </p>

                  <p className="mt-2 text-sm text-red-700">
                    The security guardrails prevented this
                    payment. No money was transferred.
                  </p>

                  <p className="mt-2 text-sm font-semibold text-red-800">
                    Invoice Amount:{" "}
                    {result.invoice.amount != null
                      ? formatAmount(result.invoice.amount)
                      : "Unknown"}
                  </p>
                </div>
              </div>

              <Link
                to="/transactions"
                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-red-700"
              >
                View Transactions
                <ArrowRight size={17} />
              </Link>
            </div>
          )}

          {/* Other Processing Status */}
          {!["PAID", "HELD", "BLOCKED"].includes(
            result.status
          ) && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="font-medium text-slate-700">
                Invoice Status: {result.status}
              </p>
            </div>
          )}

        </div>
      )}
    </div>
  );
};

export default Invoices;