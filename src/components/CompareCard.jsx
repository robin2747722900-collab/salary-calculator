import { Briefcase, Coins, Home, TrendingUp } from "lucide-react";
import { clsx } from "clsx";

function MoneyRow({ icon: Icon, label, value, highlight, isHero = false }) {
  return (
    <div
      className={clsx(
        "result-enter flex items-center justify-between rounded-2xl border px-4 py-3 transition-all duration-200",
        isHero
          ? "border-amber-300 bg-gradient-to-r from-amber-100 via-yellow-50 to-amber-100 text-amber-950 shadow-[0_10px_30px_rgba(245,158,11,0.28)]"
          : highlight
            ? "border-emerald-300 bg-emerald-50 text-emerald-950 shadow-[0_8px_24px_rgba(16,185,129,0.18)]"
            : "border-transparent bg-[#f3f4f6] text-[#1f2937]"
      )}
    >
      <div className="flex items-center gap-2">
        <Icon size={16} />
        <span className={clsx("text-sm", isHero && "font-medium text-amber-800")}>{label}</span>
        {highlight && !isHero ? (
          <span className="rounded-full bg-emerald-600/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
            更优
          </span>
        ) : null}
        {isHero ? (
          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
            核心指标
          </span>
        ) : null}
      </div>
      <span
        className={clsx(
          "font-semibold",
          highlight && !isHero && "text-emerald-800",
          isHero && "text-3xl font-bold tracking-tight text-amber-900"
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
    <div className="space-y-3 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 transition-shadow duration-300 hover:shadow-lg">
      <h3 className="text-lg font-semibold tracking-tight text-[#1a1a1a]">{title}</h3>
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
