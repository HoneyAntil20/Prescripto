import mongoose from "mongoose";

const connectDB = async () => {
    mongoose.connection.on('connected', () => console.log("Database Connected successfully!"))

    let connectionURI = process.env.MONGODB_URI;

    // Detect if the URI is the default broken/stale Atlas cluster
    const isDefaultStaleURI = connectionURI && connectionURI.includes("cluster0.9wsay.mongodb.net");

    if (!connectionURI || isDefaultStaleURI) {
        console.warn("⚠️ MONGODB_URI in .env is missing or points to the stale/dead default Atlas cluster.");
        console.log("🚀 Automatically spinning up a local, in-memory MongoDB server so the project runs completely offline!");
        try {
            const { MongoMemoryServer } = await import("mongodb-memory-server");
            const mongod = await MongoMemoryServer.create();
            connectionURI = mongod.getUri();
            console.log(`✅ Local In-Memory MongoDB Server started at: ${connectionURI}`);
        } catch (err) {
            console.error("❌ Failed to start In-Memory MongoDB Server:", err.message);
            console.log("Please install a local MongoDB instance or update MONGODB_URI in your backend/.env file.");
            throw err;
        }
    }

    try {
        let finalURI = connectionURI;
        if (connectionURI.startsWith("mongodb")) {
            if (connectionURI.includes("?")) {
                // If it has query parameters, insert '/prescripto' before the '?'
                const parts = connectionURI.split("?");
                const base = parts[0];
                const query = parts[1];
                finalURI = base.endsWith("/") ? `${base}prescripto?${query}` : `${base}/prescripto?${query}`;
            } else {
                finalURI = connectionURI.endsWith("/") ? `${connectionURI}prescripto` : `${connectionURI}/prescripto`;
            }
        }
        await mongoose.connect(finalURI);
    } catch (error) {
        console.error("❌ MongoDB connection error:", error.message);
        if (connectionURI === process.env.MONGODB_URI) {
            console.log("🔄 Retrying with a local In-Memory MongoDB server due to Atlas connection failure...");
            try {
                const { MongoMemoryServer } = await import("mongodb-memory-server");
                const mongod = await MongoMemoryServer.create();
                const inMemoryURI = mongod.getUri();
                console.log(`✅ Local In-Memory MongoDB Server started at: ${inMemoryURI}`);
                await mongoose.connect(inMemoryURI);
            } catch (err) {
                console.error("❌ In-memory MongoDB retry failed:", err.message);
                throw error;
            }
        } else {
            throw error;
        }
    }
}

export default connectDB;