import { existsSync } from "node:fs";
import path from "node:path";
import { guard } from "../../studio/lib.mjs";

const root = path.resolve(import.meta.dirname, "../..");

export default {
  id: "studio-guard",
  async setup(ctx) {
    const directory = ctx.location.directory;
    const studioRoot = existsSync(path.join(directory, "studio", "pipeline.json")) ? directory : root;

    await ctx.tool.hook("execute.before", (event) => {
      if (event.tool !== "subagent") return;
      const { agent, sessionID } = event.input ?? {};
      if (sessionID && agent?.startsWith("studio-")) {
        throw new Error("Each studio step must launch its agent in a new session.");
      }
      // Although V2 starts the child asynchronously, the after hook joins
      // studio children before the launch call returns to the orchestrator.
      guard(studioRoot, agent);
    });

    await ctx.tool.hook("execute.after", async (event) => {
      if (event.tool !== "subagent" || event.status !== "completed" ||
          !event.input?.agent?.startsWith("studio-")) return;

      const sessionID = event.result.metadata?.sessionID;
      if (!sessionID) throw new Error("OpenCode did not return a studio child session ID.");
      await ctx.session.wait({ sessionID });
      const { outcome } = await ctx.session.get({ sessionID });
      if (outcome !== "succeeded") {
        throw new Error(`Studio agent ${event.input.agent} did not finish successfully (${outcome ?? "unknown"}).`);
      }
      event.result.content = `Studio agent ${event.input.agent} finished (session ${sessionID}).`;
      delete event.result.output;
      event.result.metadata.status = "succeeded";
    });
  },
};
