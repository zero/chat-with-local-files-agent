import { NextRequest, NextResponse } from "next/server";
import { initDatabase, getFiles, deleteFile, getFileById } from "@/lib/db";
import fs from "fs/promises";

export async function GET() {
  try {
    await initDatabase();
    const files = await getFiles();
    return NextResponse.json({ files });
  } catch (error) {
    console.error("Error fetching files:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch files" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await initDatabase();

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "File ID is required" },
        { status: 400 }
      );
    }

    const file = await getFileById(id);
    if (!file) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    // Delete from database (cascades to documents)
    await deleteFile(id);

    // Delete physical file
    try {
      await fs.unlink(file.path);
    } catch {
      // File may already be deleted, ignore
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting file:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete file" },
      { status: 500 }
    );
  }
}
