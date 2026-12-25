// app/api/saveLessonPdf/route.ts

import { NextResponse, NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { requireAllowedUser } from "@/lib/allowedUsers";
import { getAdminStorage } from "@/lib/firebaseAdmin";
import { google } from "googleapis";
import type { JWTInput } from "google-auth-library";
import { Readable } from "stream";

export const runtime = "nodejs";

function getPdfServices() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  const bucketName = process.env.FIREBASE_STORAGE_BUCKET;
  const driveFolderId = process.env.GOOGLE_DRIVE_FOLDER_ID;
  if (!raw || !bucketName || !driveFolderId) {
    throw new Error("PDF保存用のサーバー設定が不足しています");
  }
  const credentials = JSON.parse(raw) as JWTInput;
  if (!credentials.client_email || !credentials.private_key) {
    throw new Error("PDF保存用の認証設定が不完全です");
  }
  credentials.private_key = credentials.private_key.replace(/\\n/g, "\n");
  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/drive.file"],
  });
  return {
    bucket: getAdminStorage().bucket(bucketName),
    drive: google.drive({ version: "v3", auth }),
    driveFolderId,
  };
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const denied = requireAllowedUser(session);
  if (denied) return denied;

  try {
    const formData = await req.formData();
    const fileBlob = formData.get("file");
    if (!(fileBlob instanceof Blob)) {
      return NextResponse.json({ error: "PDFファイルが必要です" }, { status: 400 });
    }

    if (fileBlob.size > 4 * 1024 * 1024) {
      return NextResponse.json({ error: "PDFは4MB以下にしてください" }, { status: 413 });
    }
    if (fileBlob.type !== "application/pdf" || await fileBlob.slice(0, 5).text() !== "%PDF-") {
      return NextResponse.json({ error: "PDF形式のファイルが必要です" }, { status: 400 });
    }
    const { bucket, drive, driveFolderId } = getPdfServices();
    const arrayBuf = await fileBlob.arrayBuffer();
    const buffer   = Buffer.from(arrayBuf);

    const filename = fileBlob instanceof File
      ? fileBlob.name
      : `lessonPdf-${Date.now()}.pdf`;

    await bucket.file(`lessons/${encodeURIComponent(session!.user!.email!)}/${crypto.randomUUID()}.pdf`).save(buffer, {
      contentType: "application/pdf",
    });

    const stream   = Readable.from(buffer);
    const driveRes = await drive.files.create({
      requestBody: {
        name:     filename,
        mimeType: "application/pdf",
        parents:  [driveFolderId],
      },
      media: {
        mimeType: "application/pdf",
        body:     stream,
      },
      fields: "id",
    });

    const fileId    = driveRes.data.id!;
    const driveLink = `https://drive.google.com/file/d/${fileId}/view?usp=sharing`;
    return NextResponse.json({ driveLink });

  } catch (err: any) {
    console.error("saveLessonPdf error:", err);
    return NextResponse.json(
      { error: "PDF保存に失敗しました" },
      { status: 500 }
    );
  }
}
