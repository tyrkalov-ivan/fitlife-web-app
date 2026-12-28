export default function Bars({ className, caption, head, rows }) {
  return (
    <table className={`bars ${className}`}>
      <caption className="visually-hidden">{caption}</caption>
      <thead>
        <tr><th scope="col">{head[0]}</th><th scope="col">{head[1]}</th></tr>
      </thead>
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label}><th scope="row">{label}</th><td>{value}</td></tr>
        ))}
      </tbody>
    </table>
  );
}