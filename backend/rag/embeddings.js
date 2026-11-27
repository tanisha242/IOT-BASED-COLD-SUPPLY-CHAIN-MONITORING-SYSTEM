/**
 * backend/rag/embeddings.js
 * 
 * Generates vector embeddings using gemini-embedding-001 with:
 * - 768 output dimensionality
 * - Batched chunk processing (5-8 chunks per request)
 * - Inter-batch throttling delay
 * - Exponential backoff retry logic for 429 / 503 errors
 * - Strict 768-dimension numeric validation
 */

const TARGET_DIMENSION = 768;
const BATCH_SIZE = 6;
const INTER_BATCH_DELAY_MS = 300;
const MAX_RETRIES = 3;

let genaiClient = null;

/**
 * Initializes and caches the GoogleGenAI instance using GEMINI_API_KEY.
 * @returns {Promise<any>}
 */
async function getGenAIClient() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY environment variable is missing.");
  }

  if (!genaiClient) {
    const { GoogleGenAI } = await import("@google/genai");
    genaiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });
  }

  return genaiClient;
}

/**
 * Helper to pause execution.
 * @param {number} ms 
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Generates embeddings for a single batch of text strings with retries.
 * @param {string[]} textBatch 
 * @param {number} attempt 
 * @returns {Promise<number[][]>} Array of 768-float vectors
 */
async function embedBatchWithRetry(textBatch, attempt = 1) {
  const ai = await getGenAIClient();

  try {
    const response = await ai.models.embedContent({
      model: "gemini-embedding-001",
      contents: textBatch,
      config: {
        outputDimensionality: TARGET_DIMENSION,
      },
    });

    if (!response || !Array.isArray(response.embeddings)) {
      throw new Error("Invalid response format: 'embeddings' array missing from Gemini API output.");
    }

    if (response.embeddings.length !== textBatch.length) {
      throw new Error(
        `Batch size mismatch: sent ${textBatch.length} texts, received ${response.embeddings.length} embeddings.`
      );
    }

    const vectors = [];
    for (let i = 0; i < response.embeddings.length; i++) {
      const item = response.embeddings[i];
      if (!item || !Array.isArray(item.values)) {
        throw new Error(`Embedding at index ${i} is missing numeric 'values' array.`);
      }

      if (item.values.length !== TARGET_DIMENSION) {
        throw new Error(
          `Dimension mismatch at index ${i}: expected ${TARGET_DIMENSION}, received ${item.values.length}.`
        );
      }

      // Ensure all items are valid numbers
      const isAllNumbers = item.values.every((val) => typeof val === "number" && !isNaN(val));
      if (!isAllNumbers) {
        throw new Error(`Embedding at index ${i} contains non-numeric or NaN values.`);
      }

      vectors.push(item.values);
    }

    return vectors;
  } catch (err) {
    const isRateLimit =
      err.status === 429 ||
      err.status === 503 ||
      (err.message && (err.message.includes("429") || err.message.includes("503") || err.message.includes("RESOURCE_EXHAUSTED")));

    if (isRateLimit && attempt <= MAX_RETRIES) {
      const backoffMs = Math.pow(2, attempt) * 1000 + Math.floor(Math.random() * 500);
      console.warn(`[Embeddings] Rate limit or service spike encountered. Retrying attempt ${attempt}/${MAX_RETRIES} in ${backoffMs}ms...`);
      await sleep(backoffMs);
      return embedBatchWithRetry(textBatch, attempt + 1);
    }

    throw new Error(`Failed to generate embeddings on attempt ${attempt}: ${err.message}`);
  }
}

/**
 * Embeds an array of text contents in sequential batches.
 * @param {string[]} contentsArray - Array of text strings
 * @param {function(current: number, total: number): void} [progressCallback]
 * @returns {Promise<number[][]>}
 */
async function generateAllEmbeddings(contentsArray, progressCallback) {
  if (!Array.isArray(contentsArray) || contentsArray.length === 0) {
    return [];
  }

  const allVectors = [];
  const totalBatches = Math.ceil(contentsArray.length / BATCH_SIZE);

  for (let b = 0; b < totalBatches; b++) {
    const startIdx = b * BATCH_SIZE;
    const endIdx = Math.min(startIdx + BATCH_SIZE, contentsArray.length);
    const currentBatch = contentsArray.slice(startIdx, endIdx);

    const vectors = await embedBatchWithRetry(currentBatch);
    allVectors.push(...vectors);

    if (progressCallback) {
      progressCallback(allVectors.length, contentsArray.length);
    }

    // Inter-batch throttling delay (if more batches remain)
    if (b < totalBatches - 1) {
      await sleep(INTER_BATCH_DELAY_MS);
    }
  }

  return allVectors;
}

/**
 * Generates an embedding for a single query string.
 * @param {string} queryText 
 * @returns {Promise<number[]>} 768-dimensional float vector
 */
async function generateQueryEmbedding(queryText) {
  if (!queryText || typeof queryText !== "string" || queryText.trim().length === 0) {
    throw new Error("Query text must be a non-empty string.");
  }

  const vectors = await generateAllEmbeddings([queryText.trim()]);
  if (!vectors || vectors.length === 0 || !Array.isArray(vectors[0])) {
    throw new Error("Failed to generate query embedding.");
  }

  const queryVector = vectors[0];
  if (queryVector.length !== TARGET_DIMENSION) {
    throw new Error(`Query embedding dimension mismatch: expected ${TARGET_DIMENSION}, got ${queryVector.length}.`);
  }

  const isValid = queryVector.every((v) => typeof v === "number" && !isNaN(v));
  if (!isValid) {
    throw new Error("Query embedding contains invalid non-numeric or NaN values.");
  }

  return queryVector;
}

module.exports = {
  generateAllEmbeddings,
  generateQueryEmbedding,
  TARGET_DIMENSION,
  BATCH_SIZE,
};

