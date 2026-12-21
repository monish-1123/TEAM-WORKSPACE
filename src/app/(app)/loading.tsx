export default function Loading() {
  return (
    <div className="space-y-4 p-4 md:p-8" aria-busy="true">
      <div className="h-7 w-40 rounded-lg bg-sunken" />
      <div className="h-28 rounded-xl bg-sunken" />
      <div className="h-28 rounded-xl bg-sunken" />
    </div>
  );
}
