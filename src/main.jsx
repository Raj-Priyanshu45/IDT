import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  History,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  sections,
  stories,
  byId,
  topics,
  initial,
  storeKey,
  read,
  recommendations,
  trending,
  toggled,
  issueDate,
} from "./feed";
import "./style.css";
const url = (s) => "#story/" + s.id;
function BookmarkButton({ story, reader, update }) {
  const on = reader.saved.includes(story.id);
  return (
    <button
      className="square bookmark"
      aria-pressed={on}
      aria-label={"Bookmark: " + story.title}
      title={on ? "Remove bookmark" : "Save story"}
      onClick={() => update((r) => ({ ...r, saved: toggled(r.saved, story.id) }))}
    >
      <Bookmark fill={on ? "currentColor" : "none"} />
    </button>
  );
}
function Follow({ topic, reader, update }) {
  const on = reader.followed.includes(topic);
  return (
    <button
      className="topic"
      aria-pressed={on}
      onClick={() => update((r) => ({ ...r, followed: toggled(r.followed, topic) }))}
    >
      {on ? <Check /> : <Plus />}
      {on ? "Following " : "Follow "}
      {topic}
    </button>
  );
}
function Byline({ s }) {
  return (
    <p className="byline">
      By {s.author} <span>·</span> <time dateTime={s.published}>{issueDate(s.published)}</time>
    </p>
  );
}
function Picture({ s, lazy = false }) {
  return <img loading={lazy ? "lazy" : "eager"} src={"/media/" + s.image + ".webp"} alt={s.alt} />;
}
function Grid({ items, reader, update }) {
  return (
    <div className="story-grid">
      {items.map((s) => (
        <article className="story-card" key={s.id}>
          <a className="photo-link" href={url(s)} aria-label={"Read " + s.title}>
            <Picture s={s} lazy />
          </a>
          <div className="card-body">
            <div className="card-top">
              <p className="section-label">{s.section}</p>
              <BookmarkButton story={s} {...{ reader, update }} />
            </div>
            <h2>
              <a href={url(s)}>{s.title}</a>
            </h2>
            <p className="deck">{s.summary}</p>
            <Byline s={s} />
          </div>
        </article>
      ))}
    </div>
  );
}
function Empty({ title, details }) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      <p>{details}</p>
      <a className="read" href="#feed">
        Browse stories <ArrowRight />
      </a>
    </div>
  );
}
function Home({ reader, update }) {
  const [lead, ...rest] = recommendations(reader),
    s = lead.story;
  const featuredSections = reader.interests.length ? reader.interests : sections.slice(0, 2);
  return (
    <>
      <div className="feed-header">
        <h1>For you</h1>
        <p>{lead.reason}</p>
      </div>
      <article className="lead-story">
        <a className="lead-image" href={url(s)} aria-label={"Read " + s.title}>
          <Picture s={s} />
        </a>
        <div className="lead-copy">
          <div className="card-top">
            <p className="section-label">{s.section}</p>
            <BookmarkButton story={s} {...{ reader, update }} />
          </div>
          <h2>
            <a href={url(s)}>{s.title}</a>
          </h2>
          <p className="deck">{s.summary}</p>
          <Byline s={s} />
          <a className="read" href={url(s)}>
            Read story <ArrowRight />
          </a>
        </div>
      </article>
      <section className="recommend">
        <h2 className="subhead">Recommended reading</h2>
        <Grid items={rest.slice(0, 3).map((r) => r.story)} {...{ reader, update }} />
      </section>
      <div className="edition-columns">
        <section>
          <h2 className="subhead">Latest news</h2>
          {stories.slice(0, 5).map((x) => (
            <a href={url(x)} className="headline-row" key={x.id}>
              <small>
                {issueDate(x.published)} · {x.section}
              </small>
              <strong>{x.title}</strong>
            </a>
          ))}
        </section>
        <aside>
          <h2 className="subhead">Trending topics</h2>
          <p>Most covered in this sample edition.</p>
          {trending.map((x) => (
            <div className="trend" key={x.topic}>
              <Follow topic={x.topic} {...{ reader, update }} />
              <small>{x.count} stories</small>
            </div>
          ))}
        </aside>
      </div>
      <section className="section-roundup">
        <h2 className="subhead">From your sections</h2>
        <div>
          {featuredSections.map((name) => (
            <section key={name}>
              <h3>
                <a href={"#section/" + name.toLowerCase()}>
                  {name} <ArrowRight />
                </a>
              </h3>
              {stories
                .filter((x) => x.section === name)
                .slice(0, 2)
                .map((x) => (
                  <a className="short-story" href={url(x)} key={x.id}>
                    {x.title}
                  </a>
                ))}
            </section>
          ))}
        </div>
      </section>
    </>
  );
}
function Article({ s, reader, update, back }) {
  useEffect(() => {
    update((r) =>
      r.history[0] === s.id ? r : { ...r, history: [s.id, ...r.history.filter((id) => id !== s.id)] },
    );
  }, [s.id]);
  return (
    <article className="article-detail">
      <a href={"#" + back} className="back">
        <ArrowLeft />
        Back to stories
      </a>
      <div className="article-intro">
        <p className="section-label">{s.section}</p>
        <h1>{s.title}</h1>
        <p className="deck">{s.summary}</p>
        <div className="article-meta">
          <Byline s={s} />
          <BookmarkButton story={s} {...{ reader, update }} />
        </div>
      </div>
      <img className="article-photo" src={"/media/" + s.image + ".webp"} alt={s.alt} />
      <div className="article-body">
        {s.paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <section className="article-topics">
          <h2>Topics in this story</h2>
          <div>
            {s.topics.map((t) => (
              <Follow key={t} topic={t} {...{ reader, update }} />
            ))}
          </div>
        </section>
      </div>
    </article>
  );
}
function Preferences({ reader, update, dialog }) {
  const [draft, setDraft] = useState(null);
  function open() {
    setDraft({
      interests: [...reader.interests],
      followed: [...reader.followed],
      useHistory: reader.useHistory,
    });
    dialog.current.showModal();
  }
  function commit(e) {
    e.preventDefault();
    update((r) => ({ ...r, ...draft }));
    dialog.current.close();
    location.hash = "feed";
  }
  return (
    <>
      <button onClick={open}>
        <SlidersHorizontal />
        Preferences
      </button>
      {createPortal(
        <dialog ref={dialog} id="preferences" aria-labelledby="prefs-title">
          <div className="dialog-head">
            <h2 id="prefs-title">Reading preferences</h2>
            <button
              className="square"
              aria-label="Close preferences"
              onClick={() => dialog.current.close()}
            >
              <X />
            </button>
          </div>
          {draft && (
            <form onSubmit={commit}>
              {[
                ["interests", "Your interests", sections],
                ["followed", "Followed topics", topics],
              ].map(([key, label, choices]) => (
                <fieldset key={key}>
                  <legend>{label}</legend>
                  <div className="options">
                    {choices.map((item) => (
                      <label key={item}>
                        <input
                          type="checkbox"
                          checked={draft[key].includes(item)}
                          onChange={() => setDraft((d) => ({ ...d, [key]: toggled(d[key], item) }))}
                        />
                        {item}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
              <label className="history-choice">
                <input
                  type="checkbox"
                  checked={draft.useHistory}
                  onChange={(e) => setDraft((d) => ({ ...d, useHistory: e.target.checked }))}
                />
                Use reading history for recommendations
              </label>
              <div className="pref-actions">
                <button className="dark">
                  Save preferences <ArrowRight />
                </button>
                <button
                  type="button"
                  className="reset"
                  onClick={() => {
                    update((r) => ({
                      ...r,
                      interests: [...initial.interests],
                      followed: [],
                      useHistory: true,
                    }));
                    dialog.current.close();
                    location.hash = "feed";
                  }}
                >
                  Reset preferences
                </button>
              </div>
            </form>
          )}
        </dialog>,
        document.body,
      )}
    </>
  );
}
function App() {
  const [reader, update] = useState(read),
    [route, setRoute] = useState(location.hash.slice(1) || "feed"),
    [term, setTerm] = useState("");
  const back = useRef("feed"),
    main = useRef(null),
    dialog = useRef(null),
    search = useRef(null);
  useEffect(() => {
    try {
      localStorage.setItem(storeKey, JSON.stringify(reader));
    } catch {}
  }, [reader]);
  useEffect(() => {
    function nav() {
      setRoute((old) => {
        if (!old.startsWith("story/")) back.current = old;
        return location.hash.slice(1) || "feed";
      });
      main.current.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", nav);
    return () => window.removeEventListener("hashchange", nav);
  }, []);
  useEffect(() => {
    if (route === "search") search.current?.focus();
  }, [route]);
  const [view, id] = route.split("/"),
    story = byId.get(id),
    section = sections.find((s) => s.toLowerCase() === id),
    props = { reader, update };
  function navLink(hash, label) {
    return (
      <a key={hash} href={"#" + hash} aria-current={route === hash ? "page" : undefined}>
        {label}
      </a>
    );
  }
  const shelf = view === "saved" || view === "history",
    list = shelf ? reader[view].map((id) => byId.get(id)) : [],
    needle = term.trim().toLowerCase();
  const results = needle
    ? stories.filter((s) =>
        [s.title, s.section, s.summary, s.author, ...s.topics].join(" ").toLowerCase().includes(needle),
      )
    : [];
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
        Skip to stories
      </a>
      <header className="shell">
        <div className="masthead">
          <p className="edition-date">
            <time dateTime="2026-12-11">Friday, 11 December 2026</time>
            <small>Sample edition</small>
          </p>
          <a href="#feed" className="paper-name">
            The Dayfold
          </a>
          <div className="tools">
            <a
              href="#search"
              onClick={() => {
                if (route === "search") search.current?.focus();
              }}
            >
              <Search />
              Search
            </a>
            <Preferences {...props} dialog={dialog} />
          </div>
        </div>
        <nav className="sections" aria-label="News sections">
          <div className="categories">
            {navLink("feed", "For you")}
            {sections.map((s) => navLink("section/" + s.toLowerCase(), s))}
          </div>
          <div className="library">
            {navLink(
              "saved",
              <>
                <Bookmark />
                Saved{reader.saved.length ? " (" + reader.saved.length + ")" : ""}
              </>,
            )}
            {navLink(
              "history",
              <>
                <History />
                History
              </>,
            )}
          </div>
        </nav>
      </header>
      <main className="shell" id="main" ref={main} tabIndex="-1">
        {view === "story" && story ? (
          <Article key={id} s={story} back={back.current} {...props} />
        ) : shelf ? (
          <>
            <div className="page-head">
              <h1>{view === "saved" ? "Saved stories" : "Reading history"}</h1>
              <p>
                {view === "saved"
                  ? "Your bookmarked articles."
                  : "Stories you’ve opened, most recent first."}
              </p>
            </div>
            {list.length ? (
              <Grid items={list} {...props} />
            ) : (
              <Empty
                title={view === "saved" ? "Your reading list is empty" : "Your history starts here"}
                details={
                  view === "saved"
                    ? "Bookmark a story to keep it here."
                    : "Open an article to add it to this list."
                }
              />
            )}
          </>
        ) : view === "section" && section ? (
          <>
            <div className="page-head">
              <h1>{section}</h1>
            </div>
            <Grid items={stories.filter((s) => s.section === section)} {...props} />
          </>
        ) : view === "search" ? (
          <>
            <div className="page-head">
              <h1>Search stories</h1>
            </div>
            <form
              role="search"
              className="search-form"
              onSubmit={(e) => {
                e.preventDefault();
                search.current.focus();
              }}
            >
              <Search />
              <label className="sr-only" htmlFor="query">
                Search by title, section or topic
              </label>
              <input
                ref={search}
                id="query"
                type="search"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="Title, section or topic"
              />
              <button className="dark">Search</button>
            </form>
            <p role="status" className="result-count">
              {needle
                ? results.length + " " + (results.length === 1 ? "story" : "stories") + " found"
                : "Search across all seven sections."}
            </p>
            {needle && !results.length ? (
              <Empty title="No matching stories" details="Try a different word or a section name." />
            ) : (
              <Grid items={results} {...props} />
            )}
          </>
        ) : (
          <Home {...props} />
        )}
      </main>
      <footer className="shell">
        <span>The Dayfold</span>
        <a href="#feed">For you</a>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
