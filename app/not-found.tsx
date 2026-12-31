import Link from "next/link";
export default function NotFound() {
  return (
    <main className="mx-auto max-w-md p-8 text-center"><img src="/mascot/wow.svg" alt="" className="mx-auto h-32" />
      <h1 className="text-2xl font-bold">We can’t find that page</h1><Link href="/home" className="chip mx-auto mt-4 w-fit !bg-purple">Back to Musi</Link></main>
  );
}
