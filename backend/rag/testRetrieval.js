/**
 * backend/rag/testRetrieval.js
 * 
 * Standalone CLI Test Tool for Nivra Semantic Vector Retrieval.
 * 
 * Usage:
 *   node backend/rag/testRetrieval.js "What should I do when storage temperature exceeds 8 degrees Celsius?"
 */

const path = require("path");
const mongoose = require("mongoose");
const dotenv = require("dotenv");

// Load environment variables from backend/.env
const envPath = path.resolve(__dirname, "../.env");
dotenv.config({ path: envPath });

const { retrieveRelevantChunks } = require("./retriever");

async function main() {
  const args = process.argv.slice(2);
  const query = args.join(" ").trim() || "What is cold chain management?";

  console.log("================================================================================");
  console.log("🔍 Nivra RAG Semantic Retrieval Engine — Test Tool");
  console.log("================================================================================");
  console.log(`Query: "${query}"\n`);

  if (!process.env.GEMINI_API_KEY) {
    console.error("❌ Error: GEMINI_API_KEY is not configured in backend/.env.");
    process.exit(1);
  }

  if (!process.env.MONGO_URI) {
    console.error("❌ Error: MONGO_URI is not configured in backend/.env.");
    process.exit(1);
  }

  const startTime = Date.now();

  try {
    // Connect to MongoDB
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGO_URI);
    }

    const results = await retrieveRelevantChunks(query, { topK: 5 });
    const elapsedMs = Date.now() - startTime;

    if (!results || results.length === 0) {
      console.log("⚠️ No relevant knowledge chunks found for this query.");
      return;
    }

    console.log(`✅ Retrieved top ${results.length} chunks in ${elapsedMs}ms:\n`);

    results.forEach((res, index) => {
      console.log(`--------------------------------------------------------------------------------`);
      console.log(`Rank #${index + 1} | Similarity: ${res.similarity.toFixed(4)} | Chunk Index: ${res.chunkIndex}`);
      console.log(`Chapter: ${res.chapter}`);
      console.log(`Section: ${res.section}`);
      console.log(`Content Excerpt:`);

      // Clean lines and format excerpt cleanly
      const lines = res.content
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);

      // Skip the prepended header line for preview clarity
      const bodyLines = lines.filter((l) => !l.startsWith("["));
      const excerpt = bodyLines.slice(0, 4).join(" ");
      console.log(`"${excerpt.length > 250 ? excerpt.slice(0, 250) + "..." : excerpt}"`);
    });
    console.log(`--------------------------------------------------------------------------------\n`);
  } catch (error) {
    console.error("❌ Retrieval Error:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

main();

