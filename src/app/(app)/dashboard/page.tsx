import { HomeView } from "@/components/home/home-view";
import { requireUser } from "@/lib/auth";
import { getHome } from "@/lib/home";
import { firstName } from "@/lib/names";

export const metadata = { title: "Home" };

// Home belongs to the person, not to a team: it lists what is theirs from everywhere, and what they add here is personal.
export default async function HomePage() {
  const { user, profile } = await requireUser();
  const home = await getHome(user.id, profile.timezone);
  return <HomeView {...home} name={firstName(profile.full_name)} />;
}
