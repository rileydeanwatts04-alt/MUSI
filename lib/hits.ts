// Well-known songs for when members' songs run out. Each one is the artist's own official video, checked with YouTube on 31 December 2026 as allowed
// to play in other apps. Musi only stores the video's ID. The music comes from YouTube, in YouTube's player.
export type Hit = { video: string; song: string; artist: string; genres: string[] };
const L = `YQHsXMglC9A|Hello|Adele|Pop
rYEDA3JcQqw|Rolling in the Deep|Adele|Pop
hLQl3WQQoQ0|Someone Like You|Adele|Pop,Singer-Songwriter
U3ASj1L6_sY|Easy On Me|Adele|Pop,Singer-Songwriter
fk4BbF7B29w|Send My Love (To Your New Lover)|Adele|Pop
DeumyOzKqgI|Skyfall|Adele|Pop
xrZX47RbeJs|Hello Heaven, Hello|YUNGBLUD|Rock
oOWBsmgjmPo|Parents|YUNGBLUD|Rock,Indie
Yv97b2oPk3w|Zombie|YUNGBLUD|Rock
WAifgn2Cvo8|Seventeen Going Under|Sam Fender|Rock,Indie
Dll6VJ2C7wo|Escapism.|RAYE and 070 Shake|R&B,Pop
JGwWNGJdvx8|Shape of You|Ed Sheeran|Pop
2Vv-BfVoq4g|Perfect|Ed Sheeran|Pop,Singer-Songwriter
lp-EO5I60KA|Thinking Out Loud|Ed Sheeran|Pop,Singer-Songwriter
fJ9rUzIMcZQ|Bohemian Rhapsody|Queen|Rock
HgzGwKwLmgM|Don’t Stop Me Now|Queen|Rock
bx1Bh8ZvH84|Wonderwall|Oasis|Rock,Indie
cmpRLQZkTb8|Don’t Look Back In Anger|Oasis|Rock,Indie
yKNxeF4KMsY|Yellow|Coldplay|Rock,Indie
dvgZkm1xWPE|Viva La Vida|Coldplay|Pop,Indie
k2qgadSvNyU|New Rules|Dua Lipa|Pop
oygrmJFKYZY|Don’t Start Now|Dua Lipa|Pop,House
TUVcZfQe-Kw|Levitating|Dua Lipa|Pop
H5v3kku4y6Q|As It Was|Harry Styles|Pop,Synthwave
E07s5ZYygMg|Watermelon Sugar|Harry Styles|Pop
d5gf9dXbPi0|Birds of a Feather|Billie Eilish|Pop,Indie
DyDfgMOUjCI|bad guy|Billie Eilish|Pop,Experimental
RUQl6YcMalg|Therefore I Am|Billie Eilish|Pop
ZmDBbnmKpqQ|drivers license|Olivia Rodrigo|Pop,Singer-Songwriter
gNi_6U5Pm_o|good 4 u|Olivia Rodrigo|Pop,Rock
e-ORhEE9VVg|Blank Space|Taylor Swift|Pop
nfWlot6h_JM|Shake It Off|Taylor Swift|Pop
b1kbLwvqugk|Anti-Hero|Taylor Swift|Pop,Synthwave
LjhCEhWiKXk|Just The Way You Are|Bruno Mars|Pop
OPf0YbXqDm0|Uptown Funk|Mark Ronson and Bruno Mars|Pop
UqyT8IEBkvY|24K Magic|Bruno Mars|R&B,Pop
4NRXx6U8ABQ|Blinding Lights|The Weeknd|Synthwave,Pop
XXYlFuWEuKI|Save Your Tears|The Weeknd|Synthwave,R&B
bpOSxM0rNPM|Do I Wanna Know?|Arctic Monkeys|Indie,Rock
VQH8ZTgna3Q|R U Mine?|Arctic Monkeys|Indie,Rock
gGdGFtwCNBE|Mr. Brightside|The Killers|Indie,Rock
hTWKbfoikeg|Smells Like Teen Spirit|Nirvana|Rock
eVTXPUF4Oz4|In The End|Linkin Park|Rock,Metal
kXYiU_JCYtU|Numb|Linkin Park|Rock,Metal
aCyGvGEtOwc|Misery Business|Paramore|Rock
NUTGr5t3MoY|Basket Case|Green Day|Rock
Soa3gO7tL-c|Boulevard of Broken Dreams|Green Day|Rock
RRKJiM9Njr8|Welcome To The Black Parade|My Chemical Romance|Rock
3YxaaGgTQYM|Bring Me To Life|Evanescence|Metal,Rock
CD-E-LDc384|Enter Sandman|Metallica|Metal
1w7OgIMMRc4|Sweet Child O’ Mine|Guns N’ Roses|Rock,Metal
YlUKcNNmywk|Californication|Red Hot Chili Peppers|Rock
eJnQBXmZ7Ek|Chlorine|twenty one pilots|Indie,Rock
PHzOOQfhPFg|Just A Girl|No Doubt|Rock
HyHNuVaZJ-k|Feel Good Inc.|Gorillaz|Experimental,Indie
lWA2pjMjpBs|Diamonds|Rihanna|R&B,Pop
bnVUHWCynig|Halo|Beyoncé|R&B,Pop
3JWTaaS7LdU|I Will Always Love You|Whitney Houston|R&B
Zi_XLOBDo_Y|Billie Jean|Michael Jackson|R&B,Pop
oRdxUFDoQe0|Beat It|Michael Jackson|Pop,Rock
450p7goxZqg|All of Me|John Legend|R&B,Singer-Songwriter
djV11Xbc914|Take On Me|a-ha|Synthwave,Pop
dQw4w9WgXcQ|Never Gonna Give You Up|Rick Astley|Pop
xFrGuyw1V8s|Dancing Queen|ABBA|Pop
YF1R0hc5Q2I|Everywhere|Fleetwood Mac|Rock,Pop
FTQbiNvZqaY|Africa|Toto|Rock,Pop
IcrbM1l_BoI|Wake Me Up|Avicii|House
_ovdm2yX4MA|Levels|Avicii|House
ebXbLfLACGM|Summer|Calvin Harris|House
5NV6Rdv1a3I|Get Lucky|Daft Punk|House
93ASUImTedo|Latch|Disclosure and Sam Smith|House
JRfuAukYTKg|Titanium|David Guetta and Sia|House
PVjiKRfKpPI|Take Me To Church|Hozier|Folk,Indie
bCuhuePlP8o|Someone You Loved|Lewis Capaldi|Singer-Songwriter,Pop
MwpMEbgC7DA|Another Love|Tom Odell|Singer-Songwriter,Indie
RBumgq5yVrA|Let Her Go|Passenger|Folk,Singer-Songwriter
pB-5XG-DbAA|Stay With Me|Sam Smith|Pop,R&B
0yW7w8F2TVA|Say You Won’t Let Go|James Arthur|Singer-Songwriter,Pop
HNBCVM4KbUM|Three Little Birds|Bob Marley and The Wailers|Folk
69RdQFDuYPI|Is This Love|Bob Marley|Folk
Ixrje2rXLMA|Jolene|Dolly Parton|Folk
4zAThXFOy2c|Tennessee Whiskey|Chris Stapleton|Folk
V1bFr2SWP1I|Somewhere Over the Rainbow|Israel Kamakawiwoʻole|Folk
tO4dxvguQDk|Don’t Know Why|Norah Jones|Jazz
WcIcVapfqXw|Calm Down|Rema and Selena Gomez|Afrobeats
kJQP7kiw5Fk|Despacito|Luis Fonsi and Daddy Yankee|Pop
CevxZvSJLk8|Roar|Katy Perry|Pop
hT_nvWreIhg|Counting Stars|OneRepublic|Pop
7wtfhZwyrcc|Believer|Imagine Dragons|Rock,Pop
09R8_2nJtjg|Sugar|Maroon 5|Pop
RgKAFK5djSk|See You Again|Wiz Khalifa and Charlie Puth|Trap,Pop
CduA0TULnow|Oops!... I Did It Again|Britney Spears|Pop
gdZLi9oWNZg|Dynamite|BTS|Pop
IHNzOHi8sJs|DDU-DU DDU-DU|BLACKPINK|Pop,Trap
9bZkp7q19f0|Gangnam Style|PSY|Pop
dTAAsCNK7RA|Here It Goes Again|OK Go|Indie,Rock`;
export const HITS: Hit[] = L.split("\n").map((l) => { const [video, song, artist, g] = l.split("|"); return { video, song, artist, genres: g.split(",") }; });
// A fresh shuffle, without the same artist twice in a row where that can be helped. Falls back to everything if a genre has none.
export function mix(genre: string, last = ""): Hit[] {
  const pool = HITS.filter((h) => !genre || h.genres.includes(genre)), left = [...(pool.length ? pool : HITS)], out: Hit[] = []; for (let i = left.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [left[i], left[j]] = [left[j], left[i]]; }
  let by = last; while (left.length) { const k = Math.max(0, left.findIndex((h) => h.artist !== by)); by = left[k].artist; out.push(left.splice(k, 1)[0]); } return out;
}
