import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button, PageHeader } from '@/ui';
import { LibraryBrowser } from './components/LibraryBrowser';
import { ExerciseFormSheet } from './components/ExerciseFormSheet';

export default function LibraryPage() {
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  return (
    <div>
      <PageHeader
        back="/plan"
        title="Ejercicios"
        subtitle="Biblioteca integrada y tus ejercicios propios."
        actions={
          <Button size="sm" variant="subtle" icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
            Crear
          </Button>
        }
      />
      <div className="px-4 lg:px-0">
        <LibraryBrowser linkTo={(e) => `/ejercicios/${e.id}`} />
      </div>
      <ExerciseFormSheet open={creating} onClose={() => setCreating(false)} onSaved={(e) => navigate(`/ejercicios/${e.id}`)} />
    </div>
  );
}
