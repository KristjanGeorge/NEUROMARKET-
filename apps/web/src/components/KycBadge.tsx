export function KycBadge({ level }: { level: 1 | 2 | 3 }) {
  const styles: Record<number, string> = {
    1: 'bg-gray-800 text-gray-300',
    2: 'bg-blue-900/50 text-blue-300',
    3: 'bg-purple-900/50 text-purple-300',
  };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${styles[level]}`}>
      KYC {level}
    </span>
  );
}
