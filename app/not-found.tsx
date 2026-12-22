import Link from "next/link";

export default function NotFound() {
  return (
    <main className="lost">
      <h1 className="heavy">404</h1>
      <p className="lead">There&apos;s nothing at this address.</p>
      <Link className="btn btn-k" href="/">Back to the start</Link>
    </main>
  );
}
