export default function LoadingSpinner({ label }: { label?: string }) {
  return (
    <div className="loading-state">
      <div className="loading-spinner"></div>
      <p>{label || 'Loading system parameters...'}</p>
    </div>
  );
}