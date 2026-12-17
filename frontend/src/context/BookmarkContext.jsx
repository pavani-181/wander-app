import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "./AuthContext";

export const BookmarkContext = createContext(null);

export function BookmarkProvider({ children }) {
  const { user } = useAuth();
  const [bookmarks, setBookmarks] = useState([]); // array of destination._id strings

  useEffect(() => {
    if (!user) {
      setBookmarks([]);
      return;
    }
    (async () => {
      try {
        const { data } = await api.get("/users/bookmarks");
        setBookmarks((data.bookmarks || []).map((b) => b._id ?? b));
      } catch {
        setBookmarks([]);
      }
    })();
  }, [user]);

  const addBookmark = useCallback(async (destId) => {
    await api.post(`/users/bookmarks/${destId}`);
    setBookmarks((prev) => (prev.includes(destId) ? prev : [...prev, destId]));
  }, []);

  const removeBookmark = useCallback(async (destId) => {
    await api.delete(`/users/bookmarks/${destId}`);
    setBookmarks((prev) => prev.filter((id) => id !== destId));
  }, []);

  const isBookmarked = useCallback(
    (destId) => bookmarks.includes(destId),
    [bookmarks]
  );

  return (
    <BookmarkContext.Provider value={{ bookmarks, addBookmark, removeBookmark, isBookmarked }}>
      {children}
    </BookmarkContext.Provider>
  );
}

export function useBookmarks() {
  const ctx = useContext(BookmarkContext);
  if (!ctx) throw new Error("useBookmarks must be used within BookmarkProvider");
  return ctx;
}
