/** Shared catalog helpers */

export async function loadSeminars() {
  const res = await fetch("data/seminars.json", { cache: "no-cache" });
  if (!res.ok) {
    throw new Error(`Could not load seminars (${res.status})`);
  }
  const data = await res.json();
  if (!Array.isArray(data)) {
    throw new Error("seminars.json must be an array");
  }
  return data;
}

export function findSeminar(seminars, slug) {
  return seminars.find((s) => s.slug === slug) || null;
}

export function formatDate(value) {
  if (!value) return "";
  // Accept YYYY, YYYY-MM, or YYYY-MM-DD
  const parts = String(value).split("-").map(Number);
  if (parts.length === 1 && parts[0]) {
    return String(parts[0]);
  }
  if (parts.length >= 2 && parts[0] && parts[1]) {
    const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] || 1));
    const opts =
      parts.length >= 3
        ? { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }
        : { year: "numeric", month: "long", timeZone: "UTC" };
    return d.toLocaleDateString("en-US", opts);
  }
  return String(value);
}

export function youtubeEmbedUrl(url) {
  if (!url) return "";
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace("/", "");
      return id ? `https://www.youtube.com/embed/${id}` : "";
    }
    if (u.hostname.includes("youtube.com")) {
      if (u.pathname.startsWith("/embed/")) return url;
      const id = u.searchParams.get("v");
      if (id) return `https://www.youtube.com/embed/${id}`;
      const shorts = u.pathname.match(/\/shorts\/([^/]+)/);
      if (shorts) return `https://www.youtube.com/embed/${shorts[1]}`;
    }
  } catch {
    return "";
  }
  return "";
}
