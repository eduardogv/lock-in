import React, { useId } from "react";

export const LockInLogo: React.FC<{ className?: string }> = ({ className = "h-6 w-auto" }) => {
  const maskId = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg
      viewBox="70 126 372 260"
      className={`${className} shrink-0`}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <mask id={`weave-${maskId}`} maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">
          <rect width="512" height="512" fill="#fff" />
          <path d="M100 256A100 100 0 0 1 300 256" fill="none" stroke="#000" strokeWidth="84" />
        </mask>
      </defs>
      <circle cx="200" cy="256" r="100" stroke="#8b87ff" strokeWidth="52" />
      <circle
        cx="312"
        cy="256"
        r="100"
        stroke="#f3f3f5"
        strokeWidth="52"
        mask={`url(#weave-${maskId})`}
      />
    </svg>
  );
};
