export default function AccessDenied() {
  return (
    <div data-testid="access-denied" className="mx-auto max-w-lg px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold text-slate-900">Access denied</h1>
      <p className="mt-3 text-sm text-slate-600">
        This page is only available to Justin and Sandy.
      </p>
    </div>
  )
}
