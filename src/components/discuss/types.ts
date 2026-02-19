export type DiscussionTag = "approach" | "bug" | "optimization" | "question";

export type DiscussionReply = {
  id: string;
  author: string;
  content: string;
  createdAt: number;
};

export type DiscussionThread = {
  id: string;
  problemSlug: string;
  title: string;
  content: string;
  tag: DiscussionTag;
  author: string;
  votes: number;
  replies: DiscussionReply[];
  createdAt: number;
};
