// This file is the Vercel serverless function entry point
// It re-exports the Hono app so Vercel can serve it as an edge/serverless function
import app from "./_src/index.js"

export default app
