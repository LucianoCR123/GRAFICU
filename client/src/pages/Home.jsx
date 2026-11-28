import { Link, useSearchParams } from "react-router-dom";
import SwipeFeed from "../components/SwipeFeed";

export default function Home() {
  const [params] = useSearchParams();
  const daily = params.get("vista") === "daily";

  return (
    <div className="home-view">
      <nav className="home-view-nav" aria-label="Encuestas de inicio">
        <Link to="/" aria-current={daily ? undefined : "page"}>Explorar</Link>
        <Link to="/?vista=daily" aria-current={daily ? "page" : undefined}>Graficu Daily</Link>
        <Link to="/estudios">Estudios</Link>
      </nav>
      <SwipeFeed key={daily ? "daily" : "home"} mode={daily ? "daily" : "home"} />
    </div>
  );
}
