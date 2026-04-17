import { CreateMultipartUploadCommand, UploadPartCommand, CompleteMultipartUploadCommand, AbortMultipartUploadCommand } from '@aws-sdk/client-s3'
import { randomUUID } from 'crypto'
import s3 from '../config/r2.js'
import File from '../models/file.js'

export default async function multiPartRoute(app) {
    //Initiate a multipart-upload
    app.post('/multiupload/init', async (req, res) => {
        const { fileName, mimetype } = req.body
        const key = `uploads/${randomUUID()}-${fileName}`;
        const command = new CreateMultipartUploadCommand({
            Bucket: process.env.CLOUDFLARE_BUCKET_NAME,
            Key: key,
            ContentType: mimetype
        })
        const { UploadId } = await s3.send(command);
        return res.send({uploadId: UploadId, key})
    })
    app.post('/upload/chunk', async (req, res) => {
        const data = await req.file()
        const buffer = await data.toBuffer()
        const { uploadId, key, partNumber } = req.query
        const command = new UploadPartCommand({
            Bucket: process.env.CLOUDFLARE_BUCKET_NAME,
            Key: key,
            UploadId: uploadId,
            PartNumber: parseInt(partNumber),
            Body: buffer
        })
        const { ETag } = await s3.send(command)
        return res.send({ETag,partNumber:parseInt(partNumber)})
    })
    app.post('/upload/complete', async (req, res) => {
        const { uploadId, key, parts, original_file_name, mimetype, filesize } = req.body
        const command = new CompleteMultipartUploadCommand({
            Bucket: process.env.CLOUDFLARE_BUCKET_NAME,
            Key: key,
            UploadId: uploadId,
            MultipartUpload: {
                Parts: parts.map(p=>({ETag:p.ETag, PartNumber:p.partNumber}))
            }
        })
        await s3.send(command)
        const file = await File.create({
            filename: key,
            original_file_name: original_file_name,
            mimetype,
            filesize: filesize,
            url: `${process.env.CLOUDFLARE_PUBLIC_URL}/${key}`,
            r2Key: key
        })
        return res.send({id: file._id, url: file.url})
    })
    app.delete('/upload/abort/:uploadId', async (req, res) => {
        const key = req.query;
        const command = new AbortMultipartUploadCommand({
            Bucket: process.env.CLOUDFLARE_BUCKET_NAME,
            Key: key,
            UploadId: req.params.uploadId
        })
        await s3.send(command)
        return res.send({message:'File deleted successfully'})
    })
}