import { invoke } from '@tauri-apps/api/core';
import { Effect, getCurrentWindow } from '@tauri-apps/api/window';
import type { Settings } from '../contexts/SettingsContext';

/** Applies the settings to the page (see the data attributes in App.css) and the window. */
export function applyAppearance({ theme, glass, rounded }: Settings) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.toggleAttribute('data-glass', glass);
  root.toggleAttribute('data-square', !rounded);

  const appWindow = getCurrentWindow();
  void Promise.all([
    // The system tints the glass by the window's theme.
    appWindow.setTheme(theme),
    // Each system uses the effect it knows: Acrylic on Windows, HudWindow on macOS.
    glass
      ? appWindow.setEffects({ effects: [Effect.Acrylic, Effect.HudWindow] })
      : appWindow.clearEffects(),
    invoke('set_window_corners', { rounded }),
  ]).catch(error => console.error('Error applying window appearance:', error));
}
