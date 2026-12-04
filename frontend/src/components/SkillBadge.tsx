import React from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';

interface SkillBadgeProps {
  name: string;
  type?: 'matched' | 'missing' | 'neutral';
  evidence?: string;
  showIcon?: boolean;
}

export const SkillBadge: React.FC<SkillBadgeProps> = ({
  name,
  type = 'neutral',
  evidence,
  showIcon = true,
}) => {
  const styles = {
    matched: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100/70',
    missing: 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100/70',
    neutral: 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100',
  };

  return (
    <span
      title={evidence ? `Resume Context: "${evidence}"` : undefined}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-default ${styles[type]}`}
    >
      {showIcon && type === 'matched' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
      {showIcon && type === 'missing' && <AlertCircle className="w-3.5 h-3.5 text-amber-600" />}
      {name}
    </span>
  );
};
