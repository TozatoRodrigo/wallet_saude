import { Bell } from 'lucide-react';

export default function NotificationsPage() {
  return (
    <div className="px-4 py-6">
      <h1 className="text-xl font-bold text-gray-900">Avisos</h1>
      <p className="mt-2 text-gray-600">Lembretes e notificações do PHR.</p>
      <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50 py-12">
        <Bell className="h-12 w-12 text-gray-300" />
        <p className="mt-3 text-sm font-medium text-gray-600">Nenhum aviso no momento</p>
        <p className="mt-1 text-xs text-gray-500">Novos lembretes e notificações aparecerão aqui.</p>
      </div>
    </div>
  );
}
