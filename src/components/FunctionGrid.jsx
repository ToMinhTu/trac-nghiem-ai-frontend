import { Link, useOutletContext } from 'react-router';
import { functionsOf } from '../functions.js';
import { Icon } from './Icon.jsx';

export function FunctionGrid({ user, mode, data }) {
  const { unreadCount } = useOutletContext();
  return (
    <section className="functions-end">
      <h2>Tất cả chức năng</h2>
      {functionsOf(user.role, { data, mode, unreadCount }).map(([title, items]) => (
        <div key={title}>
          {title && <h3 className="group-title">{title}</h3>}
          <div className="functions">
            {items.map(([to, icon, name, text]) => (
              <Link key={name} to={to}>
                <Icon name={icon} size={24} />
                <span><strong>{name}</strong><small>{text}</small></span>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
