import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUp, Headset, MessagesSquare, Plus, ShoppingBag } from "lucide-react";
import { api, useResource, statusName, time } from "./support";
export function Fault({ message, retry }) {
  return message ? (
    <p className="fault" role="alert">
      {message} {retry && <button onClick={retry}>Retry</button>}
    </p>
  ) : null;
}
export function Transcript({ messages, pending, typing }) {
  const scroll = useRef(null),
    bottom = useRef(true);
  useEffect(() => {
    if (bottom.current && scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [messages.length, pending, typing]);
  const list = pending
    ? [
        ...messages,
        { id: "sending", speaker: "CUSTOMER", body: pending, sentAt: new Date().toISOString() },
      ]
    : messages;
  return (
    <div
      role="region"
      aria-label="Conversation transcript"
      className="chat-scroll"
      tabIndex="0"
      ref={scroll}
      onScroll={(e) => {
        const v = e.currentTarget;
        bottom.current = v.scrollHeight - v.scrollTop - v.clientHeight < 45;
      }}
    >
      <div role="log" aria-label="Messages" aria-live="polite" aria-relevant="additions">
        {list.map((m) => (
          <div className={"message " + m.speaker.toLowerCase()} key={m.id}>
            <span className="speaker">
              {
                {
                  CUSTOMER: "Customer",
                  ASSISTANT: "Relay assistant",
                  AGENT: "Support agent",
                  SYSTEM: "Ticket update",
                }[m.speaker]
              }{" "}
              · <time dateTime={m.sentAt}>{time(m.sentAt)}</time>
            </span>
            <p className="bubble">{m.body}</p>
          </div>
        ))}
      </div>
      {typing && (
        <p className="typing" role="status">
          Relay is typing…
        </p>
      )}
    </div>
  );
}
export function Chat({ id, create, creating }) {
  const [input, setInput] = useState(""),
    [pending, setPending] = useState(""),
    [error, setError] = useState("");
  const sending = useRef(false);
  const resource = useResource("/conversations/" + id, !pending),
    c = resource.data;
  async function send(text) {
    if (!text.trim() || sending.current) return;
    sending.current = true;
    setError("");
    setInput("");
    setPending(text);
    try {
      const [reply] = await Promise.all([
        api("/conversations/" + id + "/messages", "POST", { text }),
        new Promise((r) => setTimeout(r, 320)),
      ]);
      resource.accept(reply);
    } catch (e) {
      setInput(text);
      setError(e.message);
    } finally {
      sending.current = false;
      setPending("");
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <a className="back-link" href="#home">
            <ArrowLeft />
            Help centre
          </a>
          <h1>Conversation</h1>
        </div>
        <button className="soft-button" onClick={() => create("")} disabled={creating || !!pending}>
          <Plus />
          New conversation
        </button>
      </div>
      <Fault message={resource.error || error} retry={resource.refresh} />
      {!c ? (
        <p role="status">{resource.error ? "Conversation unavailable." : "Loading conversation…"}</p>
      ) : (
        <div className="desk">
          <aside className="topics">
            <div className="topics-body">
              <ShoppingBag />
              <h2>Sample orders</h2>
              <p>Use an order number in your message.</p>
              {[
                ["RL-2048", "Canvas weekender · out for delivery"],
                ["RL-2051", "Mugs and napkins · delivered"],
                ["RL-2060", "Reading lamp · processing"],
                ["RL-2072", "Cotton napkins · refunded"],
              ].map(([ref, n]) => (
                <div className="sample" key={ref}>
                  <b>{ref}</b>
                  <small>{n}</small>
                </div>
              ))}
              {c.status === "ASSISTANT" && (
                <button
                  className="soft-button"
                  disabled={!!pending}
                  onClick={() => send("Talk to a person")}
                >
                  <Headset />
                  Ask for a person
                </button>
              )}
              {c.ticket && (
                <a className="text-link" href={"#agent/" + c.ticket.id}>
                  Open demo agent view
                </a>
              )}
            </div>
          </aside>
          <section className="chat" aria-label="Customer chat">
            <div className="chat-head">
              <span className="assistant-icon">
                <MessagesSquare />
              </span>
              <div>
                <h2>Relay support</h2>
                <p>{statusName(c.status)}</p>
              </div>
            </div>
            {c.ticket && (
              <div className="ticket-strip">
                <b>{c.ticket.id}</b>
                <span>{statusName(c.ticket.status)}</span>
                <small>Your conversation is included in this ticket.</small>
              </div>
            )}
            <Transcript
              messages={c.messages}
              pending={pending}
              typing={!!pending && c.status === "ASSISTANT"}
            />
            {c.suggestions.length > 0 && (
              <div className="suggestions chat-options" role="group" aria-label="Suggested replies">
                {c.suggestions.map((s) => (
                  <button key={s} disabled={!!pending} onClick={() => send(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
            {c.status === "RESOLVED" ? (
              <p className="closed-note">
                This ticket is resolved. Start a new conversation for another question.
              </p>
            ) : (
              <form
                className="compose"
                onSubmit={(e) => {
                  e.preventDefault();
                  send(input);
                }}
              >
                <label className="sr-only" htmlFor="message">
                  Your message
                </label>
                <input
                  id="message"
                  value={input}
                  maxLength="1000"
                  placeholder="Write a message…"
                  onChange={(e) => setInput(e.target.value)}
                />
                <button id="send" aria-label="Send message" disabled={!input.trim() || !!pending}>
                  <ArrowUp />
                </button>
              </form>
            )}
          </section>
        </div>
      )}
    </>
  );
}
export function Agent({ id }) {
  const queue = useResource("/tickets", true),
    [filter, setFilter] = useState("ALL");
  const tickets = (queue.data || []).filter((t) => filter === "ALL" || t.status === filter);
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Agent workspace</p>
          <h1>Support inbox</h1>
        </div>
        <a href="#home" className="soft-button">
          Customer view
        </a>
      </div>
      <Fault message={queue.error} retry={queue.refresh} />
      <div className="agent-grid">
        <aside className="tickets">
          <label>
            Ticket status
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="ALL">All tickets</option>
              {["OPEN", "IN_PROGRESS", "RESOLVED"].map((s) => (
                <option key={s} value={s}>
                  {statusName(s)}
                </option>
              ))}
            </select>
          </label>
          {queue.data === null ? (
            <p>Loading tickets…</p>
          ) : tickets.length ? (
            tickets.map((t) => (
              <a
                className="ticket-link"
                aria-current={id === t.id ? "page" : undefined}
                key={t.id}
                href={"#agent/" + t.id}
              >
                <b>{t.id}</b>
                <span>{t.issue}</span>
                <small>{statusName(t.status)}</small>
              </a>
            ))
          ) : (
            <p className="empty">No tickets in this view. Customer handoffs appear here.</p>
          )}
        </aside>
        {id ? (
          <TicketDetail key={id} id={id} reload={queue.refresh} />
        ) : (
          <section className="agent-empty">
            <Headset />
            <h2>Select a ticket</h2>
            <p>Open a ticket to read the conversation and reply as a demo agent.</p>
          </section>
        )}
      </div>
    </>
  );
}
function TicketDetail({ id, reload }) {
  const resource = useResource("/tickets/" + id, true),
    c = resource.data;
  const [text, setText] = useState(""),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function update(e) {
    e.preventDefault();
    if (!text.trim() && !status) return;
    setBusy(true);
    setError("");
    try {
      resource.accept(
        await api("/tickets/" + id, "PATCH", { reply: text.trim() || null, status: status || null }),
      );
      setText("");
      setStatus("");
      reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="chat agent-chat">
      <Fault message={error || resource.error} retry={resource.refresh} />
      {c ? (
        <>
          <div className="chat-head">
            <span className="assistant-icon">
              <Headset />
            </span>
            <div>
              <h2>{c.ticket.id}</h2>
              <p>{statusName(c.ticket.status)}</p>
            </div>
          </div>
          <p className="issue">
            <b>Customer issue</b> {c.ticket.issue}
          </p>
          <Transcript messages={c.messages} />
          {c.status !== "RESOLVED" ? (
            <form className="agent-form" onSubmit={update}>
              <label>
                Agent reply
                <textarea
                  maxLength="1000"
                  rows="2"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </label>
              <div>
                <label>
                  Update status
                  <select value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="">Keep current status</option>
                    {["OPEN", "IN_PROGRESS", "RESOLVED"].map((s) => (
                      <option key={s} value={s}>
                        {statusName(s)}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="solid" disabled={busy || (!text.trim() && !status)}>
                  Send update
                </button>
              </div>
            </form>
          ) : (
            <p className="closed-note">Resolved · Conversation retained</p>
          )}
        </>
      ) : (
        <p className="empty">{resource.error ? "Ticket unavailable." : "Loading ticket…"}</p>
      )}
    </section>
  );
}
