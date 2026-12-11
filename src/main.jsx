import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Sprout, Languages, ShieldCheck, ArrowRight, Landmark, ArrowLeft } from "lucide-react";
import { api, errorText, paymentKinds } from "./api";
import { PaymentFlow, Receipt } from "./Payments";
import { BalanceTile, Home, History, People, Settings, Help } from "./AccountViews";
import "./style.css";
const initial = { lang: "en", private: false, contrast: false };
function readPrefs() {
  try {
    return { ...initial, ...JSON.parse(localStorage.getItem("saha.preferences") || "{}") };
  } catch {
    return initial;
  }
}
function App() {
  const [prefs, setPrefs] = useState(readPrefs),
    [shown, setShown] = useState(() => !prefs.private),
    [route, setRoute] = useState(location.hash.slice(1) || "home");
  const [account, setAccount] = useState(null),
    [status, setStatus] = useState("loading"),
    [error, setError] = useState(null),
    [fresh, setFresh] = useState(null),
    [busy, setBusy] = useState(false);
  const main = useRef(null),
    t = (en, hi) => (prefs.lang === "hi" ? hi : en);
  function change(patch) {
    const n = { ...prefs, ...patch };
    setPrefs(n);
    if ("private" in patch) setShown(!n.private);
    try {
      localStorage.setItem("saha.preferences", JSON.stringify(n));
    } catch {}
  }
  async function boot() {
    setStatus("loading");
    setError(null);
    try {
      const s = await api("/session");
      if (s.signedIn) {
        setAccount(await api("/account"));
        setStatus("ready");
      } else setStatus("login");
    } catch (e) {
      setStatus("offline");
      setError(e);
    }
  }
  useEffect(() => {
    boot();
    const changed = () => {
      setRoute(location.hash.slice(1) || "home");
      window.scrollTo(0, 0);
      main.current?.focus({ preventScroll: true });
    };
    const signedOut = () => {
      setAccount(null);
      setStatus("login");
    };
    window.addEventListener("hashchange", changed);
    window.addEventListener("saha-signed-out", signedOut);
    return () => {
      window.removeEventListener("hashchange", changed);
      window.removeEventListener("saha-signed-out", signedOut);
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = prefs.lang;
    document.body.classList.toggle("stronger", prefs.contrast);
  }, [prefs]);
  useEffect(() => {
    if (status !== "ready") return;
    let current = true;
    api("/account")
      .then((a) => {
        if (current) {
          setAccount(a);
          setError(null);
        }
      })
      .catch((e) => {
        if (current) setError(e);
      });
    return () => {
      current = false;
    };
  }, [status, route]);
  async function login() {
    setBusy(true);
    setError(null);
    try {
      await api("/session", "POST", { account: "SA-2481" });
      setAccount(await api("/account"));
      location.hash = "home";
      setStatus("ready");
      setShown(!prefs.private);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    try {
      await api("/session", "DELETE");
      setAccount(null);
      setStatus("login");
      setFresh(null);
      location.hash = "home";
    } catch (e) {
      setError(e);
    }
  }
  const [view, id] = route.split("/");
  const props = { account, setAccount, t, lang: prefs.lang, shown, setShown };
  function paid(p) {
    setFresh(p.id);
    setAccount((a) => ({
      ...a,
      balance: p.balanceAfter,
      transactions: [p, ...a.transactions.filter((x) => x.id !== p.id)],
    }));
    location.hash = "receipt/" + p.id;
  }
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          main.current?.focus();
        }}
      >
        {t("Skip to main content", "मुख्य सामग्री पर जाएँ")}
      </a>
      <header>
        <div className="bank-wrap bank-bar">
          <a className="brand" href="#home">
            <span className="bank-mark">
              <Sprout />
            </span>
            Saha <b>Bank</b>
          </a>
          <label className="language">
            <Languages size={18} />
            <span className="sr-only">Language / भाषा</span>
            <select value={prefs.lang} onChange={(e) => change({ lang: e.target.value })}>
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
            </select>
          </label>
        </div>
        {status === "ready" && (
          <nav className="bank-wrap navigation" aria-label={t("Main navigation", "मुख्य मेनू")}>
            {[
              ["home", "My account", "मेरा खाता"],
              ["history", "Activity", "लेन-देन"],
              ["people", "Recipients", "प्राप्तकर्ता"],
              ["settings", "Profile", "प्रोफ़ाइल"],
              ["help", "Help", "सहायता"],
            ].map(([key, en, hi]) => (
              <a aria-current={view === key ? "page" : undefined} key={key} href={"#" + key}>
                {t(en, hi)}
              </a>
            ))}
          </nav>
        )}
      </header>
      <main id="main" ref={main} tabIndex="-1" className="bank-wrap">
        {error && (
          <p className="banner-error" role="alert">
            {errorText(error, t)} <button onClick={boot}>{t("Retry", "फिर प्रयास करें")}</button>
          </p>
        )}
        {status === "loading" || status === "offline" ? (
          <h1>
            {status === "loading"
              ? t("Opening Saha Bank…", "खाता खुल रहा है…")
              : t("Bank service unavailable", "बैंक सेवा उपलब्ध नहीं")}
          </h1>
        ) : status === "login" ? (
          <div className="onboard">
            <section>
              <p className="kicker">{t("Practice banking", "बैंकिंग अभ्यास")}</p>
              <h1>{t("Welcome to Saha Bank.", "सहा बैंक में स्वागत है।")}</h1>
              <p className="lead">
                {t(
                  "Use Asha’s sample account to practise sending money and paying bills.",
                  "पैसे भेजने और बिल भरने का अभ्यास आशा के नमूना खाते से करें।",
                )}
              </p>
              <div className="login-person">
                <Landmark />
                <span>
                  <b>Asha Devi</b>
                  <small>{t("Savings account", "बचत खाता")} · SA-2481</small>
                </span>
              </div>
              <button className="primary" disabled={busy} onClick={login}>
                {t("Open demo account", "अभ्यास खाता खोलें")} <ArrowRight />
              </button>
              <p className="simulation">
                <ShieldCheck />
                {t("Use only demo details. Practice PIN: 1234.", "केवल अभ्यास विवरण भरें। अभ्यास पिन: 1234।")}
              </p>
            </section>
            <img alt="" src="/assets/banking.webp" />
          </div>
        ) : view === "pay" && paymentKinds[id] ? (
          <PaymentFlow key={id} {...props} kind={id} onPaid={paid} />
        ) : view === "history" ? (
          <History {...props} />
        ) : view === "people" ? (
          <People {...props} />
        ) : view === "settings" ? (
          <Settings {...{ account, t, prefs, change, logout }} />
        ) : view === "help" ? (
          <Help t={t} />
        ) : view === "receipt" ? (
          <Receipt
            item={account.transactions.find((p) => p.id === id)}
            {...props}
            fresh={fresh === id}
          />
        ) : view === "balance" ? (
          <section className="flow">
            <a className="back" href="#home">
              <ArrowLeft />
              {t("My account", "मेरा खाता")}
            </a>
            <h1>{t("Balance enquiry", "खाते की राशि")}</h1>
            <p className="lead">
              {t(
                "This is the amount available in your practice account.",
                "यह आपके अभ्यास खाते में उपलब्ध राशि है।",
              )}
            </p>
            <BalanceTile {...props} />
          </section>
        ) : (
          <Home {...props} />
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
