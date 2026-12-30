import { ArrowRight, FileText } from "lucide-react";
import { Link } from "react-router-dom";

const RecentInvoices = ({ invoices = [] }) => {
  const statusColors = {
    Paid: "bg-emerald-100 text-emerald-700",
    Held: "bg-amber-100 text-amber-700",
    Blocked: "bg-red-100 text-red-700",
  };

  return (
    <div className="bg-white border border-slate-200
                    rounded-xl shadow-sm">

      {/* Heading */}
      <div className="flex items-center justify-between p-6">

        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Recent Invoices
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            Latest invoices processed by PaySahayak
          </p>
        </div>

        <Link
          to="/invoices"
          className="flex items-center gap-2 text-sm
                     font-medium text-emerald-600
                     hover:text-emerald-700"
        >
          View all
          <ArrowRight size={16} />
        </Link>

      </div>

      {/* Table */}
      <div className="overflow-x-auto">

        <table className="w-full text-left text-sm">

          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-6 py-4 font-medium">
                Invoice ID
              </th>

              <th className="px-6 py-4 font-medium">
                Supplier
              </th>

              <th className="px-6 py-4 font-medium">
                Amount
              </th>

              <th className="px-6 py-4 font-medium">
                Status
              </th>

              <th className="px-6 py-4 font-medium">
                Decision Reason
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">

            {invoices.map((invoice) => (
              <tr
                key={invoice.id}
                className="hover:bg-slate-50 transition-colors"
              >

                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <FileText
                      size={17}
                      className="text-slate-400"
                    />

                    <span className="font-medium text-slate-800">
                      {invoice.id}
                    </span>
                  </div>
                </td>

                <td className="px-6 py-4 text-slate-700">
                  {invoice.supplier}
                </td>

                <td className="px-6 py-4 font-semibold text-slate-900">
                  ₹{invoice.amount.toLocaleString("en-IN")}
                </td>

                <td className="px-6 py-4">
                  <span
                    className={`px-3 py-1 rounded-full
                                text-xs font-medium ${
                      statusColors[invoice.status] ||
                      "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {invoice.status}
                  </span>
                </td>

                <td className="px-6 py-4 text-slate-500">
                  {invoice.reason}
                </td>

              </tr>
            ))}

            {invoices.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="py-10 text-center text-slate-500"
                >
                  No invoices processed yet.
                </td>
              </tr>
            )}

          </tbody>

        </table>

      </div>
    </div>
  );
};

export default RecentInvoices;