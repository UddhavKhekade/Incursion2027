import { useState, useEffect } from "react";
import axios from "axios";

import {
  Search,
  Plus,
  ShieldCheck,
  Users,
  Clock,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import AddSupplierModal from "../components/AddSupplierModal";

const API_URL = import.meta.env.VITE_API_URL;

const Suppliers = () => {
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [supplierList, setSupplierList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch suppliers from backend
  useEffect(() => {
    const controller = new AbortController();

    const fetchSuppliers = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await axios.get(
          `${API_URL}/api/suppliers`,
          { signal: controller.signal }
        );

        setSupplierList(response.data.suppliers);

      } catch (error) {
        if (!controller.signal.aborted) {
          setError("Failed to fetch suppliers.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchSuppliers();

    return () => controller.abort();
  }, []);

  // Register supplier in database
  const handleAddSupplier = async (newSupplier) => {
    try {
      const response = await axios.post(
        `${API_URL}/api/suppliers`,
        newSupplier
      );

      setSupplierList((prev) => [
        response.data.supplier,
        ...prev,
      ]);

      setSearch("");

    } catch (error) {
      throw new Error(
        error.response?.data?.message ||
        "Failed to register supplier."
      );
    }
  };

  // Filter suppliers
  const filteredSuppliers = supplierList.filter((supplier) =>
    supplier.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">

      {/* Search and Add Supplier */}
      <div className="flex items-center justify-between gap-4">

        <div className="flex items-center gap-2 bg-white
                        border border-slate-200 rounded-lg
                        px-4 py-2.5 w-full max-w-sm">

          <Search size={20} className="text-slate-400" />

          <input
            type="text"
            placeholder="Search suppliers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full outline-none text-sm"
          />

        </div>

        <button
          onClick={() => setShowModal(true)}
          disabled={loading || !!error}
          className="flex items-center gap-2 bg-emerald-600
                     hover:bg-emerald-700 text-white
                     px-4 py-2.5 rounded-lg text-sm
                     font-medium shrink-0
                     disabled:opacity-50"
        >
          <Plus size={20} />
          Add Supplier
        </button>

      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-3 bg-red-50
                        text-red-600 p-4 rounded-lg">

          <AlertCircle size={20} />

          <p className="text-sm">{error}</p>

        </div>
      )}

      {/* Supplier Table */}
      <div className="bg-white border border-slate-200
                      rounded-xl shadow-sm overflow-hidden">

        {loading ? (

          <div className="flex flex-col items-center
                          justify-center py-16">

            <LoaderCircle
              size={35}
              className="animate-spin text-emerald-600"
            />

            <p className="text-sm text-slate-500 mt-4">
              Loading suppliers...
            </p>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full text-sm text-left">

              <thead className="bg-slate-50 text-slate-500">

                <tr>
                  <th className="px-6 py-4 font-medium">
                    Supplier
                  </th>

                  <th className="px-6 py-4 font-medium">
                    Supplier ID
                  </th>

                  <th className="px-6 py-4 font-medium">
                    Contact
                  </th>

                  <th className="px-6 py-4 font-medium">
                    UPI ID
                  </th>

                  <th className="px-6 py-4 font-medium">
                    Status
                  </th>
                </tr>

              </thead>

              <tbody className="divide-y divide-slate-100">

                {filteredSuppliers.map((supplier) => (

                  <tr
                    key={supplier.id}
                    className="hover:bg-slate-50 transition-colors"
                  >

                    {/* Supplier Name */}
                    <td className="px-6 py-4">

                      <div className="flex items-center gap-3">

                        <div className="w-11 h-11 bg-emerald-100
                                        text-emerald-700 rounded-lg
                                        flex items-center justify-center
                                        font-semibold shrink-0">

                          {supplier.name
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((word) => word[0])
                            .join("")
                            .toUpperCase()}

                        </div>

                        <div>

                          <p className="font-semibold text-slate-800">
                            {supplier.name}
                          </p>

                          <p className="text-xs text-slate-500 mt-1">
                            {supplier.category}
                          </p>

                        </div>

                      </div>

                    </td>

                    {/* Supplier ID */}
                    <td className="px-6 py-4 text-slate-600">
                      {supplier.id}
                    </td>

                    {/* Contact Number */}
                    <td className="px-6 py-4 text-slate-600">
                      {supplier.phone}
                    </td>

                    {/* UPI ID */}
                    <td className="px-6 py-4 text-slate-600">
                      {supplier.upiId || "Not provided"}
                    </td>

                    {/* Verification Status */}
                    <td className="px-6 py-4">

                      <span
                        className={`inline-flex items-center gap-1
                                    px-3 py-1 rounded-full
                                    text-xs font-medium ${
                          supplier.status === "Trusted"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >

                        {supplier.status === "Trusted" ? (
                          <ShieldCheck size={14} />
                        ) : (
                          <Clock size={14} />
                        )}

                        {supplier.status}

                      </span>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

            {/* Empty State */}
            {!error && filteredSuppliers.length === 0 && (

              <div className="flex flex-col items-center
                              justify-center py-12 text-slate-500">

                <Users
                  size={40}
                  className="text-slate-300 mb-3"
                />

                <p>No suppliers found.</p>

              </div>

            )}

          </div>

        )}

      </div>

      {/* Add Supplier Modal */}
      {showModal && (

        <AddSupplierModal
          onClose={() => setShowModal(false)}
          onAddSupplier={handleAddSupplier}
        />

      )}

    </div>
  );
};

export default Suppliers;