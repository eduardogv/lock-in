import React from "react";

export const LockInLogo: React.FC<{ className?: string }> = ({ className = "h-6 w-auto" }) => {
  return (
    <svg
      viewBox="96 96 320 320"
      className={`${className} shrink-0`}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M124 202V150C124 135.6 135.6 124 150 124H202"
        stroke="var(--logo-ring-secondary)"
        strokeWidth="44"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M310 124H362C376.4 124 388 135.6 388 150V202"
        stroke="var(--logo-ring-secondary)"
        strokeWidth="44"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M388 310V362C388 376.4 376.4 388 362 388H310"
        stroke="var(--logo-ring-secondary)"
        strokeWidth="44"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M202 388H150C135.6 388 124 376.4 124 362V310"
        stroke="var(--logo-ring-secondary)"
        strokeWidth="44"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="256" cy="256" r="56" fill="rgb(var(--color-primary))" />
    </svg>
  );
};
