import { Briefcase, Coins, Home, TrendingUp } from "lucide-react";
import { clsx } from "clsx";

function MoneyRow({ icon: Icon, label, value, highlight, isHero = false }) {
  return (
    <div
      className={clsx(
        "flex items-center justify-between rounded-xl border px-3 py-2 backdrop-blur-xl",
        isHero
          ? "animate-pulse border-cyan-200/70 bg-gradient-to-r from-cyan-300/40 via-sky-300/35 to-blue-300/40 shadow-[0_0_28px_rgba(56,189,248,0.45)]"
          : highlight
            ? "border-emerald-300/70 bg-emerald-300/25"
            : "border-white/15 bg-slate-900/55"
      )}
    >
      <div className="flex items-center gap-2 text-slate-100">
        <Icon size={16} />
        <span className={clsx("text-sm", isHero && "font-semibold text-cyan-50")}>
          {label}
        </span>
      </div>
      <span
        className={clsx(
          "font-semibold text-white",
          isHero && "text-3xl font-extrabold tracking-wide text-cyan-50 drop-shadow-[0_0_20px_rgba(34,211,238,0.9)]"
        )}
      >
        {Number(value || 0).toLocaleString("zh-CN", {
          maximumFractionDigits: 2,
        })}
      </span>
    </div>
  );
}

export default function CompareCard({ title, result, highlights }) {
  return (
    <div className="space-y-3 rounded-2xl border border-white/10 bg-slate-900/70 p-4 backdrop-blur-xl">
      <h3 className="font-semibold text-white">{title}</h3>
      <MoneyRow
        icon={Coins}
        label="到手月薪 (元)"
        value={result.monthlyTakeHome}
        highlight={highlights.monthlyTakeHome}
      />
      <MoneyRow
        icon={Briefcase}
        label="到手年薪 (元)"
        value={result.annualTakeHome}
        highlight={highlights.annualTakeHome}
      />
      <MoneyRow
        icon={Home}
        label="去房租后年净值 (元)"
        value={result.annualNetAfterRent}
        highlight={highlights.annualNetAfterRent}
      />
      <MoneyRow
        icon={Coins}
        label="去除所有成本后年净值 (元)"
        value={result.annualNetAfterAllCosts}
        highlight={highlights.annualNetAfterAllCosts}
      />
      <MoneyRow
        icon={TrendingUp}
        label="终极时薪 (元/小时)"
        value={result.realHourlyRate}
        highlight={highlights.realHourlyRate}
        isHero
      />
    </div>
  );
}
