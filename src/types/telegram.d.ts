interface TelegramWebApp {
  ready(): void;
  expand(): void;
  requestFullscreen?(): void;
  close(): void;
  initData?: string;
  version?: string;
  isVersionAtLeast?(version: string): boolean;
  shareMessage?(preparedMessageId: string): void;
  switchInlineQuery?(query: string, chooseChatTypes?: string[]): void;
  onEvent?(eventType: string, eventHandler: (event?: any) => void): void;
  offEvent?(eventType: string, eventHandler: (event?: any) => void): void;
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
