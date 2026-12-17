// ============================================
// server.js - Entry Point
// ============================================
// This is where the app starts. It:
//   1. Loads environment variables
//   2. Connects to MongoDB
//   3. Starts the Express server
// ============================================

// Load environment variables FIRST (before anything else uses them)
import "dotenv/config";

import mongoose from "mongoose";
// Import our configured Express app
import app from "./src/app.js";

// Import the database connection function
import connectDB from "./src/config/db.config.js";
import { initializeCompanyMetadata } from "./src/seeds/companyMetadata.js";

// Get the port from .env or use 5000 as default
const PORT = process.env.PORT || 5000;
let httpServer;
let shuttingDown = false;

const shutdown = async (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.info(`Received ${signal}; shutting down.`);
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  await mongoose.disconnect();
};

process.once("SIGTERM", () => {
  shutdown("SIGTERM").catch((error) => {
    console.error("Graceful shutdown failed", { errorName: error.name || "Error" });
    process.exitCode = 1;
  });
});

process.once("SIGINT", () => {
  shutdown("SIGINT").catch((error) => {
    console.error("Graceful shutdown failed", { errorName: error.name || "Error" });
    process.exitCode = 1;
  });
});

// ---- Start the Server ----

const startServer = async () => {
  try {
    // Step 1: Connect to MongoDB (wait until connected)
    await connectDB();

    // Step 2: Ensure canonical company metadata exists before serving requests
    await initializeCompanyMetadata();

    // Step 3: Start listening for HTTP requests
    httpServer = app.listen(PORT, () => {
      console.error(`\n Server is running on port ${PORT}`);
      console.error(` Environment: ${process.env.NODE_ENV || "development"}\n`);
    });
    httpServer.on("error", (error) => {
      console.error("HTTP server failed to start", {
        errorName: error.name || "Error",
        code: error.code || null,
      });
      process.exitCode = 1;
    });
  } catch (error) {
    // If anything fails, log the error and exit
    console.error("Failed to start server", {
      errorName: error.name || "Error",
      code: error.code || null,
    });
    process.exit(1);
  }
};

// Call the function to start everything
startServer();
