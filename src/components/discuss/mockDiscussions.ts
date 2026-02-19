import { DiscussionThread } from "./types";

export const mockDiscussions: DiscussionThread[] = [
  {
    id: "d1",
    problemSlug: "trapping-rain-water",
    title: "Two pointer intuition explanation",
    content:
      "The key insight is comparing leftMax and rightMax instead of heights directly.",
    tag: "approach",
    author: "nitin",
    votes: 12,
    replies: [
      {
        id: "r1",
        author: "raj",
        content: "This finally made it click for me 👍",
        createdAt: Date.now() - 1000 * 60 * 60,
      },
    ],
    createdAt: Date.now() - 1000 * 60 * 60 * 5,
  },
];
