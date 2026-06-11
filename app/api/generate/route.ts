import { NextRequest, NextResponse } from "next/server";
import { PredictionServiceClient, helpers, protos } from "@google-cloud/aiplatform";

type IValue = protos.google.protobuf.IValue;

function buildImagenPrompt(postText: string, override?: string): string {
  if (override) return override;

  const lower = postText.toLowerCase();
  let theme = "abstract geometric composition with flowing angular shapes";

  if (lower.includes("ai") || lower.includes("artificial intelligence") || lower.includes("machine learning")) {
    theme = "abstract neural network pattern with flowing data nodes and connections";
  } else if (lower.includes("design") || lower.includes("ux") || lower.includes("cx") || lower.includes("experience")) {
    theme = "bold typographic grid with layered geometric planes suggesting design systems";
  } else if (lower.includes("global") || lower.includes("world") || lower.includes("international")) {
    theme = "minimalist world map abstraction with geometric meridian lines";
  } else if (lower.includes("team") || lower.includes("people") || lower.includes("culture") || lower.includes("human")) {
    theme = "intersecting geometric forms suggesting collaboration and connection";
  } else if (lower.includes("growth") || lower.includes("strategy") || lower.includes("business")) {
    theme = "ascending geometric shapes with bold diagonal lines suggesting momentum";
  } else if (lower.includes("creative") || lower.includes("innovation") || lower.includes("idea")) {
    theme = "explosive radial burst pattern with layered geometric fragments";
  } else if (lower.includes("data") || lower.includes("insight") || lower.includes("analytics")) {
    theme = "abstract data visualization with flowing bar forms and grid lines";
  }

  return (
    `${theme}. ` +
    `Bold typographic graphic design aesthetic, clean geometric composition. ` +
    `Deep navy background (#060d24), teal accent (#4FC3E8), white forms, with green-to-teal gradient highlights (#7EFFD4 to #4FC3E8). ` +
    `Premium design agency editorial style. No text, no people, no photorealistic elements. ` +
    `Square 1:1 aspect ratio. High contrast, modern, confident.`
  );
}

export async function POST(req: NextRequest) {
  try {
    const { postText, imagePromptOverride } = await req.json();

    if (!postText?.trim()) {
      return NextResponse.json({ error: "postText is required" }, { status: 400 });
    }

    const credentialsJson = process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON;
    const projectId = process.env.GCP_PROJECT_ID;

    if (!credentialsJson || !projectId) {
      return NextResponse.json(
        { error: "Missing GOOGLE_APPLICATION_CREDENTIALS_JSON or GCP_PROJECT_ID" },
        { status: 500 }
      );
    }

    const credentials = JSON.parse(credentialsJson);

    const client = new PredictionServiceClient({
      credentials,
      apiEndpoint: "us-central1-aiplatform.googleapis.com",
    });

    const endpoint = `projects/${projectId}/locations/us-central1/publishers/google/models/imagen-3.0-generate-001`;
    const prompt = buildImagenPrompt(postText, imagePromptOverride);

    const instances = [helpers.toValue({ prompt })] as IValue[];
    const parameters = helpers.toValue({
      sampleCount: 1,
      aspectRatio: "1:1",
      outputMimeType: "image/png",
    }) as IValue;

    // The gRPC client returns a [response, request, metadata] tuple — cast to avoid overload ambiguity
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = (await (client.predict({ endpoint, instances, parameters }) as any)) as [
      { predictions?: { structValue?: { fields?: Record<string, { stringValue?: string }> } }[] },
    ];
    const response = Array.isArray(result) ? result[0] : result;

    const predictions = response.predictions;
    if (!predictions || predictions.length === 0) {
      return NextResponse.json({ error: "No image returned from Imagen" }, { status: 500 });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const prediction = helpers.fromValue(predictions[0] as any) as Record<string, unknown>;
    const base64 = prediction.bytesBase64Encoded as string;

    if (!base64) {
      return NextResponse.json({ error: "No image data in Imagen response" }, { status: 500 });
    }

    return NextResponse.json({ base64, mimeType: "image/png", prompt });
  } catch (err: unknown) {
    console.error("Imagen error:", err);
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
