import React, { useRef } from 'react';
import { useGlass } from '../hooks/useGlass';

/** A floating group of controls. A plain box unless the glass setting is on. */
export const Glass: React.FC<{ className: string; children: React.ReactNode }> = ({
  className,
  children,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  useGlass(ref);
  return (
    <div ref={ref} className={`glass ${className}`}>
      {children}
    </div>
  );
};
