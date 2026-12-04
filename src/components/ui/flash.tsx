import { Alert } from "@/components/ui/alert";

const MESSAGES: Record<string, { tone: "success" | "info" | "warning" | "danger"; text: string }> =
  {
    created: { tone: "success", text: "Created successfully." },
    updated: { tone: "success", text: "Changes saved." },
    deleted: { tone: "success", text: "Deleted." },
    published: {
      tone: "success",
      text: "Portfolio published. Anyone with the link can now view it.",
    },
    unpublished: {
      tone: "info",
      text: "Portfolio unpublished. The public page is no longer reachable.",
    },
    "project-published": { tone: "success", text: "Project published to your portfolio." },
    "project-unpublished": { tone: "info", text: "Project removed from your public portfolio." },
    "project-archived": { tone: "info", text: "Project archived. You can restore it at any time." },
    "github-connected": {
      tone: "success",
      text: "GitHub connected. Imported repository metadata is labelled as GitHub-sourced.",
    },
    "github-disconnected": {
      tone: "info",
      text: "GitHub disconnected and the stored token was deleted.",
    },
    "github-refreshed": { tone: "success", text: "Repository metadata refreshed from GitHub." },
    "evidence-uploaded": { tone: "success", text: "Evidence saved." },
    "resume-exported": { tone: "success", text: "Resume generated." },
    welcome: {
      tone: "success",
      text: "Welcome to Prooffolio. Add a project to start building your proof.",
    },
  };

/**
 * Small flashed message rendered from a `?flash=` search param.
 * Keeps redirect-based flows (create, publish, delete) informative without JS.
 */
export function FlashMessage({ code }: { code?: string }) {
  if (!code) return null;
  const config = MESSAGES[code];
  if (!config) return null;
  return (
    <Alert tone={config.tone} className="print-hide">
      {config.text}
    </Alert>
  );
}
