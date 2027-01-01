import { useLayoutEffect, type RefObject } from 'react';
import { useSettings } from '../contexts/SettingsContext';
import { refract } from '../lib/refraction';

/** Turns an element with the `glass` class into refracting glass while that setting is on. */
export function useGlass(ref: RefObject<HTMLElement | null>) {
  const { glass, rounded } = useSettings().settings;

  useLayoutEffect(() => {
    if (glass && ref.current) return refract(ref.current);
    // `rounded` changes the shape of the glass edge.
  }, [glass, rounded, ref]);
}
