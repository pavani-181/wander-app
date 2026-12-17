import { useNavigate } from "react-router-dom";

export default function BackButton({ label = "← Back", className = "detail-back-btn" }) {
  const navigate = useNavigate();
  return (
    <button className={className} onClick={() => navigate(-1)}>
      {label}
    </button>
  );
}
