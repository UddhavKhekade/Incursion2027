import { Routes, Route } from "react-router-dom";
import Layout from "./layouts/Layout.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Suppliers from "./pages/Suppliers.jsx";
import PurchaseOrders from "./pages/PurchaseOrders.jsx";
import Invoices from "./pages/Invoices.jsx";
import Approvals from "./pages/Approvals.jsx";
import Transactions from "./pages/Transactions.jsx";

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>

        <Route index element={<Dashboard />} />

        <Route path="suppliers" element={<Suppliers />} />

        <Route
          path="purchase-orders"
          element={<PurchaseOrders />}
        />

        <Route path="invoices" element={<Invoices />} />

        <Route path="approvals" element={<Approvals />} />

        <Route path="transactions" element={<Transactions />} />

      </Route>
    </Routes>
  );
};

export default App;