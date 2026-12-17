import { useState } from "react";

export default function StarRating({ value = 0, onChange, readOnly = false, size = "md" }) {
  const [hover, setHover] = useState(0);

  return (
    <div className={`star-rating star-rating-${size}`} aria-label={`Rating: ${value} of 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={`star ${(hover || value) >= star ? "filled" : ""}`}
          onClick={() => !readOnly && onChange?.(star)}
          onMouseEnter={() => !readOnly && setHover(star)}
          onMouseLeave={() => !readOnly && setHover(0)}
          disabled={readOnly}
          aria-label={`${star} star${star > 1 ? "s" : ""}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}
