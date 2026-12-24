type RecursionCodePanelProps = {
  code: string[];
  activeLine: number;
};

export function RecursionCodePanel({ code, activeLine }: RecursionCodePanelProps) {
  return (
    <pre className="recursion-code" data-testid="card-recursion-code">
      <code>
        {code.map((line, index) => (
          <span
            key={index}
            className={`recursion-code-line ${index + 1 === activeLine ? 'active' : ''}`}
            data-testid={`recursion-code-line-${index + 1}`}
          >
            <span className="recursion-code-line-number">{index + 1}</span>
            <span className="recursion-code-line-text">{line}</span>
          </span>
        ))}
      </code>
    </pre>
  );
}
