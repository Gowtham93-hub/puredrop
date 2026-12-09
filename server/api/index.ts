import { createApp } from "../src/app.js";
import { connectDatabase } from "../src/config/db.js";

const app = createApp();

let databaseConnection: Promise<void> | undefined;

export default async function handler(req: any, res: any) {
  try {
    databaseConnection ??= connectDatabase();

    await databaseConnection;

    return app(req, res);
  } catch (error) {
    databaseConnection = undefined;
    console.error("Backend initialization failed:", error);

    return res.status(500).json({
      message: "Backend initialization failed",
    });
  }
}
