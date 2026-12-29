import { Search, Bell, ChevronDown } from "lucide-react";

const Navbar = ({
  title = "Dashboard",
  description = "Manage your supplier payments",
}) => {
  return (
    <header className="bg-white border-b border-slate-200
                       px-8 py-4 flex items-center
                       justify-between gap-4">

      {/* Page title */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          {title}
        </h1>

        <p className="text-sm text-slate-500 mt-1">
          {description}
        </p>
      </div>

      {/* Right section */}
      <div className="flex items-center gap-5">

        {/* Search bar */}
        <div className="hidden md:flex items-center gap-2
                        bg-slate-50 border border-slate-200
                        rounded-lg px-3 py-2">

          <Search size={18} className="text-slate-400" />

          <input
            type="text"
            placeholder="Search invoices..."
            className="bg-transparent outline-none text-sm
                       text-slate-700 w-40"
          />
        </div>

        {/* Notifications */}
        <button
          aria-label="Notifications"
          className="relative p-2 rounded-lg
                     hover:bg-slate-100 transition-colors"
        >
          <Bell size={22} className="text-slate-600" />

          <span className="absolute top-1 right-1
                           w-2 h-2 bg-red-500 rounded-full" />
        </button>

        {/* Vertical divider */}
        <div className="h-9 w-px bg-slate-200" />

        {/* Profile */}
        <button className="flex items-center gap-3">

          <div className="h-10 w-10 rounded-full bg-emerald-100
                          text-emerald-700 font-semibold
                          flex items-center justify-center">
            SO
          </div>

          <div className="text-left">
            <p className="text-sm font-semibold text-slate-800">
              Shop Owner
            </p>

            <p className="text-xs text-slate-500">
              Admin
            </p>
          </div>

          <ChevronDown size={16} className="text-slate-400" />
        </button>

      </div>
    </header>
  );
};

export default Navbar;