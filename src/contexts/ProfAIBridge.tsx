// ProfAIBridge.tsx — ponte lazy per caricare ai-services.ts (+ quiz-import.ts)
// SOLO quando l'utente autenticato ha ruolo `prof`. Gli studenti non scaricano
// mai questi moduli nel chunk iniziale.
import { useLayoutEffect } from 'react';
import { useAI } from '../ai-services.ts';

function ProfAIBridge({ user, onSync }: { user: any; onSync: (_ai: any) => void }) {
  var ai = useAI(user);

  // Sincronizza in modo sincrono prima del paint SOLO quando cambia uno dei
  // campi di stato esposti da useAI: evitare `useLayoutEffect` senza dipendenze
  // impedisce il loop di re-render con setProfAi in AppProvider.
  useLayoutEffect(
    function () {
      onSync(ai);
    },
    [
      onSync,
      ai.aiRunning,
      ai.aiResult,
      ai.aiErr,
      ai.aiTarget,
      ai.aiMap,
      ai.aqg,
      ai.showAiQuizGen,
      ai.cardAiLoad,
      ai.cardAiOpen,
      ai.cardAiErr,
      ai.cardQ,
      ai.cardQLoad,
      ai.cardQErr,
      ai.cardQOpen,
      ai.showSommario,
      ai.sommarioResult,
      ai.sommarioLoading,
      ai.sondaggioAiResult,
      ai.sondaggioAiLoading,
    ]
  );

  return null;
}

export default ProfAIBridge;
