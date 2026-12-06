import React from 'react';

const AMU_LOGO_IMAGE = '/assets/aistudio/images__3___1__6f2b55de.jpeg';

interface AmuUniversityLogoProps {
  className?: string;
}

export const AmuUniversityLogo: React.FC<AmuUniversityLogoProps> = ({
  className = 'h-24 w-24',
}) => {
  return (
    <img
      src={AMU_LOGO_IMAGE}
      alt="Arba Minch University Logo"
      className={`rounded-2xl bg-white object-contain p-0.5 shadow-sm ring-1 ring-slate-200/80 dark:ring-slate-700/80 ${className}`}
    />
  );
};
