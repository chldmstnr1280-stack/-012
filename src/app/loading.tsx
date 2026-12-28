import { AppSkeleton } from "@/components/ui/Skeleton";

/** shown at once while a screen's code loads (also prefetched with each link) */
export default function Loading() {
  return <AppSkeleton />;
}
