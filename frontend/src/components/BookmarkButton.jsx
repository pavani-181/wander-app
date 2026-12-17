import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useBookmarks } from "../context/BookmarkContext";
import { useToast } from "./Toast";

export default function BookmarkButton({ destinationId, className = "" }) {
  const { user } = useAuth();
  const { isBookmarked, addBookmark, removeBookmark } = useBookmarks();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  const bookmarked = isBookmarked(destinationId);

  async function handleToggle() {
    if (!user) {
      showToast("Log in to bookmark destinations", "info");
      return;
    }
    setLoading(true);
    try {
      if (bookmarked) {
        await removeBookmark(destinationId);
        showToast("Bookmark removed", "info");
      } else {
        await addBookmark(destinationId);
        showToast("Bookmarked! ♥", "success");
      }
    } catch {
      showToast("Something went wrong", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      className={`bookmark-btn ${bookmarked ? "active" : ""} ${className}`}
      onClick={handleToggle}
      disabled={loading}
      aria-label={bookmarked ? "Remove bookmark" : "Bookmark this destination"}
    >
      {bookmarked ? "♥" : "♡"} {bookmarked ? "Saved" : "Save"}
    </button>
  );
}
