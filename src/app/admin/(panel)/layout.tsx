import Link from "next/link";
import { logout } from "@/app/admin/actions";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-[#eee5d6] bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-5 px-5 py-3 text-sm">
          <Link href="/admin" className="text-base font-bold">
            LearnSanskrit Admin
          </Link>
          <Link href="/admin" className="text-[#555] hover:text-black">
            Stories
          </Link>
          <Link href="/admin/games" className="text-[#555] hover:text-black">
            Games
          </Link>
          <Link href="/admin/stories/new" className="text-[#555] hover:text-black">
            New story
          </Link>
          <Link href="/admin/games/new" className="text-[#555] hover:text-black">
            New game
          </Link>
          <Link href="/" className="text-[#555] hover:text-black">
            View site
          </Link>
          <form action={logout} className="ml-auto">
            <button className="text-[#555] hover:text-black">Log out</button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-6">{children}</main>
    </div>
  );
}
