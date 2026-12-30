import {
  ShieldCheck,
  ShieldX,
  CheckCircle,
  XCircle,
  AlertTriangle,
} from "lucide-react";

const PaymentValidation = ({ result, isDemo = false }) => {
  if (!result) return null;

  const checkStyles = {
    PASS: {
      icon: CheckCircle,
      color: "text-emerald-600",
      badge: "bg-emerald-100 text-emerald-700",
      label: "Passed",
    },
    HOLD: {
      icon: AlertTriangle,
      color: "text-amber-600",
      badge: "bg-amber-100 text-amber-700",
      label: "Review Required",
    },
    BLOCK: {
      icon: XCircle,
      color: "text-red-600",
      badge: "bg-red-100 text-red-700",
      label: "Failed",
    },
  };

  const decisionStyles = {
    PAY: {
      icon: ShieldCheck,
      title: "Payment Allowed",
      className: "bg-emerald-50 border-emerald-200 text-emerald-700",
    },
    HOLD: {
      icon: AlertTriangle,
      title: "Payment On Hold",
      className: "bg-amber-50 border-amber-200 text-amber-700",
    },
    BLOCK: {
      icon: ShieldX,
      title: "Payment Blocked",
      className: "bg-red-50 border-red-200 text-red-700",
    },
  };

  const decision =
    decisionStyles[result.decision] || decisionStyles.HOLD;

  const DecisionIcon = decision.icon;

  return (
    <div className="bg-white border border-slate-200
                    rounded-xl shadow-sm p-6 space-y-5">

      {/* Heading */}
      <div className="flex items-center justify-between">

        <div className="flex items-center gap-3">

          <div className="bg-emerald-100 text-emerald-600
                          rounded-xl p-3">

            <ShieldCheck size={26} />

          </div>

          <div>

            <h2 className="text-lg font-semibold text-slate-900">
              Payment Validation Results
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              Security checks performed on the invoice
            </p>

          </div>

        </div>

        {isDemo && (
          <span className="text-xs bg-blue-100 text-blue-700
                           rounded-full px-3 py-1">
            Demo
          </span>
        )}

      </div>

      {/* Individual Validation Checks */}
      <div className="space-y-3">

        {result.checks.map((check) => {

          const style =
            checkStyles[check.status] || checkStyles.HOLD;

          const Icon = style.icon;

          return (

            <div
              key={check.id}
              className="flex items-center gap-3 p-4
                         bg-slate-50 border border-slate-100
                         rounded-xl"
            >

              <Icon
                size={24}
                className={`${style.color} shrink-0`}
              />

              <div className="flex-1">

                <h3 className="text-sm font-semibold text-slate-800">
                  {check.name}
                </h3>

                <p className="text-xs text-slate-500 mt-1">
                  {check.message}
                </p>

              </div>

              <span
                className={`px-3 py-1 rounded-full
                            text-xs font-medium ${style.badge}`}
              >
                {style.label}
              </span>

            </div>

          );
        })}

      </div>

      {/* Final Decision */}
      <div
        className={`flex items-center gap-4 p-5
                    border rounded-xl ${decision.className}`}
      >

        <DecisionIcon size={36} className="shrink-0" />

        <div>

          <h3 className="text-lg font-bold">
            {decision.title}
          </h3>

          <p className="text-sm mt-1">
            {result.reason}
          </p>

        </div>

      </div>

    </div>
  );
};

export default PaymentValidation;