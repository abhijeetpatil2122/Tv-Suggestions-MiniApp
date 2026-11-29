import { useMemo, useState } from "react";
import { Bookmark, ChevronRight, Clapperboard, Compass, Film, Search, Sparkles, Star, Tv, X } from "lucide-react";

type Title = { id: number; name: string; year: string; type: "Movie" | "Series"; genre: string; rating: string; image: string; mood: string; summary: string };

const titles: Title[] = [
  { id: 1, name: "Interstellar", year: "2014", type: "Movie", genre: "Sci-Fi", rating: "8.7", image: "https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6M5w8xQx2.jpg", mood: "Mind-bending", summary: "A journey beyond our galaxy, where love and time become the last hope for humanity." },
  { id: 2, name: "The Wild Robot", year: "2024", type: "Movie", genre: "Animation", rating: "8.3", image: "https://image.tmdb.org/t/p/w500/wTnV3PCVW5O92JMrFvvrRcV39RU.jpg", mood: "Feel-good", summary: "A robot stranded in the wild discovers connection, kindness and a new home." },
  { id: 3, name: "Severance", year: "2022", type: "Series", genre: "Mystery", rating: "8.7", image: "https://image.tmdb.org/t/p/w500/lFf6LLrQjYldcZItzOkGmMMigue.jpg", mood: "Mind-bending", summary: "A strange workplace experiment divides employees' memories between work and life." },
  { id: 4, name: "Dune: Part Two", year: "2024", type: "Movie", genre: "Adventure", rating: "8.5", image: "https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohk7vN1pJq3k2k6d.jpg", mood: "Epic", summary: "Paul Atreides unites with the Fremen on a sweeping journey of destiny and power." },
];

const genres = ["All", "Sci-Fi", "Mystery", "Animation", "Adventure"];
const moods = ["Mind-bending", "Feel-good", "Epic", "Cozy", "Unexpected"];

export default function App() {
  const [section, setSection] = useState("For you");
  const [genre, setGenre] = useState("All");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Title | null>(null);
  const [saved, setSaved] = useState<number[]>([]);
  const [mood, setMood] = useState("");
  const filtered = useMemo(() => titles.filter((item) =>
    (section !== "Saved" || saved.includes(item.id)) &&
    (genre === "All" || item.genre === genre) &&
    (!mood || item.mood === mood) &&
    item.name.toLowerCase().includes(query.toLowerCase())
  ), [section, saved, genre, mood, query]);

  const toggleSaved = (id: number) => setSaved((current) => current.includes(id) ? current.filter((x) => x !== id) : [...current, id]);

  return <main className="app-shell">
    <header className="topbar">
      <div className="brand-mark"><Clapperboard size={19} strokeWidth={1.8} /></div>
      <div className="brand-copy"><span>PARADOX</span><h1>Discover</h1></div>
      <button className="round-button top-search" aria-label="Search" onClick={() => document.getElementById("title-search")?.focus()}><Search size={19}/></button>
    </header>

    <section className="hero-card">
      <div className="hero-copy">
        <span className="eyebrow"><Sparkles size={13}/> YOUR NEXT FAVORITE</span>
        <h2>Find something<br/><i>worth watching.</i></h2>
        <p>Good stories. Great nights.<br/>A little help choosing what’s next.</p>
        <button className="hero-cta" onClick={() => { setSection("Find your vibe"); setMood(""); }}>Find my vibe <ChevronRight size={16}/></button>
      </div>
      <div className="hero-art" aria-hidden="true"><div className="art-ring ring-one"/><div className="art-ring ring-two"/><div className="art-disc"><Film size={29}/></div><span className="art-spark">✦</span></div>
    </section>

    <label className="search-field"><Search size={17}/><input id="title-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search movies & shows"/>{query && <button onClick={() => setQuery("")} aria-label="Clear search"><X size={16}/></button>}</label>

    <nav className="section-tabs" aria-label="Discover sections">
      {["For you", "Trending", "Find your vibe", "Saved"].map((item) => <button key={item} className={section === item ? "active" : ""} onClick={() => setSection(item)}>{item}{item === "Saved" && saved.length > 0 ? <span className="count">{saved.length}</span> : null}</button>)}
    </nav>

    {section === "Find your vibe" && <section className="mood-panel"><div className="section-heading"><div><span className="eyebrow">SET THE MOOD</span><h3>What are you in for?</h3></div></div><div className="mood-list">{moods.map((item) => <button key={item} className={mood === item ? "chosen" : ""} onClick={() => setMood(mood === item ? "" : item)}>{item}<ChevronRight size={15}/></button>)}</div></section>}

    <div className="section-heading">
      <div><span className="eyebrow">{section === "Saved" ? "YOUR WATCHLIST" : "A LITTLE CURATED"}</span><h3>{section === "Saved" ? "Saved for later" : section === "Trending" ? "Popular right now" : "Made for your taste"}</h3></div>
      <button className="round-button small" aria-label="Clear filters" onClick={() => { setGenre("All"); setMood(""); setQuery(""); }}><Compass size={17}/></button>
    </div>

    <div className="genre-row">{genres.map((item) => <button key={item} className={genre === item ? "active" : ""} onClick={() => setGenre(item)}>{item}</button>)}</div>

    {filtered.length ? <div className="poster-grid">{filtered.map((item, index) => <article className="title-card" key={item.id} style={{ animationDelay: `${index * 45}ms` }} onClick={() => setSelected(item)}>
      <div className="poster-wrap"><img src={item.image} alt={item.name} loading="lazy"/><span className="rating"><Star size={11} fill="currentColor"/> {item.rating}</span><button className={saved.includes(item.id) ? "save-button saved" : "save-button"} aria-label={saved.includes(item.id) ? "Remove from saved" : "Save title"} onClick={(e) => { e.stopPropagation(); toggleSaved(item.id); }}><Bookmark size={15} fill={saved.includes(item.id) ? "currentColor" : "none"}/></button></div>
      <span className="card-meta">{item.year} <span>·</span> {item.type}</span><h4>{item.name}</h4>
    </article>)}</div> : <div className="empty-state"><Film size={27}/><h3>No titles found</h3><p>Try another filter or search.</p><button onClick={() => { setGenre("All"); setMood(""); setQuery(""); }}>Reset filters</button></div>}

    <p className="attribution">Movie and TV data will be powered by TMDB.</p>
    <nav className="bottom-nav" aria-label="Main navigation">{[[Compass,"Discover","For you"],[Search,"Search","For you"],[Bookmark,"Saved","Saved"],[Sparkles,"Mood","Find your vibe"]].map(([Icon, label, target]: any) => <button key={label} className={section === target ? "current" : ""} onClick={() => setSection(target)}><Icon size={19}/><span>{label}</span></button>)}</nav>

    {selected && <div className="sheet-backdrop" onClick={() => setSelected(null)}><section className="detail-sheet" onClick={(e) => e.stopPropagation()}><div className="sheet-handle"/><button className="sheet-close round-button" aria-label="Close details" onClick={() => setSelected(null)}><X size={17}/></button><div className="detail-head"><img src={selected.image} alt=""/><div><span className="card-meta">{selected.year} · {selected.type}</span><h2>{selected.name}</h2><span className="detail-rating"><Star size={13} fill="currentColor"/> {selected.rating} / 10</span><span className="detail-genre">{selected.genre}</span></div></div><p className="detail-summary">{selected.summary}</p><button className="sheet-primary" onClick={() => setMood(selected.mood)}>Find similar <ChevronRight size={16}/></button><button className="sheet-secondary" onClick={() => toggleSaved(selected.id)}><Bookmark size={16}/> {saved.includes(selected.id) ? "Saved to watchlist" : "Save to watchlist"}</button></section></div>}
  </main>;
}
