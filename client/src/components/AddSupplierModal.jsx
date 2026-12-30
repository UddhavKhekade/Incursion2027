import { useState } from "react";

import {
  X,
  UserPlus,
  ShieldCheck,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

const AddSupplierModal = ({ onClose, onAddSupplier }) => {
  const [formData, setFormData] = useState({
    name: "",
    category: "",
    phone: "",
    upiId: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setSubmitError("");
  };

  // Submit supplier data to backend
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError("");

    try {
      await onAddSupplier({
        name: formData.name.trim(),
        category: formData.category,
        phone: formData.phone.trim(),
        upiId: formData.upiId.trim(),
      });

    } catch (error) {
      setSubmitError(
        error.message || "Failed to register supplier."
      );
      return;

    } finally {
      setIsSubmitting(false);
    }

    // Close only after successful registration
    onClose();
  };

  const inputClass = `w-full px-4 py-2.5 border
                      border-slate-200 rounded-lg text-sm
                      outline-none focus:ring-2
                      focus:ring-emerald-500
                      disabled:bg-slate-100
                      disabled:cursor-not-allowed`;

  return (
    <div className="fixed inset-0 z-50 bg-black/40
                    flex items-center justify-center p-4
                    backdrop-blur-sm">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-supplier-title"
        className="bg-white rounded-2xl shadow-xl
                   w-full max-w-md p-6
                   max-h-[90vh] overflow-y-auto"
      >

        {/* Modal Heading */}
        <div className="flex justify-between items-start mb-4">

          <div className="p-3 bg-emerald-100
                          text-emerald-600 rounded-xl">

            <UserPlus size={24} />

          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="p-1 rounded-lg hover:bg-slate-100
                       disabled:opacity-50"
          >
            <X size={22} className="text-slate-500" />
          </button>

        </div>

        <h2
          id="add-supplier-title"
          className="text-xl font-bold text-slate-900"
        >
          Add Supplier
        </h2>

        <p className="text-sm text-slate-500 mt-1 mb-6">
          Register supplier details for secure payments.
        </p>

        {/* Supplier Form */}
        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Supplier Name */}
          <div>

            <label
              htmlFor="supplier-name"
              className="block text-sm font-medium
                         text-slate-700 mb-2"
            >
              Supplier Name
            </label>

            <input
              id="supplier-name"
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter supplier name"
              className={inputClass}
              disabled={isSubmitting}
              pattern={".*\\S.*"}
              required
            />

          </div>

          {/* Category */}
          <div>

            <label
              htmlFor="supplier-category"
              className="block text-sm font-medium
                         text-slate-700 mb-2"
            >
              Category
            </label>

            <select
              id="supplier-category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              className={inputClass}
              disabled={isSubmitting}
              required
            >

              <option value="">Select category</option>

              <option value="General Goods">
                General Goods
              </option>

              <option value="Grocery">Grocery</option>

              <option value="Packaging">Packaging</option>

              <option value="Food Products">
                Food Products
              </option>

              <option value="Electronics">
                Electronics
              </option>

              <option value="Other">Other</option>

            </select>

          </div>

          {/* Contact Number */}
          <div>

            <label
              htmlFor="supplier-phone"
              className="block text-sm font-medium
                         text-slate-700 mb-2"
            >
              Contact Number
            </label>

            <input
              id="supplier-phone"
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="Enter 10-digit contact number"
              pattern="[0-9]{10}"
              maxLength={10}
              className={inputClass}
              disabled={isSubmitting}
              required
            />

          </div>

          {/* UPI ID */}
          <div>

            <label
              htmlFor="supplier-upi"
              className="block text-sm font-medium
                         text-slate-700 mb-2"
            >
              UPI ID
            </label>

            <input
              id="supplier-upi"
              type="text"
              name="upiId"
              value={formData.upiId}
              onChange={handleChange}
              placeholder="supplier@example"
              pattern={"[^\\s@]+@[^\\s@]+"}
              className={inputClass}
              disabled={isSubmitting}
              required
            />

          </div>

          {/* Security Information */}
          <div className="flex items-center gap-3
                          bg-emerald-50 rounded-lg p-3">

            <ShieldCheck
              size={22}
              className="text-emerald-600 shrink-0"
            />

            <p className="text-xs text-emerald-700">
              Supplier payment details will be used for
              invoice verification. New suppliers require
              verification before payments can be processed.
            </p>

          </div>

          {/* Backend Error Message */}
          {submitError && (

            <div
              role="alert"
              className="flex items-center gap-2
                         bg-red-50 text-red-600
                         p-3 rounded-lg"
            >

              <AlertCircle size={18} className="shrink-0" />

              <p className="text-sm">{submitError}</p>

            </div>

          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">

            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 border border-slate-200
                         rounded-lg py-2.5 text-sm
                         hover:bg-slate-50
                         disabled:opacity-50
                         disabled:cursor-not-allowed"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 flex items-center
                         justify-center gap-2
                         bg-emerald-600 text-white
                         rounded-lg py-2.5 text-sm
                         font-medium hover:bg-emerald-700
                         disabled:opacity-50
                         disabled:cursor-not-allowed"
            >

              {isSubmitting ? (
                <>
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                  Registering...
                </>
              ) : (
                "Add Supplier"
              )}

            </button>

          </div>

        </form>

      </div>

    </div>
  );
};

export default AddSupplierModal;