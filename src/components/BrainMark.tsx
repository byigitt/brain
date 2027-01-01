import React from 'react';

/** The app icon's mark without its tile. Same shapes as src-tauri/icons/icon.svg. */
export const BrainMark: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="190 190 644 644" aria-hidden="true">
    <g fill="currentColor">
      <rect x="306" y="233" width="176" height="66" rx="33" />
      <rect x="220" y="356" width="262" height="66" rx="33" />
      <rect x="190" y="479" width="292" height="66" rx="33" />
      <rect x="220" y="602" width="262" height="66" rx="33" />
      <rect x="318" y="725" width="164" height="66" rx="33" />
    </g>
    <g fill="none" stroke="var(--accent)" strokeLinecap="round" strokeLinejoin="round">
      <path
        strokeWidth="62"
        d="M542 300C542 236 618 208 662 250C728 236 782 290 768 352C826 388 838 468 794 520C828 582 800 664 736 684C722 758 636 796 580 758C554 740 542 716 542 684Z"
      />
      <path
        strokeWidth="54"
        d="M768 352C744 384 704 388 672 364M794 520C752 546 700 530 684 482M736 684C696 684 664 654 668 610M542 444C586 440 614 464 612 504"
      />
    </g>
  </svg>
);
