import "./globals.css";
import Gate from "@/components/Gate";
export const metadata = { title: "Musi" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className="dark"><body>{children}<Gate /></body></html>;
}
