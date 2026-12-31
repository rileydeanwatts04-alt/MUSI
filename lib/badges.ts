import { country } from "./vision";
export const BADGES = ["verified", "partner", "admin", "staff", "moderator", "artist", "artist-of-the-month", "rising-star", "competition-winner", "community-legend", "vip", "super-fan", "loyal-fan", "top-listener", "supporter", "gifted-sub", "beta-tester"];
export const label = (id: string) => id.startsWith("country-") ? country(id.slice(8)) : id.split("-").join(" ").replace(/\b\w/g, (c) => c.toUpperCase()).replace("Vip", "VIP").replace(" Of The ", " of the ").replace("Musivision Champion", "musiVISION World Champion").replace("Musivision Council", "musiVISION Council").replace("Musivision Contestant", "musiVISION contestant");
export const PROFILE_TAGS = ["Fan", "Musician", "Producer", "Singer", "Rapper", "Songwriter", "DJ", "Listener"];
