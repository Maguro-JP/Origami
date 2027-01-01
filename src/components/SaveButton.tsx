import { Bookmark } from 'lucide-react';

type Props = { title: string; saved: boolean; onToggle: () => void; /** 文字も付けて表示する。 */ wide?: boolean };

export default function SaveButton({ title, saved, onToggle, wide = false }: Props) {
  return <button type="button" className={wide ? 'button save-wide' : 'save'} aria-pressed={saved} aria-label={saved ? `${title}は保存済み` : `${title}を保存する`} onClick={onToggle}>
    <Bookmark fill={saved ? 'currentColor' : 'none'}/>{wide && (saved ? '保存済み' : '保存する')}
  </button>;
}
