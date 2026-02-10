import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import path from "path";
import fs from "fs/promises";
import { initDatabase, insertFile } from "@/lib/db";
import { addDocuments } from "@/lib/vector-store";
import { loadFile } from "@/lib/loaders";
import { DATA_FILE_EXTENSIONS, SUPPORTED_EXTENSIONS } from "@/types";
import Debug from "debug";

const log = Debug("app:api:upload");

const UPLOADS_DIR = path.join(process.cwd(), "uploads");

async function ensureUploadsDir() {
  try {
    await fs.access(UPLOADS_DIR);
  } catch {
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
  }
}

export async function POST(req: NextRequest) {
  const reqStart = Date.now();
  log("POST /api/upload received");

  try {
    await initDatabase();
    await ensureUploadsDir();

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      log("Bad request: no file provided");
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const ext = path.extname(file.name).toLowerCase();
    log("Upload file: name=%s, size=%d, ext=%s", file.name, file.size, ext);

    if (!SUPPORTED_EXTENSIONS.includes(ext)) {
      log("Unsupported file format: %s", ext);
      return NextResponse.json(
        { error: `Unsupported file format: ${ext}` },
        { status: 400 }
      );
    }

    const fileId = uuidv4();
    const fileName = `${fileId}${ext}`;
    const filePath = path.join(UPLOADS_DIR, fileName);

    // Save file to disk
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await fs.writeFile(filePath, buffer);
    log("File saved to disk: %s", filePath);

    const isDataFile = DATA_FILE_EXTENSIONS.includes(ext);

    // Store file metadata in database
    await insertFile({
      id: fileId,
      name: file.name,
      type: file.type || ext,
      size: file.size,
      path: filePath,
      isDataFile,
    });
    log("File metadata inserted: fileId=%s", fileId);

    // Process file and add to vector store
    try {
      log("Processing file for vector store: fileId=%s", fileId);
      const loadStart = Date.now();
      const documents = await loadFile(filePath);
      log("File loaded: doc_count=%d, elapsed=%dms", documents.length, Date.now() - loadStart);

      const embedStart = Date.now();
      await addDocuments(documents, fileId);
      log("Embeddings generated and stored: elapsed=%dms", Date.now() - embedStart);
    } catch (error) {
      log("Error processing file for vector store: %O", error);
      // Don't fail the upload if vector processing fails
    }

    log("Upload completed: fileId=%s, total_elapsed=%dms", fileId, Date.now() - reqStart);
    return NextResponse.json({
      id: fileId,
      name: file.name,
      type: file.type || ext,
      size: file.size,
      isDataFile,
      uploadedAt: new Date().toISOString(),
    });
  } catch (error) {
    log("Upload error: %O", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Upload failed",
      },
      { status: 500 }
    );
  }
}
