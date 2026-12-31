// The recap opens on 1 December and stays up through January.
export const recapYear = (now = new Date()) => (now.getMonth() === 11 ? now.getFullYear() : now.getMonth() === 0 ? now.getFullYear() - 1 : null);
