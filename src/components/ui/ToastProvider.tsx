import { Toast } from '@base-ui/react/toast';
import type { ReactNode } from 'react';
import { AppIcon } from '@/lib/icons';

function ToastList() {
  const { toasts } = Toast.useToastManager();

  return toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      toast={toast}
      className="glass-surface pointer-events-auto flex w-full max-w-sm items-start justify-between gap-3 rounded-xl px-4 py-3 text-ink transition-[transform,opacity] duration-200 ease-[var(--ease-out-strong)] data-[starting-style]:translate-y-2 data-[starting-style]:opacity-0 data-[ending-style]:translate-y-2 data-[ending-style]:opacity-0"
    >
      <Toast.Content className="flex min-w-0 items-start gap-2.5">
        <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
          <AppIcon name="check" className="size-3.5" />
        </span>
        <div className="min-w-0">
          {toast.title ? (
            <Toast.Title className="text-sm font-semibold text-ink">{toast.title}</Toast.Title>
          ) : null}
          {toast.description ? (
            <Toast.Description className="mt-0.5 text-xs text-muted">
              {toast.description}
            </Toast.Description>
          ) : null}
        </div>
      </Toast.Content>
      <Toast.Close
        aria-label="關閉通知"
        className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-ink"
      >
        <AppIcon name="x" className="size-4" />
      </Toast.Close>
    </Toast.Root>
  ));
}

export function AppToastProvider({ children }: { children: ReactNode }) {
  return (
    <Toast.Provider timeout={2600} limit={3}>
      {children}
      <Toast.Portal>
        <Toast.Viewport className="pointer-events-none fixed right-4 bottom-4 left-4 z-50 flex flex-col items-end gap-2 sm:left-auto sm:w-full sm:max-w-sm">
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

export function useAppToast() {
  return Toast.useToastManager();
}
