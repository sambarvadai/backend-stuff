import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import File from '../models/file.js';
import s3 from '../config/r2.js';
export default async function uploadRoutes(app) {
    //Upload a file
    app.post('/upload', async (req, res) => {
        const data = await req.file();
        const buffer = await data.toBuffer();
        const key = `uploads/${randomUUID()}-${data.filename}`;
        await s3.send(new PutObjectCommand({
            Bucket: process.env.CLOUDFLARE_BUCKET_NAME,
            Key: key,
            Body: buffer,
            ContentType: data.mimetype
        }));
        const file = await File.create({
            filename: key,
            original_file_name: data.filename,
            mimetype: data.mimetype,
            filesize: buffer.length,
            file_uri: `${process.env.CLOUDFLARE_PUBLIC_URL}/${key}`,
            r2Key: key
        })
        return res.send({id:file._id,url:file.file_uri})
    })
    //Get files
    app.get('/getAllFiles', async (req, res) => {
        const files = await File.find().sort({ uploadedAt: -1 })
        return res.send(files);
    })
    app.get('/files/:id', async (req, res) => {
        const file = await File.findById(req.params.id);
        if (!file) {
            return res.code(404).send({error:'File not found on server'})
        }
        return res.send(file);
    })
    //Delete a file
    app.delete('/files/:id', async (req, res) => {
        const file = await File.findById(req.params.id);
         if (!file) {
            return res.code(404).send({error:'File not found on server'})
        }
        await s3.send(new DeleteObjectCommand({
            Bucket: process.env.CLOUDFLARE_BUCKET_NAME,
            Key: file.r2Key
        }))
        await File.findByIdAndDelete(req.params.id)
        return res.send({message:'File deleted successfully!'})

    })
}