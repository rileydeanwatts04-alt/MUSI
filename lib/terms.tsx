export default function TermsText() {
  return (
    <div className="space-y-2 text-slate-300">
      <h1 className="text-2xl font-bold text-white">MUSI Terms of Service</h1>
      <p>Last updated: 31 December 2026</p>
      <p>Welcome to MUSI! These Terms of Service explain the rules and conditions for using the MUSI platform, website, music studio and community services. By creating an account or using MUSI, you agree to these terms.</p>
      <h2 className="font-semibold text-white">1. About MUSI</h2>
      <p>MUSI is an online music creation and community platform designed to help people:</p>
      <ul className="list-disc pl-5">{["Create and produce music.", "Record vocals and instruments.", "Upload and share original music.", "Collaborate with other musicians.", "Discover new artists.", "Share and download music presets and sound packs.", "Connect with the wider music community."].map((x) => <li key={x}>{x}</li>)}</ul>
      <p>MUSI may introduce additional features and services over time.</p>
      <h2 className="font-semibold text-white">2. Creating an Account</h2>
      <p>To use certain MUSI features, you must create an account. When registering, you agree to:</p>
      <ul className="list-disc pl-5"><li>Provide accurate registration information.</li><li>Keep your login credentials secure.</li><li>Not impersonate another person.</li><li>Not create accounts for fraudulent purposes.</li></ul>
      <h2 className="font-semibold text-white">3. Community rules (draft)</h2>
      <p>Do not harass, threaten or bully others, post hateful or sexual content, send spam, or upload music and images you do not have the right to share.</p>
      <h2 className="font-semibold text-white">4. Reports and enforcement (draft)</h2>
      <p>You can report content that breaks these rules. MUSI admins may remove content, suspend accounts or ban them. They may also enter a group, including a private one, to deal with a problem. When they do, members can see that they are there and why.</p>
      <h2 className="font-semibold text-white">Karaoke in musi SING</h2>
      <p>SING plays karaoke videos, and the radio plays well-known songs, in YouTube’s own player. By using them you agree to the <a className="underline" href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">YouTube Terms of Service</a>, and Google’s <a className="underline" href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a> applies to the player. Musi saves only your voice, never the music. If you let someone sing with you, your voice can be played with theirs until you delete it.</p>
      <h2 className="font-semibold text-white">Jobs</h2>
      <p>People who post jobs are responsible for them, including following employment law, saying what a job pays and not charging anyone to apply. Admins check jobs before they go up, but Musi can’t vouch for every employer. Your application and your profile are shown to whoever posted the job, or to the Musi admins for a job with Musi, and applications are deleted six months after the job closes.</p>
      <h2 className="font-semibold text-white">Merch</h2>
      <p>Musi merch is printed when you order it and posted to UK addresses. You can cancel up to 14 days after it arrives. Send it back unworn within 14 days of telling us, and we’ll refund what you paid, including standard delivery. You pay to post it back unless it’s faulty or wrong. Your legal rights if something’s faulty aren’t affected. Email musisupport@gmail.com with your order number.</p>
      <h2 className="font-semibold text-white">Donations</h2>
      <p>Donations are optional, one-off payments to Musi that go towards running it. Musi isn’t a registered charity. A donation doesn’t buy a membership or any say in who wins a contest. You must be 18 or over, or have permission from the person whose card it is. If you gave by mistake, email musisupport@gmail.com within 14 days and we’ll send it back.</p>
      <h2 className="font-semibold text-white">5. musi+ memberships</h2>
      <ul className="list-disc pl-5"><li>musi+ is optional. You pay Musi monthly through Stripe, and it renews every month until you cancel.</li><li>You can cancel on the musi+ page at any time. You keep your membership until the end of the month you’ve paid for.</li><li>If you change your mind within 14 days of joining, email musisupport@gmail.com. This doesn’t affect your rights under UK consumer law.</li><li>You must be 18 or over, or have permission from the person whose card it is.</li><li>If a payment fails, you have 7 days to fix it before the extras switch off. Your posts and music stay.</li><li>If we put prices up, people already paying keep their price unless we tell them first and give them time to cancel.</li><li>Artist Spotlight is chosen by the Musi team. Membership doesn’t guarantee a place.</li></ul>
    </div>
  );
}
