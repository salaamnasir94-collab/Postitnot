import type { PlatformId } from "@/types";

interface Props {
  id: PlatformId;
  className?: string;
}

/** Simple, recognizable stylized glyphs for each platform (no external assets). */
export function PlatformLogo({ id, className = "w-6 h-6" }: Props) {
  switch (id) {
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="5"
            stroke="#fff"
            strokeWidth="2"
          />
          <circle cx="12" cy="12" r="4" stroke="#fff" strokeWidth="2" />
          <circle cx="17.5" cy="6.5" r="1.3" fill="#fff" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="#fff">
          <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12Z" />
        </svg>
      );
    case "tiktok":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="#fff">
          <path d="M16.5 3c.3 2.1 1.6 3.6 3.7 3.9v2.5c-1.2.1-2.4-.2-3.5-.8v5.9a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v2.7a2.9 2.9 0 1 0 2 2.8V3h2.5Z" />
        </svg>
      );
    case "x":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="#fff">
          <path d="M17.5 3h3l-7 8 8.2 10h-6.4l-5-6.1L7.5 21H4.5l7.4-8.5L4 3h6.5l4.5 5.7L17.5 3Zm-1.1 16h1.7L7.7 4.8H5.9L16.4 19Z" />
        </svg>
      );
    case "snapchat":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="#000">
          <path d="M12 2.5c2.7 0 4.6 2.1 4.7 4.7.1 1 0 2-.1 2.7.4.2 1 .2 1.5 0 .6-.2 1.2.5.9 1.1-.3.5-1.3.7-1.9 1.1-.2.6.9 2.4 3 3 .4.1.4.7 0 .9-.6.3-1.6.3-2.2.7-.1.4-.1.9-.5 1-.6.1-1.3-.4-2.4-.2-1 .2-1.8 1.3-3 1.3s-2-1.1-3-1.3c-1.1-.2-1.8.3-2.4.2-.4-.1-.4-.6-.5-1-.6-.4-1.6-.4-2.2-.7-.4-.2-.4-.8 0-.9 2.1-.6 3.2-2.4 3-3-.6-.4-1.6-.6-1.9-1.1-.3-.6.3-1.3.9-1.1.5.2 1.1.2 1.5 0-.1-.7-.2-1.7-.1-2.7.1-2.6 2-4.7 4.7-4.7Z" />
        </svg>
      );
  }
}
