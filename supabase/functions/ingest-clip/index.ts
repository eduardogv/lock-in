import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-ingest-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const ALLOWED_STATUSES = new Set(["inbox", "reading", "active_projects", "archive"]);

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .trim();
}

function extractMetaTag(html: string, key: string): string | null {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(
      `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
      "i"
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`,
      "i"
    ),
  ];
  for (const re of patterns) {
    const match = html.match(re);
    if (match?.[1]) return decodeHtmlEntities(match[1]);
  }
  return null;
}

async function fetchOpenGraphMetadata(targetUrl: string): Promise<{
  title: string | null;
  description: string | null;
  ogImage: string | null;
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "LockInBot/1.0 (+https://lockin.app)",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    if (!res.ok) return { title: null, description: null, ogImage: null };
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) {
      return { title: null, description: null, ogImage: null };
    }

    const html = (await res.text()).slice(0, 200_000);
    const ogTitle = extractMetaTag(html, "og:title") || extractMetaTag(html, "twitter:title");
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const fallbackTitle = titleMatch?.[1] ? decodeHtmlEntities(titleMatch[1]) : null;
    const description =
      extractMetaTag(html, "og:description") ||
      extractMetaTag(html, "description") ||
      extractMetaTag(html, "twitter:description");
    let ogImage = extractMetaTag(html, "og:image") || extractMetaTag(html, "twitter:image");

    if (ogImage && !ogImage.startsWith("http")) {
      try {
        ogImage = new URL(ogImage, targetUrl).toString();
      } catch {
        ogImage = null;
      }
    }

    return {
      title: ogTitle || fallbackTitle,
      description,
      ogImage,
    };
  } catch {
    return { title: null, description: null, ogImage: null };
  } finally {
    clearTimeout(timer);
  }
}

function extensionFromMime(mime: string): string {
  if (mime.includes("jpeg") || mime.includes("jpg")) return "jpg";
  if (mime.includes("webp")) return "webp";
  if (mime.includes("gif")) return "gif";
  if (mime.includes("heic")) return "heic";
  return "png";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: "Missing Supabase server environment" }, 500);
  }

  const authHeader = req.headers.get("authorization") || "";
  const bearerToken = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const customToken = (req.headers.get("x-ingest-token") || "").trim();
  const token = bearerToken || customToken;

  if (!token) {
    return jsonResponse({ error: "Missing ingest token" }, 401);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("id")
    .eq("ingest_token", token)
    .maybeSingle();

  if (profileError) {
    return jsonResponse({ error: "Profile lookup failed", detail: profileError.message }, 500);
  }
  if (!profile) {
    return jsonResponse({ error: "Invalid ingest token" }, 401);
  }

  const userId = profile.id as string;
  const contentType = (req.headers.get("content-type") || "").toLowerCase();

  let url: string | null = null;
  let title: string | null = null;
  let notes: string | null = null;
  let folderId: string | null = null;
  let folderName: string | null = null;
  let kanbanStatus = "inbox";
  let imageBytes: Uint8Array | null = null;
  let imageMime = "image/png";
  let imageName = "shared-image";

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    const rawFile = form.get("file") || form.get("image");
    if (rawFile instanceof File) {
      imageBytes = new Uint8Array(await rawFile.arrayBuffer());
      imageMime = rawFile.type || "image/png";
      imageName = rawFile.name || "shared-image";
    }
    url = (form.get("url") as string | null)?.trim() || null;
    title = (form.get("title") as string | null)?.trim() || null;
    notes = (form.get("notes") as string | null)?.trim() || null;
    folderId = (form.get("folder_id") as string | null)?.trim() || null;
    folderName = (form.get("folder_name") as string | null)?.trim() || null;
    const rawStatus = (form.get("kanban_status") as string | null)?.trim() || "inbox";
    if (ALLOWED_STATUSES.has(rawStatus)) kanbanStatus = rawStatus;
  } else {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return jsonResponse({ error: "Invalid JSON body" }, 400);
    }
    url = typeof body.url === "string" ? body.url.trim() || null : null;
    title = typeof body.title === "string" ? body.title.trim() || null : null;
    notes = typeof body.notes === "string" ? body.notes.trim() || null : null;
    folderId = typeof body.folder_id === "string" ? body.folder_id.trim() || null : null;
    folderName = typeof body.folder_name === "string" ? body.folder_name.trim() || null : null;
    if (typeof body.kanban_status === "string" && ALLOWED_STATUSES.has(body.kanban_status)) {
      kanbanStatus = body.kanban_status;
    }
    if (typeof body.image_base64 === "string" && body.image_base64.length > 0) {
      const cleaned = body.image_base64.replace(/^data:[^;]+;base64,/, "");
      const binary = atob(cleaned);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      imageBytes = bytes;
      if (typeof body.image_mime === "string") imageMime = body.image_mime;
    }
  }

  // Resolve folder_id by folder_name if provided
  if (!folderId && folderName) {
    const { data: matchedFolder } = await admin
      .from("folders")
      .select("id")
      .eq("user_id", userId)
      .ilike("name", folderName)
      .maybeSingle();
    if (matchedFolder?.id) {
      folderId = matchedFolder.id as string;
    }
  }

  // Image ingestion path
  if (imageBytes && imageBytes.length > 0) {
    const ext = extensionFromMime(imageMime);
    const storagePath = `${userId}/clips/${crypto.randomUUID()}.${ext}`;
    const { error: uploadError } = await admin.storage
      .from("media")
      .upload(storagePath, imageBytes, { contentType: imageMime, upsert: false });

    if (uploadError) {
      return jsonResponse({ error: uploadError.message }, 500);
    }

    const { data: clip, error: insertError } = await admin
      .from("clips")
      .insert({
        user_id: userId,
        folder_id: folderId,
        kind: "image",
        title: title || imageName,
        notes,
        storage_path: storagePath,
        kanban_status: kanbanStatus,
      })
      .select("*")
      .single();

    if (insertError) {
      await admin.storage.from("media").remove([storagePath]);
      return jsonResponse({ error: insertError.message }, 500);
    }

    return jsonResponse({ ok: true, clip }, 201);
  }

  // URL ingestion path
  if (!url) {
    return jsonResponse({ error: "Either url or image file is required" }, 400);
  }

  const extracted = url.match(/https?:\/\/[^\s]+/i);
  if (extracted?.[0]) {
    url = extracted[0];
  }

  let host = "";
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return jsonResponse({ error: "Invalid URL format" }, 400);
  }

  const og = await fetchOpenGraphMetadata(url);

  const { data: clip, error: insertError } = await admin
    .from("clips")
    .insert({
      user_id: userId,
      folder_id: folderId,
      kind: "url",
      title: title || og.title || url,
      url,
      host: host || null,
      short_description: og.description,
      notes,
      og_image_url: og.ogImage,
      kanban_status: kanbanStatus,
    })
    .select("*")
    .single();

  if (insertError) {
    return jsonResponse({ error: insertError.message }, 500);
  }

  return jsonResponse({ ok: true, clip }, 201);
});
