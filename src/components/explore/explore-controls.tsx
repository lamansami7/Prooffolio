import { Search, X } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";

/**
 * Search and filters for the Explore directory.
 *
 * A native GET form: it works without JavaScript, produces shareable URLs and
 * keeps every result page server-rendered from the owner's published data.
 */
export function ExploreControls({
  q,
  technology,
  category,
  technologies,
  categories,
}: {
  q?: string;
  technology?: string;
  category?: string;
  technologies: string[];
  categories: string[];
}) {
  const hasFilters = Boolean(q || technology || category);

  return (
    <form
      action="/explore"
      method="get"
      className="space-y-3"
      role="search"
      aria-label="Search portfolios"
    >
      <div className="grid gap-3 md:grid-cols-[1.8fr_1fr_1fr_auto] md:items-end">
        <div className="space-y-1.5">
          <label htmlFor="explore-q" className="text-fg-muted text-xs font-medium">
            Search
          </label>
          <div className="relative">
            <Search
              className="text-fg-subtle pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2"
              aria-hidden="true"
            />
            <Input
              id="explore-q"
              name="q"
              type="search"
              defaultValue={q ?? ""}
              placeholder="Name, username, project or technology"
              className="pl-9"
              autoComplete="off"
              maxLength={80}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="explore-technology" className="text-fg-muted text-xs font-medium">
            Technology
          </label>
          <Input
            id="explore-technology"
            name="technology"
            list="explore-technologies"
            defaultValue={technology ?? ""}
            placeholder="Any technology"
            autoComplete="off"
            maxLength={60}
          />
          <datalist id="explore-technologies">
            {technologies.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="explore-category" className="text-fg-muted text-xs font-medium">
            Project category
          </label>
          <Select id="explore-category" name="category" defaultValue={category ?? ""}>
            <option value="">Any category</option>
            {categories.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Button type="submit" className="w-full md:w-auto">
            <Search className="size-4" aria-hidden="true" />
            Search
          </Button>
          {hasFilters ? (
            <Link
              href="/explore"
              className="text-fg-muted hover:text-fg inline-flex h-10 items-center gap-1 rounded-lg px-2 text-xs transition-colors"
            >
              <X className="size-3.5" aria-hidden="true" />
              Clear
            </Link>
          ) : null}
        </div>
      </div>
    </form>
  );
}

export const EXPLORE_CATEGORIES = [
  "Web application",
  "Backend service",
  "Developer tooling",
  "Command-line tool",
  "Mobile app",
  "Data engineering",
  "Machine learning",
  "Design tool",
  "Library",
  "Other",
] as const;
