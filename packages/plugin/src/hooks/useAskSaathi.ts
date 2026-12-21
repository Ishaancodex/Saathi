import { useContext } from 'react';
import { AskSaathiContext, type AskSaathiContextValue } from '../AskSaathiProvider.js';

export function useAskSaathi(): AskSaathiContextValue {
  const ctx = useContext(AskSaathiContext);
  if (!ctx) {
    throw new Error('useAskSaathi must be used within an <AskSaathiProvider>');
  }
  return ctx;
}
