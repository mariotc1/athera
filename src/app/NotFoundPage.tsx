import { Compass } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button, EmptyState } from '@/ui';

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="pt-[calc(env(safe-area-inset-top)+3rem)]">
      <EmptyState
        icon={<Compass className="size-6" />}
        title="Esta pantalla no existe"
        description="Puede que el enlace sea antiguo. Vuelve al inicio para continuar."
        actions={<Button onClick={() => navigate('/')}>Ir al inicio</Button>}
      />
    </div>
  );
}
