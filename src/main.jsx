import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  MessagesSquare,
  Package,
  Undo2,
  ShoppingBag,
  Truck,
  CreditCard,
  UserRound,
  Search,
  ArrowRight,
  Headset,
} from "lucide-react";
import { api, useResource, statusName, stamp } from "./support";
import { Chat, Agent, Fault } from "./Conversation";
import "./style.css";
const categories = [
  [Package, "Track an order", "Track an order"],
  [Undo2, "Returns & refunds", "Start a return"],
  [ShoppingBag, "Product information", "Product information"],
  [Truck, "Delivery problems", "My parcel is missing"],
  [CreditCard, "Payment help", "My payment failed"],
  [UserRound, "Account help", "How do I sign in?"],
];
function Home({ create, creating }) {
  const faqs = useResource("/faqs"),
    recent = useResource("/conversations"),
    [query, setQuery] = useState("");
  const matches = (faqs.data || []).filter((f) =>
    (f.question + " " + f.category + " " + f.answer).toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <section className="welcome-panel">
        <div>
          <p className="eyebrow">Customer help centre</p>
          <h1>How can we help?</h1>
          <p>
            Check an order, arrange a return or ask the support team. Relay uses rule-based replies and
            sample shop orders.
          </p>
          <button className="solid" disabled={creating} onClick={() => create("")}>
            Start conversation <ArrowRight />
          </button>
        </div>
        <img alt="" src="/assets/conversation.webp" />
      </section>
      <h2 className="section-title">Get help by topic</h2>
      <div className="category-grid">
        {categories.map(([Icon, label, start]) => (
          <button disabled={creating} onClick={() => create(start)} key={label}>
            <Icon />
            <span>{label}</span>
            <ArrowRight />
          </button>
        ))}
      </div>
      <div className="home-columns">
        <section className="support-card">
          <h2>Frequently asked questions</h2>
          <label className="search">
            <Search />
            <span className="sr-only">Search help topics</span>
            <input
              type="search"
              placeholder="Search help topics"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <Fault message={faqs.error} retry={faqs.refresh} />
          {!faqs.data && !faqs.error ? (
            <p>Loading FAQs…</p>
          ) : matches.length ? (
            matches.map((f) => (
              <details key={f.question}>
                <summary>{f.question}</summary>
                <p>{f.answer}</p>
                <button className="text-link" disabled={creating} onClick={() => create(f.question)}>
                  Ask in chat <ArrowRight />
                </button>
              </details>
            ))
          ) : (
            <p>No matching help topics. Try “order” or “payment”.</p>
          )}
        </section>
        <section className="support-card">
          <h2>Recent conversations</h2>
          <Fault message={recent.error} retry={recent.refresh} />
          {!recent.data && !recent.error ? (
            <p>Loading conversations…</p>
          ) : recent.data?.length ? (
            recent.data.map((c) => (
              <a className="recent" key={c.id} href={"#chat/" + c.id}>
                <span>
                  <b>{c.title}</b>
                  <small>
                    {stamp(c.updatedAt)} · {statusName(c.status)}
                  </small>
                </span>
                <ArrowRight />
              </a>
            ))
          ) : (
            <p className="empty">Your conversations will appear here after you start a chat.</p>
          )}
        </section>
      </div>
    </>
  );
}
function App() {
  const [route, setRoute] = useState(location.hash.slice(1) || "home"),
    [creating, setCreating] = useState(false),
    [error, setError] = useState("");
  const main = useRef(null);
  useEffect(() => {
    function change() {
      setRoute(location.hash.slice(1) || "home");
      setError("");
      window.scrollTo(0, 0);
      main.current?.focus({ preventScroll: true });
    }
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  async function create(text) {
    if (creating) return;
    setCreating(true);
    setError("");
    try {
      const c = await api("/conversations", "POST", { text });
      location.hash = "chat/" + c.id;
    } catch (e) {
      setError(e.message);
    } finally {
      setCreating(false);
    }
  }
  const [view, id] = route.split("/");
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          main.current.focus();
        }}
      >
        Skip to main content
      </a>
      <header className="topbar">
        <div className="shell bar-inner">
          <a className="brand" href="#home">
            <span className="relay-mark">
              <MessagesSquare />
            </span>
            Relay <small>Customer care</small>
          </a>
          <a className="role-switch" href={view === "agent" ? "#home" : "#agent"}>
            <Headset />
            {view === "agent" ? "Customer view" : "Demo agent view"}
          </a>
        </div>
      </header>
      <main className="shell" id="main" ref={main} tabIndex="-1">
        <Fault message={error} />
        {view === "agent" ? (
          <Agent id={id} />
        ) : view === "chat" && id ? (
          <Chat key={id} {...{ id, create, creating }} />
        ) : (
          <Home {...{ create, creating }} />
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
