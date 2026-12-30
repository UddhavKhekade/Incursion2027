import {
  useState,
  useEffect,
  useRef,
  useId,
} from "react";

import axios from "axios";

import {
  Wallet,
  X,
  IndianRupee,
  AlertCircle,
  ShieldCheck,
  LoaderCircle,
  Save,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL;

const formatCurrency = (amount) =>
  Number(amount).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });

const EditBudgetModal = ({
  weeklyBudget,
  paidAmount = 0,
  reservedAmount = 0,
  onClose,
  onSaved,
}) => {
  const [budgetLimit, setBudgetLimit] = useState(
    weeklyBudget == null ? "" : String(weeklyBudget)
  );

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const [minimumFromServer, setMinimumFromServer] =
    useState(null);

  const dialogRef = useRef(null);
  const requestRef = useRef(false);

  const titleId = useId();
  const inputId = useId();

  // Open modal when the component mounts.
  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  // Calculate minimum allowed budget.
  const committedPaise = Math.round(
    (Number(paidAmount || 0) +
      Number(reservedAmount || 0)) * 100
  );

  const minimumPaise = Math.max(
    committedPaise,
    Math.round(Number(minimumFromServer || 0) * 100)
  );

  const minimumBudget = minimumPaise / 100;

  // Validate budget.
  const budgetPattern =
    /^(0|[1-9]\d{0,9})(\.\d{1,2})?$/;

  const normalizedBudget = budgetLimit.trim();

  const isValidFormat =
    budgetPattern.test(normalizedBudget);

  const newBudgetPaise = isValidFormat
    ? Math.round(Number(normalizedBudget) * 100)
    : 0;

  const isValidBudget =
    isValidFormat &&
    newBudgetPaise >= minimumPaise;

  const remainingBudget = isValidBudget
    ? (newBudgetPaise - minimumPaise) / 100
    : 0;

  // Update weekly budget.
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (requestRef.current) return;

    setError("");

    if (!isValidFormat) {
      setError("Please enter a valid weekly budget.");
      return;
    }

    if (newBudgetPaise < minimumPaise) {
      setError(
        `Budget must be at least ${formatCurrency(
          minimumBudget
        )}.`
      );

      return;
    }

    requestRef.current = true;
    setIsSaving(true);

    try {
      const response = await axios.put(
        `${API_URL}/api/budgets/current`,
        {
          budgetLimit: normalizedBudget,
        },
        {
          timeout: 15000,
        }
      );

      onSaved(response.data.budget);
    } catch (error) {
      const data = error.response?.data;

      if (data?.minimumBudget !== undefined) {
        setMinimumFromServer(
          Number(data.minimumBudget)
        );

        setError(
          `${data.message} Minimum allowed budget: ${formatCurrency(
            data.minimumBudget
          )}.`
        );
      } else {
        setError(
          data?.message ||
            "Unable to confirm the budget update. Close this modal and refresh the dashboard before retrying."
        );
      }
    } finally {
      setIsSaving(false);
      requestRef.current = false;
    }
  };

  const handleClose = () => {
    if (!requestRef.current) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      className="fixed inset-0 m-auto max-h-[90vh] w-11/12 max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-slate-900/50"
    >

      <form onSubmit={handleSubmit}>

        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-slate-100 p-6">

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-emerald-50 p-3">

              <Wallet
                size={24}
                className="text-emerald-600"
              />

            </div>

            <div>

              <h2
                id={titleId}
                className="text-lg font-bold text-slate-800"
              >
                {weeklyBudget == null
                  ? "Set Weekly Budget"
                  : "Edit Weekly Budget"}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Manage your supplier payment limit.
              </p>

            </div>

          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={handleClose}
            aria-label="Close budget modal"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
          >

            <X size={21} />

          </button>

        </div>

        {/* Modal Body */}
        <div className="space-y-5 p-6">

          {/* Current Budget */}
          <div className="grid grid-cols-2 gap-3">

            <div className="rounded-xl bg-slate-50 p-4">

              <p className="text-xs text-slate-500">
                Current Budget
              </p>

              <h3 className="mt-2 text-lg font-bold text-slate-800">
                {weeklyBudget == null
                  ? "Not configured"
                  : formatCurrency(weeklyBudget)}
              </h3>

            </div>

            <div className="rounded-xl bg-slate-50 p-4">

              <p className="text-xs text-slate-500">
                Minimum Allowed Budget
              </p>

              <h3 className="mt-2 text-lg font-bold text-slate-800">
                {formatCurrency(minimumBudget)}
              </h3>

            </div>

          </div>

          {/* Budget Input */}
          <div>

            <label
              htmlFor={inputId}
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              New Weekly Budget
            </label>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 focus-within:border-emerald-500">

              <IndianRupee
                size={19}
                className="text-slate-400"
              />

              <input
                id={inputId}
                type="text"
                inputMode="decimal"
                autoFocus
                maxLength={13}
                value={budgetLimit}
                disabled={isSaving}
                placeholder="Enter weekly budget"
                onChange={(e) => {
                  setBudgetLimit(e.target.value);
                  setError("");
                }}
                className="w-full bg-transparent text-lg font-semibold text-slate-800 outline-none"
              />

            </div>

            <p className="mt-2 text-xs text-slate-500">
              The weekly budget cannot be lower than
              your already paid and reserved amounts.
            </p>

          </div>

          {/* New Budget Preview */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">

            <p className="text-sm font-medium text-emerald-700">
              Available Budget After Update
            </p>

            <h3 className="mt-2 text-2xl font-bold text-emerald-700">
              {isValidBudget
                ? formatCurrency(remainingBudget)
                : "—"}
            </h3>

            <p className="mt-2 text-xs text-emerald-600">
              After deducting known committed payments.
            </p>

          </div>

          {/* Security Information */}
          <div className="flex items-start gap-3 rounded-xl bg-blue-50 p-4">

            <ShieldCheck
              size={20}
              className="mt-0.5 shrink-0 text-blue-600"
            />

            <p className="text-xs leading-5 text-blue-700">
              Updating the budget affects future supplier
              payments in the current week. Previously
              completed payments remain unchanged.
            </p>

          </div>

          {/* Validation Error */}
          {!isValidBudget && normalizedBudget !== "" && (
            <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-700">

              <AlertCircle
                size={17}
                className="shrink-0"
              />

              {!isValidFormat
                ? "Enter a valid non-negative amount with up to two decimal places."
                : `Budget must be at least ${formatCurrency(
                    minimumBudget
                  )}.`}

            </div>
          )}

          {/* Backend Error */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-600"
            >

              <AlertCircle
                size={19}
                className="shrink-0"
              />

              {error}

            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="flex gap-3 border-t border-slate-100 p-6">

          <button
            type="button"
            disabled={isSaving}
            onClick={handleClose}
            className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSaving || !isValidBudget}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >

            {isSaving ? (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            ) : (
              <Save size={18} />
            )}

            {isSaving ? "Saving..." : "Save Budget"}

          </button>

        </div>

      </form>

    </dialog>
  );
};

export default EditBudgetModal;