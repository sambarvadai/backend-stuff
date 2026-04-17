import { S3Client } from "@aws-sdk/client-s3";
const s3 = new S3Client({
    region: 'auto',
    endpoint: `https://${process.env.CLOUDFLARE_ACCT_ID}.r2.cloudflarestorage.com`,
    credentials: {
        accessKeyId: process.env.CLOUDFLARE_ACCESSKEY_ID,
        secretAccessKey: process.env.CLOUDFLARE_ACCESSKEY_SECRET,
    }
})
export default s3;