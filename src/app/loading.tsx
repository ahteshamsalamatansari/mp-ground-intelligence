export default function Loading() {
  return (
    <div className="min-h-screen bg-[#0d0d0d] flex items-center justify-center">
      <div className="flex items-center gap-3 font-mono-tech text-xs text-[#8a8a8a]">
        <span className="h-2.5 w-2.5 rounded-full bg-[#ff8800] animate-ping" />
        LOADING MP GROUND INTELLIGENCE...
      </div>
    </div>
  );
}
