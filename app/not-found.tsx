import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-6 text-center">
      <h1 className="text-5xl font-bold">404</h1>
      <p className="mt-4 text-lg opacity-70">
        La page demandée n'existe pas ou n'est pas encore synchronisée.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-xl border px-4 py-2 font-medium"
      >
        Retour à l'accueil
      </Link>
    </main>
  );
}
