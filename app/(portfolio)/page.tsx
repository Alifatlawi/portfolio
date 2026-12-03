import Workspace from "@/components/workspace/workspace";
import Contact from "@/components/contact";

export default function Home() {
  return (
    <>
      {/* Hero, Projects, About and Experience: a scroll tour of the 3D desk
          on large screens, normal sections everywhere else. */}
      <Workspace />
      <Contact />
    </>
  );
}
