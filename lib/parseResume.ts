/**
 * Parse a resume file (PDF or DOCX) into plain text.
 */
export async function parseResume(file: File): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer());
  const fileName = file.name.toLowerCase();

  if (fileName.endsWith(".pdf")) {
    return parsePdf(buffer);
  }

  if (fileName.endsWith(".docx") || fileName.endsWith(".doc")) {
    return parseDocx(buffer);
  }

  if (fileName.endsWith(".txt")) {
    return buffer.toString("utf-8");
  }

  throw new Error(
    `Unsupported file type. Please upload a PDF, DOCX, or TXT file.`
  );
}

async function parsePdf(buffer: Buffer): Promise<string> {
  // Dynamic import avoids pdf-parse reading test files at module load time
  const pdfParse = (await import("pdf-parse")).default;
  const result = await pdfParse(buffer);
  return result.text;
}

async function parseDocx(buffer: Buffer): Promise<string> {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}
