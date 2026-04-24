import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const bucket = process.env.AWS_S3_BUCKET || process.env.AWS_BUCKET_NAME;

export const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "",
  },
});

export async function uploadImageToS3(key: string, body: Buffer, contentType: string) {
  if (!bucket) throw new Error("AWS_S3_BUCKET/AWS_BUCKET_NAME is missing.");

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: body,
    ContentType: contentType,
  });

  await s3Client.send(command);
  return `https://${bucket}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
}
