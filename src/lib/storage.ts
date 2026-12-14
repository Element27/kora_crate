import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";

export const STORAGE_LIMITS = {
  zipMaxBytes: 250 * 1024 * 1024, // 250 MB
  imageMaxBytes: 5 * 1024 * 1024, // 5 MB
  audioMaxBytes: 10 * 1024 * 1024, // 10 MB
  downloadTtlSeconds: 900, // 15 minutes (NFR-1)
} as const;

export type UploadAssetKind = "zip" | "image" | "audio";

const ALLOWED_MIME_TYPES: Record<UploadAssetKind, readonly string[]> = {
  zip: [
    "application/zip",
    "application/x-zip-compressed",
    "multipart/x-zip",
  ],
  image: ["image/png", "image/jpeg", "image/gif", "image/webp"],
  audio: ["audio/mpeg", "audio/mp3", "audio/ogg"],
};

const SUPABASE_PRIVATE_BUCKET =
  process.env.STORAGE_PRIVATE_BUCKET || "koracrate-private-zips";
const SUPABASE_PUBLIC_BUCKET =
  process.env.STORAGE_PUBLIC_BUCKET || "koracrate-public-previews";

function hasS3Credentials(): boolean {
  return Boolean(
    process.env.STORAGE_ENDPOINT &&
      process.env.STORAGE_ACCESS_KEY_ID &&
      process.env.STORAGE_SECRET_ACCESS_KEY &&
      process.env.STORAGE_PRIVATE_BUCKET &&
      process.env.STORAGE_PUBLIC_BUCKET
  );
}

function getS3Client(): S3Client {
  const endpoint = process.env.STORAGE_ENDPOINT!;
  const accessKeyId = process.env.STORAGE_ACCESS_KEY_ID!;
  const secretAccessKey = process.env.STORAGE_SECRET_ACCESS_KEY!;
  const region = process.env.STORAGE_REGION ?? "auto";

  return new S3Client({
    region,
    endpoint,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

function getS3Buckets() {
  const privateBucket = process.env.STORAGE_PRIVATE_BUCKET!;
  const publicBucket = process.env.STORAGE_PUBLIC_BUCKET!;
  const publicCdnUrl = process.env.STORAGE_PUBLIC_CDN_URL?.replace(/\/+$/, "");
  return { privateBucket, publicBucket, publicCdnUrl };
}

export function validateUploadSpec(params: {
  kind: UploadAssetKind;
  contentType: string;
  sizeBytes: number;
}) {
  const { kind, contentType, sizeBytes } = params;

  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    throw new Error("The selected file appears to be empty.");
  }

  const allowed = ALLOWED_MIME_TYPES[kind];
  if (!allowed.includes(contentType.toLowerCase())) {
    if (kind === "zip") {
      throw new Error("Please choose a valid .zip archive file.");
    }
    if (kind === "image") {
      throw new Error("Please choose a PNG, JPG, GIF, or WebP image.");
    }
    throw new Error("Please choose an MP3 or OGG audio file.");
  }

  const maxBytes =
    kind === "zip"
      ? STORAGE_LIMITS.zipMaxBytes
      : kind === "image"
        ? STORAGE_LIMITS.imageMaxBytes
        : STORAGE_LIMITS.audioMaxBytes;

  if (sizeBytes > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    if (kind === "zip") {
      throw new Error(`Your .zip file is too large. Maximum size is ${maxMb} MB.`);
    }
    if (kind === "image") {
      throw new Error(`Each preview image must be ${maxMb} MB or smaller.`);
    }
    throw new Error(`Each audio clip must be ${maxMb} MB or smaller.`);
  }
}

/**
 * Generates a short-lived presigned PUT URL enforcing strict bucket separation:
 * - `.zip` archives go to the private bucket
 * - preview images/audio go to the public CDN bucket
 *
 * Uses S3-compatible R2/B2 when `STORAGE_ENDPOINT` credentials are configured,
 * and falls back to Supabase Storage buckets otherwise.
 */
export async function createPresignedUploadUrl(params: {
  kind: UploadAssetKind;
  objectKey: string;
  contentType: string;
  sizeBytes: number;
  expiresInSeconds?: number;
}) {
  validateUploadSpec({
    kind: params.kind,
    contentType: params.contentType,
    sizeBytes: params.sizeBytes,
  });

  if (hasS3Credentials()) {
    const client = getS3Client();
    const { privateBucket, publicBucket, publicCdnUrl } = getS3Buckets();
    const bucket = params.kind === "zip" ? privateBucket : publicBucket;

    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: params.objectKey,
      ContentType: params.contentType,
      ContentLength: params.sizeBytes,
    });

    const uploadUrl = await getSignedUrl(client, command, {
      expiresIn: Math.min(params.expiresInSeconds ?? 300, 600),
    });

    const publicUrl =
      params.kind === "zip" || !publicCdnUrl
        ? null
        : `${publicCdnUrl}/${params.objectKey.replace(/^\/+/, "")}`;

    return {
      uploadUrl,
      bucket,
      objectKey: params.objectKey,
      publicUrl,
    };
  }

  // Supabase Storage fallback
  const supabase = await createSupabaseServerClient();
  const bucket =
    params.kind === "zip" ? SUPABASE_PRIVATE_BUCKET : SUPABASE_PUBLIC_BUCKET;

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUploadUrl(params.objectKey);

  if (error || !data?.signedUrl) {
    console.error("[storage:presign-upload]", { bucket, error });
    throw new Error(
      "File uploads are temporarily unavailable. Please try again in a moment."
    );
  }

  const publicUrl =
    params.kind === "zip"
      ? null
      : supabase.storage.from(bucket).getPublicUrl(params.objectKey).data
          .publicUrl;

  return {
    uploadUrl: data.signedUrl,
    bucket,
    objectKey: params.objectKey,
    publicUrl,
  };
}

/**
 * Generates a time-limited pre-signed GET URL for a private `.zip` archive.
 * Enforces NFR-1 maximum TTL of 900 seconds (15 minutes).
 */
export async function createPresignedDownloadUrl(params: {
  objectKey: string;
  filename?: string;
  ttlSeconds?: number;
}) {
  const ttl = Math.min(
    Math.max(params.ttlSeconds ?? STORAGE_LIMITS.downloadTtlSeconds, 60),
    STORAGE_LIMITS.downloadTtlSeconds
  );

  if (hasS3Credentials()) {
    const client = getS3Client();
    const { privateBucket } = getS3Buckets();

    const command = new GetObjectCommand({
      Bucket: privateBucket,
      Key: params.objectKey,
      ResponseContentDisposition: params.filename
        ? `attachment; filename="${params.filename.replace(/"/g, "")}"`
        : undefined,
    });

    const downloadUrl = await getSignedUrl(client, command, { expiresIn: ttl });
    return { downloadUrl, expiresInSeconds: ttl };
  }

  // Supabase Storage fallback
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage
    .from(SUPABASE_PRIVATE_BUCKET)
    .createSignedUrl(params.objectKey, ttl, {
      download: params.filename ?? true,
    });

  if (error || !data?.signedUrl) {
    console.error("[storage:presign-download]", error);
    throw new Error(
      "We couldn't prepare your download link right now. Please try again."
    );
  }

  return { downloadUrl: data.signedUrl, expiresInSeconds: ttl };
}

/**
 * Permanently deletes a single private `.zip` object (used in Case A & Case C takedowns).
 */
export async function deletePrivateObject(objectKey: string) {
  if (!objectKey) return;

  if (hasS3Credentials()) {
    const client = getS3Client();
    const { privateBucket } = getS3Buckets();
    await client.send(
      new DeleteObjectCommand({
        Bucket: privateBucket,
        Key: objectKey,
      })
    );
    return;
  }

  const supabase = await createSupabaseServerClient();
  await supabase.storage.from(SUPABASE_PRIVATE_BUCKET).remove([objectKey]);
}

/**
 * Permanently deletes public preview objects (used in Case A zero-claim hard delete).
 */
export async function deletePublicObjects(objectKeys: string[]) {
  const keys = objectKeys.filter(Boolean);
  if (keys.length === 0) return;

  if (hasS3Credentials()) {
    const client = getS3Client();
    const { publicBucket } = getS3Buckets();
    await client.send(
      new DeleteObjectsCommand({
        Bucket: publicBucket,
        Delete: {
          Objects: keys.map((Key) => ({ Key })),
          Quiet: true,
        },
      })
    );
    return;
  }

  const supabase = await createSupabaseServerClient();
  await supabase.storage.from(SUPABASE_PUBLIC_BUCKET).remove(keys);
}
