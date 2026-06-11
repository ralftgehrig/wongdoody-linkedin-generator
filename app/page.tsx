"use client";

import { useState } from "react";

type Stage = "idle" | "generating" | "uploading" | "publishing" | "done" | "error";

interface PipelineResult {
  imageUrl: string;
  bufferIdeaId?: string;
  bufferIdeaUrl?: string;
}

export default function Home() {
  const [postText, setPostText] = useState("");
  const [imagePromptOverride, setImagePromptOverride] = useState("");
  const [stage, setStage] = useState<Stage>("idle");
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<PipelineResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isLoading = ["generating", "uploading", "publishing"].includes(stage);

  const stageLabel: Record<Stage, string> = {
    idle: "",
    generating: "Generating image with Imagen…",
    uploading: "Uploading to GitHub…",
    publishing: "Publishing to Buffer…",
    done: "Done!",
    error: "Something went wrong",
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!postText.trim()) return;

    setError(null);
    setPreview(null);
    setResult(null);

    try {
      // Step 1 — generate image
      setStage("generating");
      const genRes = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          postText,
          imagePromptOverride: imagePromptOverride.trim() || undefined,
        }),
      });
      if (!genRes.ok) {
        const { error: msg } = await genRes.json();
        throw new Error(msg || "Image generation failed");
      }
      const { base64, mimeType } = await genRes.json();
      const dataUrl = `data:${mimeType};base64,${base64}`;
      setPreview(dataUrl);

      // Step 2 — upload to GitHub
      setStage("uploading");
      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ base64, mimeType }),
      });
      if (!uploadRes.ok) {
        const { error: msg } = await uploadRes.json();
        throw new Error(msg || "GitHub upload failed");
      }
      const { imageUrl } = await uploadRes.json();

      // Step 3 — publish to Buffer
      setStage("publishing");
      const publishRes = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postText, imageUrl }),
      });
      if (!publishRes.ok) {
        const { error: msg } = await publishRes.json();
        throw new Error(msg || "Buffer publish failed");
      }
      const publishData = await publishRes.json();

      setResult({ imageUrl, ...publishData });
      setStage("done");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
      setStage("error");
    }
  }

  return (
    <main className="min-h-screen bg-[#0a0a0a] font-barlow">
      {/* Header */}
      <header className="border-b border-[#1f1f1f] px-6 py-5">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          <span className="text-xl font-bold tracking-tight gradient-teal-text">
            WongDoody
          </span>
          <span className="text-[#333] font-light text-xl">/</span>
          <span className="text-white/70 font-light text-sm">
            LinkedIn Asset Generator
          </span>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-6 py-12 space-y-10">
        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Post textarea */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-white/60 uppercase tracking-widest">
              LinkedIn Post Draft
            </label>
            <textarea
              value={postText}
              onChange={(e) => setPostText(e.target.value)}
              placeholder="Paste your full LinkedIn post here…"
              rows={8}
              required
              disabled={isLoading}
              className="w-full bg-[#111] border border-[#1f1f1f] rounded-lg px-4 py-3 text-white placeholder-white/20 text-sm leading-relaxed resize-none focus:outline-none focus:border-teal/50 focus:ring-1 focus:ring-teal/30 disabled:opacity-50 transition-colors"
            />
          </div>

          {/* Optional image prompt override */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-white/60 uppercase tracking-widest">
              Image Direction{" "}
              <span className="normal-case tracking-normal text-white/30 font-normal">
                (optional override)
              </span>
            </label>
            <input
              type="text"
              value={imagePromptOverride}
              onChange={(e) => setImagePromptOverride(e.target.value)}
              placeholder="e.g. 'abstract geometric pattern suggesting global connectivity'"
              disabled={isLoading}
              className="w-full bg-[#111] border border-[#1f1f1f] rounded-lg px-4 py-3 text-white placeholder-white/20 text-sm focus:outline-none focus:border-teal/50 focus:ring-1 focus:ring-teal/30 disabled:opacity-50 transition-colors"
            />
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={isLoading || !postText.trim()}
            className="w-full py-3.5 px-6 rounded-lg font-semibold text-navy text-sm uppercase tracking-widest gradient-teal disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
          >
            {isLoading ? stageLabel[stage] : "Generate & Publish to Buffer"}
          </button>
        </form>

        {/* Progress indicator */}
        {isLoading && (
          <div className="flex items-center gap-3 text-teal text-sm">
            <Spinner />
            <span>{stageLabel[stage]}</span>
          </div>
        )}

        {/* Error */}
        {stage === "error" && error && (
          <div className="rounded-lg border border-red-900/50 bg-red-950/20 px-4 py-3 text-red-400 text-sm">
            <span className="font-semibold">Error: </span>
            {error}
          </div>
        )}

        {/* Image preview */}
        {preview && (
          <div className="space-y-3">
            <p className="text-sm font-medium text-white/60 uppercase tracking-widest">
              Generated Image
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview}
              alt="Generated LinkedIn asset"
              className="w-full max-w-md rounded-xl border border-[#1f1f1f]"
            />
          </div>
        )}

        {/* Success */}
        {stage === "done" && result && (
          <div className="rounded-xl border border-teal/20 bg-teal/5 px-6 py-5 space-y-3">
            <p className="text-teal font-semibold text-sm uppercase tracking-widest">
              Published to Buffer
            </p>
            <div className="space-y-1 text-sm text-white/70">
              <p>
                <span className="text-white/40">Image URL: </span>
                <a
                  href={result.imageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-teal hover:underline break-all"
                >
                  {result.imageUrl}
                </a>
              </p>
              {result.bufferIdeaId && (
                <p>
                  <span className="text-white/40">Buffer Idea ID: </span>
                  <span className="text-white/80">{result.bufferIdeaId}</span>
                </p>
              )}
              {result.bufferIdeaUrl && (
                <p>
                  <a
                    href={result.bufferIdeaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-teal hover:underline"
                  >
                    Open in Buffer →
                  </a>
                </p>
              )}
            </div>
            <button
              onClick={() => {
                setStage("idle");
                setPreview(null);
                setResult(null);
                setPostText("");
                setImagePromptOverride("");
              }}
              className="mt-2 text-xs text-white/40 hover:text-white/70 underline transition-colors"
            >
              Start over
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

function Spinner() {
  return (
    <svg
      className="animate-spin h-4 w-4 text-teal"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}
