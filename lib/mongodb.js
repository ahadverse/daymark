import mongoose from "mongoose";
import { setServers } from "node:dns";

const MONGODB_URI = process.env.MONGODB_URI;
const DNS_SERVERS = process.env.DNS_SERVERS
  ?.split(",")
  .map((server) => server.trim())
  .filter(Boolean);

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export default async function connectToDatabase() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    if (!MONGODB_URI) {
      throw new Error("MONGODB_URI is not set. Add it to .env locally or to the Vercel project's environment variables.");
    }
    if (DNS_SERVERS?.length) {
      setServers(DNS_SERVERS);
    }

    cached.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}
