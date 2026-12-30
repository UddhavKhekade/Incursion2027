import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

const StatCard = ({
  title,
  value,
  description,
  icon: Icon,
  color,
  to,
}) => {
  const colors = {
    green: "bg-emerald-100 text-emerald-600",
    blue: "bg-blue-100 text-blue-600",
    yellow: "bg-amber-100 text-amber-600",
    red: "bg-red-100 text-red-600",
  };

  const content = (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">
          {title}
        </p>

        <div className={`p-3 rounded-xl ${colors[color] || colors.blue}`}>
          <Icon size={22} />
        </div>
      </div>

      <h2 className="text-3xl font-bold text-slate-900 mt-4">
        {value}
      </h2>

      <div className="flex items-center justify-between mt-2">
        <p className="text-xs text-slate-500">
          {description}
        </p>

        {to && (
          <ArrowUpRight size={16} className="text-slate-400" />
        )}
      </div>
    </>
  );

  const cardClass = `block bg-white border border-slate-200
                     rounded-xl p-5 shadow-sm transition-all`;

  return to ? (
    <Link
      to={to}
      className={`${cardClass} hover:shadow-md
                  hover:border-emerald-400 cursor-pointer`}
    >
      {content}
    </Link>
  ) : (
    <div className={cardClass}>
      {content}
    </div>
  );
};

export default StatCard;