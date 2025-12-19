// MiniLM helper rebuilt to use the React Native-ready transformers pipeline.
// Falls back to a deterministic stub if model/runtime fail to load.

export const EMBEDDING_SIZE = 384;

type PipelineType =
  | 'feature-extraction'
  | 'text-classification'
  | 'token-classification'
  | 'fill-mask'
  | 'summarization'
  | 'translation'
  | 'text-to-speech'
  | 'automatic-speech-recognition'
  | 'image-classification'
  | 'object-detection';

let useStub = false;
let lastError: string | null = null;

let pipePromise: Promise<any> | null = null;
let transformersModule: any = null;
// Flip this to true only when the native onnxruntime binding is installed and working.
// Default false so Expo Go / emulators without the native module do not crash.
const ENABLE_NATIVE_MINILM = true;

function stubEmbed(text: string): number[] {
  const tokens = text
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.length % 97);
  const len = Math.max(tokens.length, 1);
  const embedding = new Array<number>(EMBEDDING_SIZE);
  for (let i = 0; i < EMBEDDING_SIZE; i++) {
    const token = tokens[i % len] ?? 0;
    embedding[i] = Math.sin(token * 0.37 + i * 0.11);
  }
  return embedding;
}

async function getPipeline() {
  if (!pipePromise) {
    pipePromise = (async () => {
      if (!ENABLE_NATIVE_MINILM) {
        useStub = true;
        lastError = 'native MiniLM disabled (using stub)';
        return null;
      }
      try {
        // Dynamically import transformers so environments without native/WASM
        // support (Expo Go, web) can fall back cleanly instead of crashing
        // while evaluating the module.
        if (!transformersModule) {
          transformersModule = await import('@huggingface/transformers');
        }
        // Prefer statically imported pipeline so Metro picks the native bundle.
        const pipeFn =
          (transformersModule as any)?.pipeline ??
          (transformersModule as any)?.default?.pipeline;
        if (typeof pipeFn !== 'function') {
          // Not available in this bundle (e.g., bare RN without WASM/native support)
          useStub = true;
          lastError = 'transformers.pipeline is not available in this bundle; using stub embeddings';
          return null;
        }
        return await pipeFn('feature-extraction' as PipelineType, 'Xenova/all-MiniLM-L6-v2', {
          quantized: true,
          progress_callback: () => {},
        });
      } catch (e) {
        lastError = `pipeline load failed: ${String(e)}`;
        useStub = true;
        return null;
      }
    })();
  }
  return pipePromise;
}

export async function getEmbedding(text: string): Promise<number[]> {
  if (useStub) return stubEmbed(text);

  try {
    const pipe = await getPipeline();
    if (!pipe) {
      // pipe unavailable, fall back to stub
      lastError = lastError ?? 'transformers.pipeline not available; using stub';
      useStub = true;
      return stubEmbed(text);
    }
    const output = await pipe(text, { pooling: 'mean', normalize: true });

    // The transformer returns a Tensor-like object; prefer `.data`, fall back to the object itself.
    const data: any = (output as any)?.data ?? output;
    const arr = Array.from(data as number[]);

    lastError = null;
    useStub = false;
    return arr.slice(0, EMBEDDING_SIZE);
  } catch (e) {
    lastError = `inference failed: ${String(e)}`;
    useStub = true;
    return stubEmbed(text);
  }
}

export function miniLMUsingStub(): boolean {
  return useStub;
}

export function miniLMLastError(): string | null {
  return lastError;
}

// Dummy default export so Expo Router ignores this helper file as a route.
export default {};
