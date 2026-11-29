interface TelegramWebApp {
  ready(): void;
  expand(): void;
  requestFullscreen?(): void;
  close(): void;
  themeParams?: Record<string, string>;
  colorScheme?: "light" | "dark";
  isExpanded?: boolean;
  viewportHeight?: number;
  viewportStableHeight?: number;
  safeAreaInset?: { top: number; bottom: number; left: number; right: number };
  contentSafeAreaInset?: { top: number; bottom: number; left: number; right: number };
  MainButton?: { hide(): void; show(): void; setText(text: string): void; onClick(fn: () => void): void; offClick(fn: () => void): void };
}
interface Window { Telegram?: { WebApp: TelegramWebApp } }
