import 'dotenv/config';
import Fastify from 'fastify';
import multipart from '@fastify/multipart';
import connectDB from './config/db.js';
import uploadRoutes from './routes/upload.js';
import multiPartRoute from './routes/multipart.js';

const app = Fastify({ logger: true })
//app.register(multipart);
app.register(uploadRoutes);
  app.register(multipart, {
    limits: {
      fileSize: 10 * 1024 * 1024  // 10MB
    }
  })
app.register(multiPartRoute);
const start = async () => {
    await connectDB();
    await app.listen({port: process.env.PORT || 3000})
}
start();