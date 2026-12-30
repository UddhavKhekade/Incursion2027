import { ScanText, Info } from "lucide-react";

const ExtractedInvoice = ({ invoice, isDemo = false }) => {
  const fields = [
    {
      label: "Invoice Number",
      value: invoice?.invoiceNumber,
    },
    {
      label: "Purchase Order ID",
      value: invoice?.purchaseOrderId,
    },
    {
      label: "Supplier Name",
      value: invoice?.supplierName,
    },
    {
      label: "Total Amount",
      value: Number.isFinite(invoice?.amount)
        ? `₹${invoice.amount.toLocaleString("en-IN")}`
        : null,
    },
    {
      label: "UPI ID",
      value: invoice?.upiId,
    },
    {
      label: "Invoice Date",
      value: invoice?.invoiceDate,
    },
    {
      label: "Due Date",
      value: invoice?.dueDate,
    },
  ];

  return (
    <div className="bg-white border border-slate-200
                    rounded-xl shadow-sm p-6">

      {/* Heading */}
      <div className="flex items-center justify-between mb-6">

        <div className="flex items-center gap-3">

          <div className="bg-emerald-100 text-emerald-600
                          rounded-xl p-3">

            <ScanText size={25} />

          </div>

          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Extracted Invoice Details
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              Structured information from the supplier invoice
            </p>
          </div>

        </div>

        {invoice && (
          <span className="bg-blue-100 text-blue-700
                           rounded-full px-3 py-1 text-xs font-medium">
            {isDemo ? "Demo Data" : "Awaiting Validation"}
          </span>
        )}

      </div>

      {invoice ? (

        <>

          {/* Extracted Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2
                          lg:grid-cols-3 gap-4">

            {fields.map((field) => (

              <div
                key={field.label}
                className="bg-slate-50 border border-slate-200
                           rounded-lg p-4"
              >

                <p className="text-xs text-slate-500 mb-2">
                  {field.label}
                </p>

                <p className="text-sm font-semibold text-slate-800">
                  {field.value ?? "Not detected"}
                </p>

              </div>

            ))}

          </div>

          {/* Invoice Items */}
          <div className="mt-6">

            <h3 className="font-semibold text-slate-800 mb-3">
              Invoice Items
            </h3>

            <div className="border border-slate-200
                            rounded-lg overflow-x-auto">

              <table className="w-full text-sm text-left">

                <thead className="bg-slate-50 text-slate-500">

                  <tr>
                    <th className="p-4 font-medium">Product</th>
                    <th className="p-4 font-medium">Quantity</th>
                    <th className="p-4 font-medium">Amount</th>
                  </tr>

                </thead>

                <tbody className="divide-y divide-slate-100">

                  {invoice.items?.map((item, index) => (

                    <tr key={index}>

                      <td className="p-4 text-slate-700">
                        {item.name ?? "Not detected"}
                      </td>

                      <td className="p-4 text-slate-600">
                        {item.quantity ?? "Not detected"}
                      </td>

                      <td className="p-4 font-medium text-slate-800">
                        {Number.isFinite(item.amount)
                          ? `₹${item.amount.toLocaleString("en-IN")}`
                          : "Not detected"}
                      </td>

                    </tr>

                  ))}

                  {!invoice.items?.length && (

                    <tr>
                      <td
                        colSpan={3}
                        className="p-5 text-center text-slate-500"
                      >
                        No invoice items detected.
                      </td>
                    </tr>

                  )}

                </tbody>

              </table>

            </div>

          </div>

          {/* Validation Information */}
          <div className="flex items-center gap-3 mt-5
                          p-4 bg-blue-50 rounded-lg">

            <Info size={22} className="text-blue-600 shrink-0" />

            <p className="text-sm text-blue-700">
              Invoice data must pass security and payment
              validation checks before payment.
            </p>

          </div>

        </>

      ) : (

        <div className="flex flex-col items-center
                        justify-center py-12 text-slate-400">

          <ScanText size={48} className="mb-3" />

          <p className="text-sm font-medium">
            No extracted invoice data available.
          </p>

          <p className="text-xs mt-2">
            Extracted information will appear here after processing.
          </p>

        </div>

      )}

    </div>
  );
};

export default ExtractedInvoice;