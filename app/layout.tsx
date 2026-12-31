import "@fontsource-variable/figtree";
import "@fontsource-variable/outfit";
import "./globals.css";
import Session from "@/components/Session";
import Intro from "@/components/Intro";
import Gate from "@/components/Gate";
import HomeScreen from "@/components/HomeScreen";
export const metadata = { title: "Musi", description: "The app for people who make music", manifest: "/manifest.webmanifest", icons: { apple: "/icons/apple.png" }, appleWebApp: { capable: true, title: "Musi", statusBarStyle: "black-translucent" as const }, other: { "mobile-web-app-capable": "yes" } };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" as const, themeColor: "#0b0911" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className="dark"><body>{children}<Session /><Gate /><HomeScreen /><Intro /></body></html>;
}
