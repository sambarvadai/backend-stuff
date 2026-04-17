import mongoose from 'mongoose';
const mySchema = new mongoose.Schema({
    filename: String,
    original_file_name: String,
    mimeType: String,
    filesize: Number,
    file_uri: String,
    r2Key: String,
    uploadedAt:{type:Date, default:Date.now}
})
export default mongoose.model('File', mySchema)