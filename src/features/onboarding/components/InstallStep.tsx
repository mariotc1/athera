import { useState } from 'react';
import { installContext } from '@/lib/install';
import { Button } from '@/ui';
import { MascotBubble } from '@/ui/Mascot';
import { InstallOptions } from '@/features/profile/components/InstallOptions';
import { StepFooter } from './StepLayout';

/** Lo que dice Atlas según dónde se abre: por qué instalar aquí y ahora. */
const BUBBLE = {
  'ios-safari': 'Antes de nada, llévame a tu pantalla de inicio: lo que apuntes en Safari no pasa a la app.',
  'ios-browser': 'Antes de nada, llévame a tu pantalla de inicio: lo que apuntes en el navegador no pasa a la app.',
  'ios-inapp': 'Para tenerme siempre a mano, ábreme en Safari e instálame. Lo que apuntes aquí dentro no se guarda en la app.',
  android: 'Antes de nada, instálame: abro a pantalla completa, funciono sin conexión y puedo avisarte entre series.',
  desktop: 'Entrenarás con el móvil en la mano: mejor empieza allí.',
  standalone: '',
} as const;

const CONTINUE = { 'ios-safari': 'Seguir en Safari por ahora', desktop: 'Seguir en el ordenador' } as const;

/**
 * Instalar antes de las preguntas. En iPhone, el navegador y la app de la pantalla de inicio
 * guardan los datos por separado: si se instala después, se empieza de cero. Siempre se puede seguir.
 */
export function InstallStep({ onNext }: { onNext: () => void }) {
  const [context] = useState(() => installContext());
  return (
    <>
      <MascotBubble mood="happy" className="mt-4">
        {BUBBLE[context.kind]}
      </MascotBubble>
      <div className="mt-4 flex flex-1 flex-col items-center justify-center">
        <InstallOptions context={context} icon="/logo-dark.webp" />
      </div>
      <StepFooter>
        <Button block variant="ghost" onClick={onNext}>
          {context.kind in CONTINUE ? CONTINUE[context.kind as keyof typeof CONTINUE] : 'Seguir aquí por ahora'}
        </Button>
      </StepFooter>
    </>
  );
}
