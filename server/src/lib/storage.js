// Photo files in S3-compatible storage (Cloudflare R2, Supabase Storage, AWS S3, …). The bucket stays private;
// viewers get short-lived signed links. Returns null when storage isn't configured.
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const LINK_SECONDS = 60 * 60;

export function createStorage(s3) {
  if (!s3) return null;
  const { bucket, endpoint, region, accessKeyId, secretAccessKey, forcePathStyle } = s3;
  const client = new S3Client({
    endpoint,
    region,
    forcePathStyle,
    credentials: { accessKeyId, secretAccessKey },
    // Several S3-compatible services reject the SDK's newer default checksums.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  const { protocol, host, origin } = new URL(endpoint);

  return {
    // Where signed links can point, for the Content Security Policy.
    origins: forcePathStyle ? [origin] : [origin, `${protocol}//${bucket}.${host}`],
    put: (key, body, contentType) => client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType })),
    remove: (key) => client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key })),
    url: (key) => getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: LINK_SECONDS }),
  };
}

/** Deletes files whose database rows are already gone. A failure leaves an unused file behind, so it is logged. */
export async function removeFiles(storage, keys) {
  if (!keys.length) return;
  if (!storage) return console.error("Storage isn't configured; these files were not deleted:", keys);
  const results = await Promise.allSettled(keys.map((key) => storage.remove(key)));
  results.forEach((result, i) => {
    if (result.status === "rejected") console.error(`Couldn't delete ${keys[i]} from storage:`, result.reason);
  });
}
