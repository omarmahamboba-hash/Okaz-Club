/** هيكل فوري أثناء تحميل القسم: يجعل التنقل يبدو لحظيًا على الهاتف */
export default function Loading() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="جارٍ التحميل">
      <div className="h-40 rounded-[2rem] bg-sand/70" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-24 rounded-3xl bg-sand/50" />
        ))}
      </div>
      <div className="h-64 rounded-[1.75rem] bg-sand/40" />
    </div>
  );
}
