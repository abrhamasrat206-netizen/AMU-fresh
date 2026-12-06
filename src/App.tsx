/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PortalShell } from './components/PortalShell';
import { VerificationGate } from './components/VerificationGate';
import { PortalProvider, usePortal } from './context/PortalContext';

const PortalRouter: React.FC = () => {
  const { authReady, isGateUnlocked } = usePortal();

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-700 dark:bg-slate-950 dark:text-slate-200">
        <div className="space-y-2 text-center">
          <p className="font-display text-lg font-semibold">Arba Minch University Portal</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Restoring verified session and offline academic vault...
          </p>
        </div>
      </div>
    );
  }

  return isGateUnlocked ? <PortalShell /> : <VerificationGate />;
};

export default function App() {
  return (
    <ErrorBoundary>
      <PortalProvider>
        <PortalRouter />
      </PortalProvider>
    </ErrorBoundary>
  );
}
