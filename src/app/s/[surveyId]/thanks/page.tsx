export default function ThanksPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl text-green-600">
          ✓
        </div>
        <h1 className="text-2xl font-bold">Thank you!</h1>
        <p className="mt-2 text-[var(--color-muted)]">
          Your feedback has been recorded. We really appreciate you taking the
          time to help us improve.
        </p>
      </div>
    </div>
  );
}
