import { NextRequest, NextResponse } from "next/server";

const BUFFER_API = "https://api.bufferapp.com/1";
const ORGANIZATION_ID = "63c2cabec9fe6c0c53134ce6";
const LINKEDIN_CHANNEL_ID = "68ab9e893d2fbc20d49b1f9b";

export async function POST(req: NextRequest) {
  try {
    const { postText, imageUrl } = await req.json();

    if (!postText?.trim()) {
      return NextResponse.json({ error: "postText is required" }, { status: 400 });
    }

    const token = process.env.BUFFER_ACCESS_TOKEN;
    if (!token) {
      return NextResponse.json({ error: "Missing BUFFER_ACCESS_TOKEN" }, { status: 500 });
    }

    // Try the Ideas endpoint first (Buffer Publish API v1)
    const ideaRes = await fetch(`${BUFFER_API}/ideas.json`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        access_token: token,
        text: postText,
        organization_id: ORGANIZATION_ID,
        ...(imageUrl ? { media_link: imageUrl } : {}),
      }),
    });

    if (ideaRes.ok) {
      const data = await ideaRes.json();
      return NextResponse.json({
        bufferIdeaId: data.id || data._id,
        bufferIdeaUrl: `https://publish.buffer.com/ideas`,
      });
    }

    // Fall back to /updates/create.json with now=false (queued, not scheduled)
    console.warn("Ideas endpoint failed, falling back to updates/create:", await ideaRes.text());

    const updateBody = new URLSearchParams({
      access_token: token,
      text: postText,
      "profile_ids[]": LINKEDIN_CHANNEL_ID,
      now: "false",
      shorten: "false",
      ...(imageUrl ? { "media[photo]": imageUrl, "media[thumbnail]": imageUrl } : {}),
    });

    const updateRes = await fetch(`${BUFFER_API}/updates/create.json`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: updateBody,
    });

    if (!updateRes.ok) {
      const text = await updateRes.text();
      console.error("Buffer updates/create error:", updateRes.status, text);
      return NextResponse.json(
        { error: `Buffer publish failed: ${updateRes.status} ${text}` },
        { status: 500 }
      );
    }

    const updateData = await updateRes.json();
    const updateId = updateData.updates?.[0]?.id;

    return NextResponse.json({
      bufferIdeaId: updateId,
      bufferIdeaUrl: `https://publish.buffer.com/`,
    });
  } catch (err: unknown) {
    console.error("Buffer publish error:", err);
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
