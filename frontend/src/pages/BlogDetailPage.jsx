import { useParams, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import api from "../services/api";
import BackButton from "../components/BackButton";
import ShareButton from "../components/ShareButton";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import { toSlug } from "../utils/slug";

export default function BlogDetailPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [blog, setBlog] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState("");
  const [commentError, setCommentError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get(`/blogs/${slug}`);
        setBlog(data.blog);
        // Fetch comments using _id
        const commRes = await api.get(`/blogs/${data.blog._id}/comments`);
        setComments(commRes.data.comments || []);
      } catch {
        setBlog(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  async function handleCommentSubmit(e) {
    e.preventDefault();
    if (commentText.length < 2) {
      setCommentError("Comment is too short");
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post(`/blogs/${blog._id}/comments`, { text: commentText });
      setComments((prev) => [...prev, data.comment]);
      setCommentText("");
      setCommentError("");
      showToast("Comment posted!", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to post comment", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLike(commentId) {
    if (!user) { showToast("Log in to like comments", "info"); return; }
    try {
      await api.post(`/blogs/comments/${commentId}/like`);
      const { data } = await api.get(`/blogs/${blog._id}/comments`);
      setComments(data.comments);
    } catch {}
  }

  async function handleReplySubmit(commentId) {
    if (!user) return showToast("Please log in to reply", "error");
    if (!replyText.trim()) return showToast("Reply cannot be empty", "error");
    
    try {
      const payload = { text: replyText };
      if (replyingTo?.parentReplyId) payload.parentReplyId = replyingTo.parentReplyId;

      const { data } = await api.post(`/blogs/comments/${commentId}/reply`, payload);
      
      setComments((prev) => prev.map((c) => {
        if (c._id === commentId) {
          return { ...c, replies: [...(c.replies || []), data.reply] };
        }
        return c;
      }));
      setReplyingTo(null);
      setReplyText("");
      showToast("Reply posted!", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to post reply", "error");
    }
  }

  const renderReplies = (commentId, replies, parentId = null, depth = 0) => {
    if (!replies) return null;
    const currentLevelReplies = replies.filter((r) => r.parentReplyId === parentId);
    if (currentLevelReplies.length === 0) return null;

    return (
      <div className="replies-container" style={{ marginLeft: depth > 0 ? "24px" : "12px", borderLeft: "2px solid #eaeaea", paddingLeft: "16px", marginTop: "16px" }}>
        {currentLevelReplies.map((reply) => (
          <div key={reply._id} className="reply-item" style={{ marginBottom: "16px", background: "#fcfcfc", padding: "12px", borderRadius: "8px" }}>
            <div className="comment-header" style={{ marginBottom: "8px", display: "flex", gap: "8px", alignItems: "center" }}>
              <div className="comment-avatar" style={{ width: "24px", height: "24px", fontSize: "12px", margin: 0 }}>
                {reply.user?.avatar ? <img src={reply.user.avatar} alt={reply.user.name} /> : <div className="comment-initials" style={{ width: "100%", height: "100%", fontSize: "12px" }}>{(reply.user?.name || "U")[0]}</div>}
              </div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <strong style={{ fontSize: "13px" }}>{reply.user?.name || "User"}</strong>
                <span style={{ fontSize: "11px", color: "#888" }}>{new Date(reply.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
            <p style={{ fontSize: "14px", margin: "0 0 8px 0" }}>{reply.text}</p>
            <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
              <button 
                onClick={() => setReplyingTo({ commentId, parentReplyId: reply._id })}
                style={{ background: "none", border: "none", color: "#3b82f6", fontSize: "12px", cursor: "pointer", padding: 0, fontWeight: "600" }}
              >
                Reply
              </button>
            </div>
            {replyingTo?.parentReplyId === reply._id && (
              <div style={{ marginTop: "12px", display: "flex", gap: "8px", flexDirection: "column" }}>
                <textarea 
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a reply..."
                  style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontSize: "13px", resize: "vertical", minHeight: "60px", fontFamily: "inherit" }}
                />
                <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                  <button 
                    onClick={() => { setReplyingTo(null); setReplyText(""); }}
                    style={{ background: "none", border: "none", cursor: "pointer", color: "#666", fontSize: "13px", padding: "6px 12px" }}
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => handleReplySubmit(commentId)}
                    className="cta primary"
                    style={{ padding: "6px 16px", fontSize: "13px", borderRadius: "6px" }}
                  >
                    Send
                  </button>
                </div>
              </div>
            )}
            {renderReplies(commentId, replies, reply._id, depth + 1)}
          </div>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="blog-detail-page">
        <div style={{ padding: "60px 24px" }}>
          <div className="skeleton" style={{ height: 340, borderRadius: 16, marginBottom: 24 }} />
          <div className="skeleton skeleton-text" style={{ width: "60%", height: 32 }} />
          <div className="skeleton skeleton-text" style={{ marginTop: 12 }} />
          <div className="skeleton skeleton-text short" />
        </div>
      </div>
    );
  }

  if (!blog) {
    return (
      <div className="blog-detail-page">
        <div style={{ padding: 60, textAlign: "center" }}>
          <h2>Blog post not found.</h2>
          <Link to="/blogs" className="text-link" style={{ marginTop: 16, display: "inline-block" }}>← Back to blogs</Link>
        </div>
      </div>
    );
  }

  const publishDate = new Date(blog.publishedAt || blog.createdAt).toLocaleDateString("en-US", {
    day: "numeric", month: "long", year: "numeric",
  });

  const authorInitials = blog.author?.name
    ? blog.author.name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)
    : "A";

  return (
    <div className="blog-detail-page">
      <div className="blog-detail-inner">
        <BackButton />

        {/* Cover image */}
        {blog.coverImage && (
          <div className="blog-detail-cover">
            <img src={blog.coverImage} alt={blog.title} />
          </div>
        )}

        {/* Category tag */}
        <span className="blog-tag blog-tag-detail">{blog.category}</span>

        {/* Title */}
        <h1 className="blog-detail-title">{blog.title}</h1>

        {/* Author + meta row */}
        <div className="blog-detail-meta">
          <div className="blog-author-avatar">
            {blog.author?.avatar
              ? <img src={blog.author.avatar} alt={blog.author.name} />
              : <div className="author-initials">{authorInitials}</div>
            }
          </div>
          <div>
            <strong>{blog.author?.name || "Wander Team"}</strong>
            <span className="blog-meta-secondary">{publishDate} · {blog.readTime}</span>
          </div>
          <ShareButton title={blog.title} className="blog-share-btn" />
        </div>

        {/* Markdown content */}
        <div className="blog-content">
          <ReactMarkdown>{blog.content || blog.excerpt || "Content coming soon…"}</ReactMarkdown>
        </div>

        {/* Related destinations */}
        {blog.relatedDestinations?.length > 0 && (
          <div className="blog-related">
            <div className="mini-label" style={{ marginBottom: 12 }}>Related destinations</div>
            <div className="blog-related-strip">
              {blog.relatedDestinations.map((dest) => (
                <Link
                  key={dest._id}
                  to={`/destinations/${dest.slug}`}
                  className="blog-related-card"
                >
                  {dest.coverImage && <img src={dest.coverImage} alt={dest.name} />}
                  <span>{dest.name}</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Comments */}
        <div className="comments-section">
          <h3 className="comments-heading">{comments.length} Comment{comments.length !== 1 ? "s" : ""}</h3>

          {comments.length === 0 && (
            <p className="comments-empty">No comments yet. Start the conversation!</p>
          )}

          <div className="comments-list">
            {comments.map((c) => (
              <div key={c._id} className="comment-item">
                <div className="comment-avatar">
                  {c.user?.avatar
                    ? <img src={c.user.avatar} alt={c.user.name} />
                    : <div className="comment-initials">{(c.user?.name || "U")[0]}</div>
                  }
                </div>
                <div className="comment-body">
                  <div className="comment-header">
                    <strong>{c.user?.name || "User"}</strong>
                    <span className="comment-date">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p>{c.text}</p>
                  <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
                    <button className="comment-like-btn" onClick={() => handleLike(c._id)} style={{ padding: 0 }}>
                      ♥ {c.likes?.length || 0}
                    </button>
                    <button
                      onClick={() => setReplyingTo({ commentId: c._id, parentReplyId: null })}
                      style={{ background: "none", border: "none", color: "#3b82f6", fontSize: "14px", cursor: "pointer", fontWeight: "600" }}
                    >
                      💬 Reply
                    </button>
                  </div>
                  
                  {replyingTo?.commentId === c._id && replyingTo?.parentReplyId === null && (
                    <div style={{ marginTop: "12px", display: "flex", gap: "8px", flexDirection: "column" }}>
                      <textarea 
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write a reply..."
                        style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontSize: "13px", resize: "vertical", minHeight: "60px", fontFamily: "inherit" }}
                      />
                      <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                        <button 
                          onClick={() => { setReplyingTo(null); setReplyText(""); }}
                          style={{ background: "none", border: "none", cursor: "pointer", color: "#666", fontSize: "13px", padding: "6px 12px" }}
                        >
                          Cancel
                        </button>
                        <button 
                          onClick={() => handleReplySubmit(c._id)}
                          className="cta primary"
                          style={{ padding: "6px 16px", fontSize: "13px", borderRadius: "6px" }}
                        >
                          Send
                        </button>
                      </div>
                    </div>
                  )}

                  {renderReplies(c._id, c.replies)}
                </div>
              </div>
            ))}
          </div>

          {/* Add comment */}
          {user ? (
            <form className="comment-form" onSubmit={handleCommentSubmit}>
              <textarea
                rows={3}
                placeholder="Add a comment…"
                value={commentText}
                className={commentError ? "field-invalid" : ""}
                onChange={(e) => { setCommentText(e.target.value); setCommentError(""); }}
              />
              {commentError && <p className="field-error">{commentError}</p>}
              <button type="submit" className="dark-btn" disabled={submitting}>
                {submitting ? "Posting…" : "Post Comment"}
              </button>
            </form>
          ) : (
            <p className="comment-login-prompt">
              <Link to="/login" className="text-link">Log in</Link> to join the conversation
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
