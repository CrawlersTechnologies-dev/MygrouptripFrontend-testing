"use client";

import dynamic from "next/dynamic";
import InitialLoader from "@/app/[...slug]/initial-loader";

const PostDetailScreen = dynamic(() => import("@/screens/stories/PostDetail"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function PostDetailClient() {
  return <PostDetailScreen />;
}
