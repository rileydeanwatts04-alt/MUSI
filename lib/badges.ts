export const BADGES = ["verified", "partner", "admin", "staff", "moderator", "artist", "artist-of-the-month", "rising-star", "competition-winner", "community-legend", "vip", "super-fan", "loyal-fan", "top-listener", "supporter", "gifted-sub", "beta-tester"];
export const label = (id: string) => id.split("-").join(" ").replace(/\b\w/g, (c) => c.toUpperCase()).replace("Vip", "VIP").replace(" Of The ", " of the ");
export const PROFILE_TAGS = ["Fan", "Musician", "Producer", "Singer", "Rapper", "Songwriter", "DJ", "Listener"];
