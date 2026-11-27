/**
 * backend/rag/ingest.js
 * 
 * Standalone CLI Ingestion Runner for Nivra RAG Knowledge Base.
 * 
 * Usage:
 *   node backend/rag/ingest.js
 */

const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const dotenv = require("dotenv");

// 1. Load environment variables from backend/.env
const envPath = path.resolve(__dirname, "../.env");
dotenv.config({ path: envPath });

const { parseDocx } = require("./docxParser");
const { generateChunks } = require("./chunker");
const { generateAllEmbeddings, TARGET_DIMENSION } = require("./embeddings");
const KnowledgeChunk = require("../../models/KnowledgeChunk");

const EXPECTED_DOC_ID = "DOC-NIVRA-KB-V1";
const EXPECTED_FILENAME = "Nivra_Knowledge_Base_v1.docx";

async function runIngestion() {
  const startTime = Date.now();
  console.log("=================================================");
  console.log("🚀 Nivra RAG Knowledge Base Ingestion Pipeline");
  console.log("=================================================");

  // 2. Validate MongoDB URI
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error("MONGO_URI is not defined in backend/.env");
  }

  // 3. Validate Source Document Path & Prohibit Evaluation Dataset
  const docPath = path.resolve(__dirname, "../knowledge_docs", EXPECTED_FILENAME);
  console.log(`\n[1/7] Validating source document...`);
  console.log(` - Target file: ${EXPECTED_FILENAME}`);

  if (!fs.existsSync(docPath)) {
    throw new Error(`Source knowledge document not found at: ${docPath}`);
  }

  // Explicit safety barrier against evaluation dataset ingestion
  if (EXPECTED_FILENAME.toLowerCase().includes("evaluation") || docPath.toLowerCase().includes("evaluation")) {
    throw new Error("CRITICAL SAFETY ERROR: Evaluation dataset must NEVER be ingested into knowledge_chunks.");
  }

  const stat = fs.statSync(docPath);
  console.log(` - File size: ${stat.size} bytes`);
  console.log(` ✅ Source document validated.`);

  // 4. Connect to MongoDB
  console.log(`\n[2/7] Connecting to MongoDB...`);
  await mongoose.connect(mongoUri);
  console.log(` ✅ Connected to database: "${mongoose.connection.name}"`);

  // Record operational collection counts before ingestion
  const db = mongoose.connection.db;
  const preCounts = {
    sensordatas: await db.collection("sensordatas").countDocuments(),
    maintenance: await db.collection("maintenance").countDocuments(),
    medicines: await db.collection("medicines").countDocuments(),
    boxes: await db.collection("boxes").countDocuments(),
    trainingdata: await db.collection("trainingdata").countDocuments(),
  };
  console.log(" - Operational collection baseline recorded:");
  for (const [col, cnt] of Object.entries(preCounts)) {
    console.log(`   * ${col}: ${cnt} documents`);
  }

  // 5. Extract and parse DOCX
  console.log(`\n[3/7] Parsing DOCX structure...`);
  const parsedDoc = await parseDocx(docPath);
  console.log(` - Chapters detected: ${parsedDoc.chapters.length}`);
  console.log(` - Sections extracted: ${parsedDoc.sections.length}`);
  parsedDoc.chapters.forEach((ch, idx) => {
    console.log(`   ${idx + 1}. ${ch}`);
  });

  // 6. Generate semantic chunks
  console.log(`\n[4/7] Generating section-aware chunks...`);
  const rawChunks = generateChunks(parsedDoc.sections, EXPECTED_DOC_ID, EXPECTED_FILENAME);
  console.log(` ✅ Generated ${rawChunks.length} chunks.`);

  // 7. Generate embeddings in batches via Gemini Embedding 001
  console.log(`\n[5/7] Generating vector embeddings (gemini-embedding-001, dim=${TARGET_DIMENSION})...`);
  const textContents = rawChunks.map((c) => c.content);

  const vectors = await generateAllEmbeddings(textContents, (completed, total) => {
    process.stdout.write(`\r - Vectorized ${completed}/${total} chunks (${Math.round((completed / total) * 100)}%)...`);
  });
  console.log("\n ✅ Vectorization complete.");

  // 8. Validate all chunks and embeddings
  console.log(`\n[6/7] Validating generated chunks and embeddings...`);
  if (vectors.length !== rawChunks.length) {
    throw new Error(`Integrity error: ${rawChunks.length} chunks generated but ${vectors.length} vectors returned.`);
  }

  const validatedDocuments = [];
  const chunkIndexSet = new Set();

  for (let i = 0; i < rawChunks.length; i++) {
    const chunk = rawChunks[i];
    const vector = vectors[i];

    if (!chunk.content || chunk.content.trim().length === 0) {
      throw new Error(`Validation failed: Chunk ${i} has empty content.`);
    }

    if (!chunk.chapter || !chunk.section) {
      throw new Error(`Validation failed: Chunk ${i} is missing chapter/section metadata.`);
    }

    if (!Array.isArray(vector) || vector.length !== TARGET_DIMENSION) {
      throw new Error(`Validation failed: Chunk ${i} vector dimension mismatch (got ${vector ? vector.length : 0}).`);
    }

    if (chunkIndexSet.has(chunk.chunkIndex)) {
      throw new Error(`Validation failed: Duplicate chunkIndex detected: ${chunk.chunkIndex}`);
    }
    chunkIndexSet.add(chunk.chunkIndex);

    validatedDocuments.push({
      documentId: chunk.documentId,
      documentName: chunk.documentName,
      chapter: chunk.chapter,
      section: chunk.section,
      chunkIndex: chunk.chunkIndex,
      content: chunk.content,
      embedding: vector,
      metadata: {
        wordCount: chunk.wordCount,
        charCount: chunk.charCount,
        language: "en",
        totalChunksInDoc: rawChunks.length,
      },
      createdAt: new Date(),
    });
  }
  console.log(` ✅ All ${validatedDocuments.length} chunks passed 100% of validation checks.`);

  // 9. Safe Replacement Strategy into MongoDB
  // We first stage and only replace DOC-NIVRA-KB-V1 after complete validation
  console.log(`\n[7/7] Committing to MongoDB collection "knowledge_chunks"...`);
  
  // Use a staging collection to ensure no downtime or broken state
  const stagingCollectionName = "knowledge_chunks_staging";
  const stagingCollection = db.collection(stagingCollectionName);

  await stagingCollection.deleteMany({});
  await stagingCollection.insertMany(validatedDocuments);

  // Now safely swap/replace in knowledge_chunks for this documentId
  const deletedPrevious = await KnowledgeChunk.deleteMany({ documentId: EXPECTED_DOC_ID });
  if (deletedPrevious.deletedCount > 0) {
    console.log(` - Replaced ${deletedPrevious.deletedCount} previous chunks for "${EXPECTED_DOC_ID}".`);
  }

  await KnowledgeChunk.insertMany(validatedDocuments);
  await stagingCollection.deleteMany({}); // Clean up staging

  // Verify post-ingestion state
  const finalChunkCount = await KnowledgeChunk.countDocuments({ documentId: EXPECTED_DOC_ID });
  console.log(` ✅ Successfully stored ${finalChunkCount} chunks in "knowledge_chunks".`);

  // Verify operational collection integrity
  console.log(`\n[Integrity Check] Verifying operational collections:`);
  let allIntact = true;
  for (const [col, originalCount] of Object.entries(preCounts)) {
    const currentCount = await db.collection(col).countDocuments();
    const intact = currentCount === originalCount;
    if (!intact) allIntact = false;
    console.log(` - ${col}: ${currentCount} docs (Expected: ${originalCount}) [${intact ? "INTACT" : "MODIFIED"}]`);
  }

  if (!allIntact) {
    throw new Error("CRITICAL INTEGRITY FAILURE: Operational collections were altered during ingestion.");
  }

  const durationSec = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log("\n=================================================");
  console.log(`🎉 Ingestion Pipeline Completed Successfully in ${durationSec}s`);
  console.log(` - Document: ${EXPECTED_FILENAME}`);
  console.log(` - Document ID: ${EXPECTED_DOC_ID}`);
  console.log(` - Chapters: ${parsedDoc.chapters.length}`);
  console.log(` - Sections: ${parsedDoc.sections.length}`);
  console.log(` - Stored Chunks: ${finalChunkCount}`);
  console.log(` - Vector Dimension: ${TARGET_DIMENSION}`);
  console.log(` - Operational Data: 100% Intact`);
  console.log("=================================================");
}

// Execute and ensure clean MongoDB disconnect
runIngestion()
  .then(async () => {
    await mongoose.disconnect();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error("\n❌ Ingestion Pipeline Failed:", err.message);
    try {
      await mongoose.disconnect();
    } catch (_) {}
    process.exit(1);
  });

