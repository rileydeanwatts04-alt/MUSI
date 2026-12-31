import Link from "next/link";
import TermsText from "@/lib/terms";
export default function Terms() { return <main className="mx-auto max-w-2xl space-y-4 p-6"><TermsText /><Link href="/" className="text-purple underline">Back to Musi</Link></main>; }
