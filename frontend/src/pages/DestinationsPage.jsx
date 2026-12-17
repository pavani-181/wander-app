import { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { placeDetails, heroImages } from "../data/places";
import { toSlug } from "../utils/slug";
import api from "../services/api";

const PER_PAGE = 12;

const CATEGORIES = [
  { key: "all", label: "All" },
  { key: "beach", label: "Beach" },
  { key: "mountain", label: "Mountain" },
  { key: "historical", label: "Historical" },
  { key: "temple", label: "Temples" },
  { key: "nature", label: "Nature" },
  { key: "city", label: "City" },
  { key: "spiritual", label: "Spiritual" },
  { key: "adventure", label: "Adventure" },
];

function DestCard({ dest, img }) {
  const slug = dest.slug || toSlug(dest.country || dest.name);
  return (
    <Link to={`/destinations/${slug}`} className="dest-card">
      <div className="dest-card-img-wrap">
        <img
          src={img}
          alt={dest.country}
          className="dest-card-img"
          loading="lazy"
          onError={(e) => { e.target.src = "/images/goa.jpg"; }}
        />
        <div className="dest-card-overlay" />
        <div className="dest-card-tags-wrap">
          {(dest.tags || []).slice(0, 2).map((t) => (
            <span key={t} className={`tag ${t}`}>{t}</span>
          ))}
        </div>
      </div>
      <div className="dest-card-body">
        <h3>{dest.country}</h3>
        <p className="dest-region">{dest.region}</p>
        <p className="dest-season">{dest.bestSeason}</p>
      </div>
    </Link>
  );
}

function SkeletonCard() {
  return (
    <div className="dest-card skeleton-card">
      <div className="skeleton" style={{ height: 180, borderRadius: "14px 14px 0 0" }} />
      <div style={{ padding: 14 }}>
        <div className="skeleton skeleton-text" style={{ width: "60%", height: 18 }} />
        <div className="skeleton skeleton-text" style={{ marginTop: 8 }} />
        <div className="skeleton skeleton-text short" style={{ marginTop: 6 }} />
      </div>
    </div>
  );
}

export default function DestinationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [apiDests, setApiDests] = useState(null);
  const [loading, setLoading] = useState(true);

  const search = searchParams.get("q") || "";
  const category = searchParams.get("cat") || "all";
  const page = parseInt(searchParams.get("page") || "1", 10);

  // Try API, fall back to local
  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/destinations?limit=100");
        if (data.destinations?.length) setApiDests(data.destinations);
      } catch { setApiDests(null); }
      finally { setLoading(false); }
    })();
  }, []);

  // Build unified dest list
  const allDests = useMemo(() => {
    if (apiDests) return apiDests;
    return Object.entries(placeDetails).map(([name, d]) => ({
      ...d, name, slug: toSlug(name), _local: true,
    }));
  }, [apiDests]);

  // Filter
  const filtered = useMemo(() => {
    return allDests.filter((d) => {
      const name = d.country || d.name || "";
      const region = d.region || "";
      const matchesSearch = !search || name.toLowerCase().includes(search.toLowerCase()) || region.toLowerCase().includes(search.toLowerCase());
      const matchesCat = category === "all" || (d.tags || []).includes(category);
      return matchesSearch && matchesCat;
    });
  }, [allDests, search, category]);

  // Pagination
  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const pageDests = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  function setParam(key, val) {
    const next = new URLSearchParams(searchParams);
    next.set(key, val);
    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  }

  function getImage(dest) {
    if (!dest._local && dest.coverImage) return dest.coverImage;
    const key = dest.name || dest.country;
    return heroImages[key] || `/images/${toSlug(key)}.jpg` || "/images/goa.jpg";
  }

  return (
    <section className="destinations-page-wrapper">
      {/* Hero */}
      <div className="destinations-hero">
        <h1>Discover Your Next Journey</h1>
        <p>Explore curated destinations across the globe, tailored for every traveler.</p>
        <div className="destinations-search-wrap">
          <input
            type="search"
            placeholder="Search destinations by name or region…"
            className="destinations-search"
            value={search}
            onChange={(e) => setParam("q", e.target.value)}
          />
        </div>
      </div>

      <div className="destinations-main">
        {/* Category filter */}
        <div className="cat-tabs-container">
          <div className="cat-tabs">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                className={`cat-tab ${category === c.key ? "active" : ""}`}
                onClick={() => setParam("cat", c.key)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Results count */}
        <div className="dest-results-meta">
          <span>{filtered.length} destination{filtered.length !== 1 ? "s" : ""}</span>
          {search && <span> for "<strong>{search}</strong>"</span>}
        </div>

      {/* Grid */}
      <div className="dest-grid">
        {loading
          ? Array.from({ length: PER_PAGE }).map((_, i) => <SkeletonCard key={i} />)
          : pageDests.length === 0
          ? (
            <div className="dest-empty">
              <p>No destinations match your search.</p>
              <button className="light-btn" onClick={() => setSearchParams({})}>Clear filters</button>
            </div>
          )
          : pageDests.map((dest) => (
            <DestCard key={dest._id || dest.slug || dest.name} dest={dest} img={getImage(dest)} />
          ))
        }
      </div>

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="pagination">
          <button
            className="page-btn"
            disabled={page <= 1}
            onClick={() => setParam("page", String(page - 1))}
          >
            ‹
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
            const isNear = Math.abs(p - page) <= 2 || p === 1 || p === totalPages;
            const isPrev = p === page - 3;
            const isNext = p === page + 3;
            if (!isNear && !isPrev && !isNext) return null;
            if (isPrev || isNext) return <span key={p} className="page-ellipsis">…</span>;
            return (
              <button
                key={p}
                className={`page-btn ${p === page ? "active" : ""}`}
                onClick={() => setParam("page", String(p))}
              >
                {p}
              </button>
            );
          })}

          <button
            className="page-btn"
            disabled={page >= totalPages}
            onClick={() => setParam("page", String(page + 1))}
          >
            ›
          </button>
        </div>
      )}
      </div>
    </section>
  );
}
