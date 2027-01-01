import "@fontsource-variable/figtree";
import "@fontsource-variable/outfit";
import "@fontsource/opendyslexic/400.css";
import "@fontsource/opendyslexic/700.css";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "@fontsource-variable/lexend";
import "./globals.css";
import Access from "@/components/Access";
import Session from "@/components/Session";
import Sfx from "@/components/Sfx";
import Allow from "@/components/Allow";
import Intro from "@/components/Intro";
import Gate from "@/components/Gate";
import HomeScreen from "@/components/HomeScreen";
export const metadata = { title: "Musi", description: "The app for people who make music", manifest: "/manifest.webmanifest", icons: { apple: "/icons/apple.png" }, appleWebApp: { capable: true, title: "Musi", statusBarStyle: "black-translucent" as const }, other: { "mobile-web-app-capable": "yes" } };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" as const, themeColor: "#0b0911" };
// Puts someone's reading settings on before anything is drawn, so the page never flashes the wrong way first.
const EARLY = `try{var a=JSON.parse(localStorage.getItem("musi-access")||"{}"),d=document.documentElement;["font","tint"].forEach(function(k){if(k==="font"&&a[k])d.dataset[k]=a[k]});if(a.space)d.dataset.space=a.space;["bold","contrast","still","calm","links","big"].forEach(function(k){if(a[k])d.dataset[k]=""});if(a.size&&a.size!==100){var w=innerWidth,z=w<640?Math.min(a.size,140):w<1100?Math.min(a.size,160):a.size;d.dataset.large="";d.style.fontSize=z+"%";d.style.setProperty("--ts",z/100)}}catch(e){}`;
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className="dark" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: EARLY }} /></head><body><a href="#content" className="skip">Skip to the page</a>{children}<Session /><Sfx /><Allow /><Gate /><HomeScreen /><Intro /><Access /></body></html>;
}
