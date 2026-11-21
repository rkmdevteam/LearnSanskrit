import Link from "next/link";

export default function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      <Link href="/" className="bottom-nav-item active">
        <span className="nav-ico" aria-hidden>
          📖
        </span>
        <span>Home</span>
      </Link>
      <a href="#sections" className="bottom-nav-item">
        <span className="nav-ico" aria-hidden>
          🗂️
        </span>
        <span>Sections</span>
      </a>
    </nav>
  );
}
