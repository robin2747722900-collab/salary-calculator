import { useEffect, useMemo, useState } from "react";
import { Calculator, RefreshCw } from "lucide-react";
import { twMerge } from "tailwind-merge";
import CompareCard from "./components/CompareCard";
import { provinces, regionData } from "./data/regions";
import { fetchAverageRent } from "./utils/rent";
import { calculateSalaryBreakdown } from "./utils/tax";

const defaultProfile = {
  label: "工作",
  monthlySalary: 25000,
  annualBonus: 60000,
  socialSecurityRatio: 0.105,
  province: "上海市",
  district: "静安区",
  hoursPerDay: 9,
  daysPerMonth: 22,
  monthlyRent: 0,
  monthlyLivingCost: 3000,
};
const APP_STORAGE_KEY = "salary-calculator-form-v1";

function getSafeNumber(value, fallback = 0) {
  if (value === "") return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(parsed, 0);
}

function InputBlock({ profile, onChange, onFetchRent, loading, rentHint }) {
  const districtOptions = regionData[profile.province] || [];

  return (
    <div className="space-y-3 rounded-2xl border border-white/20 bg-slate-900/55 p-4 backdrop-blur-xl">
      <h2 className="font-semibold text-white">{profile.label}</h2>
      <div>
        <label>月薪（税前）</label>
        <input
          type="number"
          min="0"
          value={profile.monthlySalary}
          onChange={(e) =>
            onChange("monthlySalary", getSafeNumber(e.target.value, profile.monthlySalary))
          }
        />
      </div>
      <div>
        <label>年终奖</label>
        <input
          type="number"
          min="0"
          value={profile.annualBonus}
          onChange={(e) =>
            onChange("annualBonus", getSafeNumber(e.target.value, profile.annualBonus))
          }
        />
      </div>
      <div>
        <label>五险一金比例（0 - 1）</label>
        <input
          type="number"
          min="0"
          step="0.001"
          value={profile.socialSecurityRatio}
          onChange={(e) =>
            onChange(
              "socialSecurityRatio",
              getSafeNumber(e.target.value, profile.socialSecurityRatio)
            )
          }
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label>省 / 直辖市</label>
          <select
            value={profile.province}
            onChange={(e) => {
              const nextProvince = e.target.value;
              onChange("province", nextProvince);
              onChange("district", regionData[nextProvince]?.[0] ?? "");
            }}
          >
            {provinces.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>市 / 区</label>
          <select
            value={profile.district}
            onChange={(e) => onChange("district", e.target.value)}
          >
            {districtOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        onClick={onFetchRent}
        className={twMerge(
          "inline-flex items-center gap-2 rounded-lg border border-cyan-200/70 bg-cyan-400/20 px-3 py-2 text-sm text-white transition hover:bg-cyan-400/35",
          loading && "cursor-not-allowed opacity-70"
        )}
        disabled={loading}
      >
        <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
        估算月房租
      </button>
      <div>
        <label>月房租（可手动覆盖）</label>
        <input
          type="number"
          min="0"
          value={profile.monthlyRent}
          onChange={(e) =>
            onChange("monthlyRent", getSafeNumber(e.target.value, profile.monthlyRent))
          }
        />
        {rentHint ? <p className="mt-1 text-xs text-slate-700">{rentHint}</p> : null}
      </div>
      <div>
        <label>生活成本（月）</label>
        <input
          type="number"
          min="0"
          value={profile.monthlyLivingCost}
          onChange={(e) =>
            onChange(
              "monthlyLivingCost",
              getSafeNumber(e.target.value, profile.monthlyLivingCost)
            )
          }
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label>平均日工作时长</label>
          <input
            type="number"
            min="0"
            value={profile.hoursPerDay}
            onChange={(e) =>
              onChange("hoursPerDay", getSafeNumber(e.target.value, profile.hoursPerDay))
            }
          />
        </div>
        <div>
          <label>每月工作天数</label>
          <input
            type="number"
            min="0"
            value={profile.daysPerMonth}
            onChange={(e) =>
              onChange("daysPerMonth", getSafeNumber(e.target.value, profile.daysPerMonth))
            }
          />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [apiKey, setApiKey] = useState("");
  const [taxMode, setTaxMode] = useState("simple");
  const [leftProfile, setLeftProfile] = useState({ ...defaultProfile, label: "工作 A" });
  const [rightProfile, setRightProfile] = useState({
    ...defaultProfile,
    label: "工作 B",
    monthlySalary: 32000,
    annualBonus: 80000,
    province: "深圳市",
    district: "南山区",
  });
  const [loadingSide, setLoadingSide] = useState("");
  const [rentHint, setRentHint] = useState({ left: "", right: "" });
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(APP_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.apiKey) setApiKey(parsed.apiKey);
        if (parsed.taxMode) setTaxMode(parsed.taxMode);
        if (parsed.leftProfile) {
          setLeftProfile((prev) => ({ ...prev, ...parsed.leftProfile }));
        }
        if (parsed.rightProfile) {
          setRightProfile((prev) => ({ ...prev, ...parsed.rightProfile }));
        }
      }
    } catch (error) {
      // Ignore malformed local storage.
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    const payload = {
      apiKey,
      taxMode,
      leftProfile,
      rightProfile,
    };
    localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(payload));
  }, [apiKey, taxMode, leftProfile, rightProfile, isHydrated]);

  const leftResult = useMemo(
    () => calculateSalaryBreakdown({ ...leftProfile, taxMode }),
    [leftProfile, taxMode]
  );
  const rightResult = useMemo(
    () => calculateSalaryBreakdown({ ...rightProfile, taxMode }),
    [rightProfile, taxMode]
  );

  const highlights = useMemo(() => {
    const keys = [
      "monthlyTakeHome",
      "annualTakeHome",
      "annualNetAfterRent",
      "annualNetAfterAllCosts",
      "realHourlyRate",
    ];
    const leftHigh = {};
    const rightHigh = {};

    keys.forEach((key) => {
      if (leftResult[key] > rightResult[key]) {
        leftHigh[key] = true;
        rightHigh[key] = false;
      } else if (leftResult[key] < rightResult[key]) {
        leftHigh[key] = false;
        rightHigh[key] = true;
      } else {
        leftHigh[key] = false;
        rightHigh[key] = false;
      }
    });
    return { left: leftHigh, right: rightHigh };
  }, [leftResult, rightResult]);

  const updateProfile = (side, key, value) => {
    const setter = side === "left" ? setLeftProfile : setRightProfile;
    setter((prev) => ({ ...prev, [key]: value }));
  };

  const loadRent = async (side) => {
    const profile = side === "left" ? leftProfile : rightProfile;
    setLoadingSide(side);
    const result = await fetchAverageRent({
      apiKey,
      province: profile.province,
      cityOrDistrict: profile.district,
    });
    setLoadingSide("");

    if (result.error) {
      setRentHint((prev) => ({ ...prev, [side]: result.error }));
      return;
    }

    updateProfile(side, "monthlyRent", result.rent);
    setRentHint((prev) => ({
      ...prev,
      [side]: result.fromCache
        ? `已读取缓存：${profile.province}${profile.district}`
        : `已调用 DeepSeek 获取：${profile.province}${profile.district}`,
    }));
  };

  return (
    <main className="min-h-screen px-4 py-8 text-white">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="space-y-2">
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Calculator className="text-cyan-600" />
            薪资/生活质量计算器
          </h1>
          <p className="text-sm text-slate-700">
            双列对比税后收入、去房租净值和终极时薪（深色模式友好）。
          </p>
        </header>

        <section className="rounded-2xl border border-white/20 bg-slate-900/55 p-4 backdrop-blur-xl">
          <label>DeepSeek API Key（全局）</label>
          <input
            type="password"
            placeholder="sk-..."
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-white">
            <span>个税计算模式：</span>
            <label className="mb-0 flex items-center gap-2">
              <input
                type="radio"
                name="tax-mode"
                className="h-4 w-4"
                checked={taxMode === "simple"}
                onChange={() => setTaxMode("simple")}
              />
              简化（月度）
            </label>
            <label className="mb-0 flex items-center gap-2">
              <input
                type="radio"
                name="tax-mode"
                className="h-4 w-4"
                checked={taxMode === "annual-cumulative"}
                onChange={() => setTaxMode("annual-cumulative")}
              />
              精确（年度累计）
            </label>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <InputBlock
            profile={leftProfile}
            loading={loadingSide === "left"}
            rentHint={rentHint.left}
            onChange={(key, value) => updateProfile("left", key, value)}
            onFetchRent={() => loadRent("left")}
          />
          <InputBlock
            profile={rightProfile}
            loading={loadingSide === "right"}
            rentHint={rentHint.right}
            onChange={(key, value) => updateProfile("right", key, value)}
            onFetchRent={() => loadRent("right")}
          />
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <CompareCard
            title="工作 A 结果"
            result={leftResult}
            highlights={highlights.left}
          />
          <CompareCard
            title="工作 B 结果"
            result={rightResult}
            highlights={highlights.right}
          />
        </section>
      </div>
    </main>
  );
}
