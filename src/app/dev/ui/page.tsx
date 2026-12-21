import { notFound } from "next/navigation";
import { Bench } from "./bench";

export const metadata = { title: "UI bench" };

// Visual test bench for the design system. Development only.
export default function DevUi() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Bench />;
}
