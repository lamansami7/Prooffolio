import {
  BookText,
  Camera,
  ClipboardCheck,
  ExternalLink,
  FileCheck2,
  Rocket,
  StickyNote,
  Tag,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { EvidenceType } from "@/lib/types";

export const EVIDENCE_TYPES: {
  value: EvidenceType;
  label: string;
  description: string;
  icon: typeof Camera;
}[] = [
  {
    value: "screenshot",
    label: "Screenshot",
    description: "A capture of the interface or output",
    icon: Camera,
  },
  {
    value: "documentation",
    label: "Documentation",
    description: "Design notes, README or architecture write-up",
    icon: BookText,
  },
  {
    value: "test_report",
    label: "Test report",
    description: "CI output, coverage report or manual test log",
    icon: ClipboardCheck,
  },
  {
    value: "release",
    label: "Release",
    description: "A tagged release, changelog or deployed version",
    icon: Tag,
  },
  {
    value: "demo",
    label: "Demo",
    description: "A live deployment or recording",
    icon: ExternalLink,
  },
  {
    value: "deployment",
    label: "Deployment",
    description: "Where and how the project runs",
    icon: Rocket,
  },
  {
    value: "note",
    label: "Note",
    description: "A written development note, no link required",
    icon: StickyNote,
  },
];

export function evidenceTypeConfig(type: EvidenceType) {
  return (
    EVIDENCE_TYPES.find((item) => item.value === type) ?? EVIDENCE_TYPES[EVIDENCE_TYPES.length - 1]!
  );
}

export function EvidenceTypeBadge({ type }: { type: EvidenceType }) {
  const config = evidenceTypeConfig(type);
  const Icon = config.icon;
  return (
    <Badge variant="neutral">
      <Icon className="size-3" aria-hidden="true" />
      {config.label}
    </Badge>
  );
}

export function FileCheckBadge() {
  return (
    <Badge variant="success">
      <FileCheck2 className="size-3" aria-hidden="true" />
      File attached
    </Badge>
  );
}
