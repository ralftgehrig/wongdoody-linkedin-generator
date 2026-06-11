import { NextRequest, NextResponse } from "next/server";

const GITHUB_OWNER = "ralftgehrig";
const GITHUB_REPO = "buffer-assets";
const GITHUB_BRANCH = "main";
const ASSET_BASE_PATH = "public/assets";
const PUBLIC_BASE_URL = "https://buffer-assets.vercel.app/assets";

export async function POST(req: NextRequest) {
  try {
    const { base64, mimeType } = await req.json();

    if (!base64) {
      return NextResponse.json({ error: "base64 image data is required" }, { status: 400 });
    }

    const token = process.env.GITHUB_TOKEN;
    if (!token) {
      return NextResponse.json({ error: "Missing GITHUB_TOKEN" }, { status: 500 });
    }

    const ext = mimeType === "image/png" ? "png" : "jpg";
    const timestamp = Date.now();
    const filename = `${timestamp}-linkedin.${ext}`;
    const filePath = `${ASSET_BASE_PATH}/${filename}`;

    const apiUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${filePath}`;

    const body = JSON.stringify({
      message: `Add LinkedIn asset ${filename}`,
      content: base64,
      branch: GITHUB_BRANCH,
    });

    const ghRes = await fetch(apiUrl, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      body,
    });

    if (!ghRes.ok) {
      const text = await ghRes.text();
      console.error("GitHub upload error:", ghRes.status, text);
      return NextResponse.json(
        { error: `GitHub upload failed: ${ghRes.status} ${text}` },
        { status: 500 }
      );
    }

    const imageUrl = `${PUBLIC_BASE_URL}/${filename}`;
    return NextResponse.json({ imageUrl, filename });
  } catch (err: unknown) {
    console.error("Upload error:", err);
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
