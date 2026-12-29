import { useState } from 'react';

// columns: [{ key, title, render(row), sort(row) }]. Có sort thì bấm tên cột để sắp xếp.
// stack: trên điện thoại, mỗi dòng thành một khối thay vì cuộn ngang.
export function DataTable({ columns, rows, rowKey, stack }) {
  const [order, setOrder] = useState({ key: null, down: false });
  const column = columns.find((c) => c.key === order.key);
  const list = column ? [...rows].sort((a, b) => compare(column.sort(a), column.sort(b)) * (order.down ? -1 : 1)) : rows;

  return (
    <div className="table-scroll">
      <table className={stack ? 'table-stack' : undefined}>
        <thead>
          <tr>
            {columns.map(({ key, title, sort }) => {
              const active = key === order.key;
              return (
                <th key={key} aria-sort={active ? (order.down ? 'descending' : 'ascending') : undefined}>
                  {sort ? (
                    <button type="button" className="sort" onClick={() => setOrder({ key, down: active && !order.down })}>
                      {title} <span aria-hidden="true">{active ? (order.down ? '↓' : '↑') : '↕'}</span>
                    </button>
                  ) : title}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {list.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map(({ key, title, render }) => <td key={key} data-label={title}>{render(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const compare = (a, b) => (typeof a === 'string' ? a.localeCompare(b, 'vi') : a - b);
