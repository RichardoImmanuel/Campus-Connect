import Icon from './Icon.jsx';

export default function EmptyState({ judul, teks, onReset }) {
  return (
    <div className="col-span-full reveal flex flex-col items-center text-center py-14 px-4 bg-white border border-dashed border-ink/20 rounded-2xl">
      <div className="w-16 h-16 rounded-full bg-teal/10 text-teal-deep flex items-center justify-center">
        <Icon name="search" className="w-8 h-8" />
      </div>
      <h3 className="mt-5 font-display font-bold text-xl">{judul}</h3>
      <p className="mt-2 text-ink/70 max-w-md">{teks}</p>
      {onReset && (
        <button type="button" className="btn btn-ink mt-6" onClick={onReset}>
          <Icon name="reset" className="w-4 h-4" />Reset filter
        </button>
      )}
    </div>
  );
}
