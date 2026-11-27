/**
 * backend/rag/docxParser.js
 * 
 * Extracts structured chapters, sections, and paragraphs from the
 * Nivra Knowledge Base DOCX document.
 */

const fs = require("fs");
const path = require("path");
const mammoth = require("mammoth");

/**
 * Parses a DOCX document into structured chapter-section blocks.
 * @param {string} filePath - Absolute or relative path to the DOCX file.
 * @returns {Promise<{ documentName: string, chapters: string[], sections: Array<{ chapter: string, section: string, paragraphs: string[] }> }>}
 */
async function parseDocx(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found at path: ${filePath}`);
  }

  const documentName = path.basename(filePath);
  if (!documentName.toLowerCase().endsWith(".docx")) {
    throw new Error(`Invalid file type. Expected .docx file, got: ${documentName}`);
  }

  const rawResult = await mammoth.extractRawText({ path: filePath });
  const lines = rawResult.value
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  let currentChapter = "Document Overview";
  let currentSection = "General Introduction";
  const chaptersDetected = new Set();
  const structuredSections = [];

  let currentBlock = {
    chapter: currentChapter,
    section: currentSection,
    paragraphs: [],
  };

  for (const line of lines) {
    // Detect Chapter Headings (e.g., "CHAPTER 1: ...", "Chapter 4: ...")
    const chapterMatch = line.match(/^(?:CHAPTER|Chapter)\s+(\d+)[:\s]*(.*)/i);
    if (chapterMatch) {
      if (currentBlock.paragraphs.length > 0) {
        structuredSections.push({ ...currentBlock });
      }

      currentChapter = line.trim();
      chaptersDetected.add(currentChapter);
      currentSection = "Chapter Overview";

      currentBlock = {
        chapter: currentChapter,
        section: currentSection,
        paragraphs: [],
      };
      continue;
    }

    // Detect Section Headings (e.g., "1.1 What is Cold Chain Management?", "10.5 Role of ...")
    const sectionMatch = line.match(/^(\d+\.\d+)\s+(.*)/);
    if (sectionMatch) {
      if (currentBlock.paragraphs.length > 0) {
        structuredSections.push({ ...currentBlock });
      }

      currentSection = line.trim();

      currentBlock = {
        chapter: currentChapter,
        section: currentSection,
        paragraphs: [],
      };
      continue;
    }

    // Regular content paragraph, bullet point, or guideline line
    currentBlock.paragraphs.push(line);
  }

  // Push final remaining block
  if (currentBlock.paragraphs.length > 0) {
    structuredSections.push({ ...currentBlock });
  }

  return {
    documentName,
    chapters: Array.from(chaptersDetected),
    sections: structuredSections,
  };
}

module.exports = { parseDocx };

