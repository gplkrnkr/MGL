export {}

declare global {
  interface Window {
    /** From public/analytics.js; absent when analytics is off (other hosts, no ID). */
    mglAnalytics?: { pageView(path: string, title: string): void }
    /** public/chat-widget.js: shows the WhatsApp chat button on public pages only. */
    mglChat?: { route(path: string): void }
  }
}
