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

function Field({ label, children, hint }) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-[#3f3f46]">{label}</label>
      {children}
      {hint ? <p className="text-xs text-[#6b7280]">{hint}</p> : null}
    </div>
  );
}

function InputBlock({ profile, onChange, onFetchRent, loading, rentHint }) {
  const districtOptions = regionData[profile.province] || [];

  return (
    <div className="space-y-5 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 transition-shadow duration-300 hover:shadow-lg">
      <h2 className="text-lg font-semibold tracking-tight text-[#1a1a1a]">{profile.label}</h2>
      <Field label="月薪（税前）">
        <input
          type="number"
          min="0"
          value={profile.monthlySalary}
          onChange={(e) =>
            onChange("monthlySalary", getSafeNumber(e.target.value, profile.monthlySalary))
          }
        />
      </Field>
      <Field label="年终奖">
        <input
          type="number"
          min="0"
          value={profile.annualBonus}
          onChange={(e) =>
            onChange("annualBonus", getSafeNumber(e.target.value, profile.annualBonus))
          }
        />
      </Field>
      <Field label="五险一金比例（0 - 1）">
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
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="省 / 直辖市">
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
        </Field>
        <Field label="市 / 区">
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
        </Field>
      </div>

      <button
        onClick={onFetchRent}
        className={twMerge(
          "inline-flex w-fit items-center gap-2 rounded-full bg-[#1a1a1a] px-4 py-2.5 text-sm font-medium text-white transition duration-200 hover:-translate-y-0.5 hover:bg-black hover:shadow-md active:translate-y-0",
          loading && "cursor-not-allowed opacity-70"
        )}
        disabled={loading}
      >
        <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
        估算月房租
      </button>
      <Field label="月房租（可手动覆盖）" hint={rentHint}>
        <input
          type="number"
          min="0"
          value={profile.monthlyRent}
          onChange={(e) =>
            onChange("monthlyRent", getSafeNumber(e.target.value, profile.monthlyRent))
          }
        />
      </Field>
      <Field label="生活成本（月）">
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
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="平均日工作时长">
          <input
            type="number"
            min="0"
            value={profile.hoursPerDay}
            onChange={(e) =>
              onChange("hoursPerDay", getSafeNumber(e.target.value, profile.hoursPerDay))
            }
          />
        </Field>
        <Field label="每月工作天数">
          <input
            type="number"
            min="0"
            value={profile.daysPerMonth}
            onChange={(e) =>
              onChange("daysPerMonth", getSafeNumber(e.target.value, profile.daysPerMonth))
            }
          />
        </Field>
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
    <main className="min-h-screen bg-[#f8f9fa] px-4 py-8 text-[#1a1a1a] md:px-6 md:py-10">
      <div className="mx-auto max-w-7xl space-y-8">
        <header className="sticky top-4 z-10 rounded-3xl border border-white/70 bg-white/75 px-5 py-4 shadow-sm backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight md:text-3xl">
              <Calculator className="text-[#1a1a1a]" />
              薪资/生活质量计算器
            </h1>
            <span className="rounded-full bg-[#1a1a1a]/5 px-3 py-1 text-xs font-medium text-[#4b5563]">
              Vibe Edition
            </span>
          </div>
          <p className="mt-2 text-sm text-[#6b7280]">
            双列对比税后收入、去房租净值与终极时薪，聚焦真实生活质量。
          </p>
        </header>

        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
          <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr] lg:items-end">
            <Field label="DeepSeek API Key（全局）">
              <input
                type="password"
                placeholder="sk-..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
            </Field>
            <div className="space-y-2">
              <span className="text-sm font-medium text-[#3f3f46]">个税计算模式</span>
              <div className="inline-flex rounded-full bg-[#f3f4f6] p-1">
                <button
                  type="button"
                  className={twMerge(
                    "rounded-full px-4 py-2 text-sm font-medium transition",
                    taxMode === "simple"
                      ? "bg-[#1a1a1a] text-white shadow-sm"
                      : "text-[#6b7280] hover:text-[#1a1a1a]"
                  )}
                  onClick={() => setTaxMode("simple")}
                >
                  简化（月度）
                </button>
                <button
                  type="button"
                  className={twMerge(
                    "rounded-full px-4 py-2 text-sm font-medium transition",
                    taxMode === "annual-cumulative"
                      ? "bg-[#1a1a1a] text-white shadow-sm"
                      : "text-[#6b7280] hover:text-[#1a1a1a]"
                  )}
                  onClick={() => setTaxMode("annual-cumulative")}
                >
                  精确（年度累计）
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-5 lg:grid-cols-2">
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

        <section className="grid gap-5 lg:grid-cols-2">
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
