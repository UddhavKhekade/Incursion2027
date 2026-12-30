import {
  LayoutDashboard,
  Users,
  ShoppingCart,
  FileText,
  ShieldAlert,
  ReceiptText,
  ShieldCheck,
  FlaskConical,
} from "lucide-react";

import { NavLink } from "react-router-dom";

const menuItems = [
  {
    name: "Dashboard",
    path: "/",
    icon: LayoutDashboard,
  },
  {
    name: "Suppliers",
    path: "/suppliers",
    icon: Users,
  },
  {
    name: "Purchase Orders",
    path: "/purchase-orders",
    icon: ShoppingCart,
  },
  {
    name: "Invoices",
    path: "/invoices",
    icon: FileText,
  },
  {
    name: "Approvals",
    path: "/approvals",
    icon: ShieldAlert,
  },
  {
    name: "Transactions",
    path: "/transactions",
    icon: ReceiptText,
  },
];

const Sidebar = () => {
  return (
    <aside className="sticky top-0 h-screen w-64 shrink-0
                      bg-slate-900 text-white flex flex-col p-5">

      {/* Branding */}
      <div className="flex items-center gap-3 mb-8">
        <div className="bg-emerald-500 p-2.5 rounded-xl">
          <ShieldCheck size={25} />
        </div>

        <div>
          <h1 className="text-xl font-bold">
            PaySahayak
          </h1>

          <p className="text-xs text-slate-400">
            Payment Assistant
          </p>
        </div>
      </div>

      <div className="border-t border-slate-700 mb-6" />

      {/* Navigation */}
      <p className="text-xs font-semibold text-slate-400
                    tracking-wider mb-4 px-3">
        WORKSPACE
      </p>

      <nav className="flex flex-col gap-2">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-3
                rounded-lg text-sm font-medium transition-colors
                ${
                  isActive
                    ? "bg-emerald-500/15 text-emerald-400"
                    : "text-slate-300 hover:bg-slate-800"
                }`
              }
            >
              <Icon size={20} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Sandbox indicator */}
      <div className="mt-auto bg-slate-800 rounded-xl p-3
                      flex items-center gap-3">

        <FlaskConical
          size={22}
          className="text-emerald-400 shrink-0"
        />

        <div>
          <p className="text-sm font-medium">
            Sandbox Mode
          </p>

          <p className="text-xs text-slate-400">
            No real payments
          </p>
        </div>

      </div>
    </aside>
  );
};

export default Sidebar;