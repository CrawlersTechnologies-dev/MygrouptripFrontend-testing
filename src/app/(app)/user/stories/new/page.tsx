import type { Metadata } from "next";
import NewPostClient from "./new-post-client";

/**
 * `/user/stories/new` — the create-post form.
 *
 * The SPA served this as a nested react-router route
 * (`<Route path="stories/new" element={<NewPost />} />`) under the `/app` shell.
 * Shares the `NewPost` screen with `/user/stories/edit/[postId]`, which tells the
 * two apart by whether `postId` is present in its params.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function NewStoryPage() {
  return <NewPostClient />;
}
