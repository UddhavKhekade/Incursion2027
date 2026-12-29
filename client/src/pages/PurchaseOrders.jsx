import { useState, useEffect } from "react";
import axios from "axios";

import {
  Search,
  Plus,
  ClipboardList,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import CreateOrderModal from "../components/CreateOrderModal";

const API_URL = import.meta.env.VITE_API_URL;

const PurchaseOrders = () => {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [orderList, setOrderList] = useState([]);
  const [supplierList, setSupplierList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const statusColors = {
    Paid: "bg-emerald-100 text-emerald-700",
    Open: "bg-blue-100 text-blue-700",
    "Awaiting Payment": "bg-amber-100 text-amber-700",
    Cancelled: "bg-red-100 text-red-700",
  };

  // Fetch purchase orders and suppliers
  useEffect(() => {
    const controller = new AbortController();

    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");

        const [ordersResponse, suppliersResponse] =
          await Promise.all([
            axios.get(
              `${API_URL}/api/purchase-orders`,
              { signal: controller.signal }
            ),

            axios.get(
              `${API_URL}/api/suppliers`,
              { signal: controller.signal }
            ),
          ]);

        setOrderList(
          ordersResponse.data.purchaseOrders
        );

        setSupplierList(
          suppliersResponse.data.suppliers
        );

      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            "Failed to load purchase orders or suppliers."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => controller.abort();
  }, []);

  // Create purchase order in database
  const handleCreateOrder = async (newOrder) => {
    try {
      const response = await axios.post(
        `${API_URL}/api/purchase-orders`,
        newOrder
      );

      setOrderList((prev) => [
        response.data.purchaseOrder,
        ...prev,
      ]);

      setStatus("All");
      setSearch("");

    } catch (error) {
      throw new Error(
        error.response?.data?.message ||
        "Failed to create purchase order."
      );
    }
  };

  // Filter purchase orders
  const filteredOrders = orderList.filter((order) => {
    const matchesSearch =
      order.supplier.toLowerCase().includes(search.toLowerCase()) ||
      order.id.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      status === "All" || order.status === status;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">

      {/* Search, Filter and Create Order */}
      <div className="flex flex-wrap items-center
                      justify-between gap-4">

        <div className="flex flex-wrap items-center gap-3">

          {/* Search */}
          <div className="flex items-center gap-2 bg-white
                          border border-slate-200 rounded-lg
                          px-4 py-2.5">

            <Search size={20} className="text-slate-400" />

            <input
              type="text"
              placeholder="Search purchase orders..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="outline-none text-sm w-full"
            />

          </div>

          {/* Status Filter */}
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="bg-white border border-slate-200
                       rounded-lg px-4 py-2.5 text-sm
                       text-slate-600 outline-none"
          >

            <option value="All">All Statuses</option>
            <option value="Open">Open</option>

            <option value="Awaiting Payment">
              Awaiting Payment
            </option>

            <option value="Paid">Paid</option>
            <option value="Cancelled">Cancelled</option>

          </select>

        </div>

        {/* Create Order Button */}
        <button
          onClick={() => setShowModal(true)}
          disabled={loading || !!error}
          className="flex items-center gap-2 bg-emerald-600
                     hover:bg-emerald-700 text-white
                     px-4 py-2.5 rounded-lg text-sm
                     font-medium disabled:opacity-50"
        >
          <Plus size={20} />
          Create Order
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

      {/* Purchase Orders Table */}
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
              Loading purchase orders...
            </p>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="bg-slate-50 text-slate-500">

                <tr>

                  <th className="px-6 py-4 font-medium">
                    Order ID
                  </th>

                  <th className="px-6 py-4 font-medium">
                    Supplier
                  </th>

                  <th className="px-6 py-4 font-medium">
                    Expected Amount
                  </th>

                  <th className="px-6 py-4 font-medium">
                    Due Date
                  </th>

                  <th className="px-6 py-4 font-medium">
                    Status
                  </th>

                </tr>

              </thead>

              <tbody className="divide-y divide-slate-100">

                {filteredOrders.map((order) => (

                  <tr
                    key={order.id}
                    className="hover:bg-slate-50 transition-colors"
                  >

                    {/* Order ID */}
                    <td className="px-6 py-4">

                      <div className="flex items-center gap-3">

                        <div className="p-2.5 bg-blue-50
                                        text-blue-600 rounded-lg">

                          <ClipboardList size={20} />

                        </div>

                        <span className="font-medium text-slate-800">
                          {order.id}
                        </span>

                      </div>

                    </td>

                    {/* Supplier */}
                    <td className="px-6 py-4 text-slate-700">
                      {order.supplier}
                    </td>

                    {/* Expected Amount */}
                    <td className="px-6 py-4 font-semibold
                                   text-slate-900">

                      ₹{order.amount.toLocaleString("en-IN")}

                    </td>

                    {/* Due Date */}
                    <td className="px-6 py-4 text-slate-600">

                      {new Date(order.dueDate).toLocaleDateString(
                        "en-IN",
                        {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          timeZone: "UTC",
                        }
                      )}

                    </td>

                    {/* Status */}
                    <td className="px-6 py-4">

                      <span
                        className={`px-3 py-1 rounded-full
                                    text-xs font-medium
                                    whitespace-nowrap ${
                          statusColors[order.status] ||
                          "bg-slate-100 text-slate-600"
                        }`}
                      >

                        {order.status}

                      </span>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

            {/* Empty State */}
            {!error && filteredOrders.length === 0 && (

              <div className="flex flex-col items-center
                              justify-center py-12 text-slate-500">

                <ClipboardList
                  size={40}
                  className="text-slate-300 mb-3"
                />

                <p>No purchase orders found.</p>

              </div>

            )}

          </div>

        )}

      </div>

      {/* Create Order Modal */}
      {showModal && (

        <CreateOrderModal
          suppliers={supplierList}
          onClose={() => setShowModal(false)}
          onCreateOrder={handleCreateOrder}
        />

      )}

    </div>
  );
};

export default PurchaseOrders;