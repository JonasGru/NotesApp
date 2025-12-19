import AsyncStorage from '@react-native-async-storage/async-storage';
import { Category } from '../types';
import { cosineSimilarity, getMiniLMEmbedding } from './embeddings';

const STORAGE_KEY = '@categories_storage_v1';
const pastelColors = ['#FADADD', '#FFFACD', '#D1FAD7', '#D7E9F7', '#E0BBE4', '#FBE7C6'];

export async function loadCategories(): Promise<Category[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function saveCategories(categories: Category[]) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(categories));
}

export async function addCategory(name: string, colorIndex?: number): Promise<Category[]> {
  const categories = await loadCategories();
  const color = pastelColors[colorIndex ?? (categories.length % pastelColors.length)];
  const newCat: Category = {
    id: Date.now().toString(),
    name,
    color,
    embedding: await getMiniLMEmbedding(name),

  };
  const updated = [...categories, newCat];
  await saveCategories(updated);
  return updated;
}

export async function deleteCategory(id: string): Promise<Category[]> {
  const cats = await loadCategories();
  const updated = cats.filter(c => c.id !== id);
  await saveCategories(updated);
  return updated;
}

export async function assignCategoryMiniLM(noteText: string, categories: Category[]): Promise<string | null> {
  if (categories.length === 0) return null;
  const noteEmbedding = await getMiniLMEmbedding(noteText);

  let bestScore = -Infinity;
  let bestCat: Category | null = null;

  for (const cat of categories) {
    const score = cosineSimilarity(noteEmbedding, cat.embedding!);
    if (score > bestScore) {
      bestScore = score;
      bestCat = cat;
    }
  }

  return bestCat?.id ?? null;
}

export const COLORS = pastelColors;
