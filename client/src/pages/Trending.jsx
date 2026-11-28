import SwipeFeed from "../components/SwipeFeed";

export default function Trending() {
  return (
    <div className="home-view">
      <header className="page trend-heading"><h1>Tendencias</h1><p>Las encuestas más votadas en los últimos siete días.</p></header>
      <SwipeFeed mode="trending" />
    </div>
  );
}
