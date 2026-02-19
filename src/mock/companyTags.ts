// Lightweight v1 mapping by slug.
// You can later move this to DB or admin panel.
export const COMPANY_TAGS_BY_SLUG: Record<string, string[]> = {
    "two-sum": ["Google", "Amazon", "Meta", "Microsoft", "Uber"],
    "best-time-to-buy-and-sell-stock": ["Amazon", "Google", "Adobe", "Bloomberg"],
    "maximum-subarray": ["Google", "Amazon", "Meta", "Apple"],
    "valid-parentheses": ["Amazon", "Microsoft", "Goldman Sachs"],
    "merge-two-sorted-lists": ["Google", "Amazon", "Meta", "LinkedIn"],
  };
  
  // Fallback tags for unknown problems (optional)
  export const DEFAULT_COMPANY_TAGS = ["Amazon", "Google", "Microsoft", "Meta"];
  