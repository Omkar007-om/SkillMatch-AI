import { describe, it, expect } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { ScoreGauge } from '../components/ScoreGauge';
import { SkillBadge } from '../components/SkillBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';

describe('SkillMatch AI Frontend UI Components', () => {
  it('ScoreGauge renders match percentage correctly', () => {
    render(<ScoreGauge score={84.5} size="md" />);
    expect(screen.getByText('84.5% Match')).toBeInTheDocument();
  });

  it('ScoreGauge displays semantic and skill breakdown when enabled', () => {
    render(
      <ScoreGauge
        score={78.0}
        showBreakdown={true}
        componentScores={{
          semantic_similarity: 0.8,
          semantic_similarity_percentage: 80.0,
          skills_overlap_ratio: 0.75,
          skills_overlap_percentage: 75.0,
          weights: { semantic: 0.6, skill: 0.4 },
        }}
      />
    );

    expect(screen.getByText('80.0%')).toBeInTheDocument();
    expect(screen.getByText('75.0%')).toBeInTheDocument();
  });

  it('SkillBadge renders matched skill with appropriate label', () => {
    render(<SkillBadge name="TypeScript" type="matched" />);
    expect(screen.getByText('TypeScript')).toBeInTheDocument();
  });

  it('SkillBadge renders missing skill tag', () => {
    render(<SkillBadge name="Kubernetes" type="missing" />);
    expect(screen.getByText('Kubernetes')).toBeInTheDocument();
  });

  it('LoadingSpinner renders custom message', () => {
    render(<LoadingSpinner message="Evaluating ML Model..." />);
    expect(screen.getByText('Evaluating ML Model...')).toBeInTheDocument();
  });
});
