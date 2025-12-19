import { cosineSimilarity } from './embeddings';
import { getEmbedding, EMBEDDING_SIZE } from './miniLMHelpers';
import { Category, Note } from '../types';

const categoryEmbeddingCache = new Map<string, number[]>();

async function getCategoryEmbedding(category: Category): Promise<number[]> {
  if (categoryEmbeddingCache.has(category.id)) {
    return categoryEmbeddingCache.get(category.id)!;
  }

  let embedding = category.embedding;
  if (!embedding || embedding.length !== EMBEDDING_SIZE) {
    embedding = await getEmbedding(category.name);
  }

  categoryEmbeddingCache.set(category.id, embedding);
  return embedding;
}

export async function assignCategory(
  note: Note,
  categories: Category[]
): Promise<string | null> {
  if (categories.length === 0) return null;

  const noteEmbedding = await getEmbedding(note.text);
  let bestId: string | null = null;
  let bestScore = -Infinity;

  for (const category of categories) {
    const categoryEmbedding = await getCategoryEmbedding(category);
    if (categoryEmbedding.length !== noteEmbedding.length) continue;
    const score = cosineSimilarity(noteEmbedding, categoryEmbedding);
    if (score > bestScore) {
      bestScore = score;
      bestId = category.id;
    }
  }

  return bestId;
}

export async function recalculateNoteCategories(
  notes: Note[],
  categories: Category[]
): Promise<Note[]> {
  if (categories.length === 0) {
    return notes.map((note) => ({ ...note, categoryId: null }));
  }

  const categoryEmbeddings = new Map<string, number[]>();
  for (const category of categories) {
    categoryEmbeddings.set(category.id, await getCategoryEmbedding(category));
  }

  const updated: Note[] = [];

  for (const note of notes) {
    const noteEmbedding = await getEmbedding(note.text);
    let bestId: string | null = null;
    let bestScore = -Infinity;

    for (const category of categories) {
      const embedding = categoryEmbeddings.get(category.id);
      if (!embedding || embedding.length !== noteEmbedding.length) continue;
      const score = cosineSimilarity(noteEmbedding, embedding);
      if (score > bestScore) {
        bestScore = score;
        bestId = category.id;
      }
    }

    updated.push({ ...note, categoryId: bestId });
  }

  return updated;
}
