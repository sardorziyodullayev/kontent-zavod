// Yuklanayotganda sahifa o'rnini band qiladi: kontent kelganda hech narsa sakramaydi.
export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Yuklanmoqda" className="grid gap-4">
      <div className="skel h-[92px]" />
      <div className="grid gap-4 lg:grid-cols-2"><div className="skel h-[300px]" /><div className="skel h-[300px]" /></div>
      <div className="skel h-[320px]" />
    </div>
  );
}
export function ShellSkeleton() {
  return (
    <div className="grid min-h-screen lg:grid-cols-[264px_minmax(0,1fr)]">
      <div className="skel m-4 mr-0 hidden rounded-[26px] lg:block" />
      <div className="px-3 pt-3 lg:px-6 lg:pt-4"><div className="skel mb-4 h-[68px]" /><PageSkeleton /></div>
    </div>
  );
}
