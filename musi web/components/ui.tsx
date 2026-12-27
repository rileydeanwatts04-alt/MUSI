export const Page = ({ title, children }: { title: string; children: React.ReactNode }) => <main className="mx-auto max-w-5xl space-y-6 p-6"><h1 className="text-3xl font-bold">{title}</h1>{children}</main>;
export const Card = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="space-y-2 rounded-xl border border-line bg-panel p-4"><h2 className="font-semibold text-teal">{title}</h2>{children}</section>;
export const button = "rounded-lg bg-purple px-3 py-1.5 font-semibold text-white";
export const field = "rounded-lg bg-line px-3 py-2";
