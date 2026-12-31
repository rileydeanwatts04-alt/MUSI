export const GENRES = ["Trap", "R&B", "Indie", "Hyperpop", "Lo-fi", "House", "Drill", "Singer-Songwriter", "Experimental", "Synthwave", "Afrobeats", "Drum & Bass", "Rock", "Pop", "Jazz", "Metal", "Folk", "Classical"];
export const KEYS = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
export const AUDIO: Record<string, [string, string]> = { mp3: ["mp3", "audio/mpeg"], m4a: ["m4a", "audio/mp4"], wav: ["wav", "audio/wav"], ogg: ["ogg", "audio/ogg"] };
export const audioType = (name: string) => AUDIO[name.split(".").pop()?.toLowerCase() ?? ""];
