import { create } from "zustand";
import { persist } from "zustand/middleware";
export type Post = { id?: string; text: string; image?: string; likes: number };
export type Prefs = { accent: string; bg?: string; autoplay?: boolean };
// Projects come from Musi's old studio. They are kept on this computer so nothing is lost, and can be backed up in Settings.
export type Project = { id: string; name: string; tracks: { id: string; name: string; kind: string; regions: { buf?: string }[] }[] };
type State = {
  prefs: Prefs; projects: Project[]; posts: Post[]; reports: { id: string; postId: string; who: string; text: string; reason: string; done?: boolean }[]; hidden: string[]; announcement: string; badges: Record<string, string[]>; stories: { image: string; at: number }[]; saved: string[]; follows: string[];
  me: { name: string; bio: string; pronouns?: string; avatar?: string; location?: string; tags?: string[] }; uploads: { id: string; name: string }[]; liked: string[]; comments: Record<string, string[]>; set: (s: Partial<State>) => void;
};
export const useStudio = create<State>()(persist((set) => ({
  prefs: { accent: "168 85 247" }, projects: [], posts: [], reports: [], hidden: [], announcement: "", badges: {}, stories: [], saved: [], follows: [], me: { name: "You", bio: "Tell people about your music." }, uploads: [], liked: [], comments: {}, set: (s) => set(s),
}), { name: "musi-v2" }));
