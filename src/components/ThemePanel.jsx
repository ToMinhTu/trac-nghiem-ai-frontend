import { useEffect, useRef } from 'react';
import { currentSeason } from '../lib/theme.js';
import { Icon } from './Icon.jsx';

const COLORS = [
  ['muc-xanh', 'Mực xanh'], ['bien-dem', 'Biển đêm'], ['rung-thong', 'Rừng thông'], ['ho-thu', 'Hồ thu'],
  ['ruou-vang', 'Rượu vang'], ['man-chin', 'Mận chín'], ['ca-phe', 'Cà phê'], ['than-chi', 'Than chì'],
];
const MODES = [['light', 'Sáng', 'sun'], ['dark', 'Tối', 'moon'], ['system', 'Hệ thống', 'system']];
const WIDTHS = [['full', 'Toàn màn hình', 'expand'], ['fit', 'Vừa khung', 'shrink']];
const ROWS = [
  ['border', 'Độ đậm viền', [['light', 'Nhẹ'], ['mid', 'Vừa'], ['bold', 'Đậm']]],
  ['size', 'Cỡ chữ', [['small', 'Nhỏ'], ['mid', 'Vừa'], ['large', 'Lớn']]],
  ['text', 'Độ rõ chữ', [['normal', 'Thường'], ['clear', 'Rõ']]],
];

function Radio({ name, value, theme, onChange }) {
  return <input type="radio" name={`theme-${name}`} checked={theme[name] === value} onChange={() => onChange({ [name]: value })} />;
}

function Segments({ name, options, theme, onChange }) {
  return (
    <div className="segments">
      {options.map(([value, label, icon]) => (
        <label key={value}>
          <Radio name={name} value={value} theme={theme} onChange={onChange} />
          {icon && <Icon name={icon} size={17} />}
          {label}
        </label>
      ))}
    </div>
  );
}

export function ThemePanel({ theme, onChange, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const opener = document.activeElement;
    ref.current.querySelector('input:checked').focus({ preventScroll: true });

    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      onClose();
      opener?.focus();
    };
    // Nút mở bảng tự xử lý việc đóng, nên bỏ qua ở đây.
    const onClick = (event) => {
      if (!ref.current?.contains(event.target) && !event.target.closest('[data-theme-button]')) onClose();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
    };
  }, []);

  const shared = { theme, onChange };
  return (
    <div className="theme-panel" role="dialog" aria-label="Chỉnh giao diện" ref={ref}>
      <fieldset>
        <legend className="label"><Icon name="palette" size={18} />Màu chủ đạo</legend>
        <div className="swatches">
          {COLORS.map(([value, label]) => (
            <label key={value}>
              <Radio name="theme" value={value} {...shared} />
              <i data-swatch={value}><Icon name="check" size={14} /></i>
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label"><Icon name="moon" size={18} />Chế độ hiển thị</legend>
        <Segments name="mode" options={MODES} {...shared} />
      </fieldset>
      <fieldset>
        {ROWS.map(([name, label, options]) => (
          <div className="theme-row" role="radiogroup" aria-label={label} key={name}>
            <span className="label"><Icon name={name} size={18} />{label}</span>
            <Segments name={name} options={options} {...shared} />
          </div>
        ))}
      </fieldset>
      <fieldset>
        <label className="theme-toggle">
          <span className="label"><Icon name="party" size={18} />Giao diện dịp lễ, Tết</span>
          <input type="checkbox" role="switch" checked={theme.fest === 'on'} onChange={(e) => onChange({ fest: e.target.checked ? 'on' : 'off' })} />
          <i />
        </label>
        {!currentSeason() && <small>Trang trí hiện vào tháng 12 và dịp Tết.</small>}
      </fieldset>
      <fieldset>
        <legend className="label"><Icon name="width" size={18} />Độ rộng nội dung</legend>
        <Segments name="width" options={WIDTHS} {...shared} />
      </fieldset>
      <button type="button" className="theme-close" aria-label="Đóng bảng chỉnh giao diện" onClick={onClose}><Icon name="close" size={18} /></button>
    </div>
  );
}
