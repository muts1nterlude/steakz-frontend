import { Link } from 'react-router-dom';

export default function InactivePage() {
  return (
    <div className="max-w-xl mx-auto my-16 p-8 bg-white border border-brand-warm/50 rounded-3xl shadow-sm text-center">
      <h1 className="text-3xl font-serif font-semibold text-text-main">Account Inactive</h1>
      <p className="mt-4 text-sm text-text-muted leading-relaxed">
        Your account is currently inactive and access has been restricted. Please contact your branch administrator or HQ support for assistance.
      </p>
      <Link
        to="/login"
        className="inline-flex mt-8 px-6 py-3 bg-brand-gold text-white text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-[#b08e4f] transition"
      >
        Return to Login
      </Link>
    </div>
  );
}
