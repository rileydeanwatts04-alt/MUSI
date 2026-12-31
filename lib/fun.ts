import { HITS, type Hit } from "./hits";
// What's inside the Discover rooms. Everything here is true and checked; nothing pretends to be a member.
export const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
export const ofDay = <T,>(l: readonly T[], shift = 0) => l[(today() + shift) % l.length];
export const shuffle = <T,>(l: readonly T[]) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const hit = (v: string) => HITS.find((h) => h.video === v)!;
export const by = (...names: string[]) => HITS.filter((h) => names.some((n) => h.artist.includes(n)));
export const pic = (h: Hit) => `https://i.ytimg.com/vi/${h.video}/mqdefault.jpg`;
export const keep = { get: <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(`musi-${k}`) ?? "") as T; } catch { return d; } }, set: (k: string, v: unknown) => { try { localStorage.setItem(`musi-${k}`, JSON.stringify(v)); } catch { /* full or private */ } } };
const two = (s: string) => s.split("\n").map((l) => l.split("|"));
export const STORIES = two(`fJ9rUzIMcZQ|It was nearly six minutes long and people said radio would never play it. DJ Kenny Everett played it again and again on Capital Radio anyway. It went to number one in the UK twice, in 1975 and 1991.
rYEDA3JcQqw|Adele wrote it with producer Paul Epworth right after a break-up. The vocals she recorded for the rough demo were so good that they ended up on the finished song.
hLQl3WQQoQ0|It’s just Adele and a piano, written with Dan Wilson. After she sang it at the 2011 BRIT Awards it shot to number one in the UK.
DeumyOzKqgI|This was the first James Bond theme ever to win the Oscar for Best Original Song.
bx1Bh8ZvH84|The name comes from Wonderwall Music, a 1968 album by George Harrison. It’s one of the best-known British songs ever, but it only reached number two in the UK.
cmpRLQZkTb8|This was the first Oasis single with Noel Gallagher singing lead instead of his brother Liam.
hTWKbfoikeg|Kathleen Hanna of Bikini Kill wrote “Kurt smells like Teen Spirit” on Kurt Cobain’s wall. He thought it sounded like a slogan. She meant a deodorant.
djV11Xbc914|It flopped at first and had to be released again before it was a hit. The famous video mixes real film with thousands of pencil drawings.
gGdGFtwCNBE|It only got to number ten in the UK in 2004. It’s been in and out of the chart ever since, for hundreds of weeks.
JGwWNGJdvx8|Ed Sheeran first had Rihanna in mind for this one, then kept it for himself.
dQw4w9WgXcQ|Rick Astley was helping out and making tea at the studio before he recorded this. It became the UK’s best-selling single of 1987.
Zi_XLOBDo_Y|Producer Quincy Jones thought the intro was too long. Michael Jackson kept it because it made him want to dance.
3JWTaaS7LdU|Dolly Parton wrote it in 1973 as a goodbye to Porter Wagoner, her partner on TV. Whitney Houston’s version came out almost 20 years later.
Ixrje2rXLMA|Dolly got the idea from a bank worker who flirted with her husband. The name came from a young fan who asked for an autograph.
JRfuAukYTKg|Sia only sang this as a demo for another singer to copy. David Guetta kept her voice on it, and it changed her career.
PVjiKRfKpPI|Hozier recorded the first version in the attic of his parents’ house in Ireland.
Dll6VJ2C7wo|RAYE had just left her record label and put this out on her own terms. It went to number one in the UK, and in 2024 she won six BRIT Awards in one night.
WAifgn2Cvo8|Sam Fender wrote this about growing up in North Shields and what being 17 there was really like.
dTAAsCNK7RA|The treadmill dance was filmed in one take with no cuts. It won a Grammy for best short music video.
V1bFr2SWP1I|Israel phoned the studio in the middle of the night and asked to come in. He recorded it with just his voice and a ukulele, in one take.
RgKAFK5djSk|It was written for the film Furious 7 in memory of the actor Paul Walker.
9bZkp7q19f0|In December 2012 this became the first video on YouTube to reach a billion views.
xFrGuyw1V8s|ABBA had hit after hit in the UK, but this was their only number one in America.
DyDfgMOUjCI|The clicking near the start includes the sound of a pedestrian crossing in Sydney that Billie recorded on her phone.`).map(([video, words]) => ({ video, words }));
export const EMOJI = two(`💎|lWA2pjMjpBs
🍉 🍬|E07s5ZYygMg
🐦 🪶|d5gf9dXbPi0
🧟|Yv97b2oPk3w
🌌 ⬇️|DeumyOzKqgI
🚫 👀 ⬅️ 😡|cmpRLQZkTb8
🚗 🪪|ZmDBbnmKpqQ
👎 👨|DyDfgMOUjCI
🙈 💡 💡|4NRXx6U8ABQ
💾 😢 😢|XXYlFuWEuKI
🦁 📢|CevxZvSJLk8
🔢 ⭐ ⭐|hT_nvWreIhg
🧨|gdZLi9oWNZg
🌍 🦒|FTQbiNvZqaY
☀️ 🏖️|ebXbLfLACGM
⏰ 🛏️ ⬆️|IcrbM1l_BoI
💃 👑|xFrGuyw1V8s
🥃 🤠|4zAThXFOy2c
🚶 ➡️ ⛪|PVjiKRfKpPI
3️⃣ 🐦 🐦 🐦|HNBCVM4KbUM
⬜ 🚀|e-ORhEE9VVg
🚫 🦸|b1kbLwvqugk
🤩 🧱|bx1Bh8ZvH84
⚫ 🥁 🎺|RRKJiM9Njr8
😌 ⬇️|WcIcVapfqXw
🚪 🏖️ 👨|CD-E-LDc384
🥇 🪄|UqyT8IEBkvY
⬆️ 🏙️ 🕺|OPf0YbXqDm0
🌈 ⬆️|V1bFr2SWP1I
👋 😇, 👋|xrZX47RbeJs`).map(([clue, video]) => ({ clue, video }));
export const MIXES: [string, string, string, string[]][] = [
  ["Big sing-along", "Everyone knows the words", "#be185d", ["fJ9rUzIMcZQ", "bx1Bh8ZvH84", "gGdGFtwCNBE", "xFrGuyw1V8s", "FTQbiNvZqaY", "djV11Xbc914", "cmpRLQZkTb8"]],
  ["Turn it up", "Guitars, loud", "#b91c1c", ["xrZX47RbeJs", "hTWKbfoikeg", "CD-E-LDc384", "aCyGvGEtOwc", "RRKJiM9Njr8", "1w7OgIMMRc4", "kXYiU_JCYtU"]],
  ["Have a good cry", "It’s allowed", "#1d4ed8", ["hLQl3WQQoQ0", "bCuhuePlP8o", "ZmDBbnmKpqQ", "MwpMEbgC7DA", "RBumgq5yVrA", "U3ASj1L6_sY"]],
  ["Kitchen disco", "Mind the kettle", "#a21caf", ["OPf0YbXqDm0", "oygrmJFKYZY", "HgzGwKwLmgM", "5NV6Rdv1a3I", "UqyT8IEBkvY", "gdZLi9oWNZg", "Zi_XLOBDo_Y"]],
  ["Slow Sunday", "Nowhere to be", "#0f766e", ["tO4dxvguQDk", "V1bFr2SWP1I", "HNBCVM4KbUM", "yKNxeF4KMsY", "4zAThXFOy2c", "YF1R0hc5Q2I"]],
  ["Made in Britain", "From Doncaster to Tottenham", "#4338ca", ["oOWBsmgjmPo", "WAifgn2Cvo8", "rYEDA3JcQqw", "Dll6VJ2C7wo", "bpOSxM0rNPM", "k2qgadSvNyU", "H5v3kku4y6Q", "HyHNuVaZJ-k"]]];
export const MOODS: [string, string[]][] = [["😄 Happy", ["HgzGwKwLmgM", "HNBCVM4KbUM", "OPf0YbXqDm0", "nfWlot6h_JM", "09R8_2nJtjg", "xFrGuyw1V8s"]], ["😢 Sad", ["hLQl3WQQoQ0", "bCuhuePlP8o", "ZmDBbnmKpqQ", "RBumgq5yVrA", "pB-5XG-DbAA"]], ["😡 Angry", ["gNi_6U5Pm_o", "eVTXPUF4Oz4", "aCyGvGEtOwc", "oOWBsmgjmPo", "CD-E-LDc384"]], ["🥰 In love", ["2Vv-BfVoq4g", "450p7goxZqg", "lp-EO5I60KA", "bnVUHWCynig", "0yW7w8F2TVA", "LjhCEhWiKXk"]], ["💪 Ready to go", ["7wtfhZwyrcc", "CevxZvSJLk8", "JRfuAukYTKg", "dvgZkm1xWPE", "oRdxUFDoQe0"]], ["🌙 Can’t sleep", ["d5gf9dXbPi0", "tO4dxvguQDk", "yKNxeF4KMsY", "YQHsXMglC9A", "XXYlFuWEuKI"]]];
export const CITIES = two(`Liverpool|A UNESCO City of Music and the home of The Beatles, who cut their teeth at the Cavern Club.|#b91c1c
Manchester|Oasis, The Smiths, Joy Division and the Haçienda nightclub all came from here.|#1d4ed8|bx1Bh8ZvH84
Glasgow|The UK’s first UNESCO City of Music. Oasis were spotted here in 1993, at King Tut’s.|#0f766e|cmpRLQZkTb8
Sheffield|Pulp, The Human League and Arctic Monkeys all started out in the Steel City.|#a16207|bpOSxM0rNPM
Birmingham|The home of heavy metal. Black Sabbath formed here in 1968.|#4338ca
Doncaster|YUNGBLUD was born and raised here.|#be185d|xrZX47RbeJs
Newcastle|Just down the river is North Shields, the home town of Sam Fender.|#0e7490|WAifgn2Cvo8
Bristol|Massive Attack, Portishead and Tricky made this the city of trip hop.|#6d28d9
Coventry|The Specials and 2 Tone Records brought ska and punk together here.|#334155
Leeds|The Who recorded Live at Leeds at the university in 1970. People still call it one of the best live albums ever.|#15803d
Belfast|A UNESCO City of Music and the home city of Van Morrison.|#b45309
Cardiff|Shirley Bassey grew up around Tiger Bay and went on to sing three James Bond themes.|#9d174d
London|Adele was born in Tottenham, and RAYE and Dua Lipa are Londoners too.|#7c3aed|YQHsXMglC9A`).map(([name, words, colour, video]) => ({ name, words, colour, video }));
export const VENUES = two(`The Cavern Club|Liverpool|The Beatles played here nearly 300 times.
Royal Albert Hall|London|Open since 1871. Adele recorded a famous live show here in 2011.
King Tut’s Wah Wah Hut|Glasgow|It only holds about 300 people. Oasis played here in 1993 and left with the offer of a record deal.
Barrowland Ballroom|Glasgow|Known for its huge neon sign and its bouncy dance floor.
The 100 Club|London|There’s been live music in this Oxford Street basement since 1942, from jazz to punk.
Ronnie Scott’s|London|Two jazz musicians opened it in Soho in 1959, and it’s still going.
The Roundhouse|London|It was built in the 1840s to turn steam trains around.
Eventim Apollo|London|It opened in Hammersmith in 1932 as a giant cinema.
Apollo Theater|New York|Ella Fitzgerald won Amateur Night here in 1934, when she was 17.
Ryman Auditorium|Nashville|It was built as a church, which is why it’s called the Mother Church of country music.`).map(([name, town, words]) => ({ name, town, words }));
// Dates checked on 31 December 2026 against two published festival guides.
export const FESTS = two(`Country to Country|2027-03-12|2027-03-14|London, Glasgow and Manchester|https://www.c2c-countrytocountry.com/
Neighbourhood Weekender|2027-05-29|2027-05-30|Warrington|https://nbhdweekender.com/
Slam Dunk|2027-05-29|2027-05-30|Leeds and Hatfield|https://www.slamdunkfestival.com/
Download|2027-06-09|2027-06-13|Donington Park|https://downloadfestival.co.uk/
Isle of Wight Festival|2027-06-17|2027-06-20|Newport, Isle of Wight|https://isleofwightfestival.com/
Glastonbury|2027-06-23|2027-06-27|Pilton, Somerset|https://www.glastonburyfestivals.co.uk/
Lytham Festival|2027-06-30|2027-07-04|Lytham, Lancashire|https://www.lythamfestival.com/
Parklife|2027-07-10|2027-07-11|Manchester|https://www.parklife.uk.com/
Latitude|2027-07-22|2027-07-25|Henham Park, Suffolk|https://www.latitudefestival.com/
Camp Bestival|2027-07-29|2027-08-01|Lulworth Castle, Dorset|https://dorset.campbestival.net/
Creamfields|2027-08-26|2027-08-29|Daresbury, Cheshire|https://creamfields.com/
Reading Festival|2027-08-26|2027-08-29|Reading|https://www.readingfestival.com/
Leeds Festival|2027-08-26|2027-08-29|Bramham Park, Leeds|https://www.leedsfestival.com/`).map(([name, from, to, place, url]) => ({ name, from, to, place, url }));
export const ASK = ["What song never leaves your head?", "What was the first gig you ever went to?", "Which song makes you cry every time?", "What’s the best song to sing in the shower?", "Who made you want to do music?", "What did you play or sing today?", "Which lyric do you wish you’d written?", "What song would walk you on stage?", "What’s your most embarrassing favourite song?", "What’s one thing you’d tell a nervous singer?", "Which album has no bad songs?", "What are you learning right now?", "Which two artists should make a song together?", "What was your last music win, big or small?"];
export const IDEAS: Record<string, [string, string[]]> = {
  letters: ["Stuck for words?", ["Tell them where you were the first time you heard their song.", "Tell them which line you can’t stop singing, and why.", "Tell them about a hard day their music got you through.", "Tell them who you showed their song to first.", "Tell them what you’d love to hear them try next."]],
  requests: ["Need an idea?", ["Ask for an acoustic version of a song you love.", "Ask them to cover a song nobody would expect.", "Ask to hear the first song they ever wrote.", "Ask how they made your favourite sound of theirs.", "Ask them to play in your town."]],
  memories: ["What will you remember?", ["The first gig you went to, and who took you.", "The song that was playing on your best night out.", "The first time you sang in front of people.", "The day you got your first instrument.", "The song that reminds you of someone you miss.", "The album you played until it wore out."]],
  premiere: ["Plan a great night", ["Pick a night when people are home. Sunday at 7pm works well.", "Ask two friends to add a song too, so all your fans turn up.", "Post one line of the lyrics every day before it.", "Go LIVE straight after and talk about the song."]],
  buddy: ["Break the ice", ["What’s the best gig you’ve ever been to?", "Front row or right at the back?", "Which song do they have to play tonight?", "Which support act turned out better than the main one?", "What’s your gig snack?"]],
  clubs: ["Ideas for your club", ["Share a voice note of a song before it’s finished.", "Let members vote on your next cover.", "Post a photo from every rehearsal.", "Give members the set list before the gig."]] };
export const MISSIONS: [string, string][] = [["Sing one song in SING", "/sing"], ["Leave a note on The Wall", "/discover?tab=wall"], ["Do today’s Daily Riff", "/play"], ["Find out your vocal range", "/play"], ["Judge five songs in Hit or Miss", "/discover?tab=charts"], ["Score 5 in the emoji quiz", "/discover?tab=mystery"], ["Train your ears for two minutes", "/discover?tab=feedback"], ["Read today’s song story", "/discover?tab=story"], ["Make your dream festival poster", "/discover?tab=festivals"], ["Follow someone new", "/community"], ["Post what you’re working on", "/community"], ["Listen to a genre you never play", "/discover?tab=radio"], ["Save a music memory", "/discover?tab=memories"], ["Design a T-shirt for your band", "/discover?tab=drops"]];
export const BINGO = ["Someone shouts for the big hit", "A guitar gets swapped", "“How are we doing tonight?”", "Someone’s on their friend’s shoulders", "The singer points the mic at the crowd", "Free space: you came!", "Drink on your shoes", "“This is our last song” (it isn’t)", "The drummer gets a solo"];
