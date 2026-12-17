import { useParams, useNavigate, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { placeDetails, heroImages } from "../data/places";
const capitalize = (str) => {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
};
import { fromSlug, toSlug } from "../utils/slug";
import api from "../services/api";
import BackButton from "../components/BackButton";
import BookmarkButton from "../components/BookmarkButton";
import ShareButton from "../components/ShareButton";
import MapPlaceholder from "../components/MapPlaceholder";
import StarRating from "../components/StarRating";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];



function RatingBar({ star, count, total }) {
  const pct = total ? Math.round((count / total) * 100) : 0;
  return (
    <div className="rating-bar-row">
      <span className="rating-bar-label">{star}★</span>
      <div className="rating-bar-track"><div className="rating-bar-fill" style={{ width: `${pct}%` }} /></div>
      <span className="rating-bar-pct">{pct}%</span>
    </div>
  );
}

export default function PlaceDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  // Resolve slug → place name → local data
  const placeName = fromSlug(slug) || slug;
  const localDetail = placeDetails[placeName] ?? placeDetails.Goa;
  const localHero = heroImages[placeName] || heroImages[Object.keys(heroImages)[0]];

  // API destination data
  const [destination, setDestination] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [heroImg, setHeroImg] = useState(localHero);
  const [galleryIdx, setGalleryIdx] = useState(0);
  const [foodItems, setFoodItems] = useState([]);

  // Review form
  const [reviewForm, setReviewForm] = useState({
    rating: 0, title: "", comment: "", visitedMonth: "", travelType: "Solo",
  });
  const [reviewErrors, setReviewErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [userReviewed, setUserReviewed] = useState(false);

  // Traveler Photos state
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user) return showToast("Please log in to upload photos", "error");
    if (file.size > 5 * 1024 * 1024) return showToast("File size must be less than 5MB", "error");
    
    const formData = new FormData();
    formData.append("photo", file);
    
    setUploadingPhoto(true);
    try {
      const { data } = await api.post(`/destinations/${destination._id}/photos`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setDestination((prev) => ({
        ...prev,
        travelerPhotos: [...(prev.travelerPhotos || []), data.photo],
      }));
      showToast("Photo uploaded successfully!", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to upload photo", "error");
    } finally {
      setUploadingPhoto(false);
      e.target.value = null;
    }
  };

  const [lightboxIndex, setLightboxIndex] = useState(null);

  const handleDeletePhoto = async (photoId) => {
    if (!window.confirm("Are you sure you want to delete this photo?")) return;
    try {
      await api.delete(`/destinations/${destination._id}/photos/${photoId}`);
      setDestination((prev) => ({
        ...prev,
        travelerPhotos: prev.travelerPhotos.filter((p) => p._id !== photoId),
      }));
      showToast("Photo deleted", "success");
      if (lightboxIndex !== null) setLightboxIndex(null);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to delete photo", "error");
    }
  };

  // Replies state
  const [replyingTo, setReplyingTo] = useState(null); // { reviewId, parentReplyId }
  const [replyText, setReplyText] = useState("");

  const handleReplySubmit = async (reviewId) => {
    if (!user) return showToast("Please log in to reply", "error");
    if (!replyText.trim()) return showToast("Reply cannot be empty", "error");

    try {
      const payload = { text: replyText };
      if (replyingTo?.parentReplyId) payload.parentReplyId = replyingTo.parentReplyId;
      
      const { data } = await api.post(`/reviews/${reviewId}/reply`, payload);
      
      setReviews((prev) => prev.map((r) => {
        if (r._id === reviewId) {
          return { ...r, replies: [...(r.replies || []), data.reply] };
        }
        return r;
      }));
      setReplyingTo(null);
      setReplyText("");
      showToast("Reply posted!", "success");
    } catch {
      showToast("Failed to post reply", "error");
    }
  };

  const handleDeleteReply = async (reviewId, replyId) => {
    if (!window.confirm("Delete this reply?")) return;
    try {
      await api.delete(`/reviews/${reviewId}/reply/${replyId}`);
      setReviews((prev) =>
        prev.map((r) => {
          if (r._id === reviewId) {
            return {
              ...r,
              replies: r.replies.filter((reply) => reply._id !== replyId && reply.parentReplyId !== replyId),
            };
          }
          return r;
        })
      );
      showToast("Reply deleted", "success");
      // Re-fetch to ensure clean nested state
      if (destination?._id) {
        api.get(`/reviews/destination/${destination._id}`).then(({ data }) => setReviews(data.reviews || []));
      }
    } catch {
      showToast("Failed to delete reply", "error");
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      await api.delete(`/reviews/${reviewId}`);
      setReviews((prev) => prev.filter((r) => r._id !== reviewId));
      showToast("Review deleted", "success");
      // Optionally trigger a re-fetch of destination stats if needed
      fetchPlaceDetails();
    } catch {
      showToast("Failed to delete review", "error");
    }
  };

  const handlePlan = async () => {
    if (!user) { showToast("Log in to save a plan", "info"); navigate("/login"); return; }
    try {
      const payload = { 
        title: `Trip to ${detail.name || detail.country || placeName}`, 
        notes: `${detail.summary || placeName}`,
        coverImage: heroImg || localHero
      };
      
      if (destination && destination._id) {
        payload.itinerary = [{ destination: destination._id, days: 1 }];
        payload.totalDays = 1;
      }
      
      await api.post("/plans", payload);
      showToast(`Plan saved! ✓`, "success");
      navigate("/trips");
    } catch {
      showToast("Failed to save plan", "error");
    }
  };

  // Wiki Attraction State
  const [selectedAttraction, setSelectedAttraction] = useState(null);
  const [wikiData, setWikiData] = useState(null);
  const [wikiLoading, setWikiLoading] = useState(false);

  const handleAttractionClick = async (attraction) => {
    setSelectedAttraction(attraction);
    setWikiLoading(true);
    setWikiData(null);
    try {
      const searchTerms = [
        encodeURIComponent(attraction),
        encodeURIComponent(attraction + " " + detail.name),
        encodeURIComponent(attraction + " " + detail.country)
      ];
      
      let data;
      for (const term of searchTerms) {
        const response = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${term}`);
        if (response.ok) {
          data = await response.json();
          // Verify it's not a disambiguation page
          if (data.type !== "disambiguation") {
            break;
          }
        }
      }
      
      if (!data || data.type === "disambiguation") throw new Error("Not found");
      setWikiData(data);
    } catch (err) {
      setWikiData({ error: "Could not find a specific Wikipedia summary for this attraction." });
    } finally {
      setWikiLoading(false);
    }
  };

  // Fetch destination from API (fallback to local)
  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get(`/destinations/${slug}`);
        setDestination(data.destination);
        const imgs = [data.destination.coverImage, ...(data.destination.images || [])].filter(Boolean);
        if (imgs.length) setHeroImg(imgs[0]);
      } catch {
        setDestination(null);
      }
    })();
  }, [slug]);

  // Fetch food items
  useEffect(() => {
    const currentPlace = destination?.name || placeName;
    if (!currentPlace) return;
    
    fetch("/india_food_images/food_download_report.json")
      .then((res) => res.json())
      .then((data) => {
        const matches = data.filter((d) => d.place.toLowerCase() === currentPlace.toLowerCase());
        setFoodItems(matches);
      })
      .catch(() => setFoodItems([]));
  }, [destination, placeName]);

  // Fetch reviews
  useEffect(() => {
    if (!destination?._id) { setReviewsLoading(false); return; }
    (async () => {
      try {
        const { data } = await api.get(`/reviews/destination/${destination._id}`);
        setReviews(data.reviews || []);
        if (user) setUserReviewed(data.reviews.some((r) => r.user?._id === user.id || r.user === user.id));
      } catch {
        setReviews([]);
      } finally {
        setReviewsLoading(false);
      }
    })();
  }, [destination, user]);

  // Merged detail (API over local)
  const detail = destination
    ? { ...localDetail, ...destination }
    : localDetail;

  const coords = detail.coordinates;
  const images = destination
    ? [destination.coverImage, ...(destination.images || [])].filter(Boolean)
    : [localHero];

  // Track view (using full object)
  useEffect(() => {
    if (detail && (detail.name || detail.country)) {
      const placeObj = {
        slug: slug,
        name: detail.name || (detail.country ? detail.country.split(',')[0] : slug),
        region: detail.region,
        coverImage: heroImg || localHero
      };
      try {
        const recent = JSON.parse(localStorage.getItem("wander_recent_objects") || "[]");
        const filtered = recent.filter((p) => p.slug !== slug);
        const updated = [placeObj, ...filtered].slice(0, 5);
        localStorage.setItem("wander_recent_objects", JSON.stringify(updated));
        window.dispatchEvent(new Event("storage"));
      } catch {}
    }
  }, [slug, detail, heroImg, localHero]);

  // Rating stats
  const ratingCounts = [5,4,3,2,1].map((s) => ({
    star: s,
    count: reviews.filter((r) => r.rating === s).length,
  }));
  const avgRating = destination?.averageRating || (reviews.length
    ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length
    : 0);

  // Review form validation
  function validateReview() {
    const errs = {};
    if (!reviewForm.rating) errs.rating = "Please select a rating";
    if (reviewForm.comment.length < 10) errs.comment = "Comment must be at least 10 characters";
    setReviewErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleReviewSubmit(e) {
    e.preventDefault();
    if (!validateReview()) return;
    setSubmitting(true);
    try {
      const { data } = await api.post(`/reviews/destination/${destination._id}`, reviewForm);
      setReviews((prev) => [data.review, ...prev]);
      setUserReviewed(true);
      setReviewForm({ rating: 0, title: "", comment: "", visitedMonth: "", travelType: "Solo" });
      showToast("Review submitted! ✓", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to submit review", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleHelpful(reviewId) {
    try {
      await api.post(`/reviews/${reviewId}/helpful`);
      const { data } = await api.get(`/reviews/destination/${destination._id}`);
      setReviews(data.reviews);
    } catch {
      showToast("Log in to vote helpful", "info");
    }
  }

  const renderReplies = (reviewId, replies, parentId = null, depth = 0) => {
    if (!replies) return null;
    const currentLevelReplies = replies.filter((r) => r.parentReplyId === parentId);
    if (currentLevelReplies.length === 0) return null;

    return (
      <div className="replies-container" style={{ marginLeft: depth > 0 ? "24px" : "12px", borderLeft: "2px solid #eaeaea", paddingLeft: "16px", marginTop: "16px" }}>
        {currentLevelReplies.map((reply) => (
          <div key={reply._id} className="reply-item" style={{ marginBottom: "16px", background: "#fcfcfc", padding: "12px", borderRadius: "8px" }}>
            <div className="review-header" style={{ marginBottom: "8px" }}>
              <div className="review-avatar" style={{ width: "24px", height: "24px", fontSize: "12px" }}>
                {reply.user?.avatar ? <img src={reply.user.avatar} alt={reply.user.name} /> : <div className="review-initials" style={{ width: "100%", height: "100%", fontSize: "12px" }}>{(reply.user?.name || "U")[0]}</div>}
              </div>
              <div className="review-meta">
                <strong style={{ fontSize: "13px" }}>{reply.user?.name || "Traveler"}</strong>
                <span style={{ fontSize: "11px", color: "#888", marginLeft: "6px" }}>{new Date(reply.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
            <p className="review-comment" style={{ fontSize: "14px", margin: "0 0 8px 0" }}>{reply.text}</p>
            <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
              <button 
                onClick={() => setReplyingTo({ reviewId, parentReplyId: reply._id })}
                style={{ background: "none", border: "none", color: "#3b82f6", fontSize: "12px", cursor: "pointer", padding: 0, fontWeight: "600" }}
              >
                Reply
              </button>
              {(user?._id === reply.user?._id || user?.role === 'admin') && (
                <button 
                  onClick={() => handleDeleteReply(reviewId, reply._id)}
                  style={{ background: "none", border: "none", color: "#ef4444", fontSize: "12px", cursor: "pointer", padding: 0, fontWeight: "600" }}
                >
                  Delete
                </button>
              )}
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
                    onClick={() => handleReplySubmit(reviewId)}
                    className="cta primary"
                    style={{ padding: "6px 16px", fontSize: "13px", borderRadius: "6px" }}
                  >
                    Send
                  </button>
                </div>
              </div>
            )}
            {renderReplies(reviewId, replies, reply._id, depth + 1)}
          </div>
        ))}
      </div>
    );
  };

  return (
    <section className="detail-layout">
      {/* ── Left column ── */}
      <div className="detail-main">
        <BackButton />

        {/* Hero image */}
        <div className="detail-hero">
          <img
            src={heroImg}
            alt={detail.country}
            className="detail-hero-img"
            onError={(e) => { e.target.src = localHero; }}
          />
        </div>

        {/* Image gallery thumbnails */}
        {images.length > 1 && (
          <div className="gallery-thumbs">
            {images.map((img, i) => (
              <button
                key={i}
                className={`gallery-thumb ${galleryIdx === i ? "active" : ""}`}
                onClick={() => { setGalleryIdx(i); setHeroImg(img); }}
              >
                <img src={img} alt="" />
              </button>
            ))}
          </div>
        )}

        <h2>{detail.country}</h2>
        <p className="detail-region">{detail.region}</p>

        <div className="detail-block">
          <div className="mini-label">Why it matches</div>
          <div className="detail-tags">
            {(detail.tags || []).map((tag) => (
              <span key={tag} className={`tag ${tag}`}>{capitalize(tag)}</span>
            ))}
          </div>
          <p>{detail.summary}</p>
        </div>

        <div className="detail-block">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "12px" }}>
            <div className="mini-label" style={{ marginBottom: 0 }}>Top attractions</div>
            <span style={{ fontSize: "12px", color: "#666", display: "flex", alignItems: "center", gap: "4px" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
              Click any for quick facts
            </span>
          </div>
          <div className="attractions-grid">
            {(detail.attractions || []).map((a) => (
              <div 
                key={a} 
                className="attraction-item"
                onClick={() => handleAttractionClick(a)}
                style={{ cursor: "pointer", transition: "all 0.2s ease", display: "flex", justifyContent: "space-between", alignItems: "center" }}
                onMouseOver={(e) => { e.currentTarget.style.transform = "scale(1.02)"; e.currentTarget.style.background = "#f0fdf4"; e.currentTarget.style.borderColor = "#86efac"; }}
                onMouseOut={(e) => { e.currentTarget.style.transform = "scale(1)"; e.currentTarget.style.background = "#f9fafb"; e.currentTarget.style.borderColor = "#eee"; }}
                title="Click for quick facts"
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span className="attraction-dot" />{a}
                </div>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
              </div>
            ))}
          </div>
        </div>

        {foodItems.length > 0 && (
          <div className="detail-block">
            <div className="mini-label">Must-Try Local Foods</div>
            <div style={{ display: "flex", gap: "16px", overflowX: "auto", paddingBottom: "12px", msOverflowStyle: "none", scrollbarWidth: "none" }}>
              {foodItems.map((item) => {
                const folderSlug = item.place.toLowerCase().replace(/\s+/g, "_");
                const fileSlug = item.downloaded.toLowerCase().replace(/\s+/g, "_");
                const imgSrc = `/india_food_images/${folderSlug}/${fileSlug}.jpg`;
                return (
                  <a key={item.downloaded} href={`https://www.google.com/search?q=${encodeURIComponent(item.downloaded + " food " + detail.name)}`} target="_blank" rel="noopener noreferrer" style={{ minWidth: "160px", flexShrink: 0, borderRadius: "12px", overflow: "hidden", border: "1px solid #eaeaea", boxShadow: "0 4px 12px rgba(0,0,0,0.05)", backgroundColor: "#fff", textDecoration: "none", display: "block" }}>
                    <div style={{ height: "120px", width: "100%", overflow: "hidden" }}>
                      <img src={imgSrc} alt={item.downloaded} style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform 0.3s" }} onMouseOver={e => e.currentTarget.style.transform = "scale(1.05)"} onMouseOut={e => e.currentTarget.style.transform = "scale(1)"} />
                    </div>
                    <div style={{ padding: "10px", textAlign: "center" }}>
                      <div style={{ fontSize: "14px", fontWeight: "600", color: "#222" }}>
                        {item.downloaded}
                      </div>
                      <div style={{ fontSize: "12px", color: "#777", marginTop: "4px", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                        Google it
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        )}

        <div className="detail-block">
          <div className="mini-label">Best travel window</div>
          <p>{detail.bestSeason}</p>
        </div>

        {/* Traveler Photos section */}
        {destination && (
          <div className="detail-block">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div className="mini-label" style={{ marginBottom: 0 }}>Traveler Photos</div>
              {user && (
                <label className="cta primary" style={{ cursor: "pointer", fontSize: "13px", padding: "8px 16px", borderRadius: "8px" }}>
                  {uploadingPhoto ? "Uploading..." : "📸 Add Photo"}
                  <input type="file" accept="image/*" style={{ display: "none" }} onChange={handlePhotoUpload} disabled={uploadingPhoto} />
                </label>
              )}
            </div>
            
            {(destination.travelerPhotos && destination.travelerPhotos.length > 0) ? (
              <div style={{ display: "flex", gap: "12px", overflowX: "auto", paddingBottom: "12px", msOverflowStyle: "none", scrollbarWidth: "none" }}>
                {destination.travelerPhotos.map((photo, idx) => {
                  const isOwner = user && (user.id === photo.user?._id || user._id === photo.user?._id);
                  return (
                    <div key={photo._id || photo.url} style={{ minWidth: "140px", height: "140px", flexShrink: 0, borderRadius: "12px", overflow: "hidden", position: "relative", boxShadow: "0 4px 12px rgba(0,0,0,0.08)", cursor: "pointer", border: isOwner ? "2px solid #ea580c" : "none" }}>
                      <img src={photo.url} alt="Traveler upload" style={{ width: "100%", height: "100%", objectFit: "cover" }} onClick={() => setLightboxIndex(idx)} />
                      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "linear-gradient(transparent, rgba(0,0,0,0.7))", padding: "20px 8px 8px", color: "#fff", fontSize: "11px", display: "flex", alignItems: "center", gap: "6px", pointerEvents: "none" }}>
                        <div className="review-avatar" style={{ width: "16px", height: "16px", fontSize: "9px", border: isOwner ? "1px solid #ea580c" : "none" }}>
                          {photo.user?.avatar ? <img src={photo.user.avatar} alt={photo.user.name} /> : <div className="review-initials" style={{ width: "100%", height: "100%", fontSize: "9px" }}>{(photo.user?.name || "U")[0]}</div>}
                        </div>
                        <span style={{ textOverflow: "ellipsis", whiteSpace: "nowrap", overflow: "hidden", fontWeight: "600", color: isOwner ? "#f97316" : "#fff" }}>
                          {isOwner ? "You" : (photo.user?.name || "Traveler")}
                        </span>
                      </div>
                      {isOwner && (
                        <div style={{ position: "absolute", top: "8px", left: "8px", background: "#ea580c", color: "#fff", padding: "2px 6px", borderRadius: "4px", fontSize: "10px", fontWeight: "bold", zIndex: 10 }}>
                          YOURS
                        </div>
                      )}
                      {(isOwner || user?.role === "admin") && (
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDeletePhoto(photo._id); }}
                          style={{ position: "absolute", top: "8px", right: "8px", background: "rgba(0,0,0,0.6)", border: "none", color: "#fff", borderRadius: "50%", width: "24px", height: "24px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", zIndex: 10, transition: "background 0.2s" }}
                          onMouseOver={(e) => e.currentTarget.style.background = "rgba(220,38,38,0.9)"}
                          onMouseOut={(e) => e.currentTarget.style.background = "rgba(0,0,0,0.6)"}
                          title="Delete photo"
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p style={{ color: "#666", fontSize: "14px" }}>No photos uploaded yet. Be the first to share your experience!</p>
            )}
          </div>
        )}

        {/* Reviews section */}
        <div className="detail-block reviews-section">
          <div className="mini-label">Traveler reviews</div>

          {destination && (
            <div className="rating-summary">
              <div className="rating-big">
                <span className="rating-number">{avgRating.toFixed(1)}</span>
                <StarRating value={Math.round(avgRating)} readOnly />
                <span className="rating-count">{reviews.length} review{reviews.length !== 1 ? "s" : ""}</span>
              </div>
              <div className="rating-bars">
                {ratingCounts.map(({ star, count }) => (
                  <RatingBar key={star} star={star} count={count} total={reviews.length} />
                ))}
              </div>
            </div>
          )}

          {/* Review cards */}
          {reviewsLoading ? (
            <div className="reviews-loading">Loading reviews…</div>
          ) : reviews.length === 0 ? (
            <p className="reviews-empty">No reviews yet. Be the first!</p>
          ) : (
            <div className="reviews-list">
              {reviews.map((r) => (
                <div key={r._id} className="review-card">
                  <div className="review-header">
                    <div className="review-avatar">
                      {r.user?.avatar
                        ? <img src={r.user.avatar} alt={r.user.name} />
                        : <div className="review-initials">{(r.user?.name || "U")[0]}</div>
                      }
                    </div>
                    <div className="review-meta">
                      <strong>{r.user?.name || "Traveler"}</strong>
                      <span>{r.travelType} · {r.visitedMonth}</span>
                    </div>
                    <StarRating value={r.rating} readOnly size="sm" />
                  </div>
                  {r.title && <h4 className="review-title">{r.title}</h4>}
                  <p className="review-comment">{r.comment}</p>
                  <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
                    <button
                      className="helpful-btn"
                      onClick={() => handleHelpful(r._id)}
                    >
                      👍 Helpful ({r.helpfulVotes?.length || 0})
                    </button>
                    <button
                      onClick={() => setReplyingTo({ reviewId: r._id, parentReplyId: null })}
                      style={{ background: "none", border: "none", color: "#3b82f6", fontSize: "14px", cursor: "pointer", fontWeight: "600" }}
                    >
                      💬 Reply
                    </button>
                    {(user?._id === r.user?._id || user?.role === 'admin') && (
                      <button
                        onClick={() => handleDeleteReview(r._id)}
                        style={{ background: "none", border: "none", color: "#ef4444", fontSize: "14px", cursor: "pointer", fontWeight: "600" }}
                      >
                        🗑️ Delete
                      </button>
                    )}
                  </div>
                  
                  {replyingTo?.reviewId === r._id && replyingTo?.parentReplyId === null && (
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
                          onClick={() => handleReplySubmit(r._id)}
                          className="cta primary"
                          style={{ padding: "6px 16px", fontSize: "13px", borderRadius: "6px" }}
                        >
                          Send
                        </button>
                      </div>
                    </div>
                  )}

                  {renderReplies(r._id, r.replies)}
                </div>
              ))}
            </div>
          )}

          {/* Write review form */}
          {destination && !userReviewed && (
            user ? (
              <form className="review-form premium-review-form" onSubmit={handleReviewSubmit}>
                <div className="premium-review-header">
                  <h4>Write a Review</h4>
                  <p>Share your experience to help other travelers</p>
                </div>
                <div className="form-group rating-group">
                  <label>Overall Rating</label>
                  <StarRating
                    value={reviewForm.rating}
                    onChange={(v) => { setReviewForm((f) => ({ ...f, rating: v })); setReviewErrors((e) => ({ ...e, rating: "" })); }}
                    size="lg"
                  />
                  {reviewErrors.rating && <p className="field-error">{reviewErrors.rating}</p>}
                </div>
                <div className="form-group">
                  <label>Review Title</label>
                  <input
                    type="text"
                    className="premium-input"
                    placeholder="Sum up your experience"
                    value={reviewForm.title}
                    onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label>Detailed Comment</label>
                  <textarea
                    rows={4}
                    className={`premium-input ${reviewErrors.comment ? "field-invalid" : ""}`}
                    placeholder="Tell others about your experience (min 10 chars)"
                    value={reviewForm.comment}
                    onChange={(e) => { setReviewForm((f) => ({ ...f, comment: e.target.value })); setReviewErrors((err) => ({ ...err, comment: "" })); }}
                  />
                  {reviewErrors.comment && <p className="field-error">{reviewErrors.comment}</p>}
                </div>
                <div className="review-form-row">
                  <div className="form-group">
                    <label>Travel Type</label>
                    <select
                      className="premium-input"
                      value={reviewForm.travelType}
                      onChange={(e) => setReviewForm((f) => ({ ...f, travelType: e.target.value }))}
                    >
                      {["Solo","Couple","Family","Friends"].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Month Visited</label>
                    <select
                      className="premium-input"
                      value={reviewForm.visitedMonth}
                      onChange={(e) => setReviewForm((f) => ({ ...f, visitedMonth: e.target.value }))}
                    >
                      <option value="">Select month</option>
                      {MONTHS.map((m) => <option key={m}>{m}</option>)}
                    </select>
                  </div>
                </div>
                <button type="submit" className="premium-submit-btn" disabled={submitting}>
                  {submitting ? "Posting…" : "Post Review"}
                </button>
              </form>
            ) : (
              <div className="review-login-prompt">
                <Link to="/login" className="text-link">Log in to write a review</Link>
              </div>
            )
          )}
          {destination && userReviewed && (
            <p className="review-already">✓ You've already reviewed this destination.</p>
          )}
        </div>
      </div>

      {/* ── Right sidebar ── */}
      <div className="detail-sidebar">
        <MapPlaceholder lat={coords?.lat} lon={coords?.lon} label={detail.country} />

        <div className="info-card">
          <div className="mini-label">Budget range</div>
          <p>{detail.budgetRange}</p>
        </div>
        <div className="info-card">
          <div className="mini-label">Best season</div>
          <p>{detail.bestSeason}</p>
        </div>

        <div className="sidebar-actions">
          <div className="sidebar-share-bookmark">
            <ShareButton title={detail.country} />
            {destination && <BookmarkButton destinationId={destination._id} />}
            <button className="bookmark-btn" onClick={handlePlan}>
              📅 Plan
            </button>
          </div>
          <Link to="/plan" state={{ type: (detail.tags && detail.tags[0]) || 'nature', autoSearch: true }} className="dark-btn full-width">Find similar places</Link>
          <Link to="/destinations" className="light-btn full-width">Browse all destinations</Link>
        </div>

        {/* Booking section */}
        <div className="booking-card">
          <div className="mini-label" style={{ marginBottom: 14 }}>Book Your Trip</div>
          <a
            href="https://www.goindigo.in"
            target="_blank"
            rel="noreferrer"
            className="booking-btn booking-btn-flight"
          >
            ✈ Book Flight — IndiGo
          </a>
          <a
            href="https://www.irctc.co.in"
            target="_blank"
            rel="noreferrer"
            className="booking-btn booking-btn-train"
          >
            🚂 Book Train — IRCTC
          </a>
        </div>
      </div>

      {/* Lightbox UI */}
      {lightboxIndex !== null && destination?.travelerPhotos && (
        <div style={{ position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh", background: "rgba(0,0,0,0.9)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <button 
            onClick={() => setLightboxIndex(null)}
            style={{ position: "absolute", top: "24px", right: "24px", background: "none", border: "none", color: "#fff", fontSize: "36px", cursor: "pointer", zIndex: 10000, width: "48px", height: "48px", display: "flex", alignItems: "center", justifyContent: "center" }}
          >
            ×
          </button>
          
          <button 
            onClick={() => setLightboxIndex((prev) => (prev > 0 ? prev - 1 : destination.travelerPhotos.length - 1))}
            style={{ position: "absolute", left: "24px", background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", fontSize: "24px", width: "48px", height: "48px", borderRadius: "50%", cursor: "pointer", zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center", transition: "background 0.2s" }}
            onMouseOver={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.2)"}
            onMouseOut={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.1)"}
          >
            ❮
          </button>

          <img 
            src={destination.travelerPhotos[lightboxIndex].url} 
            alt="Traveler enlarged" 
            style={{ maxHeight: "85vh", maxWidth: "85vw", objectFit: "contain", borderRadius: "8px", boxShadow: "0 10px 40px rgba(0,0,0,0.5)" }} 
          />
          
          <div style={{ position: "absolute", bottom: "24px", left: 0, width: "100%", display: "flex", justifyContent: "center", zIndex: 10000 }}>
            <div style={{ background: "rgba(0,0,0,0.7)", padding: "12px 24px", borderRadius: "30px", color: "#fff", fontSize: "14px", display: "flex", alignItems: "center", gap: "10px", boxShadow: "0 4px 12px rgba(0,0,0,0.3)" }}>
              <div className="review-avatar" style={{ width: "24px", height: "24px", fontSize: "12px" }}>
                {destination.travelerPhotos[lightboxIndex].user?.avatar ? <img src={destination.travelerPhotos[lightboxIndex].user.avatar} alt={destination.travelerPhotos[lightboxIndex].user.name} /> : <div className="review-initials" style={{ width: "100%", height: "100%", fontSize: "12px" }}>{(destination.travelerPhotos[lightboxIndex].user?.name || "U")[0]}</div>}
              </div>
              <span style={{ fontWeight: "600" }}>{destination.travelerPhotos[lightboxIndex].user?.name || "Traveler"}</span>
              <span style={{ color: "#aaa", marginLeft: "8px", fontSize: "13px" }}>{lightboxIndex + 1} / {destination.travelerPhotos.length}</span>
            </div>
          </div>

          <button 
            onClick={() => setLightboxIndex((prev) => (prev < destination.travelerPhotos.length - 1 ? prev + 1 : 0))}
            style={{ position: "absolute", right: "24px", background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", fontSize: "24px", width: "48px", height: "48px", borderRadius: "50%", cursor: "pointer", zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center", transition: "background 0.2s" }}
            onMouseOver={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.2)"}
            onMouseOut={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.1)"}
          >
            ❯
          </button>
        </div>
      )}

      {/* Wiki Modal */}
      {selectedAttraction && (
        <div style={{ position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh", background: "rgba(0,0,0,0.6)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div style={{ background: "#fff", borderRadius: "16px", width: "100%", maxWidth: "500px", overflow: "hidden", position: "relative", boxShadow: "0 20px 40px rgba(0,0,0,0.2)" }}>
            <button 
              onClick={() => setSelectedAttraction(null)}
              style={{ position: "absolute", top: "12px", right: "12px", background: "rgba(0,0,0,0.5)", border: "none", color: "#fff", width: "32px", height: "32px", borderRadius: "50%", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10 }}
              onMouseOver={(e) => e.currentTarget.style.background = "rgba(0,0,0,0.8)"}
              onMouseOut={(e) => e.currentTarget.style.background = "rgba(0,0,0,0.5)"}
            >
              ×
            </button>
            
            {wikiLoading ? (
              <div style={{ padding: "80px 40px", textAlign: "center", color: "#666" }}>
                <div style={{ width: "40px", height: "40px", border: "3px solid #eee", borderTop: "3px solid #ea580c", borderRadius: "50%", margin: "0 auto 16px", animation: "spin 1s linear infinite" }}></div>
                <div style={{ fontSize: "16px", fontWeight: "600", color: "#333", marginBottom: "4px" }}>Looking up facts</div>
                <div style={{ fontSize: "13px" }}>Searching Wikipedia for "{selectedAttraction}"...</div>
                <style>{"@keyframes spin { 100% { transform: rotate(360deg); } }"}</style>
              </div>
            ) : wikiData?.error ? (
              <div style={{ padding: "60px 40px", textAlign: "center" }}>
                <h3 style={{ margin: "0 0 12px 0", fontSize: "22px" }}>{selectedAttraction}</h3>
                <p style={{ color: "#666", fontSize: "15px", lineHeight: "1.5" }}>{wikiData.error}</p>
                <a href={`https://www.google.com/search?q=${encodeURIComponent(selectedAttraction + " " + detail.country)}`} target="_blank" rel="noreferrer" className="cta primary" style={{ display: "inline-block", marginTop: "24px", padding: "10px 20px", borderRadius: "8px", textDecoration: "none", fontSize: "14px" }}>
                  Search on Google instead
                </a>
              </div>
            ) : (
              <>
                {wikiData?.thumbnail?.source ? (
                  <div style={{ width: "100%", height: "240px", overflow: "hidden", background: "#f0f0f0" }}>
                    <img src={wikiData.thumbnail.source} alt={selectedAttraction} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </div>
                ) : (
                  <div style={{ width: "100%", height: "80px", background: "linear-gradient(to right, #ea580c, #f97316)" }}></div>
                )}
                <div style={{ padding: "30px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="2"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path><line x1="4" y1="22" x2="4" y2="15"></line></svg>
                    <span style={{ fontSize: "12px", textTransform: "uppercase", letterSpacing: "1px", color: "#666", fontWeight: "600" }}>Quick Fact</span>
                  </div>
                  <h3 style={{ margin: "0 0 16px 0", fontSize: "26px", color: "#111" }}>{wikiData?.title || selectedAttraction}</h3>
                  <p style={{ fontSize: "15px", lineHeight: "1.7", color: "#444", margin: "0 0 24px 0" }}>
                    {wikiData?.extract}
                  </p>
                  
                  <div style={{ display: "flex", gap: "12px" }}>
                    {wikiData?.content_urls?.desktop?.page && (
                      <a href={wikiData.content_urls.desktop.page} target="_blank" rel="noreferrer" style={{ flex: 1, display: "inline-flex", justifyContent: "center", alignItems: "center", gap: "6px", background: "#f1f5f9", color: "#334155", padding: "10px", borderRadius: "8px", textDecoration: "none", fontWeight: "600", fontSize: "14px", transition: "background 0.2s" }} onMouseOver={e=>e.currentTarget.style.background="#e2e8f0"} onMouseOut={e=>e.currentTarget.style.background="#f1f5f9"}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>
                        Wikipedia
                      </a>
                    )}
                    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedAttraction + " " + detail.country)}`} target="_blank" rel="noreferrer" style={{ flex: 1, display: "inline-flex", justifyContent: "center", alignItems: "center", gap: "6px", background: "#e0f2fe", color: "#0369a1", padding: "10px", borderRadius: "8px", textDecoration: "none", fontWeight: "600", fontSize: "14px", transition: "background 0.2s" }} onMouseOver={e=>e.currentTarget.style.background="#bae6fd"} onMouseOut={e=>e.currentTarget.style.background="#e0f2fe"}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                      Directions
                    </a>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
