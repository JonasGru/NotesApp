// src/types.ts

export interface Category {
  id: string;
  name: string;
  color: string;
  embedding?: number[]; //TODO: padaryti su LLM
}

export interface Note {
  id: string;
  text: string;
  categoryId?: string | null;
}
