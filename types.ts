export interface PrismWord {
  word: string;
  language: string;
  pronunciation: string;
  definition: string;
  visualPrompt: string;
}

export interface CollectionItem extends PrismWord {
  id: string;
  imageUrl: string;
  createdAt: number;
  hue: number;
  turbulence: number;
}

export enum AppState {
  ONBOARDING = 'ONBOARDING',
  TUNER = 'TUNER',
  GENERATING = 'GENERATING',
  REVEAL = 'REVEAL',
  COLLECTION = 'COLLECTION'
}
