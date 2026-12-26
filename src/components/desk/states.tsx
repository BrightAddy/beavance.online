export function Loading() {
  return (
    <p role="status" className="py-24 text-center text-muted">
      Loading
    </p>
  );
}

export function LoadFailed({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="py-24 text-center">
      <p className="text-lg font-medium">{message}</p>
      <button type="button" onClick={onRetry} className="button mt-5">
        Try again
      </button>
    </div>
  );
}
