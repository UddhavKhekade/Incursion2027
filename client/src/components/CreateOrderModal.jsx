import { useState } from "react";
import { X, ClipboardList, Info } from "lucide-react";

import { suppliers } from "../data/suppliers";

const CreateOrderModal = ({ onClose, onCreateOrder }) => {
  const [formData, setFormData] = useState({
    supplierId: "",
    amount: "",
    dueDate: "",
    description: "",
  });

  const trustedSuppliers = suppliers.filter(
    (supplier) => supplier.status === "Trusted"
  );

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const selectedSupplier = trustedSuppliers.find(
      (supplier) => supplier.id === formData.supplierId
    );

    if (!selectedSupplier) return;

    onCreateOrder({
      supplierId: selectedSupplier.id,
      supplier: selectedSupplier.name,
      amount: Number(formData.amount),
      dueDate: formData.dueDate,
      description: formData.description,
    });

    onClose();
  };

  const inputClass = `w-full border border-slate-200
                      rounded-lg px-4 py-2.5 text-sm
                      outline-none focus:ring-2
                      focus:ring-emerald-500`;

  return (
    <div className="fixed inset-0 z-50 bg-black/40
                    backdrop-blur-sm flex items-center
                    justify-center p-4">

      <div className="bg-white rounded-2xl shadow-xl
                      w-full max-w-md p-6
                      max-h-[90vh] overflow-y-auto">

        {/* Modal header */}
        <div className="flex items-start justify-between mb-4">

          <div className="bg-blue-100 text-blue-600
                          rounded-xl p-3">
            <ClipboardList size={25} />
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded-lg hover:bg-slate-100"
          >
            <X size={22} className="text-slate-500" />
          </button>

        </div>

        <h2 className="text-xl font-bold text-slate-900">
          Create Purchase Order
        </h2>

        <p className="text-sm text-slate-500 mt-1 mb-6">
          Register an expected supplier payment.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Supplier selection */}
          <div>

            <label className="block text-sm font-medium
                              text-slate-700 mb-2">
              Supplier
            </label>

            <select
              name="supplierId"
              value={formData.supplierId}
              onChange={handleChange}
              className={inputClass}
              required
            >

              <option value="">Select trusted supplier</option>

              {trustedSuppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}

            </select>

          </div>

          {/* Expected amount */}
          <div>

            <label className="block text-sm font-medium
                              text-slate-700 mb-2">
              Expected Amount (₹)
            </label>

            <input
              type="number"
              name="amount"
              value={formData.amount}
              onChange={handleChange}
              placeholder="Enter order amount"
              min="0.01"
              step="0.01"
              className={inputClass}
              required
            />

          </div>

          {/* Due date */}
          <div>

            <label className="block text-sm font-medium
                              text-slate-700 mb-2">
              Payment Due Date
            </label>

            <input
              type="date"
              name="dueDate"
              value={formData.dueDate}
              onChange={handleChange}
              className={inputClass}
              required
            />

          </div>

          {/* Description */}
          <div>

            <label className="block text-sm font-medium
                              text-slate-700 mb-2">
              Description
            </label>

            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Enter order details (optional)"
              rows={3}
              className={`${inputClass} resize-none`}
            />

          </div>

          {/* Information */}
          <div className="flex items-center gap-3
                          p-3 bg-blue-50 rounded-lg">

            <Info size={22} className="text-blue-600 shrink-0" />

            <p className="text-xs text-blue-700">
              This order will be used to validate
              future supplier invoices.
            </p>

          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-2">

            <button
              type="button"
              onClick={onClose}
              className="flex-1 border border-slate-200
                         rounded-lg py-2.5 text-sm
                         hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="flex-1 bg-emerald-600 text-white
                         rounded-lg py-2.5 text-sm font-medium
                         hover:bg-emerald-700"
            >
              Create Order
            </button>

          </div>

        </form>
      </div>
    </div>
  );
};

export default CreateOrderModal;