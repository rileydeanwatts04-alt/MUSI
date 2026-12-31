"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-md p-8 text-center"><img src="/mascot/think.svg" alt="" className="mx-auto h-32" />
      <h1 className="text-2xl font-bold">Something went wrong</h1><p className="my-3">Try again. If it keeps happening, email musisupport@gmail.com.</p>
      <button onClick={reset} className="chip mx-auto !bg-purple">Try again</button></main>
  );
}
