import "@fontsource-variable/figtree";
import "@fontsource-variable/outfit";
import "./globals.css";
import Session from "@/components/Session";
import Intro from "@/components/Intro";
import Gate from "@/components/Gate";
export const metadata = { title: "Musi" };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" as const, themeColor: "#0b0911" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className="dark"><body>{children}<Session /><Gate /><Intro /></body></html>;
}
