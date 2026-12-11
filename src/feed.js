import data from "./stories.json";
export const sections = [
  "Technology",
  "Business",
  "Science",
  "Sports",
  "Politics",
  "Education",
  "Entertainment",
];
export const stories = [...data].sort((a, b) => b.published.localeCompare(a.published));
export const byId = new Map(stories.map((s) => [s.id, s]));
export const topics = [...new Set(stories.flatMap((s) => s.topics))];
export const initial = {
  interests: ["Business", "Science"],
  followed: [],
  saved: [],
  history: [],
  useHistory: true,
};
export const storeKey = "idt.dayfold.v1";
export function read() {
  let s;
  try {
    s = JSON.parse(localStorage.getItem(storeKey));
  } catch {}
  if (!s) return initial;
  const pick = (v, allowed, fallback) =>
    Array.isArray(v) ? [...new Set(v.filter((x) => allowed.includes(x)))] : fallback;
  return {
    interests: pick(s.interests, sections, initial.interests),
    followed: pick(s.followed, topics, []),
    saved: pick(s.saved, [...byId.keys()], []),
    history: pick(s.history, [...byId.keys()], []),
    useHistory: s.useHistory !== false,
  };
}
export function recommendations(reader) {
  const recent = reader.useHistory
    ? reader.history
        .slice(0, 6)
        .map((id) => byId.get(id))
        .filter(Boolean)
    : [];
  return stories
    .map((story) => {
      const follows = story.topics.filter((t) => reader.followed.includes(t));
      const interest = reader.interests.includes(story.section);
      let historyScore = 0;
      for (const [i, other] of recent.entries()) {
        if (other.id === story.id) continue;
        const overlap = story.topics.filter((t) => other.topics.includes(t)).length;
        historyScore += (overlap * 1.8 + (story.section === other.section ? 1.2 : 0)) / (1 + i * 0.55);
      }
      const score =
        follows.length * 6 +
        (interest ? 4 : 0) +
        Math.min(historyScore, 5) -
        (reader.useHistory && reader.history.includes(story.id) ? 8 : 0);
      const reason = follows.length
        ? "Following " + follows[0]
        : interest
          ? story.section + " is one of your interests"
          : historyScore
            ? "Related to your recent reading"
            : "From the latest edition";
      return { story, score, reason };
    })
    .sort((a, b) => b.score - a.score || b.story.published.localeCompare(a.story.published));
}
export const trending = topics
  .map((topic) => ({ topic, count: stories.filter((s) => s.topics.includes(topic)).length }))
  .sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic))
  .slice(0, 5);
export const toggled = (items, id) =>
  items.includes(id) ? items.filter((i) => i !== id) : [id, ...items];
export const issueDate = (s) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(s + "T12:00:00"));
