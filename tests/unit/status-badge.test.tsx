// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  MilestoneStatusBadge,
  PROJECT_STATUS_OPTIONS,
  ProjectStatusBadge,
} from "@/components/projects/status-badge";

describe("status badges", () => {
  it("renders a readable label for every project status", () => {
    for (const option of PROJECT_STATUS_OPTIONS) {
      const { unmount } = render(<ProjectStatusBadge status={option.value} />);
      expect(screen.getByText(option.label)).toBeInTheDocument();
      unmount();
    }
  });

  it("pairs the label with a decorative icon rather than relying on colour", () => {
    const { container } = render(<ProjectStatusBadge status="archived" />);

    expect(screen.getByText("Archived")).toBeVisible();
    const icons = container.querySelectorAll("svg");
    expect(icons).toHaveLength(1);
    expect(icons[0]).toHaveAttribute("aria-hidden", "true");
  });

  it("labels milestone statuses with words", () => {
    render(<MilestoneStatusBadge status="in_progress" />);
    expect(screen.getByText("In progress")).toBeVisible();
  });
});
