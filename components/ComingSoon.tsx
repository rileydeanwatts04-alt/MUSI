export default function ComingSoon({ title, text }: { title: string; text: string }) {
  return (
    <main className="mx-auto max-w-xl p-6 text-center"><div className="glass space-y-3 p-8">
      <img src="/mascot/sleep.png" alt="" className="mascot mx-auto h-40" /><h1 className="text-3xl font-bold">{title}</h1>
      <p className="text-2xl text-purple">Coming soon ✨</p><p>{text}</p><p>Stay tuned for updates!</p>
      <a href="https://www.tiktok.com/@musiformusicians" target="_blank" rel="noopener noreferrer" className="chip mx-auto w-fit !bg-purple">Follow @musiformusicians on TikTok</a>
    </div></main>
  );
}
