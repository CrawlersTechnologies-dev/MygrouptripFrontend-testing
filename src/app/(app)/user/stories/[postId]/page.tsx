import type { Metadata } from "next";
import PostDetailClient from "./post-detail-client";

/**
 * `/user/stories/:postId` — a single story.
 *
 * The SPA served this as a nested react-router route
 * (`<Route path="stories/:postId" element={<PostDetail />} />`) under the `/app`
 * shell. Sibling static segments (`new`, `edit`) win over this dynamic one, so
 * they do not need an exclusion.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function StoryDetailPage() {
  return <PostDetailClient />;
}
