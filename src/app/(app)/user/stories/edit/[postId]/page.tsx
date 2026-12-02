import type { Metadata } from "next";
import EditPostClient from "./edit-post-client";

/**
 * `/user/stories/edit/:postId` — the edit form for an existing post.
 *
 * The SPA served this as a nested react-router route
 * (`<Route path="stories/edit/:postId" element={<NewPost />} />`).
 *
 * The static `edit` segment takes precedence over the sibling `[postId]` dynamic
 * segment, so `/user/stories/edit/123` resolves here and not to the post detail.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function EditStoryPage() {
  return <EditPostClient />;
}
