import React, { useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRight,
  Eye,
  EyeOff,
  Landmark,
  Send,
  Smartphone,
  Zap,
  Droplets,
  Users,
  Wallet,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { api, money, date, errorText, paymentKinds } from "./api";
import { PersonForm } from "./Payments";
export function BalanceTile({ account, shown, setShown, t }) {
  return (
    <div className="balance-tile">
      <span className="bank-waves" aria-hidden="true" />
      <div className="balance-content">
        <p className="account-type">
          <Landmark />
          {t("Savings account", "बचत खाता")}
        </p>
        <p className="balance-label">{t("Available balance", "उपलब्ध राशि")}</p>
        <div className="balance-line">
          <strong className="big-balance">{shown ? money(account.balance) : "••••••"}</strong>
          <button
            aria-label={shown ? t("Hide balance", "राशि छिपाएँ") : t("Show balance", "राशि दिखाएँ")}
            onClick={() => setShown(!shown)}
          >
            {shown ? <EyeOff /> : <Eye />}
          </button>
        </div>
        <span className="account-number">
          {account.holder} · {account.accountRef}
        </span>
      </div>
    </div>
  );
}
function List({ items, t, lang }) {
  return items.length ? (
    <ul className="transaction-list">
      {items.map((x) => (
        <li key={x.id}>
          <a className="tx-row" href={"#receipt/" + x.id}>
            <span className={"tx-symbol " + (x.direction === "CREDIT" ? "in" : "")}>
              {x.direction === "CREDIT" ? <ArrowDownLeft /> : <ArrowUpRight />}
            </span>
            <span className="tx-name">
              <strong>{x.recipient}</strong>
              <small>
                {x.direction === "CREDIT" ? t("Received", "प्राप्त") : t("Paid", "भुगतान")} ·{" "}
                {date(x.createdAt, lang)}
              </small>
            </span>
            <b className={"tx-amount " + (x.direction === "CREDIT" ? "credit" : "")}>
              {x.direction === "CREDIT" ? "+" : "−"}
              {money(x.amount)}
            </b>
          </a>
        </li>
      ))}
    </ul>
  ) : (
    <p className="quiet">
      {t("No transactions match these filters.", "इन विकल्पों से कोई लेन-देन नहीं मिला।")}
    </p>
  );
}
export function Home({ account, t, lang, shown, setShown }) {
  const actions = [
    [Send, "pay/TRANSFER", ...paymentKinds.TRANSFER],
    [Smartphone, "pay/RECHARGE", ...paymentKinds.RECHARGE],
    [Zap, "pay/ELECTRICITY", ...paymentKinds.ELECTRICITY],
    [Droplets, "pay/WATER", ...paymentKinds.WATER],
    [Users, "people", "Saved recipients", "सहेजे हुए नाम"],
    [Wallet, "balance", "Balance enquiry", "राशि की जानकारी"],
  ];
  const totals = account.transactions.reduce(
    (s, x) => ({ ...s, [x.direction]: s[x.direction] + Number(x.amount) }),
    { CREDIT: 0, DEBIT: 0 },
  );
  return (
    <>
      <div className="welcome">
        <h1>{t("Hello, Asha.", "नमस्ते, आशा।")}</h1>
        <p>{t("What would you like to do today?", "आज आप क्या करना चाहेंगी?")}</p>
      </div>
      <div className="account-grid">
        <section>
          <BalanceTile {...{ account, t, shown, setShown }} />
          <h2 className="small-heading">{t("Banking services", "बैंक सेवाएँ")}</h2>
          <div className="service-grid">
            {actions.map(([Icon, path, en, hi]) => (
              <a href={"#" + path} key={path}>
                <Icon />
                <span>{t(en, hi)}</span>
              </a>
            ))}
          </div>
        </section>
        <section>
          <div className="card">
            <h2>{t("Recent activity", "हाल के लेन-देन")}</h2>
            <List items={account.transactions.slice(0, 4)} {...{ t, lang }} />
            <a className="text-link" href="#history">
              {t("All transactions", "सभी लेन-देन")} <ArrowRight />
            </a>
          </div>
          <div className="mini-summary">
            <h2>{t("Account activity summary", "खाते का सारांश")}</h2>
            <p>
              {t("Total received", "कुल प्राप्त")} <b>{money(totals.CREDIT)}</b>
            </p>
            <p>
              {t("Total paid", "कुल भुगतान")} <b>{money(totals.DEBIT)}</b>
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
export function History({ account, t, lang }) {
  const [q, setQ] = useState(""),
    [type, setType] = useState("ALL"),
    [from, setFrom] = useState(""),
    [to, setTo] = useState("");
  function localDay(x) {
    const d = new Date(x);
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0"),
    ].join("-");
  }
  const items = account.transactions.filter((x) => {
    const d = localDay(x.createdAt);
    return (
      (type === "ALL" || x.direction === type) &&
      (!from || d >= from) &&
      (!to || d <= to) &&
      [x.recipient, x.description, x.accountRef, x.id, x.kind]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase())
    );
  });
  return (
    <div className="flow wider">
      <h1>{t("Transaction history", "लेन-देन का इतिहास")}</h1>
      <p className="lead">
        {t("Open a transaction to see or print its receipt.", "रसीद देखने या प्रिंट करने के लिए लेन-देन चुनें।")}
      </p>
      <div className="card">
        <div className="history-grid">
          <label>
            {t("Search", "खोजें")}
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("Name, note or reference", "नाम या संदर्भ")}
            />
          </label>
          <label>
            {t("Transaction type", "लेन-देन प्रकार")}
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="ALL">{t("All types", "सभी")}</option>
              <option value="CREDIT">{t("Received", "प्राप्त")}</option>
              <option value="DEBIT">{t("Paid", "भुगतान")}</option>
            </select>
          </label>
          <label>
            {t("From date", "शुरू की तारीख")}
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label>
            {t("To date", "अंतिम तारीख")}
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
        </div>
        {from && to && from > to && (
          <p role="alert" className="error">
            {t("The end date must follow the start date.", "अंतिम तारीख शुरू की तारीख के बाद होनी चाहिए।")}
          </p>
        )}
        <List {...{ items, t, lang }} />
        {(q || from || to || type !== "ALL") && (
          <button
            className="text-link"
            onClick={() => {
              setQ("");
              setFrom("");
              setTo("");
              setType("ALL");
            }}
          >
            {t("Clear filters", "विकल्प हटाएँ")}
          </button>
        )}
      </div>
    </div>
  );
}
export function People({ account, setAccount, t }) {
  const [selected, setSelected] = useState(null),
    [error, setError] = useState(null),
    [busy, setBusy] = useState(false);
  async function remove(id) {
    setBusy(true);
    try {
      await api("/beneficiaries/" + id, "DELETE");
      setAccount((a) => ({ ...a, beneficiaries: a.beneficiaries.filter((p) => p.id !== id) }));
      setSelected(null);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h1>{t("Saved recipients", "सहेजे हुए नाम")}</h1>
      <p className="lead">
        {t(
          "Manage the people you can pay from this practice account.",
          "इस अभ्यास खाते से भुगतान के लिए नाम जोड़ें या हटाएँ।",
        )}
      </p>
      <div className="account-grid">
        <section className="card">
          <h2>{t("Your recipients", "आपके प्राप्तकर्ता")}</h2>
          {account.beneficiaries.length === 0 && (
            <p>{t("Add your first practice recipient.", "पहला अभ्यास नाम जोड़ें।")}</p>
          )}
          {account.beneficiaries.map((p) => (
            <div className="person-line" key={p.id}>
              <span>
                <b>{p.name}</b>
                <small>{p.accountRef}</small>
              </span>
              {selected !== p.id ? (
                <button aria-label={t("Remove ", "हटाएँ ") + p.name} onClick={() => setSelected(p.id)}>
                  <Trash2 />
                </button>
              ) : (
                <div>
                  <button disabled={busy} onClick={() => remove(p.id)}>
                    {t("Confirm removal", "हटाने की पुष्टि")}
                  </button>
                  <button onClick={() => setSelected(null)}>{t("Keep", "रखें")}</button>
                </div>
              )}
            </div>
          ))}
          {error && <p role="alert">{errorText(error, t)}</p>}
        </section>
        <PersonForm
          t={t}
          onSaved={(p) => setAccount((a) => ({ ...a, beneficiaries: [...a.beneficiaries, p] }))}
        />
      </div>
    </>
  );
}
export function Help({ t }) {
  const faqs = [
    [
      "How do I send money?",
      "पैसे कैसे भेजें?",
      "Choose Send money, select a practice recipient, enter the amount and review it. Use PIN 1234 and the code shown on the next screen.",
      "पैसे भेजें चुनें, नाम और राशि भरें। जाँच के बाद पिन 1234 और दिखाया गया कोड भरें।",
    ],
    [
      "What if a payment fails?",
      "भुगतान असफल हो तो?",
      "Check your balance, amount and practice codes. Only successful payments appear in your history.",
      "अपनी राशि और अभ्यास कोड जाँचें। केवल सफल भुगतान इतिहास में दिखते हैं।",
    ],
    [
      "Where is my receipt?",
      "रसीद कहाँ है?",
      "Open Activity, choose a payment, then select Print or save PDF.",
      "लेन-देन खोलें, भुगतान चुनें और रसीद प्रिंट करें।",
    ],
    [
      "Is any real money used?",
      "क्या असली पैसे लगते हैं?",
      "All balances, recipients and codes are for practice. Use made-up account and service references.",
      "सभी राशियाँ और कोड अभ्यास के लिए हैं। काल्पनिक विवरण भरें।",
    ],
  ];
  return (
    <section className="flow wider">
      <h1>{t("Help centre", "सहायता केंद्र")}</h1>
      <p className="lead">
        {t("Answers for using your practice account.", "अभ्यास खाते से जुड़े सवालों के जवाब।")}
      </p>
      <div className="card faq">
        {faqs.map(([a, b, c, d]) => (
          <details key={a}>
            <summary>{t(a, b)}</summary>
            <p>{t(c, d)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
export function Settings({ account, t, prefs, change, logout }) {
  return (
    <section className="flow">
      <h1>{t("Profile & security", "प्रोफ़ाइल और सुरक्षा")}</h1>
      <div className="card profile">
        <h2>{account.holder}</h2>
        <p>
          {t("Practice savings account", "अभ्यास बचत खाता")} · {account.accountRef}
        </p>
        <label>
          {t("Preferred language", "पसंदीदा भाषा")}
          <select value={prefs.lang} onChange={(e) => change({ lang: e.target.value })}>
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={prefs.private}
            onChange={(e) => change({ private: e.target.checked })}
          />
          {t("Hide balance by default", "राशि पहले से छिपाएँ")}
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={prefs.contrast}
            onChange={(e) => change({ contrast: e.target.checked })}
          />
          {t("Stronger contrast", "अधिक कंट्रास्ट")}
        </label>
        <p className="simulation">
          <ShieldCheck />
          {t(
            "Demo PIN 1234. Use only the code shown during a payment.",
            "डेमो पिन 1234। भुगतान के समय दिखाया गया कोड भरें।",
          )}
        </p>
        <button className="secondary" onClick={logout}>
          {t("Sign out", "साइन आउट")}
        </button>
      </div>
    </section>
  );
}
