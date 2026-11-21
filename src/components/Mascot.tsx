export default function Mascot({ emoji = "🐵" }: { emoji?: string }) {
  return (
    <div className="mascot" aria-hidden>
      {emoji}
    </div>
  );
}
