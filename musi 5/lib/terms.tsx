export default function TermsText() {
  return (
    <div className="space-y-2 text-slate-300">
      <h1 className="text-2xl font-bold text-white">MUSI Terms of Service</h1>
      <p>Last updated: 27 December 2026</p>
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
      <p>You can report content that breaks these rules. MUSI admins may remove content, suspend accounts or ban them.</p>
    </div>
  );
}
