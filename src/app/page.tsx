import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Cta, Features, Footer, Hero, Nav, Stats, Steps } from "@/components/landing";
import { getCurrentUser } from "@/lib/auth";

async function RedirectIfSignedIn() {
  if (await getCurrentUser()) redirect("/dashboard");
  return null;
}

export default function Home() {
  return (
    <>
      <Suspense><RedirectIfSignedIn /></Suspense>
      <Nav />
      <main className="flex-1">
        <Hero />
        <Stats />
        <Features />
        <Steps />
        <Cta />
      </main>
      <Footer />
    </>
  );
}
