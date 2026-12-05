import { useId } from 'react';

/**
 * Kolom form yang bisa dipakai ulang: label + input/select + pesan error.
 * Cocok dipakai bersama useFormValidation: <FormInput label="Nama" {...field('nama')} />
 *
 * - as="select" + options=[{ value, label }] untuk dropdown
 * - error: teks error (kosong = tidak ada error)
 * - valid: true jika kolom sudah dicek dan benar (border hijau)
 */
export default function FormInput({ label, as = 'input', id, error = '', valid = false, options = [], placeholderOption, className = '', ...props }) {
  const autoId = useId();
  const inputId = id || props.name || autoId;
  const errorId = `error-${inputId}`;
  const status = error ? 'input-invalid' : valid ? 'input-valid' : '';

  const shared = {
    id: inputId,
    className: status,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
    ...props,
  };

  return (
    <div className={`form-group ${className}`}>
      <label htmlFor={inputId}>{label}</label>
      {as === 'select' ? (
        <select {...shared}>
          {placeholderOption !== undefined && <option value="">{placeholderOption}</option>}
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : as === 'textarea' ? (
        <textarea {...shared} />
      ) : (
        <input type="text" {...shared} />
      )}
      {error && <p id={errorId} className="field-error" role="alert">{error}</p>}
    </div>
  );
}
