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
        viewBox="0 0 66 58"
        className={`${iconDim} tl-logo-spin shrink-0 drop-shadow-sm`}
        role="img"
        aria-label="TutorLink"
      >
        <defs>
          <linearGradient id="tl-logo-grad" gradientUnits="userSpaceOnUse" x1="33" y1="2" x2="33" y2="56">
            <stop offset="0" stopColor="#12a38c" />
            <stop offset="0.5" stopColor="#0c6d7c" />
            <stop offset="1" stopColor="#16336e" />
          </linearGradient>
        </defs>
        {/* T */}
        <path
          fill="url(#tl-logo-grad)"
          d="M8.65 2H45.6V10.3Q45.6 15.3 40.5 15.3H28V55H22.1Q16.6 55 16.6 49.5V15.3H8.65A6.65 6.65 0 0 1 8.65 2Z"
        />
        {/* Book: left page leaf */}
        <path
          fill="url(#tl-logo-grad)"
          d="M29.2 19.8C31.2 20.9 33.2 22.7 33.2 25.2V49.2C29.8 47 28.4 43 28.4 37.4V23.4C28.4 21.8 28.8 20.5 29.2 19.8Z"
        />
        {/* Book: main page */}
        <path
          fill="url(#tl-logo-grad)"
          d="M34.2 24.5C38 17 46 13 54 12.8Q58.9 12.8 58.9 17V41.2Q58.9 43 57 42.6C50 41.2 42 44.5 34.2 49Z"
        />
        {/* Book: outer page */}
        <path
          fill="url(#tl-logo-grad)"
          d="M61.4 18.9Q63.5 19.2 63.5 21.5V48.6Q63.5 50.6 61.5 50.1Q60.2 49.7 60.2 48.4V21.2Q60.2 19.2 61.4 18.9Z"
        />
        {/* Book: bottom curve joined to the T stem */}
        <path
          fill="url(#tl-logo-grad)"
          d="M26 55H32C40 53.8 47 48.9 54 47.7C57.5 47.1 60.8 47.6 62.8 48.7Q63.7 49.2 63.6 50.1Q63.5 51 62.3 50.8C57 49.6 51 50.4 46 52.6C42 54.4 38 55.6 34 55.7H26Z"
        />
      </svg>
      <span className={`font-extrabold tracking-tight ${textSize} ${dark ? "text-white" : "text-slate-900"}`}>
        Tutor<span className="text-teal-600">Link</span>
      </span>
    </span>
  );
}
