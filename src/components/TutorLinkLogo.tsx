export function TutorLinkLogo({
  size = "md",
  dark = false,
}: {
  size?: "sm" | "md" | "lg";
  dark?: boolean;
}) {
  const iconDim = size === "sm" ? "h-8 w-8" : size === "lg" ? "h-11 w-11" : "h-9 w-9";
  const textSize = size === "sm" ? "text-lg" : size === "lg" ? "text-2xl" : "text-xl";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 48 48"
        className={`${iconDim} tl-logo-spin shrink-0 drop-shadow-sm`}
        role="img"
        aria-label="TutorLink"
      >
        <circle cx="24" cy="24" r="22" fill="#0f766e" />
        <circle
          cx="24"
          cy="24"
          r="18.5"
          fill="none"
          stroke="rgba(255,255,255,0.3)"
          strokeWidth="1.5"
          strokeDasharray="3.5 5"
          strokeLinecap="round"
        />
        {/* T */}
        <path d="M14 14H31M22.5 14V29" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" />
        {/* L linked to T */}
        <path
          d="M17.5 20V34H32"
          stroke="#fcd34d"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`font-extrabold tracking-tight ${textSize} ${dark ? "text-white" : "text-slate-900"}`}>
        Tutor<span className="text-teal-600">Link</span>
      </span>
    </span>
  );
}
