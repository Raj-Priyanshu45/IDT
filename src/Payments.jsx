import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Lock, Check, ShieldCheck, Printer, AlertCircle } from "lucide-react";
import { api, money, date, paymentKinds, errorText } from "./api";
export function PersonForm({ onSaved, t }) {
  const [name, setName] = useState(""),
    [ref, setRef] = useState(""),
    [error, setError] = useState(null),
    [busy, setBusy] = useState(false);
  async function add(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const p = await api("/beneficiaries", "POST", { name, accountRef: ref });
      onSaved(p);
      setName("");
      setRef("");
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form-card inset" onSubmit={add}>
      <h2>{t("Add a recipient", "प्राप्तकर्ता जोड़ें")}</h2>
      <label>
        {t("Practice name", "अभ्यास नाम")}
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          minLength="2"
          maxLength="60"
          required
        />
      </label>
      <label>
        {t("Practice account ID", "अभ्यास खाता आईडी")}
        <input
          value={ref}
          onChange={(e) => setRef(e.target.value.toUpperCase())}
          pattern="SA-[0-9]{4}"
          placeholder="SA-7392"
          required
        />
      </label>
      <small>
        {t("Make up an ID like SA-7392. Use demo details only.", "SA-7392 जैसी काल्पनिक आईडी बनाएँ।")}
      </small>
      {error && (
        <p role="alert" className="error">
          {errorText(error, t)}
        </p>
      )}
      <button className="primary" disabled={busy}>
        {t("Save recipient", "नाम सहेजें")}
      </button>
    </form>
  );
}
export function PaymentFlow({ kind, account, setAccount, t, onPaid }) {
  const [step, setStep] = useState("edit"),
    [person, setPerson] = useState(""),
    [adding, setAdding] = useState(false),
    [amount, setAmount] = useState(""),
    [note, setNote] = useState("");
  const refExample = { RECHARGE: "MOB-4271", ELECTRICITY: "ELE-2001", WATER: "WAT-3001" }[kind];
  const [ref, setRef] = useState(refExample || ""),
    [pin, setPin] = useState(""),
    [otp, setOtp] = useState(""),
    [challenge, setChallenge] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(null);
  const transfer = kind === "TRANSFER",
    payee = account.beneficiaries.find((p) => String(p.id) === person),
    title = t(...paymentKinds[kind]);
  function saved(p) {
    setAccount((a) => ({ ...a, beneficiaries: [...a.beneficiaries, p] }));
    setPerson(String(p.id));
    setAdding(false);
  }
  function review(e) {
    e.preventDefault();
    setError(null);
    if (Number(amount) > account.balance) {
      setError(
        Object.assign(new Error("The amount exceeds your available balance."), { code: "FUNDS" }),
      );
      setStep("failed");
      return;
    }
    setPin("");
    setStep("review");
  }
  async function authorize(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const c = await api("/payments", "POST", {
        kind,
        beneficiaryId: transfer ? Number(person) : null,
        reference: ref,
        amount,
        description: note,
        pin,
      });
      setChallenge(c);
      setOtp("");
      setStep("otp");
    } catch (err) {
      setError(err);
      setStep("failed");
    } finally {
      setBusy(false);
    }
  }
  async function confirm(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const payment = await api("/payments/" + challenge.id + "/confirm", "POST", { otp });
      onPaid(payment);
    } catch (err) {
      setError(err);
      setStep("failed");
    } finally {
      setBusy(false);
    }
  }
  const summary = (
    <dl className="summary">
      <div>
        <dt>{t("Pay to", "प्राप्तकर्ता")}</dt>
        <dd>{transfer ? payee?.name : title}</dd>
      </div>
      <div>
        <dt>{t("Practice ID", "अभ्यास आईडी")}</dt>
        <dd>{transfer ? payee?.accountRef : ref}</dd>
      </div>
      <div>
        <dt>{t("Amount", "राशि")}</dt>
        <dd>{money(amount)}</dd>
      </div>
      {note && (
        <div>
          <dt>{t("Note", "विवरण")}</dt>
          <dd>{note}</dd>
        </div>
      )}
    </dl>
  );
  return (
    <section className="flow">
      <a className="back" href="#home">
        <ArrowLeft />
        {t("My account", "मेरा खाता")}
      </a>
      <h1>
        {step === "failed"
          ? error?.code === "NETWORK"
            ? t("Confirmation unavailable", "पुष्टि उपलब्ध नहीं")
            : t("Payment unsuccessful", "भुगतान असफल")
          : step === "otp"
            ? t("Confirm practice code", "अभ्यास कोड की पुष्टि")
            : step === "review"
              ? t("Review payment", "भुगतान जाँचें")
              : title}
      </h1>
      <p className="lead">
        {t("Practice payment · No real money is moved.", "अभ्यास भुगतान · असली पैसे का उपयोग नहीं होता।")}
      </p>
      {step === "edit" && (
        <>
          <form className="card form-card" onSubmit={review}>
            {transfer ? (
              <>
                <label>
                  {t("Saved recipient", "सहेजा हुआ नाम")}
                  <select required value={person} onChange={(e) => setPerson(e.target.value)}>
                    <option value="">{t("Choose a recipient", "एक नाम चुनें")}</option>
                    {account.beneficiaries.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {p.accountRef}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="text-link" type="button" onClick={() => setAdding(!adding)}>
                  {adding
                    ? t("Close recipient form", "फ़ॉर्म बंद करें")
                    : t("Add a new recipient", "नया नाम जोड़ें")}
                </button>
              </>
            ) : (
              <label>
                {t("Practice service reference", "अभ्यास सेवा संदर्भ")}
                <input
                  required
                  pattern={refExample.split("-")[0] + "-[0-9]{4}"}
                  value={ref}
                  onChange={(e) => setRef(e.target.value.toUpperCase())}
                />
                <small>
                  {t("Example", "उदाहरण")} · {refExample}
                </small>
              </label>
            )}
            <label>
              {t("Amount in rupees", "रुपये में राशि")}
              <input
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                placeholder="0.00"
              />
            </label>
            <small>
              {t("Available balance", "उपलब्ध राशि")} · {money(account.balance)}
            </small>
            <label>
              {t("Note (optional)", "विवरण (वैकल्पिक)")}
              <input maxLength="160" value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
            <button className="primary">
              {t("Review payment", "भुगतान जाँचें")} <ArrowRight />
            </button>
          </form>
          {adding && <PersonForm t={t} onSaved={saved} />}
        </>
      )}
      {step === "review" && (
        <form className="card form-card" onSubmit={authorize}>
          {summary}
          <label>
            {t("Practice PIN", "अभ्यास पिन")}
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]{4}"
              maxLength="4"
              autoComplete="off"
              required
              value={pin}
              onChange={(e) => setPin(e.target.value)}
            />
          </label>
          <small>
            {t("Use demo PIN", "अभ्यास पिन है")} <b>1234</b>
          </small>
          <button className="primary" disabled={busy}>
            <Lock />
            {t("Verify PIN", "पिन जाँचें")}
          </button>
          <button type="button" disabled={busy} className="secondary" onClick={() => setStep("edit")}>
            {t("Edit payment", "भुगतान बदलें")}
          </button>
        </form>
      )}
      {step === "otp" && (
        <form className="card form-card" onSubmit={confirm}>
          {summary}
          <p>
            {t("Your simulated one-time code is", "आपका अभ्यास एक बार का कोड है")}{" "}
            <b className="otp-code">{challenge.demoOtp}</b>
          </p>
          <small>
            {t(
              "Valid for five minutes. It appears here for this demo.",
              "यह कोड पाँच मिनट के लिए मान्य है।",
            )}
          </small>
          <label>
            {t("Enter practice code", "अभ्यास कोड भरें")}
            <input
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength="6"
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
            />
          </label>
          <button className="primary" disabled={busy}>
            <ShieldCheck />
            {t("Confirm payment", "भुगतान की पुष्टि करें")}
          </button>
        </form>
      )}
      {step === "failed" && (
        <div className="card failure">
          <AlertCircle />
          <p role="alert">{errorText(error, t)}</p>
          <button
            className="primary"
            onClick={() => {
              setStep(
                challenge && ["OTP", "NETWORK"].includes(error?.code)
                  ? "otp"
                  : error?.code === "PIN"
                    ? "review"
                    : "edit",
              );
              setError(null);
            }}
          >
            {t("Try again", "फिर प्रयास करें")}
          </button>
          <a href="#history">{t("Check activity", "लेन-देन देखें")}</a>
        </div>
      )}
    </section>
  );
}
export function Receipt({ item, t, lang, fresh }) {
  if (!item)
    return (
      <section className="flow">
        <h1>{t("Receipt unavailable", "रसीद उपलब्ध नहीं")}</h1>
        <a href="#history">{t("View activity", "लेन-देन देखें")}</a>
      </section>
    );
  const fields = [
    [t("Recipient or sender", "प्राप्तकर्ता या प्रेषक"), item.recipient],
    [t("Account or service", "खाता या सेवा"), item.accountRef],
    [t("Date", "तारीख"), date(item.createdAt, lang)],
    [t("Reference", "संदर्भ"), item.id],
    [t("Note", "विवरण"), item.description || "—"],
    [t("Balance after payment", "भुगतान के बाद राशि"), money(item.balanceAfter)],
  ];
  return (
    <section className="flow">
      <a className="back" href="#history">
        <ArrowLeft />
        {t("Account activity", "लेन-देन")}
      </a>
      <div className="card receipt">
        <span className="success-mark">
          <Check />
        </span>
        <h1>{fresh ? t("Payment complete", "भुगतान पूरा") : t("Transaction receipt", "लेन-देन की रसीद")}</h1>
        <p>{t("Saha Bank · Simulated receipt", "सहा बैंक · अभ्यास रसीद")}</p>
        <strong className="receipt-amount">
          {item.direction === "CREDIT" ? "+" : "−"}
          {money(item.amount)}
        </strong>
        <dl className="summary">
          {fields.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <button className="primary" onClick={() => window.print()}>
          <Printer />
          {t("Print or save PDF", "प्रिंट या PDF सहेजें")}
        </button>
      </div>
    </section>
  );
}
