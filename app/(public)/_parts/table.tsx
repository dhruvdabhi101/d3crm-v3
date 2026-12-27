type Column = { name: string; detail?: string };

type SiteTableProps = {
  label: string;
  /** The first column names the rows. */
  columns: Column[];
  rows: readonly (readonly string[])[];
};

/**
 * A comparison. On a phone each row is stacked and every answer says which column it is from.
 * The roles are written out because some browsers drop them when a table is laid out as blocks.
 */
export function SiteTable({ label, columns, rows }: SiteTableProps) {
  const own = (column: number) => (columns[column].name === "d3CRM" ? true : undefined);
  const hasDetails = columns.some((column) => column.detail);
  return (
    <div className="site-table" role="region" aria-label={label}>
      <table role="table" data-columns={columns.length} data-key={hasDetails || undefined}>
        <thead role="rowgroup">
          <tr role="row">
            {columns.map(({ name, detail }, index) => (
              <th role="columnheader" scope="col" data-own={own(index)} key={name}>
                {name}
                {detail && (
                  <>
                    <br />
                    <small>{detail}</small>
                  </>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map(([name, ...cells]) => (
            <tr role="row" key={name}>
              <th role="rowheader" scope="row">
                {name}
              </th>
              {cells.map((cell, index) => (
                <td role="cell" data-label={columns[index + 1].name} data-own={own(index + 1)} key={columns[index + 1].name}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
