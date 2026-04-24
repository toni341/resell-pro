import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const region = process.env.AWS_REGION;
const bucket = process.env.AWS_S3_BUCKET;

if (!region) {
  throw new Error("AWS_REGION is missing.");
}

if (!bucket) {
  throw new Error("AWS_S3_BUCKET is missing.");
}

export const s3Client = new S3Client({
  region,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "",
  },
});

type SignedUploadInput = {
  key: string;
  contentType: string;
  expiresInSeconds?: number;
};

export async function createVideoUploadSignedUrl({
  key,
  contentType,
  expiresInSeconds = 60,
}: SignedUploadInput) {
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(s3Client, command, {
    expiresIn: expiresInSeconds,
  });

  const fileUrl = `https://${bucket}.s3.${region}.amazonaws.com/${key}`;

  return {
    uploadUrl,
    fileUrl,
  };
}
