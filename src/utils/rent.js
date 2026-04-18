const CACHE_KEY = "rent-estimate-cache-v1";
const DEFAULT_RENT = 3000;
const REQUEST_TIMEOUT_MS = 10000;

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (error) {
    return {};
  }
}

function writeCache(cache) {
  localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
}

function extractNumber(text) {
  const matched = String(text).match(/\d+(\.\d+)?/);
  return matched ? Number(matched[0]) : 0;
}

export async function fetchAverageRent({ apiKey, province, cityOrDistrict }) {
  const area = `${province}${cityOrDistrict}`;
  const cache = readCache();
  if (cache[area]) {
    return { rent: cache[area], fromCache: true };
  }

  if (!apiKey) {
    if (typeof window !== "undefined") {
      window.alert("DeepSeek API Key 未填写，已使用默认房租 3000 元，请检查 Key。");
    }
    return {
      rent: DEFAULT_RENT,
      fromCache: false,
      usedDefault: true,
      error: "请先输入 DeepSeek API Key",
    };
  }

  let timeoutId;
  try {
    const controller = new AbortController();
    timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const response = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          {
            role: "system",
            content: "你是消费数据助手，请仅输出一个数字，表示该地区单人平均月租金（人民币元）。",
          },
          {
            role: "user",
            content: `请根据 ${area} 的消费水平，估算单人居住的平均月租金（整租/合租折中值），仅返回数字。`,
          },
        ],
        temperature: 0.2,
      }),
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        if (typeof window !== "undefined") {
          window.alert(
            "DeepSeek API Key 可能无效，已使用默认房租 3000 元，请检查 Key。"
          );
        }
        return {
          rent: DEFAULT_RENT,
          fromCache: false,
          usedDefault: true,
          error: `API Key 可能无效：${response.status}`,
        };
      }
      throw new Error(`请求失败：${response.status}`);
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content ?? "";
    const rent = extractNumber(content);
    if (!rent) {
      throw new Error("未能解析房租数值");
    }

    const nextCache = { ...cache, [area]: rent };
    writeCache(nextCache);
    return { rent, fromCache: false };
  } catch (error) {
    if (timeoutId) clearTimeout(timeoutId);
    const isTimeout = error?.name === "AbortError";
    if (typeof window !== "undefined") {
      window.alert(
        isTimeout
          ? "DeepSeek 请求超时，已使用默认房租 3000 元，请检查网络。"
          : "DeepSeek 请求异常，已使用默认房租 3000 元，请检查网络或 API Key。"
      );
    }
    return {
      rent: DEFAULT_RENT,
      fromCache: false,
      usedDefault: true,
      error: isTimeout ? "请求超时" : error.message,
    };
  }
}
