import { WorkflowHealth, WorkflowExecutionStatus } from "@/types";

const WATCHED_WORKFLOWS = [
  "Path 1 - Match Preview",
  "Path 2 - FIFA Commentary",
  "View Count Tracker",
];

type Json = Record<string, unknown>;

function n8nHeaders(): HeadersInit {
  return { "X-N8N-API-KEY": process.env.N8N_API_KEY! };
}

function mapStatus(raw: unknown): WorkflowExecutionStatus {
  return raw === "success" || raw === "error" || raw === "running"
    ? raw
    : "unknown";
}

/**
 * Fetch the name -> id mapping for all workflows. The executions endpoint only
 * returns `workflowId` (not a name) when `includeData=false`, so we need this to
 * match executions back to the workflows we care about.
 */
async function getWorkflowNameToId(base: string): Promise<Map<string, string>> {
  const res = await fetch(`${base}/api/v1/workflows`, {
    headers: n8nHeaders(),
    next: { revalidate: 0 },
  });
  if (!res.ok) throw new Error(`n8n workflows API error: ${res.status}`);

  const data = await res.json();
  const workflows: Json[] = data.data ?? [];

  const nameToId = new Map<string, string>();
  for (const wf of workflows) {
    const name = wf.name as string | undefined;
    const id = wf.id as string | undefined;
    if (name && id) nameToId.set(name, id);
  }
  return nameToId;
}

/**
 * Fetch the human-readable error message for a single failed execution.
 * Requires `includeData=true`, so it's only done for executions we already know
 * are errored (at most one per watched workflow).
 */
async function getErrorMessage(base: string, executionId: string): Promise<string> {
  try {
    const res = await fetch(
      `${base}/api/v1/executions/${executionId}?includeData=true`,
      { headers: n8nHeaders(), next: { revalidate: 0 } },
    );
    if (!res.ok) return "Execution failed";

    const detail = await res.json();
    const data = detail.data as Json | undefined;
    const resultData = data?.resultData as Json | undefined;
    const error = resultData?.error as Json | undefined;
    return (error?.message as string) ?? "Execution failed";
  } catch {
    return "Execution failed";
  }
}

/**
 * Fetch the latest execution health for the three watched n8n workflows.
 * Pulls the 100 most recent executions, keeps the newest per workflow id, then
 * resolves names and (for failures) error messages.
 */
export async function getWorkflowHealth(): Promise<WorkflowHealth[]> {
  const base = process.env.N8N_BASE_URL!;

  const nameToId = await getWorkflowNameToId(base);

  const url = new URL(`${base}/api/v1/executions`);
  url.searchParams.set("limit", "100");
  url.searchParams.set("includeData", "false");

  const res = await fetch(url.toString(), {
    headers: n8nHeaders(),
    next: { revalidate: 0 },
  });
  if (!res.ok) throw new Error(`n8n executions API error: ${res.status}`);

  const data = await res.json();
  const executions: Json[] = data.data ?? [];

  // Keep the newest execution per workflow id (by startedAt — don't assume order).
  const latestByWfId = new Map<string, Json>();
  for (const exec of executions) {
    const wfId = exec.workflowId as string | undefined;
    if (!wfId) continue;
    const current = latestByWfId.get(wfId);
    if (
      !current ||
      new Date(exec.startedAt as string).getTime() >
        new Date(current.startedAt as string).getTime()
    ) {
      latestByWfId.set(wfId, exec);
    }
  }

  return Promise.all(
    WATCHED_WORKFLOWS.map(async (name): Promise<WorkflowHealth> => {
      const wfId = nameToId.get(name);
      const exec = wfId ? latestByWfId.get(wfId) : undefined;

      if (!exec) {
        return {
          workflowName: name,
          status: "unknown",
          lastRunAt: null,
          errorMessage: null,
        };
      }

      const status = mapStatus(exec.status);
      const errorMessage =
        status === "error" ? await getErrorMessage(base, exec.id as string) : null;

      return {
        workflowName: name,
        status,
        lastRunAt: (exec.startedAt as string) ?? null,
        errorMessage,
      };
    }),
  );
}
