import { WorkflowHealth, WorkflowExecutionStatus } from "@/types";

type Json = Record<string, unknown>;

/**
 * Default name prefix for the automation "paths". Any n8n workflow whose name
 * starts with this (e.g. "Path 1 - Match Preview", "Path 2 - FIFA Commentary")
 * is watched automatically — so adding "Path 3 - …" in n8n needs NO code change.
 * Override with N8N_WORKFLOW_PREFIX.
 */
const DEFAULT_PATH_PREFIX = "Path ";

/**
 * Non-path workflows we still want on the dashboard, watched by exact name.
 * Override with N8N_EXTRA_WORKFLOWS (comma-separated).
 */
const DEFAULT_EXTRA_WORKFLOWS = ["View Count Tracker"];

function parseList(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Extract the trailing number from a "Path N - …" name for ordering, so paths
 * render 1, 2, 3 … regardless of the order n8n returns them. Non-matching names
 * sort to the end.
 */
function pathOrder(name: string, prefix: string): number {
  const match = name.slice(prefix.length).match(/^\s*(\d+)/);
  return match ? parseInt(match[1], 10) : Number.MAX_SAFE_INTEGER;
}

/**
 * Decide which workflow names to watch, given every workflow that exists in n8n.
 *
 * Resolution order:
 *  1. N8N_WATCHED_WORKFLOWS — if set, an explicit comma-separated allow-list
 *     (full manual control; nothing is auto-discovered).
 *  2. Otherwise: auto-discover every workflow whose name starts with the path
 *     prefix (default "Path "), plus the configured extras. New paths appear on
 *     their own; junk/test workflows like "My workflow" are ignored.
 *
 * Only published (active) workflows reach this function — the caller filters the
 * candidate set to active workflows first, so a paused/unpublished path is hidden
 * from the health board until it's published again.
 */
function resolveWatchedNames(allNames: string[]): string[] {
  const explicit = parseList(process.env.N8N_WATCHED_WORKFLOWS);
  if (explicit.length > 0) return explicit;

  const prefix = process.env.N8N_WORKFLOW_PREFIX ?? DEFAULT_PATH_PREFIX;
  const extras = process.env.N8N_EXTRA_WORKFLOWS
    ? parseList(process.env.N8N_EXTRA_WORKFLOWS)
    : DEFAULT_EXTRA_WORKFLOWS;

  const paths = allNames
    .filter((name) => name.startsWith(prefix))
    .sort((a, b) => pathOrder(a, prefix) - pathOrder(b, prefix));

  // Keep extras in their configured order, only if they actually exist in n8n,
  // and never duplicate one already matched by the prefix.
  const extrasPresent = extras.filter(
    (name) => allNames.includes(name) && !name.startsWith(prefix),
  );

  return [...paths, ...extrasPresent];
}

function n8nHeaders(): HeadersInit {
  return { "X-N8N-API-KEY": process.env.N8N_API_KEY! };
}

function mapStatus(raw: unknown): WorkflowExecutionStatus {
  return raw === "success" || raw === "error" || raw === "running"
    ? raw
    : "unknown";
}

interface WorkflowMeta {
  name: string;
  id: string;
  active: boolean;
}

/**
 * Fetch the (name, id, active) metadata for all workflows. The executions
 * endpoint only returns `workflowId` (not a name) when `includeData=false`, so we
 * need the name->id mapping to match executions back to the workflows we care
 * about; `active` lets the caller hide unpublished workflows.
 */
async function getWorkflows(base: string): Promise<WorkflowMeta[]> {
  const res = await fetch(`${base}/api/v1/workflows`, {
    headers: n8nHeaders(),
    next: { revalidate: 0 },
  });
  if (!res.ok) throw new Error(`n8n workflows API error: ${res.status}`);

  const data = await res.json();
  const workflows: Json[] = data.data ?? [];

  const result: WorkflowMeta[] = [];
  for (const wf of workflows) {
    const name = wf.name as string | undefined;
    const id = wf.id as string | undefined;
    if (name && id) result.push({ name, id, active: wf.active === true });
  }
  return result;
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
 * Fetch the latest execution health for every watched n8n workflow. The watched
 * set is resolved dynamically from the workflows that exist in n8n (see
 * resolveWatchedNames), so newly added paths surface without a code change.
 * Pulls the 100 most recent executions, keeps the newest per workflow id, then
 * resolves names and (for failures) error messages.
 */
export async function getWorkflowHealth(): Promise<WorkflowHealth[]> {
  const base = process.env.N8N_BASE_URL!;

  const workflows = await getWorkflows(base);
  const nameToId = new Map(workflows.map((wf) => [wf.name, wf.id]));
  // Only published (active) workflows are shown — resolve the watched set against
  // every workflow, then drop any that aren't currently active.
  const activeNames = new Set(workflows.filter((wf) => wf.active).map((wf) => wf.name));
  const watched = resolveWatchedNames([...nameToId.keys()]).filter((name) =>
    activeNames.has(name),
  );

  // Pull a generous window so a high-frequency workflow (e.g. View Count Tracker)
  // can't push a quieter path's latest execution out of range as more paths are
  // added. 250 is n8n's per-page max.
  const url = new URL(`${base}/api/v1/executions`);
  url.searchParams.set("limit", "250");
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
    watched.map(async (name): Promise<WorkflowHealth> => {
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
