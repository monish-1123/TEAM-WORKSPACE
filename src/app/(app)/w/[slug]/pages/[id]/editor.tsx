"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

// The editor library is large, so only people who press Edit download it.
export const Editor = dynamic(() => import("./rich-editor").then((m) => m.RichEditor), { ssr: false, loading: () => <Skeleton className="h-96" /> });
