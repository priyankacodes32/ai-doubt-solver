import { Check, X } from 'lucide-react';
import { SUBJECTS } from '../../constants/subjects';

// Pick any number of subjects, or all of them at once
export default function SubjectPicker({ selected, onChange, label, hint }) {
  const allSelected = selected.length === SUBJECTS.length;

  const toggle = (subject) => onChange(
    selected.includes(subject)
      ? selected.filter(s => s !== subject)
      : SUBJECTS.filter(s => s === subject || selected.includes(s))
  );

  return (
    <div role="group" aria-label={label}>
      <div className="flex items-center justify-between gap-4 mb-3">
        <div className="text-left">
          <p className="text-sm font-normal text-ink-900">{label}</p>
          {hint && <p className="text-sm text-ink-600">{hint}</p>}
        </div>
        <button type="button" onClick={() => onChange(allSelected ? [] : SUBJECTS)}
          className="flex-shrink-0 inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full text-sm font-medium bg-mint-600 text-white hover:bg-mint-700 transition-colors">
          {allSelected ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
          {allSelected ? 'Clear all' : 'Select all'}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {SUBJECTS.map(subject => (
          <button key={subject} type="button" className="chip"
            aria-pressed={selected.includes(subject)} onClick={() => toggle(subject)}>
            {subject}
          </button>
        ))}
      </div>
    </div>
  );
}
