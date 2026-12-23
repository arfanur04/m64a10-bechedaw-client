import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { AssistantWidget } from "@/components/layout/assistant-widget";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-marigold focus:px-4 focus:py-2 focus:font-semibold focus:text-ink">
        Skip to content
      </a>
      <Navbar />
      <div id="main-content" tabIndex={-1} className="flex-1 outline-none">{children}</div>
      <Footer />
      <AssistantWidget />
    </div>
  );
}
