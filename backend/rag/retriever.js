/**
 * backend/rag/retriever.js
 * 
 * Standalone Semantic Vector Retrieval Engine for Nivra RAG.
 * 
 * Features:
 * - Cosine similarity scoring against stored 768-dimensional knowledge chunks.
 * - In-memory chunk caching to minimize DB queries after initial read.
 * - Connection-state awareness (reuses active Mongoose connection or connects on-demand).
 * - Safe numeric handling (zero-norm prevention, dimension validation).
 */

const path = require("path");
const mongoose = require("mongoose");
const dotenv = require("dotenv");

const { generateQueryEmbedding, TARGET_DIMENSION } = require("./embeddings");
const KnowledgeChunk = require("../../models/KnowledgeChunk");

const TARGET_DOCUMENT_ID = "DOC-NIVRA-KB-V1";

// In-memory cache for knowledge chunks
let cachedChunks = null;

/**
 * Ensures MongoDB is connected. Reuses active connection if already established.
 */
async function ensureDbConnected() {
  if (mongoose.connection.readyState === 1) {
    return; // Already connected
  }

  if (mongoose.connection.readyState === 2) {
    // Connecting in progress, wait for it
    await new Promise((resolve, reject) => {
      mongoose.connection.once("connected", resolve);
      mongoose.connection.once("error", reject);
    });
    return;
  }

  // Ensure environment variables are loaded
  if (!process.env.MONGO_URI) {
    const envPath = path.resolve(__dirname, "../.env");
    dotenv.config({ path: envPath });
  }

  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing from environment variables.");
  }

  await mongoose.connect(process.env.MONGO_URI);
}

/**
 * Computes cosine similarity between two numeric vectors.
 * similarity = dot(A, B) / (norm(A) * norm(B))
 * @param {number[]} vecA 
 * @param {number[]} vecB 
 * @returns {number}
 */
function cosineSimilarity(vecA, vecB) {
  if (vecA.length !== vecB.length) {
    return 0;
  }

  let dotProduct = 0;
  let normASq = 0;
  let normBSq = 0;

  for (let i = 0; i < vecA.length; i++) {
    const a = vecA[i];
    const b = vecB[i];
    dotProduct += a * b;
    normASq += a * a;
    normBSq += b * b;
  }

  if (normASq === 0 || normBSq === 0) {
    return 0;
  }

  const similarity = dotProduct / (Math.sqrt(normASq) * Math.sqrt(normBSq));

  // Protect against floating point inaccuracy exceeding [-1, 1]
  return Math.max(-1, Math.min(1, similarity));
}

/**
 * Loads and caches knowledge chunks from MongoDB.
 * @param {boolean} forceRefresh 
 * @returns {Promise<Array<object>>}
 */
async function getStoredChunks(forceRefresh = false) {
  if (cachedChunks && !forceRefresh) {
    return cachedChunks;
  }

  await ensureDbConnected();

  const chunks = await KnowledgeChunk.find(
    { documentId: TARGET_DOCUMENT_ID },
    "chunkIndex chapter section content embedding documentId"
  ).lean();

  if (!chunks || chunks.length === 0) {
    console.warn(`[Retriever] Warning: No knowledge chunks found for documentId "${TARGET_DOCUMENT_ID}".`);
  }

  cachedChunks = chunks;
  return cachedChunks;
}

/**
 * Clears the in-memory chunks cache.
 */
function clearCache() {
  cachedChunks = null;
}

/**
 * Retrieves top-K relevant knowledge chunks for a query using cosine similarity.
 * @param {string} query - The user question or search phrase.
 * @param {object} [options={}] - Retrieval configuration.
 * @param {number} [options.topK=5] - Number of results to return.
 * @param {number} [options.minScore] - Optional minimum similarity threshold.
 * @param {boolean} [options.refreshCache=false] - Whether to reload chunks from DB.
 * @returns {Promise<Array<{ chunkIndex: number, chapter: string, section: string, similarity: number, content: string }>>}
 */
async function retrieveRelevantChunks(query, options = {}) {
  if (!query || typeof query !== "string" || query.trim().length === 0) {
    throw new Error("Query must be a non-empty string.");
  }

  const topK = typeof options.topK === "number" && options.topK > 0 ? options.topK : 5;
  const refreshCache = Boolean(options.refreshCache);
  const minScore = typeof options.minScore === "number" ? options.minScore : null;

  // 1. Generate 768-dimensional query vector
  const queryEmbedding = await generateQueryEmbedding(query.trim());

  if (!Array.isArray(queryEmbedding) || queryEmbedding.length !== TARGET_DIMENSION) {
    throw new Error(`Invalid query embedding: expected length ${TARGET_DIMENSION}, got ${queryEmbedding ? queryEmbedding.length : 0}.`);
  }

  // 2. Fetch or load cached chunks
  const chunks = await getStoredChunks(refreshCache);
  if (!chunks || chunks.length === 0) {
    return [];
  }

  // 3. Compute cosine similarity for each chunk
  const scoredResults = [];

  for (const chunk of chunks) {
    if (!Array.isArray(chunk.embedding) || chunk.embedding.length !== TARGET_DIMENSION) {
      continue; // Skip malformed or mismatched vector
    }

    const similarity = cosineSimilarity(queryEmbedding, chunk.embedding);

    scoredResults.push({
      chunkIndex: chunk.chunkIndex,
      chapter: chunk.chapter,
      section: chunk.section,
      similarity: parseFloat(similarity.toFixed(4)),
      content: chunk.content,
    });
  }

  // 4. Sort in descending order of similarity
  scoredResults.sort((a, b) => b.similarity - a.similarity);

  // 5. Apply minScore threshold only if explicitly specified
  let filteredResults = scoredResults;
  if (minScore !== null) {
    filteredResults = scoredResults.filter((r) => r.similarity >= minScore);
  }

  // 6. Return top K results without embedding arrays
  return filteredResults.slice(0, topK);
}

module.exports = {
  retrieveRelevantChunks,
  cosineSimilarity,
  getStoredChunks,
  clearCache,
  TARGET_DOCUMENT_ID,
};

