import React, { useEffect, useRef } from "react";
import { Video, Headphones, FileText, Captions, Check, ChevronLeft, ChevronRight } from "lucide-react";
export const lessonPath = (c, l) => "#lesson/" + c.id + "/" + l.id;
export function Progress({ course, done }) {
  const count = course.lessons.filter((l) => done.includes(l.id)).length,
    pct = Math.round((count / course.lessons.length) * 100);
  return (
    <div className="progress">
      <span>
        {count} of {course.lessons.length} lessons complete · {pct}%
      </span>
      <progress max="100" value={pct} aria-label={course.title + " progress"}>
        {pct}%
      </progress>
    </div>
  );
}
export function Lesson({ course, lesson, state, change }) {
  const player = useRef(null),
    position = useRef(0);
  const format = state.format,
    index = course.lessons.indexOf(lesson),
    complete = state.done.includes(lesson.id);
  const previous = course.lessons[index - 1],
    next = course.lessons[index + 1],
    url = "/media/" + lesson.id;
  useEffect(() => {
    change((s) => ({
      ...s,
      last: course.id,
      lastLesson: lesson.id,
      enrolled: s.enrolled.includes(course.id) ? s.enrolled : [...s.enrolled, course.id],
    }));
  }, [course.id, lesson.id]);
  useEffect(() => {
    const el = player.current;
    if (format !== "video" || !el) return;
    const track = el.textTracks[0];
    if (!track) return;
    track.mode = state.captions ? "showing" : "disabled";
    function sync() {
      if (!el.isConnected) return;
      const on = track.mode === "showing";
      change((s) => (s.captions === on ? s : { ...s, captions: on }));
    }
    el.textTracks.addEventListener("change", sync);
    return () => el.textTracks.removeEventListener("change", sync);
  }, [format, state.captions, lesson.id]);
  function switchFormat(f) {
    if (f === format) return;
    const el = player.current;
    if (el) {
      position.current = el.currentTime;
      el.pause();
    }
    change((s) => ({ ...s, format: f }));
  }
  function restore() {
    const el = player.current;
    if (el && position.current) el.currentTime = Math.min(position.current, el.duration || 0);
  }
  const transcript = lesson.cues.map((cue) => <p key={cue.at}>{cue.text}</p>);
  return (
    <div className="reader">
      <nav className="crumb" aria-label="Breadcrumb">
        <a href="#dashboard">My learning</a>
        <ChevronRight />
        <a href={"#course/" + course.id}>{course.title}</a>
      </nav>
      <p className="subject">
        Lesson {index + 1} of {course.lessons.length}
      </p>
      <h1>{lesson.title}</h1>
      <div className="formats" role="group" aria-label="Lesson format">
        {[
          ["video", Video],
          ["audio", Headphones],
          ["text", FileText],
        ].map(([id, Icon]) => (
          <button key={id} aria-pressed={format === id} onClick={() => switchFormat(id)}>
            <Icon />
            {id[0].toUpperCase() + id.slice(1)}
          </button>
        ))}
      </div>
      {format === "video" && (
        <>
          <video
            id="player"
            ref={player}
            key={url}
            onLoadedMetadata={restore}
            controls
            playsInline
            preload="metadata"
            src={url + ".webm"}
            poster={url + ".webp"}
            aria-label={"Narrated video: " + lesson.title}
          >
            <track kind="captions" label="English" srcLang="en" src={url + ".vtt"} default />
          </video>
          <button
            className="caption-button"
            aria-pressed={state.captions}
            onClick={() => change((s) => ({ ...s, captions: !s.captions }))}
          >
            <Captions />
            Closed captions {state.captions ? "on" : "off"}
          </button>
        </>
      )}
      {format === "audio" && (
        <section className="audio-panel">
          <Headphones />
          <div>
            <h2>Audio lesson</h2>
            <p>{lesson.title}</p>
          </div>
          <audio
            ref={player}
            onLoadedMetadata={restore}
            controls
            preload="metadata"
            src={url + ".webm"}
            aria-label={"Audio narration: " + lesson.title}
          />
        </section>
      )}
      {format === "text" ? (
        <article className="transcript reading">
          <h2>Lesson text</h2>
          {transcript}
        </article>
      ) : (
        <details className="transcript">
          <summary>Text transcript</summary>
          {transcript}
        </details>
      )}
      <div className="lesson-end">
        <button
          className="solid"
          onClick={() =>
            change((s) => ({
              ...s,
              done: complete ? s.done.filter((id) => id !== lesson.id) : [...s.done, lesson.id],
            }))
          }
        >
          <Check />
          {complete ? "Mark incomplete" : "Mark lesson complete"}
        </button>
        {previous && (
          <a className="outline" href={lessonPath(course, previous)}>
            <ChevronLeft />
            Previous lesson
          </a>
        )}
        <a className="outline" href={next ? lessonPath(course, next) : "#course/" + course.id}>
          {next ? "Next lesson" : "Course overview"}
          <ChevronRight />
        </a>
      </div>
      <div aria-live="polite">
        <Progress course={course} done={state.done} />
      </div>
    </div>
  );
}
