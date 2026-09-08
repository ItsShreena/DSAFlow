export type ArrayOperation = 'idle' | 'search' | 'insert' | 'delete' | 'update';

export type ArrayFrame = {
  values: Array<number | null>;
  activeIndex: number | null;
  compareIndex?: number | null;
  shiftIndices?: number[];
  status: 'Ready' | 'Comparing' | 'Found' | 'Not found' | 'Shifting' | 'Inserted' | 'Deleted' | 'Updated';
  message: string;
  comparisons?: number;
  finalValues?: number[];
};