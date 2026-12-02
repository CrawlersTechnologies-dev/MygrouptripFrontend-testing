"use client";

import dynamic from "next/dynamic";
import InitialLoader from "@/app/[...slug]/initial-loader";

const NewPostScreen = dynamic(() => import("@/screens/stories/NewPost"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function EditPostClient() {
  return <NewPostScreen />;
}
