import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { blogPosts } from "../data/places";
import api from "../services/api";

export default function BlogsPage() {
  const [blogs, setBlogs] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/blogs");
        setBlogs(data.blogs?.length ? data.blogs : null);
      } catch {
        setBlogs(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const displayPosts = blogs ?? blogPosts;
  const featuredPost = displayPosts[0];
  const remainingPosts = displayPosts.slice(1);

  return (
    <section className="blogs-page">
      <div className="blogs-banner">
        <h2>Travel guides &amp; stories</h2>
        <p className="blogs-sub">Hand-picked reads for every kind of traveler</p>
      </div>

      {loading ? (
        <div className="blogs-loading">
          <div className="skeleton-card" style={{ height: 400, marginBottom: 40 }} />
          <div className="blogs-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="blog-card skeleton-card">
                <div className="skeleton blog-card-img-skeleton" />
                <div style={{ padding: "16px" }}>
                  <div className="skeleton skeleton-text" style={{ width: "40%", height: 14 }} />
                  <div className="skeleton skeleton-text" style={{ marginTop: 10, height: 18 }} />
                  <div className="skeleton skeleton-text short" style={{ marginTop: 8 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {featuredPost && (
            <Link to={`/blogs/${featuredPost.slug || String(featuredPost.id || featuredPost._id)}`} className="blog-featured-card">
              <div className="blog-featured-img-wrap">
                {featuredPost.coverImage ? (
                  <img src={featuredPost.coverImage} alt={featuredPost.title} className="blog-featured-img" />
                ) : (
                  <div className="blog-featured-fallback">{featuredPost.emoji || "📖"}</div>
                )}
              </div>
              <div className="blog-featured-content">
                <span className="blog-featured-tag">{featuredPost.category || featuredPost.tag}</span>
                <h2>{featuredPost.title}</h2>
                <p className="blog-meta">
                  {featuredPost.readTime || featuredPost.time} · {featuredPost.date || new Date(featuredPost.publishedAt || featuredPost.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                </p>
                {featuredPost.excerpt && <p className="blog-excerpt">{featuredPost.excerpt}</p>}
                <span className="read-more-link">Read full story →</span>
              </div>
            </Link>
          )}

          <div className="blogs-grid">
            {remainingPosts.map((post) => {
              const slug = post.slug || String(post.id || post._id);
              const cover = post.coverImage || (post.emoji ? null : null);
              return (
                <Link key={post._id || post.id} to={`/blogs/${slug}`} className="blog-card">
                  <div className="blog-card-img-wrap">
                    {cover ? (
                      <img
                        src={cover}
                        alt={post.title}
                        className="blog-card-img"
                        onError={(e) => { e.target.style.display = "none"; e.target.nextSibling.style.display = "flex"; }}
                      />
                    ) : null}
                    <div className="blog-card-img-fallback" style={{ display: cover ? "none" : "flex" }}>
                      {post.emoji || "📖"}
                    </div>
                    <span className="blog-card-tag">{post.category || post.tag}</span>
                  </div>
                  <div className="blog-body">
                    <h3>{post.title}</h3>
                    <p className="blog-meta">{post.readTime || post.time} · {post.date || new Date(post.publishedAt || post.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })}</p>
                    {post.excerpt && <p className="blog-excerpt">{post.excerpt}</p>}
                  </div>
                </Link>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
