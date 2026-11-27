/**
 * backend/rag/chunker.js
 * 
 * Performs semantic, section-aware chunking on parsed DOCX sections.
 * 
 * Token Estimation Note:
 * In accordance with standard NLP guidelines without an external tokenizer library,
 * token counts are approximated using the standard ratio: 1 token ≈ 0.75 words
 * (i.e. tokenCount ≈ Math.ceil(wordCount * 1.33)).
 * Target chunk size: 350 - 500 tokens (~260 - 375 words).
 * Target overlap: ~50 tokens (~38 words).
 */

const TARGET_MAX_WORDS = 375; // ~500 tokens
const TARGET_OVERLAP_WORDS = 38; // ~50 tokens

/**
 * Splits an array of text paragraphs into overlapping word slices.
 * @param {string[]} paragraphs 
 * @param {number} maxWords 
 * @param {number} overlapWords 
 * @returns {string[]}
 */
function splitParagraphsWithOverlap(paragraphs, maxWords = TARGET_MAX_WORDS, overlapWords = TARGET_OVERLAP_WORDS) {
  const fullText = paragraphs.join("\n\n");
  const words = fullText.split(/\s+/).filter(Boolean);

  if (words.length <= maxWords) {
    return [fullText];
  }

  const chunks = [];
  let startIndex = 0;

  while (startIndex < words.length) {
    const endIndex = Math.min(startIndex + maxWords, words.length);
    const chunkWords = words.slice(startIndex, endIndex);
    chunks.push(chunkWords.join(" "));

    if (endIndex >= words.length) {
      break;
    }
    // Slide forward by (maxWords - overlapWords)
    startIndex += maxWords - overlapWords;
  }

  return chunks;
}

/**
 * Generates section-aware chunks from parsed document sections.
 * @param {Array<{ chapter: string, section: string, paragraphs: string[] }>} sections 
 * @param {string} documentId 
 * @param {string} documentName 
 * @returns {Array<object>}
 */
function generateChunks(sections, documentId = "DOC-NIVRA-KB-V1", documentName = "Nivra_Knowledge_Base_v1.docx") {
  const chunks = [];
  let chunkIndex = 0;

  for (const sec of sections) {
    const rawParagraphs = sec.paragraphs.filter((p) => p && p.trim().length > 0);
    if (rawParagraphs.length === 0) continue;

    // Split oversized sections if necessary while preserving section cohesion
    const textSlices = splitParagraphsWithOverlap(rawParagraphs, TARGET_MAX_WORDS, TARGET_OVERLAP_WORDS);

    for (const slice of textSlices) {
      // Prepend chapter and section headings to maximize retrieval grounding
      const formattedContent = `[${sec.chapter} | ${sec.section}]\n\n${slice.trim()}`;
      const words = formattedContent.split(/\s+/).filter(Boolean);

      chunks.push({
        documentId,
        documentName,
        chapter: sec.chapter,
        section: sec.section,
        chunkIndex,
        content: formattedContent,
        wordCount: words.length,
        charCount: formattedContent.length,
      });

      chunkIndex++;
    }
  }

  return chunks;
}

module.exports = {
  generateChunks,
  TARGET_MAX_WORDS,
  TARGET_OVERLAP_WORDS,
};

