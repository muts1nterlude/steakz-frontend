import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="empty-state my-12 max-w-md mx-auto space-y-4">
      <h2 className="text-3xl font-serif text-[#2b2724]">404</h2>
      <p className="text-sm text-[#756d64] italic">The requested ledger node context does not exist.</p>
      <div className="pt-2">
        <Link to="/" className="button button-primary text-[11px]">
          Return To Home Base
        </Link>
      </div>
    </div>
  );
}