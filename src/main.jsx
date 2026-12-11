import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  SlidersHorizontal,
  ArrowRight,
  ChevronRight,
  X,
  CheckCircle,
  Library,
} from "lucide-react";
import courses from "./courses.json";
import { Lesson, Progress, lessonPath } from "./Lesson";
import "./style.css";
const key = "idt.openleaf.v1",
  defaults = {
    size: 100,
    contrast: false,
    comfortable: false,
    reduced: false,
    captions: true,
    format: "video",
    done: [],
    enrolled: ["seeing", "words"],
    last: "",
    lastLesson: "",
  };
function read() {
  let s;
  try {
    s = JSON.parse(localStorage.getItem(key));
  } catch {}
  if (!s) return defaults;
  const known = courses.flatMap((c) => c.lessons.map((l) => l.id));
  return {
    ...defaults,
    ...s,
    size: [100, 125, 150].includes(s.size) ? s.size : 100,
    format: ["video", "audio", "text"].includes(s.format) ? s.format : "video",
    done: Array.isArray(s.done) ? s.done.filter((x) => known.includes(x)) : [],
    enrolled: Array.isArray(s.enrolled)
      ? s.enrolled.filter((x) => courses.some((c) => c.id === x))
      : defaults.enrolled,
  };
}
function nextLesson(c, s) {
  return (
    c.lessons.find((l) => l.id === s.lastLesson && !s.done.includes(l.id)) ||
    c.lessons.find((l) => !s.done.includes(l.id)) ||
    c.lessons[0]
  );
}
function Card({ course: c, state: s }) {
  return (
    <article className="course-card">
      <img src={"/media/" + c.id + "-cover.webp"} alt="" />
      <div className="course-info">
        <p className="subject">{c.subject}</p>
        <h3>
          <a href={"#course/" + c.id}>
            {c.title}
            <ChevronRight />
          </a>
        </h3>
        {s.enrolled.includes(c.id) ? (
          <Progress course={c} done={s.done} />
        ) : (
          <p>{c.lessons.length} lessons · Open for enrolment</p>
        )}
      </div>
    </article>
  );
}
function Dashboard({ s }) {
  const enrolled = courses.filter((c) => s.enrolled.includes(c.id));
  const inProgress = (c) => c.lessons.some((l) => !s.done.includes(l.id));
  const current =
    enrolled.find((c) => c.id === s.last && inProgress(c)) ||
    enrolled.find(inProgress) ||
    enrolled[0] ||
    courses[0];
  const more = courses.filter((c) => !s.enrolled.includes(c.id)),
    revisit = !inProgress(current);
  return (
    <>
      <h1>My learning</h1>
      <section className="featured">
        <div className="feature-copy">
          <p className="subject">
            {revisit ? "Review a course" : s.last ? "Continue learning" : "Start learning"}
          </p>
          <h2>{current.title}</h2>
          <p>{current.description}</p>
          <a
            className="solid"
            href={s.last ? lessonPath(current, nextLesson(current, s)) : "#course/" + current.id}
          >
            {revisit ? "Revisit lesson" : s.last ? "Continue lesson" : "Explore course"}
            <ArrowRight />
          </a>
        </div>
        <img
          className="feature-image"
          alt=""
          src={"/media/" + (current.id === "seeing" ? "books" : current.id + "-cover") + ".webp"}
        />
      </section>
      <div className="dashboard-lists">
        <section>
          <h2 className="section-title">Enrolled courses</h2>
          <div className="course-grid">
            {enrolled.map((c) => (
              <Card key={c.id} course={c} state={s} />
            ))}
          </div>
        </section>
        <section>
          <h2 className="section-title">Recommended learning</h2>
          {more.length ? (
            <div className="course-grid">
              {more.map((c) => (
                <Card key={c.id} course={c} state={s} />
              ))}
            </div>
          ) : (
            <div className="recommend-note">
              <BookOpen />
              <a href={lessonPath(current, nextLesson(current, s))}>
                {revisit ? "Review" : "Study next"} · {nextLesson(current, s).title}
              </a>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
function LibraryView({ s }) {
  const [filter, setFilter] = useState("All");
  return (
    <>
      <h1>Course library</h1>
      <div className="formats" role="group" aria-label="Course category">
        {["All", ...courses.map((c) => c.subject)].map((k) => (
          <button key={k} aria-pressed={k === filter} onClick={() => setFilter(k)}>
            {k}
          </button>
        ))}
      </div>
      <div className="course-grid">
        {courses
          .filter((c) => filter === "All" || c.subject === filter)
          .map((c) => (
            <Card key={c.id} course={c} state={s} />
          ))}
      </div>
    </>
  );
}
function Course({ c, s, change }) {
  const enrolled = s.enrolled.includes(c.id),
    done = c.lessons.filter((l) => s.done.includes(l.id)).length;
  return (
    <>
      <nav className="crumb" aria-label="Breadcrumb">
        <a href="#dashboard">My learning</a>
        <ChevronRight />
        <span>{c.title}</span>
      </nav>
      <div className="detail-grid">
        <div>
          <p className="subject">{c.subject}</p>
          <h1>{c.title}</h1>
          <p className="description">{c.description}</p>
          <p className="format-note">
            <Library />
            {c.lessons.length} lessons · Video, audio and text
          </p>
          {enrolled ? (
            <a className="solid" href={lessonPath(c, nextLesson(c, s))}>
              {done === c.lessons.length ? "Revisit course" : done ? "Continue course" : "Start course"}
              <ArrowRight />
            </a>
          ) : (
            <button
              className="solid"
              onClick={() => change((s) => ({ ...s, enrolled: [...s.enrolled, c.id] }))}
            >
              Enrol in course
              <ArrowRight />
            </button>
          )}
        </div>
        <img className="detail-cover" src={"/media/" + c.id + "-cover.webp"} alt="" />
      </div>
      <section className="lesson-list">
        <div className="list-heading">
          <h2>Course lessons</h2>
          <Progress course={c} done={s.done} />
        </div>
        <ol>
          {c.lessons.map((l, i) => (
            <li key={l.id}>
              <a href={lessonPath(c, l)}>
                <span className="lesson-number">{i + 1}</span>
                <span>
                  <b>{l.title}</b>
                  <small>
                    {s.done.includes(l.id) ? "Complete" : "Ready to study"} · {Math.ceil(l.duration)}{" "}
                    seconds
                  </small>
                </span>
                {s.done.includes(l.id) ? <CheckCircle /> : <ChevronRight />}
              </a>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
function App() {
  const [state, change] = useState(read),
    [route, setRoute] = useState(location.hash.slice(1) || "dashboard"),
    main = useRef(null),
    dialog = useRef(null),
    previousRoute = useRef(route);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {}
  }, [state]);
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.style.fontSize = state.size + "%";
    root.classList.toggle("high", !!state.contrast);
    root.classList.toggle("comfortable", !!state.comfortable);
    root.classList.toggle("reduce", !!state.reduced);
  }, [state]);
  useEffect(() => {
    function nav() {
      setRoute(location.hash.slice(1) || "dashboard");
    }
    window.addEventListener("hashchange", nav);
    return () => window.removeEventListener("hashchange", nav);
  }, []);
  useLayoutEffect(() => {
    const heading = main.current.querySelector("h1");
    document.title = heading.textContent + " · Openleaf";
    if (previousRoute.current !== route) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      window.scrollTo(0, 0);
      previousRoute.current = route;
    }
  }, [route]);
  const [view, id, lid] = route.split("/"),
    course = courses.find((c) => c.id === id),
    lesson = course?.lessons.find((l) => l.id === lid);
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
      <header>
        <div className="shell top-row">
          <a className="brand" href="#dashboard">
            <span className="leaf-logo">
              <BookOpen />
            </span>
            Openleaf
          </a>
          <nav aria-label="Main navigation">
            <a href="#library">Course library</a>
            <button onClick={() => dialog.current.showModal()}>
              <SlidersHorizontal />
              Reading settings
            </button>
          </nav>
        </div>
      </header>
      <main ref={main} id="main" className="shell" tabIndex="-1">
        {view === "lesson" && lesson ? (
          <Lesson key={lesson.id} {...{ course, lesson, state, change }} />
        ) : view === "course" && course ? (
          <Course c={course} s={state} change={change} />
        ) : view === "library" ? (
          <LibraryView s={state} />
        ) : (
          <Dashboard s={state} />
        )}
      </main>
      <dialog ref={dialog} id="settings" aria-labelledby="settings-title">
        <div className="settings-head">
          <h2 id="settings-title">Reading settings</h2>
          <button className="square" aria-label="Close settings" onClick={() => dialog.current.close()}>
            <X />
          </button>
        </div>
        <label htmlFor="font-size">Text size</label>
        <select
          id="font-size"
          value={state.size}
          onChange={(e) => {
            const size = Number(e.currentTarget.value);
            change((s) => ({ ...s, size }));
          }}
        >
          {[100, 125, 150].map((n) => (
            <option key={n} value={n}>
              {n}%
            </option>
          ))}
        </select>
        {[
          ["contrast", "High-contrast mode"],
          ["comfortable", "Comfortable reading mode"],
          ["reduced", "Reduce motion"],
        ].map(([k, label]) => (
          <label className="check-setting" key={k}>
            <input
              type="checkbox"
              checked={!!state[k]}
              onChange={(e) => {
                const checked = e.currentTarget.checked;
                change((s) => ({ ...s, [k]: checked }));
              }}
            />
            {label}
          </label>
        ))}
        <p>
          Comfortable reading increases spacing and narrows lesson text. Changes are saved on this
          device.
        </p>
        <button className="solid" onClick={() => dialog.current.close()}>
          Done
        </button>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
