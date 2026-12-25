/** Starts the daily catalog update clock when the Node.js server boots. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startScheduler } = await import("./lib/scheduler");
    startScheduler();
    const { warmKnowledgeIndex, warmKnowledgeEmbeddings } = await import("./lib/ai/warmup");
    try {
      warmKnowledgeIndex();
    } catch (error) {
      console.error("ai index", error instanceof Error ? error.name : "error");
    }
    void warmKnowledgeEmbeddings().catch((error: unknown) => {
      console.error("ai embed", error instanceof Error ? error.name : "error");
    });
  }
}
