import { create } from "zustand";
// Set once, when the server says there's a present waiting.
export const useGift = create<{ no: number }>()(() => ({ no: 0 }));
