import { Wallet, ShieldCheck, AlertTriangle } from "lucide-react";

const BudgetOverview = ({ budget, spent }) => {
  const remaining = budget - spent;

  const percentage = budget > 0
    ? Math.round((spent / budget) * 100)
    : 0;

  const isExceeded = spent > budget;
  const isWarning = percentage >= 80 || remaining <= 0;

  const formatCurrency = (amount) => {
    return `₹${amount.toLocaleString("en-IN")}`;
  };

  return (
    <div className="bg-white border border-slate-200
                    rounded-xl p-6 shadow-sm">

      {/* Heading */}
      <div className="flex items-center justify-between mb-6">

        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Weekly Budget Overview
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            Monitor your supplier payment spending
          </p>
        </div>

        <div className="bg-emerald-100 text-emerald-600
                        p-3 rounded-xl">
          <Wallet size={24} />
        </div>

      </div>

      {/* Budget statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-6">

        <div>
          <p className="text-sm text-slate-500">
            Weekly Budget
          </p>

          <h3 className="text-2xl font-bold text-slate-900 mt-1">
            {formatCurrency(budget)}
          </h3>
        </div>

        <div>
          <p className="text-sm text-slate-500">
            Amount Spent
          </p>

          <h3 className="text-2xl font-bold text-slate-900 mt-1">
            {formatCurrency(spent)}
          </h3>
        </div>

        <div>
          <p className="text-sm text-slate-500">
            Remaining
          </p>

          <h3 className={`text-2xl font-bold mt-1 ${
            isExceeded ? "text-red-600" : "text-emerald-600"
          }`}>
            {formatCurrency(remaining)}
          </h3>
        </div>

      </div>

      {/* Progress bar */}
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm text-slate-500">
          Budget utilisation
        </p>

        <span className="text-sm font-semibold text-slate-900">
          {percentage}%
        </span>
      </div>

      <div className="w-full h-3 bg-slate-200
                      rounded-full overflow-hidden">

        <div
          className={`h-full rounded-full transition-all duration-500 ${
            isExceeded
              ? "bg-red-500"
              : isWarning
              ? "bg-amber-500"
              : "bg-emerald-500"
          }`}
          style={{
            width: `${Math.min(percentage, 100)}%`,
          }}
        />

      </div>

      {/* Budget status */}
      <div className={`flex items-center gap-3 p-4 rounded-lg mt-5 ${
        isExceeded
          ? "bg-red-50 text-red-700"
          : isWarning
          ? "bg-amber-50 text-amber-700"
          : "bg-emerald-50 text-emerald-700"
      }`}>

        {isWarning ? (
          <AlertTriangle size={22} className="shrink-0" />
        ) : (
          <ShieldCheck size={22} className="shrink-0" />
        )}

        <div>
          <p className="text-sm font-semibold">
            {isExceeded
              ? "Weekly budget exceeded"
              : remaining <= 0
              ? "Weekly budget exhausted"
              : isWarning
              ? "Approaching weekly budget limit"
              : "Budget is within safe limits"}
          </p>

          <p className="text-xs mt-1">
            {isExceeded
              ? `${formatCurrency(Math.abs(remaining))} over budget.`
              : `${formatCurrency(remaining)} available for supplier payments.`}
          </p>
        </div>

      </div>

    </div>
  );
};

export default BudgetOverview;