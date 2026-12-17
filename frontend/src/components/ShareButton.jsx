import { useToast } from "./Toast";

export default function ShareButton({ title, url, className = "" }) {
  const { showToast } = useToast();

  async function handleShare() {
    const shareUrl = url || window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: title || document.title, url: shareUrl });
      } catch {
        // user cancelled — no-op
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast("Link copied to clipboard! 🔗", "success");
      } catch {
        showToast("Could not copy link", "error");
      }
    }
  }

  return (
    <button className={`share-btn ${className}`} onClick={handleShare} aria-label="Share">
      ⬆ Share
    </button>
  );
}
