import { WorkflowHealth, WorkflowExecutionStatus } from "@/types";
import { formatRelativeTime } from "@/lib/format";

interface WorkflowStatusProps {
  workflows: WorkflowHealth[];
  loading: boolean;
}

const STATUS_STYLES: Record<
  WorkflowExecutionStatus,
  { border: string; dot: string; label: string; labelText: string }
> = {
  success: {
    border: "border-green-800",
    dot: "bg-green-500",
    label: "text-green-400",
    labelText: "Last run succeeded",
  },
  error: {
    border: "border-red-700",
    dot: "bg-red-500",
    label: "text-red-400",
    labelText: "Last run failed",
  },
  running: {
    border: "border-yellow-700",
    dot: "bg-yellow-500 animate-pulse",
    label: "text-yellow-400",
    labelText: "Currently running",
  },
  unknown: {
    border: "border-gray-800",
    dot: "bg-gray-600",
    label: "text-gray-500",
    labelText: "No executions found",
  },
};

export default function WorkflowStatus({ workflows, loading }: WorkflowStatusProps) {
  if (loading) {
    return (
      <section aria-label="Workflow status" aria-busy="true">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-gray-800" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Workflow status">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {workflows.map((wf) => {
          const styles = STATUS_STYLES[wf.status];
          return (
            <div
              key={wf.workflowName}
              className={`rounded-xl border bg-gray-900 p-4 ${styles.border}`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${styles.dot}`}
                  aria-hidden="true"
                />
                <span className="text-sm font-medium text-white">{wf.workflowName}</span>
              </div>

              <p className={`mt-2 text-xs ${styles.label}`}>{styles.labelText}</p>

              {wf.lastRunAt && (
                <p className="mt-1 text-xs text-gray-500">
                  {formatRelativeTime(wf.lastRunAt)}
                </p>
              )}

              {wf.status === "error" && wf.errorMessage && (
                <p
                  className="mt-1 truncate text-xs italic text-red-400"
                  title={wf.errorMessage}
                >
                  {wf.errorMessage}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
