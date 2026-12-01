import React from 'react';

interface YogaFindLogoProps {
  className?: string;
  strokeColor?: string;
  strokeWidth?: number;
}

export function YogaFindLogo({
  className = 'h-9 w-9',
  strokeColor = '#A8762E',
  strokeWidth = 3.2,
}: YogaFindLogoProps) {
  return (
    <svg
      viewBox="0 0 120 90"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="YogaFind Lotus Logo"
    >
      <g
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Center Inner Petal */}
        <path d="M60 68 C47 54 47 38 60 27 C73 38 73 54 60 68 Z" />

        {/* Center Outer Crown Petal */}
        <path d="M51 44 C51 31 55 21 60 15 C65 21 69 31 69 44" />

        {/* Inner Left & Right Petals */}
        <path d="M60 68 C41 61 32 45 38 28 C46 31 51 37 53 45" />
        <path d="M60 68 C79 61 88 45 82 28 C74 31 69 37 67 45" />

        {/* Middle Left & Right Petals */}
        <path d="M47 61 C29 58 20 45 22 30 C32 31 39 36 42 43" />
        <path d="M73 61 C91 58 100 45 98 30 C88 31 81 36 78 43" />

        {/* Upper-Outer Left & Right Petals */}
        <path d="M35 56 C21 55 13 47 12 36 C21 36 28 39 33 45" />
        <path d="M85 56 C99 55 107 47 108 36 C99 36 92 39 87 45" />

        {/* Base Sweeping Left & Right Petals */}
        <path d="M60 68 C44 76 26 73 16 61 C25 57 34 57 42 60" />
        <path d="M60 68 C76 76 94 73 104 61 C95 57 86 57 78 60" />
      </g>
    </svg>
  );
}