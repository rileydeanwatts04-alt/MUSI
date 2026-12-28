import { create } from "zustand";
export const useTour = create<{ topic: string | null }>(() => ({ topic: null }));
export const open = (topic: string) => useTour.setState({ topic });
export type Step = { face: string; text: string; href?: string };
// Only describe features that exist. Update this when a page changes.
export const GUIDES: Record<string, { title: string; steps: Step[] }> = {
  welcome: { title: "Welcome tour", steps: [
    { face: "wave", text: "Heyyy! Welcome to Musi! I’m your little musical buddy, and I’m going to show you around." },
    { face: "yay", text: "Musi is a place to make music and share it. Let’s take a quick look!" },
    { face: "wink", text: "On your profile you can add a photo, a bio, your pronouns and where you’re from.", href: "/profile/me" },
    { face: "sing", text: "The Studio is coming soon. Follow @musiformusicians on TikTok for news!", href: "/studio" },
    { face: "aww", text: "Community is for posts and stories. Right now your posts stay on your own device.", href: "/community" },
    { face: "cheer", text: "That’s the tour! Go on, make some noise. Welcome to Musi!" }] },
  post: { title: "Create your first post", steps: [
    { face: "wink", text: "Open Community and press New post.", href: "/community" },
    { face: "yay", text: "Add a photo, write a caption, then press Share. Yay!" }] },
  profile: { title: "Customise your profile", steps: [
    { face: "wink", text: "Open Profile and press Edit Profile.", href: "/profile/me" },
    { face: "aww", text: "Change your photo, bio and pronouns. Settings has colours and backgrounds.", href: "/settings" }] },
  report: { title: "Report a post", steps: [
    { face: "wow", text: "Press the three dots on a post, then pick a reason. Stay safe!", href: "/community" }] },
};
