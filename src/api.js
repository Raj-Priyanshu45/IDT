const base = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
export async function api(path, method = "GET", data) {
  let response;
  try {
    response = await fetch(base + path, {
      method,
      credentials: "include",
      headers: data ? { "Content-Type": "application/json" } : {},
      body: data ? JSON.stringify(data) : undefined,
    });
  } catch {
    throw Object.assign(new Error("Cannot reach Saha Bank. Check that the backend is running."), {
      code: "NETWORK",
    });
  }
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    if (response.status === 401) window.dispatchEvent(new Event("saha-signed-out"));
    throw Object.assign(new Error(error.message || "The request could not be completed. Try again."), {
      code: error.code || (response.status >= 500 ? "NETWORK" : undefined),
    });
  }
  return response.status === 204 ? null : response.json();
}
export const money = (amount) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(amount);
export const date = (value, lang = "en") =>
  new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
export const paymentKinds = {
  TRANSFER: ["Send money", "पैसे भेजें"],
  RECHARGE: ["Mobile recharge", "मोबाइल रिचार्ज"],
  ELECTRICITY: ["Electricity bill", "बिजली का बिल"],
  WATER: ["Water bill", "पानी का बिल"],
};
export function errorText(error, t) {
  const hi = {
    PIN: "स्क्रीन पर दिखाया गया अभ्यास पिन भरें।",
    OTP: "दिखाया गया अभ्यास कोड भरें।",
    FUNDS: "आपके खाते में पर्याप्त राशि नहीं है।",
    AMOUNT: "शून्य से अधिक राशि और अधिकतम दो दशमलव अंक भरें।",
    EXPIRED: "कोड समाप्त हो गया है। फिर से शुरू करें।",
    PERSON: "एक सहेजा हुआ नाम चुनें।",
    REF: "SA-1234 के रूप में दूसरा अभ्यास खाता भरें।",
    NAME: "2 से 60 अक्षरों का नाम भरें।",
    DUPLICATE: "यह खाता पहले से सहेजा हुआ है।",
    NETWORK: "सर्वर से संपर्क नहीं हो पाया। फिर प्रयास करें।",
    SERVICE_REF: "दिखाए गए उदाहरण के अनुसार संदर्भ भरें।",
  };
  return error ? t(error.message, hi[error.code] || "अनुरोध पूरा नहीं हुआ। फिर प्रयास करें।") : "";
}
