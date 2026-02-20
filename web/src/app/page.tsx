import Link from 'next/link';

export default function LandingPage() {
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-6 px-6">
      <h1 className="text-center text-3xl font-bold text-gray-900">
        PHR — Meu Prontuário de Saúde
      </h1>
      <p className="max-w-md text-center text-gray-600">
        Seus documentos de saúde organizados, seguros e sempre com você.
      </p>
      <div className="flex gap-4">
        <Link
          href="/auth/login"
          className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700"
        >
          Entrar
        </Link>
        <Link
          href="/auth/register"
          className="rounded-lg border border-gray-300 px-6 py-3 font-medium text-gray-700 hover:bg-gray-50"
        >
          Cadastrar
        </Link>
      </div>
    </div>
  );
}
