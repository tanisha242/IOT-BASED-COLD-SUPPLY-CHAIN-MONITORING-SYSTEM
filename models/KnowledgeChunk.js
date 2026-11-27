const mongoose = require("mongoose");

const KnowledgeChunkSchema = new mongoose.Schema(
  {
    documentId: {
      type: String,
      required: true,
      index: true,
    },
    documentName: {
      type: String,
      required: true,
    },
    chapter: {
      type: String,
      required: true,
      index: true,
    },
    section: {
      type: String,
      required: true,
    },
    chunkIndex: {
      type: Number,
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    embedding: {
      type: [Number],
      required: true,
      validate: {
        validator: function (v) {
          return Array.isArray(v) && v.length === 768;
        },
        message: (props) =>
          `Embedding vector must contain exactly 768 numbers. Received ${props.value ? props.value.length : 0}.`,
      },
    },
    metadata: {
      wordCount: { type: Number, default: 0 },
      charCount: { type: Number, default: 0 },
      language: { type: String, default: "en" },
      totalChunksInDoc: { type: Number, default: 0 },
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: "knowledge_chunks",
    timestamps: true,
  }
);

KnowledgeChunkSchema.index({ documentId: 1, chunkIndex: 1 });
KnowledgeChunkSchema.index({ documentId: 1, chapter: 1 });

module.exports = mongoose.model("KnowledgeChunk", KnowledgeChunkSchema);

