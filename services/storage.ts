import { CollectionItem } from '../types';

const STORAGE_KEY = 'prism_collection_v1';

export const getCollection = (): CollectionItem[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error("Failed to load collection", e);
    return [];
  }
};

export const saveItem = (item: CollectionItem): void => {
  try {
    const current = getCollection();
    // Prepend new item
    const updated = [item, ...current];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error("Failed to save item", e);
  }
};

export const clearCollection = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};
