import mongoose from 'mongoose';
const connectDB = async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to DB successfully");
}
export default connectDB;