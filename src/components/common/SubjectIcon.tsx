import {
  Atom,
  BookOpen,
  BookText,
  Calculator,
  Cpu,
  FlaskConical,
  Globe2,
  Languages,
  Leaf,
  PenTool,
  Sigma,
  Sparkles,
  BookMarked,
  type LucideProps,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<LucideProps>> = {
  Calculator,
  Sigma,
  Atom,
  FlaskConical,
  Leaf,
  BookOpen,
  PenTool,
  BookText,
  Languages,
  Globe2,
  Sparkles,
  Cpu,
  BookMarked,
};

export const AVAILABLE_SUBJECT_ICONS = Object.keys(ICON_MAP);

export function SubjectIcon({
  name,
  ...props
}: { name: string } & LucideProps) {
  const Icon = ICON_MAP[name] ?? BookOpen;
  return <Icon {...props} />;
}
