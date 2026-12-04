type RatingRow = {
    key: string
    name: string
    subtitle?: string
    total: number
}

export default function RatingTable({
    rows,
    nameLabel,
}: {
    rows: RatingRow[]
    nameLabel: string
}) {
    if (rows.length === 0) {
        return (
            <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                Пока нет результатов.
            </div>
        )
    }

    return (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="table">
                <thead>
                    <tr>
                        <th style={{ width: 80 }}>Место</th>
                        <th>{nameLabel}</th>
                        <th style={{ textAlign: 'right' }}>Баллы</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, idx) => (
                        <tr key={row.key}>
                            <td>
                                <span style={{ fontWeight: 600, color: idx < 3 ? 'var(--primary)' : 'var(--text)' }}>
                                    {idx + 1}
                                </span>
                            </td>
                            <td>
                                {row.name}
                                {row.subtitle && (
                                    <span style={{ color: 'var(--text-muted)', fontSize: 13, marginLeft: 8 }}>
                                        ({row.subtitle})
                                    </span>
                                )}
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 600 }}>{row.total}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}