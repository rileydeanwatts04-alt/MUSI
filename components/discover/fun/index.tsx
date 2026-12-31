"use client";
import { CityTour, HitMiss, Mixes, Mood, Quiz, SongStory, StarArtist, Warp } from "./Songs";
import { BandName, Bingo, Ears, Famous, Ideas, Missions, NightIn, Poster, RealFests, Tee } from "./Make";
// Something to do in every room, even before members have filled it. [what it is, does it go above the members' part]
export const FUN: Record<string, [() => React.ReactNode, boolean]> = {
  radar: [() => <StarArtist />, false], charts: [() => <HitMiss />, true], mystery: [() => <Quiz />, false], story: [() => <SongStory />, true], universe: [() => <Warp />, false], scout: [() => <Mood />, false], match: [() => <HitMiss twins />, false], playlists: [() => <Mixes />, true], spotlight: [() => <StarArtist />, false], feedback: [() => <Ears />, false],
  tonight: [() => <NightIn />, false], cities: [() => <CityTour />, true], tours: [() => <Poster />, false], buddy: [() => <><Ideas id="buddy" /><Bingo /></>, false], festivals: [() => <><RealFests /><Poster /></>, false], venues: [() => <Famous />, false], scene: [() => <CityTour />, false], aftershow: [() => <Bingo />, false],
  premiere: [() => <Ideas id="premiere" />, false], linkup: [() => <BandName />, false], clubs: [() => <Ideas id="clubs" />, false], missions: [() => <Missions />, true], memories: [() => <Ideas id="memories" />, true], requests: [() => <Ideas id="requests" />, false], history: [() => <Mood />, false], letters: [() => <Ideas id="letters" />, true], drops: [() => <Tee />, false], milestones: [() => <Missions />, false] };
