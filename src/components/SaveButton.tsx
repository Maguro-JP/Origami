import { Bookmark } from 'lucide-react';
import { useMessages } from '../i18n';

type Props = { title: string; saved: boolean; onToggle: () => void; /** 文字も付けて表示する。 */ wide?: boolean };

export default function SaveButton({ title, saved, onToggle, wide = false }: Props) {
  const t = useMessages();
  return <button type="button" className={wide ? 'button save-wide' : 'save'} aria-pressed={saved} aria-label={saved ? t.workSaved(title) : t.saveWork(title)} onClick={onToggle}>
    <Bookmark fill={saved ? 'currentColor' : 'none'}/>{wide && (saved ? t.saved : t.save)}
  </button>;
}
