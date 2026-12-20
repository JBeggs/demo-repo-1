export type AnswerFixProposal = {
  id: string;
  field: string;
  fieldLabel: string;
  currentValue: string;
  suggestedValue: string;
  reason: string;
  source: 'rules' | 'ai';
};

export type AnswerReviewState = {
  proposals: AnswerFixProposal[];
  decisions: Record<string, 'accepted' | 'rejected'>;
  completed?: boolean;
};