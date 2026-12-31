import { create } from "zustand";
export const useTour = create<{ topic: string | null }>(() => ({ topic: null }));
export const open = (topic: string) => useTour.setState({ topic });
export type Step = { face: string; text: string; href?: string };
// Only describe features that exist. Update this when a page changes.
export const GUIDES: Record<string, { title: string; steps: Step[] }> = {
  welcome: { title: "Welcome tour", steps: [
    { face: "wave", text: "Heyyy! I’m Musi. I’m a very round music note, and I’m going to show you around!" },
    { face: "yay", text: "This is the place to make music and share it. Let’s take a quick look!" },
    { face: "wink", text: "On your profile you can add a photo, a bio, your pronouns and where you’re from.", href: "/profile" },
    { face: "sing", text: "Want to make a song? The Studio page takes you to Tunio, our free studio partner. Then bring it back here!", href: "/studio" },
    { face: "aww", text: "Community is where everyone posts. Share photos, songs you made, or an idea for others to build on.", href: "/community" },
    { face: "cheer", text: "That’s the tour! Go on, make some noise. Welcome to Musi!" }] },
  post: { title: "Create your first post", steps: [
    { face: "wink", text: "Open Community and write in the box at the top.", href: "/community" },
    { face: "yay", text: "Record a clip, add a song or a photo, then press Post. Yay!" }] },
  profile: { title: "Customise your profile", steps: [
    { face: "wink", text: "Open Profile and press Edit profile.", href: "/profile" },
    { face: "aww", text: "Change your details, then press Save profile. Settings has colours and backgrounds.", href: "/settings" }] },
  report: { title: "Report a post", steps: [
    { face: "wow", text: "Press the three dots on a post, then pick a reason. Stay safe!", href: "/community" }] },
};
