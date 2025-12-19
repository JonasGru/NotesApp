// Minimal embedding helpers used by the demo.
// The real project planned to use a MiniLM model via TensorFlow.js, but
// that's heavy for the example and not required for category functionality.
// Here we provide a small, deterministic stub implementation so the app
// can compute simple embeddings and cosine similarity without native/model
// dependencies.

/**
 * Returns a deterministic fixed-size embedding for `text`.
 * This is a lightweight stub (not an actual MiniLM embedding).
 */
export async function getMiniLMEmbedding(text: string): Promise<number[]> {
	const size = 16;
	const vec = new Array<number>(size).fill(0);

	for (let i = 0; i < text.length; i++) {
		// mix character codes into the vector
		vec[i % size] += (text.charCodeAt(i) % 97) / 97;
	}

	// normalize to unit length
	const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
	return vec.map(v => v / norm);
}

/**
 * Cosine similarity between two equal-length vectors.
 */
export function cosineSimilarity(a: number[], b: number[]): number {
	if (a.length !== b.length) {
		throw new Error('cosineSimilarity: vectors must be same length');
	}
	let dot = 0;
	let na = 0;
	let nb = 0;
	for (let i = 0; i < a.length; i++) {
		dot += a[i] * b[i];
		na += a[i] * a[i];
		nb += b[i] * b[i];
	}
	const denom = Math.sqrt(na) * Math.sqrt(nb) || 1;
	return dot / denom;
}

export default { getMiniLMEmbedding, cosineSimilarity };
