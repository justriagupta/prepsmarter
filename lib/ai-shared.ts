export const CARD_COUNTS = [5, 10, 15, 20] as const;
export type CardCount = (typeof CARD_COUNTS)[number];

export const MIN_NOTES_CHARS = 20;
export const MAX_NOTES_CHARS = 20_000;

export type GenerationMode = "notes" | "topic";

export type GeneratedCard = { front: string; back: string };
export type GenerationResult = { deckName: string; cards: GeneratedCard[] };
