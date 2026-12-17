export default function OutputPanel({ title, output, completedAt, running }) {
  return (
    <section className="runner-output" aria-live="polite">
      <h3>{title}</h3>
      {running ? <p className="runner-output-status">Running…</p> : completedAt && (
        <p className="runner-output-status">Finished at <time dateTime={completedAt.toISOString()}>{completedAt.toLocaleTimeString()}</time></p>
      )}
      <pre>{output}</pre>
    </section>
  )
}
