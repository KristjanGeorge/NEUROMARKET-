export function Footer() {
  return (
    <footer className="bg-neuro-900 border-t border-neuro-700 mt-auto">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-accent flex items-center justify-center">
              <span className="text-neuro-950 font-black text-xs">N</span>
            </div>
            <span className="font-bold text-sm">NEUROMARKET</span>
          </div>
          <div className="flex gap-6 text-xs text-subtext">
            <span>IEEE P1451.99 · FBA Consensus</span>
            <span>CMF Chile · Ley 19.913</span>
            <span>© 2026 LynxNode Trust</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
