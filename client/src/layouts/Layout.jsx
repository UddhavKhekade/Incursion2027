import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

const pageDetails = {
  "/": {
    title: "Dashboard",
    description: "Manage your supplier payments",
  },
  "/suppliers": {
    title: "Suppliers",
    description: "Manage your trusted suppliers",
  },
  "/purchase-orders": {
    title: "Purchase Orders",
    description: "Manage and track supplier orders",
  },
  "/invoices": {
    title: "Invoices",
    description: "Upload and process supplier invoices",
  },
  "/approvals": {
    title: "Approvals",
    description: "Review payments requiring your attention",
  },
  "/transactions": {
    title: "Transactions",
    description: "Track your payment history",
  },
};

const Layout = () => {
  const location = useLocation();

  const page = pageDetails[location.pathname] || {
    title: "PaySahayak",
    description: "Autonomous payment assistant",
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />

      <div className="flex-1 min-w-0">
        <Navbar
          title={page.title}
          description={page.description}
        />

        <main className="p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;