import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../services/api";
const capitalize = (str) => {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
};

function getRecentlyViewed() {
  try {
    return JSON.parse(localStorage.getItem("wander_recent_objects") || "[]");
  } catch {
    return [];
  }
}

export default function HomePage({ currentSlide, onSlideChange }) {
  const navigate = useNavigate();
  const [recentPlaces, setRecentPlaces] = useState(getRecentlyViewed);
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const onStorage = () => setRecentPlaces(getRecentlyViewed());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/destinations/featured");
        setSlides(data.destinations || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const heroSlides = slides.slice(0, 4);
  const activeSlide = heroSlides[currentSlide] || heroSlides[0] || {};
  return (
    <div className="home-page">
      {/* Hero */}
      <section
        className="home-hero image-background-hero"
        style={{
          backgroundImage: `linear-gradient(rgba(15,15,15,0.52),rgba(15,15,15,0.58)),url(${activeSlide.coverImage || ""})`,
        }}
      >
        <div className="home-hero-copy">
          <div className="hero-label">AI-powered travel recommendations</div>
          <h1 className="home-hero-title">
            Find where you
            <br />
            <span>truly</span> belong.
          </h1>
          <p className="home-hero-text">
            Tell us your preferences, travel season, and we'll surface destinations
            that actually match — with clear explanations for every pick.
          </p>
          <div className="hero-actions">
            <Link to="/plan" className="cta primary">Start planning</Link>
            <Link to="/destinations" className="cta secondary">Browse destinations</Link>
          </div>
        </div>

        <div className="hero-showcase">
          {activeSlide.slug && (
            <Link to={`/destinations/${activeSlide.slug}`} className="hero-image-link">
              Explore {activeSlide.country || activeSlide.name}
            </Link>
          )}
          <div className="hero-dots">
            {heroSlides.map((item, index) => (
              <button
                key={item._id || item.slug}
                className={index === currentSlide ? "hero-dot active" : "hero-dot"}
                onClick={() => onSlideChange(index)}
                type="button"
              />
            ))}
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="home-section" id="featured-destinations">
        <div className="section-head">
          <div>
            <h2 className="featured-heading">Featured destinations</h2>
          </div>
          <Link to="/destinations" className="text-link">See all →</Link>
        </div>

        {slides.length === 0 ? (
          <div className="empty-filter">
            <p>No featured destinations yet. Check back soon!</p>
            <Link to="/destinations" className="text-link">Browse all destinations →</Link>
          </div>
        ) : (
          <div className="featured-grid featured-grid-home">
            {slides.map((place) => (
              <Link
                key={place.slug}
                to={`/destinations/${place.slug}`}
                className="featured-card image-card"
              >
                <div className="featured-image-wrap">
                  <img src={place.coverImage} alt={place.name} className="featured-photo" />
                  <span className="season-chip">{place.bestSeason}</span>
                </div>
                <div className="featured-body">
                  <h3>{place.country}</h3>
                  <p>{place.region}</p>
                  <div className="featured-tags">
                    {place.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className={`tag ${tag}`}>{capitalize(tag)}</span>
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Recently Viewed */}
      {recentPlaces.length > 0 && (
        <section className="home-section recently-viewed-section">
          <div className="section-head">
            <h2 className="featured-heading">Pick up where you left off</h2>
          </div>
          <div className="recent-strip">
            {recentPlaces.map((place) => (
              <Link
                key={place.slug}
                to={`/destinations/${place.slug}`}
                className="recent-card"
              >
                <div className="recent-img-wrap">
                  <img src={place.coverImage} alt={place.name} className="recent-img" />
                </div>
                <div className="recent-body">
                  <strong>{place.name}</strong>
                  <span>{place.region}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* CTA Banner */}
      <section className="home-cta-banner">
        <div className="home-cta-inner">
          <h2>Ready to find your perfect destination?</h2>
          <p>Answer 5 quick questions and our AI matches you with destinations that fit your style, season, and budget.</p>
          <Link to="/plan" className="cta primary">Get personalized picks →</Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="app-footer">
        <div className="footer-inner footer-inner-extended">
          <div className="footer-about">
            <div className="footer-logo">Wand<em>er</em></div>
            <p className="footer-tagline">
              Discover India, one destination at a time. AI-powered recommendations
              for every kind of traveler.
            </p>
          </div>

          <div className="footer-nav-col">
            <div className="footer-col-title">Explore</div>
            <div className="footer-links">
              <Link to="/">Home</Link>
              <Link to="/plan">Plan</Link>
              <Link to="/destinations">Explore</Link>
              <Link to="/blogs">Blogs</Link>
            </div>
          </div>

          <div className="footer-social-col">
            <div className="footer-col-title">Connect With Us</div>
            <div className="footer-social-links">
              <a href="https://facebook.com" target="_blank" rel="noreferrer" className="social-icon">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
              </a>
              <a href="https://twitter.com" target="_blank" rel="noreferrer" className="social-icon">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"/></svg>
              </a>
              <a href="https://instagram.com" target="_blank" rel="noreferrer" className="social-icon">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
              </a>
            </div>
          </div>
        </div>
        <div className="footer-copy-bar">
          <p>© 2026 Wander. Built with ❤️ for explorers.</p>
        </div>
      </footer>
    </div>
  );
}
