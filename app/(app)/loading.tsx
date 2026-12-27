/** The bar and a few grey rows, so that nothing jumps when the page arrives. */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading">
      <div className="bar"><div className="skeleton" style={{ width: 120 }} /></div>
      {[46, 62, 38, 54, 44, 58].map((width, index) => (
        <div className="entry" key={index}><div className="skeleton" style={{ width: `${width}%` }} /></div>
      ))}
    </div>
  );
}
